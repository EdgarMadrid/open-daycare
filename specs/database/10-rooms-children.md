# SPEC 10 — Tablas `rooms` y `children` con seed de salas e integración real del modal "Agregar niño"

> **Estado:** approved
> **Depende de:** SPEC 08 (patrón de migraciones + tabla `daycares` con seed), SPEC 09 (tabla `users`, enums, usuario staff de prueba), SPEC 05 (modal "Agregar niño" existente)
> **Fecha:** 2026-12-16
> **Objetivo:** Crear en Supabase el enum `child_status`, las tablas `rooms` y `children` (con RLS simple), sembrar 5 salas, y conectar el modal "Agregar niño" para que lea las salas desde la BD e inserte niños reales que aparecen en la lista de `/kids`.

## Alcance

**Incluye:**

- Migración `supabase/migrations/0003_create_rooms_children.sql` que crea:
  - Enum `child_status` (`active`, `archived`) según el schema de referencia.
  - Tabla `rooms` (`id uuid PK`, `daycare_id uuid FK → daycares not null`, `name text not null`, `created_at timestamptz not null default now()`).
  - Tabla `children` (`id uuid PK`, `room_id uuid FK → rooms not null`, `full_name text not null`, `birth_date date not null`, `enrolled_at date not null default current_date`, `medical_notes text nullable`, `allergy_tags text[] not null default '{}'`, `photo_consent boolean not null default true`, `status child_status not null default 'active'`, `created_at` / `updated_at timestamptz not null default now()`).
  - RLS habilitada en ambas con políticas simples (ver modelo de datos): `select` + `insert` para `authenticated`, sin granularidad por rol.
- Seed idempotente en `supabase/seed.sql`: 5 salas para la guardería de prueba (`…0001` Guardería Sala Soles) con nombres y UUIDs fijos: `Soles`, `Estrellas`, `Lunas`, `Arcoíris`, `Nubes`.
- Integración real en la app:
  - `/kids` carga los niños desde la tabla `children` (Server Component, helper `utils/supabase/server.ts`).
  - `AddKidModal` recibe las salas desde la tabla `rooms` (ya no usa `ROOMS` de `data/mock-kids.ts`).
  - "Guardar" inserta en `children` vía Route Handler (server-side, patrón de los helpers del proyecto) y el niño aparece en la lista.
- Etiqueta de sala en cada tarjeta de niño: `KidCard` muestra un `Badge` fijo con la sala (ej. "Soles"), con estilo neutro (fondo `#EADFD0`) distinto del badge de alergia.
- Filtro por sala con conteo: fila de chips encima de la lista en `KidsBrowser` (`Todas (12) · Soles (3) · Estrellas (4) · …`), calculados client-side desde la lista ya cargada; clic en chip filtra la lista y se combina con el buscador por nombre; las salas sin niños aparecen con `(0)`.
- Actualización breve de `supabase/README.md`: tablas nuevas, seed de salas y cómo se consume desde la app.

**Fuera del alcance (para specs futuros):**

- RLS granular por rol (staff vs parent) y por guardería — decisión explícita del usuario: simple ahora, roles después.
- Edición/archivado de niños (`status` queda en `active`; el borrado lógico es otro flujo).
- CRUD de salas desde la UI (las salas solo existen por seed).
- Tablas `parent_children`, `invitations`, `posts`, `post_children`, `daily_summaries` y sus enums.
- Vincular padres reales: `linkedParentsLabel` del mock sigue mostrando pendiente para niños creados desde el modal.
- Storage de fotos de niños.

## Modelo de datos

```sql
-- supabase/migrations/0003_create_rooms_children.sql
create type public.child_status as enum ('active', 'archived');

create table public.rooms (
  id uuid primary key default gen_random_uuid(),
  daycare_id uuid not null references public.daycares (id),
  name text not null,
  created_at timestamptz not null default now()
);

create table public.children (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.rooms (id),
  full_name text not null,
  birth_date date not null,
  enrolled_at date not null default current_date,
  medical_notes text,
  allergy_tags text[] not null default '{}',
  photo_consent boolean not null default true,
  status public.child_status not null default 'active',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
```

RLS simple (misma filosofía que SPEC 09: sin granularidad por rol; lectura/escritura para cualquier usuario autenticado de la demo):

```sql
alter table public.rooms enable row level security;
alter table public.children enable row level security;

create policy "rooms_select_authenticated"
  on public.rooms for select to authenticated using (true);
create policy "rooms_insert_authenticated"
  on public.rooms for insert to authenticated with check (true);

create policy "children_select_authenticated"
  on public.children for select to authenticated using (true);
create policy "children_insert_authenticated"
  on public.children for insert to authenticated with check (true);
```

