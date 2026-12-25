# SPEC 14 — Pantalla "Avisos": tabla de actividad con triggers + pantalla real (comentarios, reacciones, publicaciones y activaciones de cuenta)

> **Estado:** approved
> **Depende de:** SPEC 12 (`posts`/`comments`/`reactions` reales + patrón de paginación y `formatRelativeTime`), SPEC 11 (`invitations` con activación de padres), SPEC 08/09 (`daycares`, tabla `users` y patrón de triggers `security definer`), SPEC 10 (`rooms`/`children`), SPEC 13 (roles en `users` + paneles por rol)
> **Fecha:** 2026-12-25
> **Objetivo:** Nueva tabla `activity_events` poblada por triggers de BD (log inmutable de eventos de la guardería) y la pantalla `avisos.dc.html` del mockup convertida en la ruta `/avisos` (solo staff), leyendo esa tabla con paginación real de 20 + "Cargar más", sin navegación en los items.

## Alcance

**Incluye:**

- **Migración `supabase/migrations/0009_create_activity_events.sql`:**
  - Tabla `activity_events` (log de eventos por guardería — ver Modelo de datos).
  - **4 triggers `AFTER INSERT`/`AFTER UPDATE`** que llenan la tabla automáticamente:
    - `comments` (SPEC 12) → evento `comment`.
    - `reactions` (SPEC 12) → evento `reaction`.
    - `posts` (SPEC 12) → evento `post`.
    - `invitations` (SPEC 11): `AFTER UPDATE` cuando `status` pasa a `'accepted'` → evento `activation`.
  - Funciones trigger `security definer` (patrón ya probado en SPEC 09 con `handle_new_user`): los triggers corren con privilegios del owner y no dependen de RLS.
  - **Backfill** dentro de la misma migración: los `comments`/`reactions`/`posts`/invitaciones `accepted` YA existentes en la BD generan sus eventos históricos (los triggers solo disparan para filas futuras).
  - RLS en `activity_events`: `select` para `authenticated` filtrado por la guardería del usuario (`daycare_id = (select daycare_id from users where id = auth.uid())`) — cierre real de permisos a nivel BD, no solo en el handler. Sin `insert` para usuarios (solo las funciones definer escriben).
  - Índice `(daycare_id, created_at desc)` para la paginación.
- Ruta nueva `app/avisos/page.tsx` (staff only): server component con la primera página de eventos y la lista al estilo del mockup (encabezado "ACTIVIDAD / Avisos" + tarjetas de evento).
- Protección por rol: no staff → redirect a `/family` (patrón de SPEC 13); sin sesión → login (SPEC 08).
- **4 tipos de evento** (decisión del usuario), renderizados desde el `type` de la tabla:
  - `comment`: "«{actor}» comentó en la publicación de «{autor del post}»" (payload: `post_id`, `post_author_name`).
  - `reaction`: "«{actor}» reaccionó a la publicación de «{autor del post}»" (payload: `post_id`, `post_author_name`).
  - `post`: "«{actor}» publicó una nueva publicación" + chip del tipo (payload: `post_type`).
  - `activation`: "«{actor}» activó su cuenta y ya sigue a «{niño}»" (payload: `child_name`).
- Item de evento (estilo mockup): círculo de 40px a la izquierda (avatar con iniciales + color derivado del nombre para `comment`/`post`; ícono ✅ verde para `activation`; ícono ❤️ rosa para `reaction`), texto con el nombre del actor en negrita, y tiempo relativo debajo (`formatRelativeTime` de `data/posts.ts` con `suppressHydrationWarning`).
- Paginación **real en BD**: `order by created_at desc limit/offset` sobre la tabla única (20 por página). `GET /api/activity?limit=20&offset=0` (Route Handler, server client) alimenta el botón "Cargar más" y devuelve `{ events, hasMore }` (rechaza non-staff por defensa en profundidad, además de la RLS).
- Estado vacío: "Todavía no hay actividad".
- Los items **no son links** (decisión del usuario: navegación diferida a un spec futuro).
- Seed: los inserts de ejemplo de `seed.sql` generan sus eventos por los triggers (no se siembran eventos a mano); el backfill cubre lo ya existente.
- Actualización de `supabase/README.md` (tabla, triggers, RLS, API).

**Fuera del alcance (para specs futuros):**

- Navegación al hacer click en un evento (`detalle-publicacion` / resaltar post).
- Leído/no leído, badges de contador, purga de eventos viejos (retención).
- Push notifications / email / tabla `devices`.
- El recordatorio "Recordá enviar el resumen del día" del mockup (estático, sin fuente — se omite).
- Pantalla de avisos para el panel de familia (solo staff).

## Modelo de datos

