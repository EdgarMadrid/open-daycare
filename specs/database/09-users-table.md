# SPEC 09 — Tabla `users` con enums, trigger de perfil y usuario staff de prueba

> **Estado:** appreved
> **Depende de:** SPEC 08 (patrón de migraciones + tabla `daycares` con seed)
> **Fecha:** 2026-12-15
> **Objetivo:** Crear en Supabase los enums `user_role` y `user_status`, la tabla `users` vinculada a `auth.users` (con RLS y política de fila propia), el trigger `AFTER INSERT` en `auth.users` que genera el perfil, y un usuario staff de prueba (`emadrid110@hotmail.com` / `daycare123456`) via seed SQL idempotente.

## Alcance

**Incluye:**

- Migración `supabase/migrations/0002_create_users.sql` que crea:
  - Enums `user_role` (`staff`, `parent`, `admin`) y `user_status` (`pending`, `active`) según el schema de referencia.
  - Tabla `users` con `id uuid PK FK → auth.users(id) on delete cascade`, `daycare_id uuid nullable FK → daycares`, `role user_role not null`, `status user_status not null default 'active'`, `full_name text not null`, `avatar_url text nullable`, `notify_on_post boolean not null default true`, `daily_summary_enabled boolean not null default true`, `created_at` / `updated_at timestamptz not null default now()`.
  - Trigger `handle_new_user` (`AFTER INSERT ON auth.users`, `SECURITY DEFINER`): lee `daycare_id`, `role` y `full_name` de `raw_user_meta_data` y crea la fila en `users` con el mismo `id`.
  - RLS habilitada con políticas de fila propia: `select` y `update` de la fila donde `id = auth.uid()`.
- Seed idempotente en `supabase/seed.sql`: usuario staff de prueba insertado en `auth.users` con `crypt('daycare123456', gen_salt('bf'))`, email `emadrid110@hotmail.com`, mismo UUID en `users` con `role 'staff'`, `status 'active'`, `full_name` "Eduardo Madrid" y `daycare_id` `…0001` (Guardería Sala Soles).
- Aplicación de la migración y del seed al proyecto remoto vía MCP de Supabase (patrón de SPEC 08: sin Docker, verificación solo lectura contra el remoto).
- Actualización breve de `supabase/README.md`: formato de `raw_user_meta_data` que deben enviar los signups.

**Fuera del alcance (para specs futuros):**

- Resto de enums (`relationship_type`, `invitation_status`, `post_type`, `child_status`) — llegan con sus tablas.
- Tablas `rooms`, `children`, `parent_children`, `invitations`, etc.
- Políticas RLS granulares por rol (staff vs parent) — requieren `rooms`/`children`.
- Signup real desde la app (`auth/activate-account`) y cliente `@supabase/supabase-js`.
- Storage / subida de avatares.

## Modelo de datos

```sql
-- supabase/migrations/0002_create_users.sql
create type public.user_role as enum ('staff', 'parent', 'admin');
create type public.user_status as enum ('pending', 'active');

create table public.users (
  id uuid primary key references auth.users (id) on delete cascade,
  daycare_id uuid references public.daycares (id),
  role public.user_role not null,
  status public.user_status not null default 'active',
  full_name text not null,
  avatar_url text,
  notify_on_post boolean not null default true,
  daily_summary_enabled boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
```

Trigger de perfil (función `SECURITY DEFINER` para poder escribir en `public.users` desde el flujo de auth):

```sql
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.users (id, daycare_id, role, full_name)
  values (
    new.id,
    (new.raw_user_meta_data ->> 'daycare_id')::uuid,
    coalesce((new.raw_user_meta_data ->> 'role')::public.user_role, 'parent'),
    coalesce(new.raw_user_meta_data ->> 'full_name', split_part(new.email, '@', 1))
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
```

RLS (fila propia; lo granular se pospone):

```sql
alter table public.users enable row level security;

create policy "users_select_own"
  on public.users for select to authenticated
  using (id = auth.uid());

create policy "users_update_own"
  on public.users for update to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());
```

Seed del usuario staff (en `supabase/seed.sql`, idempotente):

```sql
-- auth.users con email/uuid fijos; el trigger crea el perfil en users.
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
```

Convenciones del schema de referencia: `daycare_id` nullable (un padre llega por invitación sin guardería); todo lo persistido en inglés; el trigger completa `full_name` con la parte local del email si no viene en metadata.

## Plan de implementación

1. Crear `supabase/migrations/0002_create_users.sql` con los enums `user_role` y `user_status` y la tabla `users`. Verificar contra el schema de referencia (`references.docs`): columnas, tipos y nullability exactos.
2. Agregar al mismo archivo la función `handle_new_user()` y el trigger `on_auth_user_created`. Verificar: el SQL es válido (revisión con MCP antes de aplicar).
3. Agregar al mismo archivo RLS + políticas `users_select_own` / `users_update_own`.
4. Agregar el INSERT idempotente del usuario staff a `supabase/seed.sql` (email `emadrid110@hotmail.com`, password `daycare123456` con `crypt()`, uuid fijo `…0010`, `daycare_id` `…0001`). Verificar: `on conflict do nothing` en `id`.
5. Aplicar al proyecto remoto vía MCP de Supabase: `apply_migration` (versión `0002_create_users` o timestamp) y re-ejecutar el seed. Verificar: sin errores, `users` existe con RLS activa.
6. Actualizar `supabase/README.md` con: payload de `raw_user_meta_data` requerido en el signup, credenciales del staff de prueba, y cómo crear la siguiente migración. La app sigue con mocks (sin cambios de UI).