Seed idempotente de salas (en `supabase/seed.sql`, UUIDs fijos `…0011`–`…0015`, `daycare_id` `…0001`):

```sql
insert into public.rooms (id, daycare_id, name) values
  ('00000000-0000-0000-0000-000000000011', '00000000-0000-0000-0000-000000000001', 'Soles'),
  ('00000000-0000-0000-0000-000000000012', '00000000-0000-0000-0000-000000000001', 'Estrellas'),
  ('00000000-0000-0000-0000-000000000013', '00000000-0000-0000-0000-000000000001', 'Lunas'),
  ('00000000-0000-0000-0000-000000000014', '00000000-0000-0000-0000-000000000001', 'Arcoíris'),
  ('00000000-0000-0000-0000-000000000015', '00000000-0000-0000-0000-000000000001', 'Nubes')
on conflict (id) do nothing;
```

Consumo desde la app (todo por los helpers del proyecto, sin clientes ad-hoc):

- `app/kids/page.tsx` pasa a async: consulta `children` con join a `rooms` (`room:rooms(name)`) ordenado por `created_at`, y mapea al tipo que `KidsBoard` ya renderiza (iniciales, color de avatar, edad calculada desde `birth_date`, etiqueta de alergia desde `allergy_tags`).
- `AddKidModal` recibe `rooms: string[]` por props (desde el server) en lugar de importar `ROOMS`.
- "Guardar" llama a un Route Handler `app/api/kids/route.ts` (`POST`, usa `utils/supabase/server.ts`) que valida e inserta en `children`; el cliente refresca la lista con la fila insertada (devuelta por el handler).

Convenciones: los datos persisten en inglés (etiquetas de alergia `peanut`, `lactose`…); la UI traduce a MANÍ, LACTOSA con el mapeo ya existente en los mocks. `birth_date` se envía como `yyyy-mm-dd` (el modal valida `dd/mm/aaaa` y se convierte antes de insertar).

## Plan de implementación

1. Crear `supabase/migrations/0003_create_rooms_children.sql` con el enum `child_status` y las tablas `rooms` y `children` exactas al schema de referencia. Verificar contra `references.docs`: columnas, tipos y nullability.
2. Agregar al mismo archivo RLS + políticas `*_select_authenticated` / `*_insert_authenticated` para ambas tablas.
3. Agregar el seed idempotente de las 5 salas a `supabase/seed.sql` (UUIDs fijos `…0011`–`…0015`). Verificar: `on conflict do nothing`.
4. Aplicar al proyecto remoto vía MCP de Supabase (`apply_migration` + re-ejecutar seed). Verificar: sin errores, `rooms` con 5 filas para la guardería `…0001`, `children` vacía y con RLS activa.
5. Crear Route Handler `app/api/kids/route.ts` con `POST` que inserta en `children` y devuelve la fila. Test manual: fetch con sesión de staff → fila creada.
6. Migrar `/kids` a datos reales: `app/kids/page.tsx` async lee `children` + `rooms` desde la BD y mapea al render existente de `KidsBoard` (sin cambiar `KidCard`). El modal recibe las salas por props.
   6b. Agregar en `KidCard` el `Badge` de sala y en `KidsBrowser` la fila de chips de filtro con conteo. Test manual: los chips muestran los conteos reales y combinan con la búsqueda.
7. Conectar `AddKidModal` → `POST /api/kids`: al guardar, el niño nuevo aparece en la lista con su sala del select. Test manual: crear un niño de prueba y verlo en `/kids`.
8. Actualizar `supabase/README.md` (tablas nuevas, seed de salas, flujo del modal) y correr `pnpm lint` + `npx tsc --noEmit`.

## Criterios de aceptación

> **Verificación (2026-12-16):** migración `0003_create_rooms_children` aplicada al remoto vía MCP `apply_migration`; seed re-ejecutado vía `execute_sql`. Flujo E2E real verificado con Playwright (login staff → modal → insert → lista → filtros), screenshots en `.playwright-mcp/`.