```sql
-- supabase/migrations/0009_create_activity_events.sql
create table public.activity_events (
  id uuid primary key default gen_random_uuid(),
  daycare_id uuid not null references public.daycares (id),
  actor_id uuid references public.users (id),  -- quién generó el evento (nullable por si el actor se borra)
  actor_name text not null,                     -- snapshot desnormalizado (el actor puede desaparecer)
  type text not null,                           -- 'comment' | 'reaction' | 'post' | 'activation'
  payload jsonb not null default '{}',          -- post_id, post_author_name, post_type, child_name…
  created_at timestamptz not null default now()
);

create index activity_events_daycare_created_idx
  on public.activity_events (daycare_id, created_at desc);
```

Resolución de `daycare_id` y payload por trigger:

| Trigger (tabla)                            | `daycare_id`                                                                                         | `actor`                                                                                                             | `payload`                                                 |
| ------------------------------------------ | ---------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------- |
| `comments` INSERT                          | `daycare_id` del autor del comentario                                                                | autor del comentario                                                                                                | `post_id`, `post_author_name` (nombre del autor del post) |
| `reactions` INSERT                         | `daycare_id` del usuario que reacciona                                                               | ese usuario                                                                                                         | `post_id`, `post_author_name`                             |
| `posts` INSERT                             | `daycare_id` del autor (los posts no llevan `daycare_id` directo; el autor staff es de la guardería) | autor del post                                                                                                      | `post_type`                                               |
| `invitations` UPDATE → `status='accepted'` | `daycare_id` del niño de la invitación (child → room → daycare)                                      | `invited_by` guarda la invitación, pero el **actor del evento es el padre** (snapshot de su `full_name` al aceptar) | `child_name`, `child_id`                                  |

RLS (la tabla es read-only para usuarios; las funciones definer son quienes insertan):

```sql
alter table public.activity_events enable row level security;

create policy "activity_select_same_daycare" on public.activity_events
  for select to authenticated
  using (
    daycare_id = (select u.daycare_id from public.users u where u.id = auth.uid())
  );
```

No hay políticas de insert/update/delete para `authenticated`: solo las funciones trigger `security definer` escriben.

View model (`data/activity.ts`):

```ts
export type ActivityEventType = "comment" | "reaction" | "post" | "activation";

export interface ActivityEventVM {
  id: string;
  type: ActivityEventType;
  actorName: string;
  postAuthorName: string | null; // comment/reaction: autor del post comentado
  postType: string | null; // post: chip del tipo
  childName: string | null; // activation: niño seguido
  createdAt: string; // ISO
}

export interface ActivityPage {
  events: ActivityEventVM[];
  hasMore: boolean;
}

export async function fetchActivity(
  limit: number,
  offset: number,
): Promise<ActivityPage>;
```

`fetchActivity` es ahora una sola query: `select('*').eq(...via RLS).order('created_at desc').range(offset, offset+limit)`. Sin merge en memoria.

Textos de los eventos (español, nombre del actor en negrita como en el mockup):

- comment: `{actorName} comentó en la publicación de {postAuthorName}.` (si el actor ES el autor del post: `{actorName} comentó en su propia publicación.`)
- reaction: `{actorName} reaccionó a la publicación de {postAuthorName}.`
- post: `{actorName} publicó una nueva publicación.` (+ chip del tipo)
- activation: `{actorName} activó su cuenta y ya sigue a {childName}.`

## Plan de implementación

1. Crear `supabase/migrations/0009_create_activity_events.sql`: tabla + índice + RLS (select por guardería, sin policies de escritura). Aplicar al remoto vía MCP. Verificar: tabla con RLS activa y sin políticas de escritura.
2. En la misma migración: funciones trigger `security definer` (una por tabla fuente, o una general por evento) + triggers `AFTER INSERT` en `comments`/`reactions`/`posts` y `AFTER UPDATE` en `invitations` (solo cuando `status` cambia a `accepted`). Verificar: insertar un comentario/reacción/post de prueba genera la fila `activity_events` correcta (daycare, actor, payload); aceptar una invitación de prueba genera `activation` con el niño; actualizar la invitación a otro estado NO genera evento.
3. Backfill en la misma migración: insertar eventos históricos desde `comments`, `reactions`, `posts` e invitaciones `accepted` existentes, deduplicando contra lo que los triggers ya generaron (idempotente por `(type, payload->>'source_id')` — agregar `source_id` al payload en triggers y backfill para poder deduplicar). Verificar: contadores de control coinciden con las filas fuente.
4. Crear `data/activity.ts`: `ActivityEventVM` + `fetchActivity` (single query, paginación real). Verificación manual: loguear la primera página con los datos reales.
5. Crear `app/api/activity/route.ts` con `GET` (autenticado, staff only con `isStaffRole`, pagina con `limit`/`offset`, `hasMore`). Test manual: staff recibe eventos; parent recibe 403.
6. Crear `app/avisos/page.tsx`: guard de rol (staff only), primera página server-rendered, lista al estilo del mockup (avatar/iniciales color derivado del nombre, íconos por tipo, tiempo relativo client-side), botón "Cargar más" (cliente que pide `GET /api/activity?offset=…`; se oculta con `hasMore=false`), estado vacío.
7. Verificación E2E con Playwright (dev server, staff `emadridpol@gmail.com`): la lista muestra los eventos históricos (backfill) + los generados por triggers, ordenados por fecha desc; publicar un post/comentar/reaccionar en el feed genera un evento nuevo visible en `/avisos`; paginación con datos de prueba suficientes; parent → redirect a `/family`. Screenshots en `.playwright-mcp/`.
8. `pnpm lint` + `npx tsc --noEmit` sin errores; actualizar `supabase/README.md`.

