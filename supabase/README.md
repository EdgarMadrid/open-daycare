# Supabase

This directory holds the local configuration for your Supabase project, along with the migrations, functions, and seed data you add over time. Commit it to version control, but leave out local CLI state such as `.temp/` and any file with secrets, like `functions/.env`.

Run `supabase --help` to see what the CLI can do, or read the [local development guide](https://supabase.com/docs/guides/local-development).

[Supabase](https://supabase.com) is an open source Postgres development platform.

## Patrón de migraciones (OpenDayCare)

Todo cambio de schema va por migración versionada — **nunca** editar el schema desde el dashboard.

- **Migraciones:** `supabase/migrations/` con SQL numerado (`0001_create_daycares.sql`). La próxima: `supabase migration new <nombre>` (genera un archivo con timestamp) o crear manualmente con el siguiente número creciente. `supabase db push` las aplica en orden lexicográfico.
- **Seed:** `supabase/seed.sql`, idempotente (`ON CONFLICT DO NOTHING`). Se aplica con `supabase db reset` (local) o `supabase db push --include-seed`.
- **Aplicar al proyecto remoto:** `pnpm db:push` (requiere `supabase link` + credenciales vía `.env`, siguiendo `.env.template`). Alternativa usada en SPEC 08: `apply_migration` del MCP de Supabase, que registra la migración en el historial del proyecto.

### Estado SPEC 08

- `0001_create_daycares` aplicada al proyecto remoto vía MCP (version `20261213172051`): tabla `public.daycares` + RLS + política `daycares_read_authenticated`.
- Seed de 5 guarderías aplicado al remoto y verificado (idempotente).
- **Decisión:** no se usa base de datos local (sin Docker/WSL). Todo se aplica y verifica contra el proyecto remoto: migraciones con `apply_migration` del MCP de Supabase o `pnpm db:push` con `supabase link` + credenciales. Los scripts `db:push`/`db:reset` quedan en `package.json` para cuando exista entorno con Docker.

### Estado SPEC 09

- `0002_create_users` aplicada al remoto vía MCP (version `20261215100000`): enums `user_role`/`user_status`, tabla `public.users` (+ RLS, políticas `users_select_own`/`users_update_own`) y trigger `on_auth_user_created` (`handle_new_user`, `security definer`, `search_path = ''`).
- Seed del staff de prueba aplicado y verificado (idempotente, uuid fijo `…0010`).

#### Signup: payload de `raw_user_meta_data`

Los signups deben enviar esta metadata (el trigger completa `full_name` con la parte local del email si falta, y `role` default `parent`):

```json
{
  "full_name": "Nombre Apellido",
  "role": "staff" | "parent" | "admin",
  "daycare_id": "uuid de la guardería (opcional; los padres pueden llegar sin ella)"
}
```

#### Usuario staff de prueba

- Email: `emadrid110@hotmail.com` · Password: `daycare123456`
- En `supabase/seed.sql` (insert en `auth.users` con `crypt()`); el trigger crea su perfil en `public.users` con `role 'staff'`, `status 'active'`, `full_name "Eduardo Madrid"`, `daycare_id …0001` (Guardería Sala Soles).

### Estado SPEC 10

- `0003_create_rooms_children` aplicada al remoto vía MCP: enum `child_status` (`active`/`archived`), tablas `public.rooms` y `public.children` según el schema de referencia, RLS activa con políticas `*_select_authenticated` / `*_insert_authenticated` para `authenticated` (RLS simple sin granularidad por rol — spec futuro).
- Seed de 5 salas aplicado y verificado (idempotente, UUIDs fijos `…0011`–`…0015`, guardería `…0001`): Soles, Estrellas, Lunas, Arcoíris, Nubes.
- La app consume datos reales: `/kids` lee `children` (join a `rooms`) desde `app/kids/page.tsx`; el modal "Agregar niño" inserta vía `POST /api/kids` (`app/api/kids/route.ts`, usa `utils/supabase/server.ts`).
- Convención de datos: `allergy_tags` en inglés (`peanut`, `lactose`, …); el input del modal "Maní, Lactosa" se traduce en el handler. `birth_date` se persiste como `yyyy-mm-dd` (el modal valida `dd/mm/aaaa`).
