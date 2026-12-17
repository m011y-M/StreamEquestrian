begin;

select plan(9);

insert into auth.users (id, email, raw_user_meta_data)
values
  ('11111111-1111-1111-1111-111111111111', 'owner@example.com', '{"display_name":"Owner"}'),
  ('22222222-2222-2222-2222-222222222222', 'other@example.com', '{"display_name":"Other"}');

insert into public.live_events (owner_id, title, state, scheduled_at)
values (
  '11111111-1111-1111-1111-111111111111',
  'Test Live Event',
  'scheduled',
  now() + interval '1 day'
);

reset role;
set local role anon;

select is(
  (select count(*) from public.live_events where title = 'Test Live Event'),
  1::bigint,
  'scheduled live event is publicly readable'
);

set local role authenticated;

set local role authenticated;
set local "request.jwt.claim.sub" = '11111111-1111-1111-1111-111111111111';

select is(
  (select count(*) from public.roles where user_id = auth.uid()),
  1::bigint,
  'authenticated user starts with exactly one role'
);

select is(
  public.has_role('member'),
  true,
  'member role includes ordinary members'
);

select is(
  public.has_role('administrator'),
  false,
  'ordinary member is not an administrator'
);

insert into public.follows (follower_id, discipline_id)
select auth.uid(), id from public.disciplines where slug = 'polo';

select is(
  (select count(*) from public.follows where follower_id = auth.uid()),
  1::bigint,
  'owner can create a follow'
);

reset role;
set local role authenticated;
set local "request.jwt.claim.sub" = '22222222-2222-2222-2222-222222222222';

select is(
  (select count(*) from public.follows where follower_id = '11111111-1111-1111-1111-111111111111'),
  0::bigint,
  'non-owner cannot read another user follow'
);

select is(
  (select count(*) from public.roles where user_id = '11111111-1111-1111-1111-111111111111'),
  0::bigint,
  'non-owner cannot read another user role'
);

select throws_ok(
  $$insert into public.roles (user_id, role) values (auth.uid(), 'administrator')$$,
  '42501',
  null,
  'user cannot self-assign an administrator role'
);

select is(
  (select count(*) from public.disciplines where slug = 'polo'),
  1::bigint,
  'discipline vocabulary is public'
);

select * from finish();
rollback;
