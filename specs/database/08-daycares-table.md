# SPEC 08 — Tabla `daycares` con patrón de migraciones de Supabase

> **Estado:** Implemented
> **Depende de:** ninguno (primer spec de base de datos; la app sigue con mocks)
> **Fecha:** 2026-12-13
> **Objetivo:** Inicializar Supabase en el repo con el patrón de migraciones versionadas y crear la primera migración con la tabla `daycares` (RLS básica) + seed de 5 guarderías, aplicado al proyecto remoto vía MCP.

## Alcance

**Incluye:**

- Inicialización de Supabase CLI: `supabase/` con `config.toml` y estructura generada por `supabase init`.
- Convención de migraciones: SQL numerado en `supabase/migrations/` (`0001_create_daycares.sql`).
- Migración `0001_create_daycares.sql` — tabla `daycares` según el schema de referencia (`opendaycare-database-schema.md`): `id uuid PK default gen_random_uuid()`, `name text NOT NULL`, `created_at timestamptz NOT NULL default now()`.
- RLS habilitada con política mínima de solo-lectura para `authenticated` (el resto denegado hasta que exista `users`).
- Seed `supabase/seed.sql`: al menos 5 guarderías de ejemplo, con "Guardería Sala Soles" como primer registro (id fijo conocido), idempotente (`ON CONFLICT DO NOTHING`).
- Aplicación: `supabase db reset` local + `supabase db push` al remoto (previo `supabase link`).

**Fuera del alcance (para specs futuros):**

- Otras tablas del schema de referencia (`users`, `rooms`, `children`, `posts`, etc.) y los enums compartidos (`user_role`, `post_type`, …).
- Consumo desde la app: sigue con `data/mocks`; conectar el cliente `@supabase/supabase-js` es otro spec.
- Políticas RLS granulares por rol, triggers sobre `auth.users`, CRUD de guarderías en UI, Storage.

## Modelo de datos

```sql
-- supabase/migrations/0001_create_daycares.sql
create table public.daycares (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  created_at timestamptz not null default now()
);

alter table public.daycares enable row level security;

create policy "daycares_read_authenticated"
  on public.daycares
  for select
  to authenticated
  using (true);
```

```sql
-- supabase/seed.sql
-- Primer registro con UUID fijo conocido (referencia estable para specs futuros).
insert into public.daycares (id, name)
values
  ('00000000-0000-0000-0000-000000000001', 'Guardería Sala Soles'),
  ('00000000-0000-0000-0000-000000000002', 'Guardería Estrellitas'),
  ('00000000-0000-0000-0000-000000000003', 'Jardín Rayito de Sol'),
  ('00000000-0000-0000-0000-000000000004', 'Guardería Pequeños Gigantes'),
  ('00000000-0000-0000-0000-000000000005', 'Guardería Mundo Feliz')
on conflict (id) do nothing;
```

Los UUIDs son secuenciales fijos (`…0001`–`…0005`): idempotentes y referenciables desde specs futuros (rooms, users, children).

Convención de idioma (del schema de referencia): todo lo persistido va en inglés; "Guardería Sala Soles" es dato visible al usuario, no se traduce.

## Plan de implementación

1. Agregar CLI `supabase` como dependencia de desarrollo con pnpm y scripts (`db:push`, `db:reset`) en `package.json`. Verificar: `pnpm exec supabase --version` funciona.
2. `pnpm exec supabase init` para crear `supabase/config.toml` y estructura del directorio; revisar/actualizar `.gitignore` según lo generado. Verificar: repo con estructura de Supabase, sin tablas. La app compila y sigue igual.
3. Crear `supabase/migrations/0001_create_daycares.sql` con el SQL del modelo de datos (tabla + RLS + política). Verificar con `pnpm exec supabase db reset` (aplica migraciones + seed en local) y `\d daycares` local que muestre estructura y política.
4. Crear `supabase/seed.sql` con el INSERT idempotente de 5 guarderías ("Guardería Sala Soles" primero). Verificar: tras `db reset`, las 5 filas existen (y existen solo 5, aunque se corra el seed dos veces).
5. Ligar el proyecto remoto (`supabase link` con el project ref; credenciales vía `.env` siguiendo `.env.template`) y aplicar con `pnpm exec supabase db push`. Verificar en el SQL Editor / dashboard que `daycares` existe, RLS está activa y la fila del seed está presente.
6. Documentar el patrón en `supabase/README.md` breve: cómo crear la próxima migración (`supabase migration new <nombre>`), ordenar/numerar, y `db push` para aplicar al remoto.