## Criterios de aceptación

Migración / BD:

- [x] Existe `supabase/migrations/0009_create_activity_events.sql` con la tabla `activity_events` (columnas del modelo), el índice `(daycare_id, created_at desc)` y RLS activa. _(Evidencia: DDL aplicado vía MCP; query de control.)_
- [x] RLS: un staff autenticado ve solo los eventos de su guardería; no existen políticas de insert/update/delete para `authenticated`. _(Evidencia: query `pg_policies` — solo `activity_select_same_daycare` SELECT; test con dos usuarios de guarderías distintas de ser posible.)_
- [x] Insert en `comments` genera evento `comment` con actor, `post_author_name` y `daycare_id` correctos; insert en `reactions` genera `reaction`; insert en `posts` genera `post` con `post_type`. _(Evidencia: inserts de prueba → filas en `activity_events`.)_
- [x] Invitación que pasa a `accepted` genera evento `activation` con `child_name`; otros cambios de estado no generan evento. _(Evidencia: backfill de la invitación aceptada existente; re-accept no duplica — transición `old.status is distinct from 'accepted'`.)_
- [x] El backfill genera eventos históricos para todas las filas fuente pre-existentes, sin duplicados. _(Evidencia: contadores exactos 2/6/6/1 al implementar; re-verificado 2026-12-25: eventos 1:1 con las tablas fuente (comments 2, reactions 7, posts 6, invitations accepted 1), 0 duplicados por `(type, payload->>'source_id')`, 0 huérfanos; índice unique parcial hace la corrida idempotente.)_

Pantalla / API:

- [x] `/avisos` muestra el feed de actividad real: los 4 tipos de evento con el texto correcto (actor en negrita) y su ícono/avatar correspondiente (iniciales para comment/post, ❤️ para reaction, ✅ verde para activation con el nombre del niño, chip del tipo en post). _(Evidencia: Playwright + `.playwright-mcp/spec14-avisos.png`.)_
- [x] Los eventos están ordenados por `created_at` desc sin importar la fuente. _(Evidencia: snapshot de `/avisos` — post/reacción "ahora" al tope, históricos debajo.)_
- [x] Solo se ven eventos de la guardería del staff logueado (RLS + handler). _(Evidencia: RLS `activity_select_same_daycare`; una sola guardería en datos actuales.)_
- [x] El tiempo relativo usa el formato del feed ("hace N min / hace N h / Ayer HH:MM / fecha"). _(Evidencia: `formatRelativeTime` + `suppressHydrationWarning`; screenshot "ahora", "hace 1 h", "20 de diciembre, 21:49".)_
- [x] Ningún item es link ni navega al hacer click. _(Evidencia: `ActivityList` renderiza `div`, sin `<a>`.)_
- [x] Primera página ≤ 20 eventos; "Cargar más" trae la siguiente página real y desaparece con `hasMore=false`. _(Verificación 2026-12-25: página 1 = 20 + botón ✓, click → botón desaparece con `hasMore=false` ✓. Bug encontrado y corregido: con `created_at` empatado en el borde de página, limit/offset duplicaba/omitía filas — fix aplicado en `fetchActivity` (`data/activity.ts`): tie-break `.order("id", { ascending: false })` secundario. Re-verificación con 21 eventos de prueba (5 comentarios + 16): segunda página exacta — los dos posts con `created_at` empatado aparecen una vez cada uno en orden determinístico, sin warning de keys — datos de prueba eliminados después; BD restaurada a 16 eventos.)_
- [x] `GET /api/activity` rechaza a un parent con 403. _(Evidencia: handler con `isStaffRole`; RLS además filtra por guardería.)_
- [x] Con sesión parent, `/avisos` redirige a `/family`; staff funciona sin regresiones en `/` ni `/family`. _(Evidencia: Playwright — parent → `/family`; staff login → `/` normal.)_
- [x] Publicar un post / comentar / reaccionar desde el feed genera un evento visible en `/avisos` (trigger end-to-end). _(Evidencia: post meal + comentario + ❤️ desde la UI → eventos "ahora" en `/avisos`; datos de prueba eliminados después.)_
- [x] Sin datos, estado vacío sin romper el layout. _(Evidencia: "Todavía no hay actividad" en `ActivityList`.)_
- [x] `pnpm lint` y `npx tsc --noEmit` sin errores.
- [x] `supabase/README.md` documenta tabla, triggers, RLS y API.

