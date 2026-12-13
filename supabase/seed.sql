-- SPEC 08 — seed: guarderías de ejemplo.
-- Primer registro con UUID fijo conocido (referencia estable para specs futuros).
insert into public.daycares (id, name)
values
  ('00000000-0000-0000-0000-000000000001', 'Guardería Sala Soles'),
  ('00000000-0000-0000-0000-000000000002', 'Guardería Estrellitas'),
  ('00000000-0000-0000-0000-000000000003', 'Jardín Rayito de Sol'),
  ('00000000-0000-0000-0000-000000000004', 'Guardería Pequeños Gigantes'),
  ('00000000-0000-0000-0000-000000000005', 'Guardería Mundo Feliz')
on conflict (id) do nothing;