## Criterios de aceptación

> **Verificación (2026-12-13):** decisión del proyecto: no se usa base de datos local (sin Docker/WSL). La verificación de DB se hace contra el proyecto remoto vía MCP de Supabase (solo lectura). La migración se aplicó al remoto con `apply_migration` (version `20261213172051`), alternativa a `db push`/`db reset` documentada en `supabase/README.md`.

- [x] Existe `supabase/config.jsonc` commiteado y la estructura `supabase/` inicializada con Supabase CLI. (Ajustado: el CLI v3 — `pnpm exec supabase --version` → 3.6.0 — genera `config.jsonc`; `config.toml` es el formato legacy.)
- [x] Existe `supabase/migrations/0001_create_daycares.sql` que crea `daycares` (`id uuid PK`, `name text not null`, `created_at timestamptz default now()`).
- [x] RLS está habilitada en `daycares` y existe la política de `select` para `authenticated` (verificado en el remoto con `pg_class.relrowsecurity` y `pg_policies`).
- [x] La migración y el seed están aplicados al proyecto remoto sin errores vía MCP de Supabase (`apply_migration`, version `20261213172051`; seed re-ejecutado sin duplicar). Originalmente "`pnpm exec supabase db reset` en local": descartado por la decisión de patrón solo remoto.
- [x] `select * from daycares` en el remoto devuelve las 5 guarderías del seed y "Guardería Sala Soles" es la de id `…0001` (primer registro).
- [x] La migración está aplicada al proyecto remoto sin errores (vía MCP `apply_migration`, version `20261213172051`, alternativa a `pnpm db:push` sin `supabase link`/Docker) y la tabla existe en el remoto con RLS activa.
- [x] Correr el seed dos veces no duplica la fila (idempotencia con `on conflict (id) do nothing`; remoto verificado: 5 filas, 5 ids distintos).
- [x] El SQL de la migración y del seed está versionado y commiteado; el patrón para migraciones futuras está documentado (en `supabase/README.md`).
- [x] La app no cambia: el feed y `/kids` siguen renderizando desde `data/mocks` (regresión visual sin cambios).
- [x] `pnpm lint` y `npx tsc --noEmit` sin errores.

## Decisiones

- **Sí:** Supabase CLI con migraciones versionadas en `supabase/migrations/`: pedido explícito del usuario ("aplicar el patrón de migraciones"); es el flujo estándar de Supabase y deja el schema reproducible.
- **Sí:** numeración simple `0001_…` para el primer spec; las siguientes siguen el orden lexicográfico que `db push` procesa. Evita timestamps largos sin perder orden.
- **Sí:** RLS desde el día 1 con política mínima de lectura para `authenticated`: seguro por defecto; sin `users` no se puede granular más, y las escrituras quedan denegadas.
- **No:** política `for all to anon`: abriría escritura pública a la tabla raíz; el riesgo no lo justifica aunque `users` no exista.
- **Sí:** seed en `supabase/seed.sql` (no dentro de la migración): mantiene `0001` puro de esquema, idempotente y repetible en cada `db reset`.
- **No:** crear los enums del schema de referencia en esta migración: sin tablas que los usen solo agregan superficie; llegan con cada tabla.
- **No:** consumir la tabla desde la app: la app sigue con mocks; el consumo es otro spec (requiere `@supabase/supabase-js` y `.env`).

## Riesgos

| Riesgo                                                                     | Mitigación                                                                                                                         |
| -------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| `supabase link` requiere project ref / credenciales del proyecto remoto    | Credenciales por `.env` (siguiendo `.env.template`); si el proyecto remoto no existe todavía, crearlo es prerrequisito del paso 5. |
| Drift entre migraciones y cambios manuales hechos en el dashboard          | Regla del patrón: todo cambio de schema va por migración; nunca editar el dashboard.                                               |
| La política de lectura para `authenticated` es temporal y será reemplazada | Documentado en el SQL con comentario; specs futuros (`users`) la afinarán.                                                         |

## Qué **no** está en este spec

- `users`, `rooms`, `children`, `posts` y el resto de las tablas del schema de referencia.
- Enums compartidos (`user_role`, `post_type`, etc.).
- Cliente Supabase en la app y cambio de mocks a datos reales.
- Políticas RLS granulares por rol y triggers sobre `auth.users`.

Cada uno, si aterriza, va en su propio spec.