## Criterios de aceptación

> **Verificación (2026-12-15):** migración `0002_create_users` aplicada al remoto vía MCP `apply_migration` (version `20261215100000`); seed re-ejecutado vía `execute_sql`. Todo verificado solo-lectura contra el remoto (patrón de SPEC 08).

- [x] Existe `supabase/migrations/0002_create_users.sql` que crea `user_role` (`staff`/`parent`/`admin`) y `user_status` (`pending`/`active`) con esos valores exactos.
- [x] `users` existe en el remoto con todas las columnas del schema de referencia: `id`, `daycare_id` (nullable), `role`, `status` (default `active`), `full_name`, `avatar_url`, `notify_on_post` (default `true`), `daily_summary_enabled` (default `true`), `created_at`, `updated_at`.
- [x] `users.id` es FK a `auth.users(id)` con `on delete cascade`, y `daycare_id` es FK nullable a `daycares(id)`.
- [x] El trigger `on_auth_user_created` (`after insert on auth.users`, `security definer`) existe en el remoto; insertar un usuario de prueba en `auth.users` crea automáticamente su fila en `users` con el mismo `id`, `role` y `full_name` tomados de `raw_user_meta_data`.
- [x] RLS está habilitada en `users` y existen las políticas `users_select_own` y `users_update_own` (`id = auth.uid()`, solo `authenticated`).
- [x] El usuario staff de prueba existe en el remoto: login con `emadrid110@hotmail.com` / `daycare123456` (verificado con MCP por hash en `auth.users`), y su fila en `users` tiene `role = 'staff'`, `status = 'active'`, `full_name = 'Eduardo Madrid'` y `daycare_id = …0001` (Guardería Sala Soles).
- [x] Re-ejecutar el seed no duplica el usuario ni su perfil (idempotente, uuid fijo `…0010`; remoto: 1 fila en `users` tras re-ejecución).
- [x] La migración y el seed están aplicados al proyecto remoto vía MCP de Supabase sin errores, siguiendo el patrón de SPEC 08.
- [x] `supabase/README.md` documenta el payload de `raw_user_meta_data` y las credenciales del staff de prueba.
- [x] La app no cambia: feed y `/kids` siguen renderizando desde `data/mocks`; `pnpm lint` y `npx tsc --noEmit` sin errores.

> **Estado:** Implemented

## Decisiones

- **Sí:** solo los enums que usa `users` (`user_role`, `user_status`). Sigue la decisión de SPEC 08: los enums llegan con la tabla que los usa; crear los 6 ahora solo agrega superficie sin uso.
- **Sí:** seed del staff en `auth.users` vía SQL con `crypt()` (opción elegida por el usuario). Reproducible en cualquier reset y versionado en el repo, a diferencia del SQL anónimo del editor.
- **Sí:** incluir el trigger `handle_new_user` en este spec (decisión del usuario). Es lo que pide el schema de referencia y lo que hará funcionar los signups reales de la app después.
- **Sí:** RLS de fila propia (`id = auth.uid()`) y lo granular por rol pospuesto. Sin `rooms`/`children` no hay contra-qué filtrar por guardería.
- **Sí:** `daycare_id` nullable. Fiel al flujo de invitaciones: un padre puede existir antes de pertenecer a una guardería.
- **No:** columna `email` en `users`. El schema lo prohíbe explícitamente: Supabase Auth ya lo gestiona en `auth.users`.
- **No:** admin en el seed. Solo se necesita staff para probar; crear más usuarios es trivial una vez que el patrón existe.
- **No:** consumo desde la app. Sigue con mocks; el cliente `@supabase/supabase-js` es otro spec.

## Riesgos

| Riesgo                                                                                | Mitigación                                                                                                                            |
| ------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| El trigger `SECURITY DEFINER` sobre `auth.users` puede chocar con cambios de Supabase | Función con `search_path = ''` (recomendación de Supabase) y naming propio (`handle_new_user`); se documenta en `supabase/README.md`. |
| Seed de `auth.users` depende de columnas internas (`instance_id`, `aud`)              | Valores fijos estándar de Supabase en el INSERT; si falla, el error del MCP lo mostrará antes de commitear.                           |
| `email_confirmed_at` en el seed hace que el staff no pase por el flujo de activación  | Intencional: es el usuario de prueba para login directo; los usuarios reales sí pasarán por activación.                               |
| La política temporal de lectura en `daycares` (SPEC 08) sigue vigente                 | Suficiente mientras la app usa mocks; se reemplaza cuando exista RLS granular (otro spec).                                            |

## Qué **no** está en este spec

- Los otros 4 enums del schema (`relationship_type`, `invitation_status`, `post_type`, `child_status`).
- `rooms`, `children`, `parent_children`, `invitations` y el resto de las tablas.
- RLS granular por rol (staff vs parent).
- Signup/activación real desde la app y cliente `@supabase/supabase-js`.
- Storage y avatares.

Cada uno, si aterriza, va en su propio spec.
