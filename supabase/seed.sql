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

-- SPEC 10 — salas de la guardería de prueba (…0001). UUIDs fijos …0011–…0015.
insert into public.rooms (id, daycare_id, name)
values
  ('00000000-0000-0000-0000-000000000011', '00000000-0000-0000-0000-000000000001', 'Soles'),
  ('00000000-0000-0000-0000-000000000012', '00000000-0000-0000-0000-000000000001', 'Estrellas'),
  ('00000000-0000-0000-0000-000000000013', '00000000-0000-0000-0000-000000000001', 'Lunas'),
  ('00000000-0000-0000-0000-000000000014', '00000000-0000-0000-0000-000000000001', 'Arcoíris'),
  ('00000000-0000-0000-0000-000000000015', '00000000-0000-0000-0000-000000000001', 'Nubes')
on conflict (id) do nothing;
-- auth.users con email/uuid fijos; el trigger on_auth_user_created crea el perfil en users.
-- OJO: la fila en auth.identities es obligatoria — sin ella GoTrue falla con
-- "Database error querying schema" al loguearse (500).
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

-- Identidad email del usuario (GoTrue la requiere para resolver el login).
insert into auth.identities (provider_id, user_id, provider, id, identity_data, last_updated_at, created_at, updated_at)
values (
  'email',
  '00000000-0000-0000-0000-000000000010',
  'email',
  '00000000-0000-0000-0000-000000000010',
  jsonb_build_object(
    'sub', '00000000-0000-0000-0000-000000000010',
    'email', 'emadrid110@hotmail.com',
    'email_verified', true
  ),
  now(), now(), now()
)
on conflict do nothing;