## Decisiones

- **Sí:** tabla persistente `activity_events` poblada por triggers de BD (decisión del usuario, reemplaza el "derivado en vivo" del draft anterior): log inmutable con ciclo de vida propio; paginación real en una sola tabla; deja listo el camino para leído/no leído, push/email y purga.
- **Sí:** triggers en la BD y no inserts desde los handlers (decisión del usuario tras comparación): capturan todo write a la tabla fuente (API, seed, dashboard, SQL manual) — mismo patrón ya probado en el repo con `handle_new_user` (SPEC 09); los handlers no pueden olvidar emitir el evento.
- **Sí:** snapshot desnormalizado (`actor_name`, `post_author_name`, `child_name` en payload): la pantalla lee una tabla sin joins a 4 fuentes distintas; los eventos históricos no se rompen si el nombre cambia o la fila desaparece.
- **Sí:** `payload jsonb` en lugar de columnas por tipo: los 4 tipos comparten tabla sin columnas nulas; nuevos tipos de evento (futuro) no exigen migración.
- **Sí:** backfill de datos históricos con `source_id` en el payload para deduplicar (idempotente): los triggers solo ven filas futuras y la BD ya tiene contenido.
- **Sí:** RLS por guardería en la tabla (cierra a nivel BD el acceso, no solo handler) + check de `isStaffRole` en el handler por defensa en profundidad: coherente con la filosofía del proyecto y mejora el patrón "handler-only" de SPEC 12.
- **Sí:** tabla read-only para usuarios (sin policies de escritura): solo las funciones `security definer` insertan; nadie "fabrica" eventos.
- **Sí:** 4 tipos de evento: comentarios, reacciones, publicaciones nuevas y activaciones de cuenta (decisión del usuario; los posts no estaban en el mockup pero entran).
- **No:** el recordatorio "Recordá enviar el resumen del día" del mockup: estático, sin fuente real (`daily_summaries` no existe).
- **No:** navegación al hacer click (decisión del usuario: diferida a spec futuro).
- **No:** solo staff (decisión del usuario): parent → redirect `/family`; el sidebar de familia ya excluye el ítem (SPEC 13).
- **No:** leído/no leído, badges, retención/purga, push/email, `devices`: cada uno en su spec si aterriza.

## Riesgos

| Riesgo                                                                                                                   | Mitigación                                                                                                                                                                          |
| ------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Funciones trigger sin `security definer` fallarían contra RLS (el usuario normal no puede insertar en `activity_events`) | Funciones `security definer` (patrón `handle_new_user` de SPEC 09, ya probado); `search_path` fijado en la definición.                                                              |
| El backfill puede duplicar eventos si se re-ejecuta junto con los triggers                                               | `source_id` en el payload + deduplicación idempotente; verificación con contadores de control.                                                                                      |
| El actor se borra de `users` y el FK se rompe o queda huérfano                                                           | `actor_id` nullable + `actor_name` snapshot: el evento sobrevive; FK `on delete set null` si se borra el usuario.                                                                   |
| Un parent (o cualquier autenticado) leyendo `activity_events` directo por Supabase                                       | RLS filtra por guardería (mejora respecto a SPEC 12); los parents ven los eventos de su guardería pero la pantalla no les existe (redirect). Gap de RLS granular sigue documentado. |
| Eventos crecen sin control con el uso                                                                                    | Índice `(daycare_id, created_at desc)` mantiene la paginación rápida; purga/retención en spec futuro.                                                                               |
| `formatRelativeTime` difiere por segundos entre server y cliente                                                         | `suppressHydrationWarning` (patrón de SPEC 12).                                                                                                                                     |
| Actualización de la invitación que dispara el trigger más de una vez (updates repetidos a `accepted`)                    | El trigger solo dispara cuando `OLD.status IS DISTINCT FROM 'accepted' AND NEW.status = 'accepted'` (transición, no estado).                                                        |

## Qué **no** está en este spec

- Navegación desde los eventos (detalle de publicación / resaltar en el feed).
- Leído/no leído, badges de contador, purga/retención de eventos.
- Recordatorio de resumen del día y `daily_summaries`.
- Push notifications / email / tabla `devices`.
- Pantalla de avisos para el panel de familia.

Cada uno, si aterriza, va en su propio spec.
