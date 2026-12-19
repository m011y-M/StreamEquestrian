-- Adds racing and western disciplines. Idempotent.
insert into public.disciplines (slug, name, description) values
  ('racing', 'Racing', 'Thoroughbreds run flat races over set distances.'),
  ('western', 'Western', 'Disciplines rooted in ranch work, such as reining.')
on conflict (slug) do update set name = excluded.name, description = excluded.description;
