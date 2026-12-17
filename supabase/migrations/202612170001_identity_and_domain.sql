create extension if not exists pgcrypto;

create type public.platform_role as enum (
  'member',
  'contributor',
  'moderator',
  'administrator'
);

create type public.publication_state as enum (
  'draft',
  'pending',
  'published',
  'rejected',
  'archived'
);

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null check (char_length(display_name) between 2 and 60),
  bio text check (char_length(bio) <= 1000),
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.disciplines (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null check (slug ~ '^[a-z0-9-]+$'),
  name text unique not null,
  description text not null,
  created_at timestamptz not null default now()
);

create table public.roles (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  role public.platform_role not null default 'member',
  assigned_at timestamptz not null default now(),
  assigned_by uuid references public.profiles(id)
);

create table public.memberships (
  user_id uuid references public.profiles(id) on delete cascade,
  discipline_id uuid references public.disciplines(id) on delete cascade,
  role public.platform_role not null,
  primary key (user_id, discipline_id)
);

create table public.media_items (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  discipline_id uuid references public.disciplines(id),
  title text not null check (char_length(title) between 1 and 160),
  description text check (char_length(description) <= 5000),
  media_kind text not null check (media_kind in ('upload', 'external_video')),
  external_provider text,
  external_video_id text,
  object_key text,
  publication_state public.publication_state not null default 'draft',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (
    (media_kind = 'external_video' and external_provider is not null and external_video_id is not null and object_key is null)
    or
    (media_kind = 'upload' and object_key is not null and external_provider is null and external_video_id is null)
  )
);

create table public.upload_intents (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  object_key text unique not null,
  expected_content_type text not null,
  expected_size_bytes bigint not null check (expected_size_bytes > 0),
  processing_state text not null default 'requested'
    check (processing_state in ('requested', 'uploaded', 'inspecting', 'approved', 'rejected', 'expired')),
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);

create table public.community_posts (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references public.profiles(id) on delete cascade,
  discipline_id uuid references public.disciplines(id),
  body text not null check (char_length(body) between 1 and 5000),
  publication_state public.publication_state not null default 'pending',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.comments (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references public.profiles(id) on delete cascade,
  post_id uuid not null references public.community_posts(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 2000),
  publication_state public.publication_state not null default 'pending',
  created_at timestamptz not null default now()
);

create table public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references public.profiles(id) on delete cascade,
  target_type text not null check (target_type in ('media_item', 'community_post', 'comment', 'profile')),
  target_id uuid not null,
  reason text not null check (char_length(reason) between 1 and 2000),
  state text not null default 'open'
    check (state in ('open', 'reviewing', 'resolved', 'dismissed')),
  created_at timestamptz not null default now()
);