- [x] Existe `supabase/migrations/0003_create_rooms_children.sql` que crea el enum `child_status` (`active`/`archived`) y las tablas `rooms` y `children` con las columnas del schema de referencia.
- [x] `children.room_id` es FK a `rooms(id)` y `rooms.daycare_id` es FK a `daycares(id)`.
- [x] RLS está habilitada en `rooms` y `children`, y existen las políticas select/insert para `authenticated`.
- [x] El remoto tiene exactamente 5 salas para la guardería `…0001`: Soles, Estrellas, Lunas, Arcoíris, Nubes.
- [x] Re-ejecutar el seed no duplica salas (idempotente, UUIDs fijos).
- [x] El select "SALA" de `AddKidModal` muestra las 5 salas desde la tabla `rooms` (ya no desde `data/mock-kids.ts`).
- [x] Completar el modal con un niño válido y "Guardar" inserta una fila en `children` del remoto con `full_name`, `birth_date`, `room_id`, `allergy_tags` y `medical_notes` correctos.
- [x] El niño creado aparece en la lista de `/kids` tras guardar, con su sala y edad correctas.
- [x] El formulario con errores (nombre vacío, fecha inválida o futura) no llama a la API ni inserta nada.
- [x] Cada tarjeta de niño muestra un badge con el nombre de su sala.
- [x] La fila de filtros muestra todas las salas con su conteo real de niños (`Todas (N)` incluido) y salas vacías muestran `(0)`.
- [x] Hacer clic en un chip filtra la lista por esa sala y el filtro se combina con el buscador de nombre.
- [x] `pnpm lint` y `npx tsc --noEmit` sin errores.

> **Estado:** Implemented
>
> **Adición (2026-12-16, petición del usuario):** el perfil `/kids/[id]` también lee de la BD — `findKid()` consulta `children` por uuid (join `rooms`) y mapea a `MockKid`; fallback a mocks para los datos demo con slug. `generateStaticParams` se quitó (server-render por request). Verificado: click en card → perfil real de "Lucía Vargas" (edad, sala, alergias, ingreso).

## Decisiones

- **Sí:** integración real (modal lee salas de la BD e inserta niños). Es lo que pidió el usuario; los mocks de `/kids` se retiran para esta pantalla.
- **Sí:** RLS simple `using (true)` / `with check (true)` para `authenticated`. Decisión del usuario: no complicar con roles todavía; granularidad en un spec futuro.
- **Sí:** política `insert` en `rooms` y `children` (además del `select`). Sin ella el modal no podría insertar; mantenerla simple mantiene el patrón simétrico.
- **Sí:** seed solo de salas, ningún niño. Los niños se crean desde el modal (decisión del usuario).
- **Sí:** UUIDs fijos en el seed de salas (`…0011`–`…0015`). Hace el seed idempotente y establece referencias futuras (`children.room_id`).
- **Sí:** badge de sala y filtro con conteo incluidos en este spec (petición del usuario). Los conteos se calculan client-side desde la lista cargada; sin queries extra.
- **No:** CRUD de salas desde la UI. Solo seed; gestión de salas en otro spec si aterriza.
- **No:** campos extra en el modal (`enrolled_at`, `photo_consent`). El formulario queda igual que en SPEC 05; defaults del schema (`current_date`, `true`) los cubren.
- **No:** `parent_children` ni vinculación de padres. La vinculación real necesita ese spec; los padres del mock quedan como están.

## Riesgos

| Riesgo                                                                                                | Mitigación                                                                                                                                                      |
| ----------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| RLS `using (true)` expone salas/niños a cualquier autenticado de cualquier guardería                  | Aceptado explícitamente por el usuario para la demo; se reemplaza por políticas granulares por rol en un spec futuro.                                           |
| El staff de prueba (SPEC 09) es el único usuario real de la demo                                      | Suficiente: el modal requiere sesión autenticada y el staff la tiene (`emadrid110@hotmail.com`).                                                                |
| Mapeo de `children` (snake_case, tipos date/array) al render de mocks puede arrastrar bugs de formato | Mapeo centralizado en `app/kids/page.tsx`; las conversiones (`dd/mm/aaaa` ↔ ISO, etiquetas de alergia) reutilizan helpers ya existentes en `data/mock-kids.ts`. |
| `allergy_tags` libre (texto del input) permite etiquetas fuera del catálogo traducido                 | La UI muestra el valor crudo si no hay traducción; el mapeo cubre las del catálogo del schema.                                                                  |

## Qué **no** está en este spec

- RLS granular por rol y por guardería (staff vs parent vs admin).
- Edición, archivado y borrado lógico de niños (`child_status` se crea pero no se usa desde la UI).
- CRUD de salas desde la UI.
- `parent_children`, `invitations`, `posts`, `daily_summaries` y sus enums.
- Storage y fotos de niños.

Cada uno, si aterriza, va en su propio spec.
