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

-- SPEC 09 — usuario staff de prueba.
-- auth.users con email/uuid fijos; el trigger on_auth_user_created crea el perfil en users.
insert into auth.users (
  instance_id, id, aud, role, email,
  encrypted_password, email_confirmed_at, created_at, updated_at,
  raw_app_meta_data, raw_user_meta_data
)
values (
  '00000000-0000-0000-0000-000000000000',
  '00000000-0000-0000-0000-000000000010',
  'authenticated', 'authenticated', 'emadrid110@hotmail.com',
  crypt('daycare123456', gen_salt('bf')), now(), now(), now(),
  '{"provider":"email","providers":["email"]}',
  '{"role":"staff","full_name":"Eduardo Madrid","daycare_id":"00000000-0000-0000-0000-000000000001"}'
)
on conflict (id) do nothing;