create table public.follows (
  follower_id uuid not null references public.profiles(id) on delete cascade,
  discipline_id uuid not null references public.disciplines(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (follower_id, discipline_id)
);

create table public.saved_items (
  user_id uuid not null references public.profiles(id) on delete cascade,
  media_item_id uuid not null references public.media_items(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, media_item_id)
);

create table public.audit_events (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles(id),
  event_type text not null,
  target_type text,
  target_id uuid,
  outcome text not null check (outcome in ('success', 'denied', 'failure')),
  request_id text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, display_name)
  values (
    new.id,
    left(
      coalesce(
        nullif(trim(new.raw_user_meta_data ->> 'display_name'), ''),
        coalesce(new.email, 'Member')
      ),
      60
    )
  )
  on conflict (id) do nothing;
  insert into public.roles (user_id, role)
  values (new.id, 'member')
  on conflict (user_id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

create or replace function public.has_role(required_role public.platform_role)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.roles
    where user_id = auth.uid()
      and case required_role
        when 'member' then role in ('member', 'contributor', 'moderator', 'administrator')
        when 'contributor' then role in ('contributor', 'moderator', 'administrator')
        when 'moderator' then role in ('moderator', 'administrator')
        when 'administrator' then role = 'administrator'
      end
  );
$$;

create or replace function public.protect_content_fields()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if coalesce(current_setting('request.jwt.claim.role', true), '') = 'service_role' then
    return new;
  end if;
  if tg_table_name = 'media_items' then
    if new.owner_id is distinct from old.owner_id
      or new.publication_state is distinct from old.publication_state
    then
      raise exception 'protected media fields cannot be changed by users';
    end if;
  elsif tg_table_name = 'community_posts' then
    if new.author_id is distinct from old.author_id
      or new.publication_state is distinct from old.publication_state
    then
      raise exception 'protected post fields cannot be changed by users';
    end if;
  elsif tg_table_name = 'comments' then
    if new.author_id is distinct from old.author_id
      or new.post_id is distinct from old.post_id
      or new.publication_state is distinct from old.publication_state
    then
      raise exception 'protected comment fields cannot be changed by users';
    end if;
  end if;
  return new;
end;
$$;

create trigger protect_media_fields
before update on public.media_items
for each row execute function public.protect_content_fields();

create trigger protect_post_fields
before update on public.community_posts
for each row execute function public.protect_content_fields();

create trigger protect_comment_fields
before update on public.comments
for each row execute function public.protect_content_fields();

insert into public.disciplines (slug, name, description) values
  ('polo', 'Polo', 'Two teams on horseback drive a ball through goals.'),
  ('eventing', 'Eventing', 'Dressage, cross-country and show jumping.'),
  ('show-jumping', 'Show jumping', 'Riders jump a course of fences.'),
  ('dressage', 'Dressage', 'Horse and rider perform scored movements.'),
  ('hunting', 'Hunting', 'Riders follow hounds across country.'),
  ('endurance', 'Endurance', 'Long-distance rides with horse health checks.'),
  ('other', 'More disciplines', 'Other equestrian sports.')
on conflict (slug) do update set name = excluded.name, description = excluded.description;

alter table public.profiles enable row level security;
alter table public.disciplines enable row level security;
alter table public.roles enable row level security;
alter table public.memberships enable row level security;
alter table public.media_items enable row level security;
alter table public.upload_intents enable row level security;
alter table public.community_posts enable row level security;
alter table public.comments enable row level security;
alter table public.reports enable row level security;
alter table public.follows enable row level security;
alter table public.saved_items enable row level security;
alter table public.audit_events enable row level security;

create policy "Published disciplines are public"
on public.disciplines for select to anon, authenticated using (true);

create policy "Public profiles are readable"
on public.profiles for select to anon, authenticated using (true);

create policy "Users update their own profile"
on public.profiles for update to authenticated
using (id = auth.uid())
with check (id = auth.uid());

create policy "Users read their role"
on public.roles for select to authenticated using (user_id = auth.uid());

create policy "Users read their memberships"
on public.memberships for select to authenticated using (user_id = auth.uid());

create policy "Published media is public"
on public.media_items for select to anon, authenticated
using (publication_state = 'published');

create policy "Owners read all their media"
on public.media_items for select to authenticated
using (owner_id = auth.uid());

create policy "Contributors create media"
on public.media_items for insert to authenticated
with check (owner_id = auth.uid() and public.has_role('contributor'));

create policy "Owners update their media"
on public.media_items for update to authenticated
using (owner_id = auth.uid())
with check (owner_id = auth.uid());

create policy "Owners read their upload intents"
on public.upload_intents for select to authenticated using (owner_id = auth.uid());

create policy "Contributors create upload intents"
on public.upload_intents for insert to authenticated
with check (owner_id = auth.uid() and public.has_role('contributor'));

create policy "Published posts are public"
on public.community_posts for select to anon, authenticated
using (publication_state = 'published');

create policy "Authors read their posts"
on public.community_posts for select to authenticated
using (author_id = auth.uid());

create policy "Contributors create posts"
on public.community_posts for insert to authenticated
with check (author_id = auth.uid() and public.has_role('contributor'));

create policy "Authors update own posts"
on public.community_posts for update to authenticated
using (author_id = auth.uid())
with check (author_id = auth.uid());

create policy "Published comments are public"
on public.comments for select to anon, authenticated
using (publication_state = 'published');

create policy "Authors read their comments"
on public.comments for select to authenticated
using (author_id = auth.uid());

create policy "Contributors create comments"
on public.comments for insert to authenticated
with check (author_id = auth.uid() and public.has_role('contributor'));

create policy "Users manage their reports"
on public.reports for select to authenticated using (reporter_id = auth.uid());

create policy "Users create reports"
on public.reports for insert to authenticated
with check (reporter_id = auth.uid());

create policy "Users manage their follows"
on public.follows for all to authenticated
using (follower_id = auth.uid())
with check (follower_id = auth.uid());

create policy "Users manage their saved items"
on public.saved_items for all to authenticated
using (user_id = auth.uid())
with check (user_id = auth.uid());

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('media-original', 'media-original', false, 52428800, array['image/jpeg','image/png','image/webp','video/mp4','video/webm']),
  ('media-approved', 'media-approved', false, 52428800, array['image/jpeg','image/png','image/webp','video/mp4','video/webm'])
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

create policy "Owners manage staging objects"
on storage.objects for all to authenticated
using (bucket_id = 'media-original' and (storage.foldername(name))[1] = auth.uid()::text)
with check (bucket_id = 'media-original' and (storage.foldername(name))[1] = auth.uid()::text);

create policy "Owners read approved objects"
on storage.objects for select to authenticated
using (bucket_id = 'media-approved' and (storage.foldername(name))[1] = auth.uid()::text);
