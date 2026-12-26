# Supabase

This directory holds the local configuration for your Supabase project, along with the migrations, functions, and seed data you add over time. Commit it to version control, but leave out local CLI state such as `.temp/` and any file with secrets, like `functions/.env`.

Run `supabase --help` to see what the CLI can do, or read the [local development guide](https://supabase.com/docs/guides/local-development).

## Credenciales de prueba (SOLO desarrollo)

> ⚠️ No usar en producción. Solo para pruebas locales / E2E con Playwright.

| Rol | Email | Contraseña |
| --- | --- | --- |
| Staff | `emadridpol@gmail.com` | `Daycare#2027` |
| Parent | `emadrid110@hotmail.com` | `Daycare#2027` |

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

### Estado SPEC 11

- `0004_create_invitations_parent_children` aplicada al remoto vía MCP (junto con `0004b_invitations_update_policy_expire_function`): enums `relationship_type` (`father`/`mother`/`guardian`) e `invitation_status` (`pending`/`accepted`/`expired`/`cancelled`), tablas `public.invitations` (UNIQUE en `code`) y `public.parent_children` (UNIQUE `parent_id, child_id`), RLS con políticas `*_select_authenticated` / `*_insert_authenticated` en ambas + `invitations_update_authenticated` (el flujo de activación cierra la invitación).
- Función `expire_stale_invitations()` (`security definer`): marca `expired` toda invitación `pending` con `expires_at < now()`. Expiración perezosa — se llama desde `POST /api/auth/activate` (hora del Postgres, sin cron).
- La app consume datos reales: el modal "Vincular padre" envía vía `POST /api/invitations` (`app/api/invitations/route.ts`) — genera el código server-side, inserta la invitación con `expires_at = +7 días` y envía el correo con Resend. La activación va por `POST /api/auth/activate` (`app/api/auth/activate/route.ts`): valida código+email+password, hace `signUp` con `role: 'parent'`, inserta el vínculo en `parent_children` y marca la invitación `accepted`.
- El lookup anónimo de invitaciones usa `utils/supabase/admin.ts` (service role key, server-only): la RLS de `invitations` bloquea el `select` sin sesión, y la activación se llama antes de crear la cuenta.

#### Variables de entorno (SPEC 11)

En `.env` (placeholders en `.env.template`):

- `RESEND_API_KEY` — API key de Resend (solo envío; se genera en resend.com/api-keys).
- `NEXT_PUBLIC_APP_URL` — base URL de los links del correo (hoy `http://localhost:3000`; el dominio real en producción).
- `SUPABASE_SERVICE_ROLE_KEY` — service role secret del proyecto (dashboard → Project Settings → Data API). Solo server-side, nunca en el cliente.

#### Correo de invitación (Resend)

- Remitente: `Open DayCare <onboarding@resend.dev>` (constante `RESEND_FROM` en `app/api/invitations/route.ts`). El dominio de prueba solo envía al email dueño de la cuenta de Resend; para otros destinatarios hay que verificar un dominio propio en resend.com/domains y cambiar `from`.
- Template: `utils/email/invitation-template.ts` (HTML + CSS inline, tablas para compatibilidad con clientes de correo). Incluye saludo, nombre del niño, parentesco, caja del código, vencimiento y link `{NEXT_PUBLIC_APP_URL}/auth/activate-account?code={code}` (el código viaja en la query para pre-cargar el formulario; la validación real es código + email + password en el server).
- Flujo: modal "Vincular padre" → `POST /api/invitations` → fila en `invitations` + correo. Si el envío falla, la invitación se elimina (con el client admin; la RLS no tiene política DELETE para el client de sesión) y el handler devuelve error.
- Config de auth: **Confirm email desactivado** (Authentication → Providers → Email) para que `signUp` devuelva sesión y el flujo de activación complete el vínculo en un solo paso.

### Estado SPEC 12 (feed real)

- `0008_post_rooms` aplicada al remoto vía MCP: tabla `public.post_rooms` (PK compuesta `post_id, room_id`, FKs a `posts`/`rooms`) para publicaciones multi-sala; RLS con `*_select_authenticated` / `*_insert_authenticated`.
- `0007_create_posts_feed` aplicada al remoto vía MCP: enum `post_type` (`meal`, `nap`, `activity`, `achievement`, `mood`, `announcement`, `photo` — `mood` es un desvío registrado del schema de referencia) y tablas `public.posts`, `post_children` (PK compuesta `post_id, child_id`), `post_photos` (`position` para el orden), `reactions` (UNIQUE `post_id, user_id`) y `comments`. RLS activa en las 5 tablas: políticas `*_select_authenticated` / `*_insert_authenticated` para `authenticated` + `reactions_delete_own` (`user_id = auth.uid()`, necesaria para el toggle del ❤️). Índices: `posts(published_at desc)`, `post_children(child_id)`, `post_photos(post_id, position)`, etc.
- Bucket público de Storage `post-photos` (creado vía SQL insert en `storage.buckets`). El server sube con el cliente admin (`utils/supabase/admin.ts`) a `posts/{post_id}/{position}.{ext}`; la URL pública queda en `post_photos.url`. No depende de políticas de Storage del usuario.
- Seed (idempotente, en `seed.sql`): post `announcement` de la sala Soles (`…101`) y post `meal` etiquetando a los niños existentes por `full_name` (`…102`). El post con foto de ejemplo se creó una vez vía la app (POST /api/posts) y quedó en la BD con 2 fotos en Storage; si la BD se re-seedea, recrearlo con el modal "Nueva publicación" o vía dashboard (subir imagen al bucket + insertar filas `posts`/`post_photos`).
- APIs (`app/api/posts/route.ts` + helper compartido `posts-server.ts`):
  - `GET /api/posts?limit=20&offset=0` — ordena por `published_at` desc, devuelve `{ posts, hasMore }` con embeds (`post_children(children)`, `post_rooms(rooms)` por FKs explícitas, `post_photos` por `position`, `comments(users(full_name))` asc, `reactions(count)`, `my_reaction`). **Filtrado por rol a nivel handler** (RLS queda simple — gap documentado): staff/admin ven todos los posts de su guardería (por `author_id` de los users de la guardería); parents solo los posts etiquetados con sus hijos (`post_children!inner`, no-announcement) + los `announcement` de las salas de sus hijos (`posts.room_id` o `post_rooms`) + los posts "todas las salas" del staff de su guardería (queries fusionadas). **Param `childId` (SPEC 15):** con `?childId=<uuid>` siendo parent dueño del niño (validado contra `parent_children`), los etiquetados se filtran a ese niño y los announcements a su sala; los posts generales de la guardería se mantienen. Si el niño no es del parent o el usuario es staff, el param se ignora (sin 400, degradación suave).
  - `POST /api/posts` (FormData, staff only) — valida `body`, `type` (enum), `childIds` XOR `roomIds` (1+ salas; 1 sala → `posts.room_id`, varias → `post_rooms`) XOR `allRooms=1` (post para todas las salas: `room_id` null y sin `post_children`/`post_rooms`; visible para todos los parents de la guardería), fotos (0–4, jpg/png/webp, ≤5MB); inserta post → `post_children` → `post_rooms` → sube fotos con cliente admin → inserta `post_photos`. Si algo falla después del insert, borra post y archivos subidos (cleanup todo-o-nada con cliente admin). Devuelve el post serializado (mismo view model que GET).
- API detalle (`app/api/posts/[id]/route.ts`, SPEC 17):
  - `GET /api/posts/[id]?commentLimit=20&commentOffset=0` — detalle del post con la misma visibilidad por rol que el feed (`fetchPostById` en `posts-server.ts`: parent ve 404 si el post no le corresponde). Comentarios paginados (asc, más antiguos primero; `commentLimit` clamp 1–50) vía `comments` + count exact; incluye `reactionUsers` (full_name de hasta 3 usuarios que reaccionaron, embed `reaction_users:reactions(...)`) y `commentTotal`. Devuelve `{ post, commentLimit, commentOffset }`. Convive con el `PATCH` de edición (staff only) del mismo route.
- View model compartido: `data/posts.ts` (`PostViewModel`, `mapPostRow`, `formatRelativeTime` es-AR, colores de avatar derivados del nombre). El feed (`app/page.tsx` server + `components/feed/FeedList.tsx`) ya no consume `MOCK_POSTS`.
- Interacciones desde la app: reacción ❤️ toggle optimista (insert/delete en `reactions` con browser client), comentarios inline con insert optimista y rollback, grid de fotos 1/2/3/4 con viewer fullscreen (teclado ←/→, Escape, click fuera), paginación "Cargar más" y modal "Nueva publicación" con pills reales de `children`/`rooms` y file picker con previews (máx 4).
- Usuario parent de prueba: `emadrid110@hotmail.com` (password `Daycare#2027`; vinculada a un hijo por SPEC 11). Staff: `emadridpol@gmail.com` / `Daycare#2027` (uuid `…0011`).

### Estado SPEC 14 (avisos / actividad)

- `0009_create_activity_events` aplicada al remoto vía MCP: tabla `public.activity_events` (log inmutable de eventos por guardería), índice `(daycare_id, created_at desc)` para la paginación y unique parcial `(type, payload->>'source_id')` que hace idempotente el backfill (triggers y backfill comparten `source_id`).
- **RLS:** solo `activity_select_same_daycare` (SELECT para `authenticated`, filtrado por `daycare_id` del usuario en `public.users`). **Sin políticas de insert/update/delete para usuarios**: la tabla es read-only; solo escriben las funciones `security definer`.
- **4 triggers** (`security definer`, `search_path = ''`, helper común `insert_activity_event` con `on conflict do nothing`):
  - `on_comment_insert_activity` (AFTER INSERT `comments`) → evento `comment` (payload: `source_id`, `post_id`, `post_author_name`).
  - `on_reaction_insert_activity` (AFTER INSERT `reactions`) → evento `reaction` (mismo payload).
  - `on_post_insert_activity` (AFTER INSERT `posts`) → evento `post` (payload: `source_id`, `post_type`).
  - `on_invitation_accepted_activity` (AFTER UPDATE `invitations`) → evento `activation` solo en la transición a `accepted` (`old.status is distinct from 'accepted'`); payload: `source_id`, `child_id`, `child_name`. El actor es el padre (lookup por email en `auth.users`; fallback al nombre de la invitación).
- **Backfill** en la misma migración: eventos históricos desde `comments`/`reactions`/`posts`/invitaciones `accepted` existentes, idempotente por `not exists` contra el `source_id` (segunda corrida = no-op).
- App: `data/activity.ts` (view model `ActivityEventVM` + `fetchActivity`, single query paginada), `app/api/activity/route.ts` (`GET /api/activity?limit=20&offset=0` → `{ events, hasMore }`, staff only con `isStaffRole` — 403 para parents, además de la RLS) y `/avisos` (`app/avisos/page.tsx` + `components/activity/ActivityList.tsx`, solo staff: sin sesión → login, parent → `/family`). Items sin links (navegación diferida a spec futuro).

### Estado SPEC 13 (resumen del día)

- `0010_daily_summaries` aplicada al remoto vía MCP: `posts.duration_minutes int` con constraint `posts_duration_check` (`is null or (type='nap' and between 0 and 1440)`) y tabla `public.daily_summaries` (`child_id`, `summary_date date`, `mood`, `highlights jsonb` como `[{title, note, time "HH:MM", post_id?}]`, `created_by`, UNIQUE `(child_id, summary_date)` para upsert por niño/día + índice `(child_id, summary_date)`). Trigger `daily_summaries_updated_at` (`set_updated_at`) mantiene `updated_at`.
- **RLS granular** (a diferencia de `posts`): SELECT para `authenticated` filtrado por guardería vía `children → rooms` + `private.current_daycare_id()` (helper de 0005) y `private.is_staff()` (nuevo helper `security definer`, `search_path=''`): parents solo filas de hijos en `parent_children`; INSERT/UPDATE/DELETE solo staff/admin de la guardería. La policy SELECT se corrigió en `0011_fix_daily_summaries_select_policy.sql`: la primera versión tenía una tautología (`pc.child_id = child_id` resolvía al scope interno) que dejaba a un parent leer resúmenes de niños ajenos de su guardería — test conductual post-fix: niño ajeno 0 filas, hijo propio 1.
- "Hoy" es calendario AR (offset fijo −03): helper `dayRangeAR()` en `data/summary.ts` (devuelve fecha `YYYY-MM-DD` + intervalo UTC) y `arTimeOf()`.
- App:
  - `data/summary.ts` — `fetchSummaryForChild(childId)` (1 query: posts etiquetados hoy; stats = comidas (`meal`), siesta (suma `duration_minutes` de `nap`), momentos (`activity`+`achievement`+`photo`); + fila `daily_summaries` de hoy + `todaysPosts` máx 50 para el picker) y `upsertDailySummary`.
  - `app/summary/layout.tsx` + `app/summary/page.tsx` — vista de familia `/summary` (sin sesión → login; staff → `/kids`): pills de hijos (`parent_children` vía `fetchFamilyKids`), header "El día de X" + fecha larga es-AR, 3 cards al mockup, Ánimo ("Sin registro todavía" fallback) y LO MÁS LINDO con link a `/posts/[id]` si el item tiene `post_id`. El proxy (`utils/supabase/proxy.ts`) trata `/summary` como área de familia.
  - `app/api/summaries/route.ts` — `GET ?childId=` (staff only) devuelve el resumen de hoy + posts de hoy (precarga del modal); `POST` (staff only, `isStaffRole` + RLS) hace upsert: valida `childId`, `mood` ≤140, highlights ≤20 con título requerido, `time` HH:MM (default `12:00`).
  - `components/kids/DailySummaryModal.tsx` — modal de staff en `/kids/[id]` (botón "Resumen del día" de `KidActionsPanel`): ánimo + editor de highlights (título, nota, hora editable default "ahora", picker de posts de hoy del niño), precarga si hay fila, guardar → upsert + `router.refresh()`.
  - Duración de siesta: `NewPostModal` muestra horas/minutos solo con tipo Siesta; `POST /api/posts` acepta `durationMinutes` (int 0–1440, solo `nap`); `PostCard` muestra "Durmió Xh Y" (`formatNapDuration` en `data/posts.ts`); `POST_SELECT` incluye la columna.
- Sidebar familia (`components/layout/Sidebar.tsx`): ítem "Resumen del día" → `/summary` (activo con `startsWith`).
- Los posts anteriores a la migración no tienen duración: la card de siesta solo cuenta lo publicado desde entonces (riesgo aceptado, spec §Riesgos).
