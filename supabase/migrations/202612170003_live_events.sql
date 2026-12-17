create type public.live_event_state as enum (
  'scheduled',
  'ready',
  'live',
  'ended',
  'failed'
);

create table public.live_events (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  discipline_id uuid references public.disciplines(id),
  title text not null check (char_length(title) between 3 and 160),
  state public.live_event_state not null default 'scheduled',
  scheduled_at timestamptz not null,
  provider_name text,
  provider_event_id text,
  viewer_token_expires_at timestamptz,
  ingest_key_encrypted text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(provider_name, provider_event_id)
);

create table public.live_webhook_events (
  id uuid primary key default gen_random_uuid(),
  provider_name text not null,
  provider_event_id text not null,
  event_type text not null,
  payload jsonb not null,
  received_at timestamptz not null default now(),
  processed_at timestamptz,
  unique(provider_name, provider_event_id)
);

alter table public.live_events enable row level security;
alter table public.live_webhook_events enable row level security;

create policy "Public live event schedule"
on public.live_events for select to anon, authenticated
using (state in ('scheduled', 'ready', 'live', 'ended'));

create policy "Owners read their live events"
on public.live_events for select to authenticated
using (owner_id = auth.uid());

create policy "Administrators manage live events"
on public.live_events for all to authenticated
using (public.has_role('administrator'))
with check (public.has_role('administrator'));

