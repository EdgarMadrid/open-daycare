# SPEC 13 — Resumen del día: vista de familia con conteos desde posts + modal de staff (`daily_summaries`)

> **Estado:** implemented
> **Depende de:** SPEC 12 (posts reales, `post_type`, `post_children`, `NewPostModal`, `POST /api/posts`), SPEC 02 (botón "Resumen del día" en `/kids/[id]`, aún mock), SPEC 10 (`children`/`rooms`), SPEC 11 (`parent_children`), SPEC 08/09 (`users`, patrón de migraciones y RLS), SPEC 17 (detalle de publicación, para el link de highlights)
> **Fecha:** 2026-12-26
> **Objetivo:** Convertir el mockup `resumen-dia.dc.html` en la vista `/summary` (familia): 3 cards con datos reales derivados de las publicaciones del niño (comidas, siesta con duración, momentos), "Ánimo del día" y "Lo más lindo de hoy" cargados por el staff desde un modal (`daily_summaries`) que se abre desde el botón "Resumen del día" del perfil del niño.

## Alcance

**Incluye:**

- **Migración SQL (siguiente número libre, ~`0010_daily_summaries.sql`):**
  - `alter table public.posts add column duration_minutes int null` — duración solo para posts `nap` (check `duration_minutes is null or (type='nap' and duration_minutes >= 0)`).
  - Tabla `daily_summaries`: `id uuid pk`, `child_id uuid not null fk → children`, `summary_date date not null`, `mood text null`, `highlights jsonb not null default '[]'`, `created_by uuid fk → users not null`, `created_at`/`updated_at timestamptz default now()`, `unique (child_id, summary_date)`.
  - RLS: `select` para authenticated filtrado por guardería + para padres **solo hijos con `parent_children`**; `insert`/`update`/`delete` solo para staff de la guardería (`users.role` staff/admin).
- **`duration_minutes` en el flujo de posts:** `NewPostModal` muestra campos de duración (horas + minutos, opcional) solo cuando tipo = Siesta; `POST /api/posts` acepta y valida `durationMinutes` (int ≥ 0, ≤ 1440, solo si `type=nap`); `PostCard` muestra la duración junto al texto ("1h 30").
- **Vista familia `/summary`** (server component, patrón de `/family`): pills de hijo (solo los del parent vía `parent_children`), header del mockup ("RESUMEN DEL DÍA / El día de {nombre} / {fecha larga de hoy en AR}"), 3 cards:
  - **comidas** = cantidad de posts `type=meal` etiquetados al niño hoy (AR).
  - **de siesta** = suma de `duration_minutes` de posts `nap` etiquetados hoy, formateada "Xh Y" (con duración null cuenta 0).
  - **momentos** = cantidad de posts `activity` + `achievement` + `photo` etiquetados hoy.
  - **Ánimo del día** = `daily_summaries.mood` de hoy (fallback: "Sin registro todavía" si no hay).
  - **LO MÁS LINDO DE HOY** = items de `highlights` (título en color, nota + hora debajo); con `postId` → link a la ruta de detalle del SPEC 17.
  - Estado vacío por card (0, "—") y por sección; guard: parent sin sesión → login; staff → redirect `/kids`.
- **Modal de staff `DailySummaryModal`** en `/kids/[id]`: el botón oscuro "Resumen del día" (SPEC 02, hoy visual) abre el modal con:
  - Ánimo del día: input de texto corto (opcional).
  - Lo más lindo: lista editable de items — título (req), nota corta (opc), hora (default "ahora", editable HH:MM), y opción de vincular un post existente del niño (picker de sus posts de hoy, opcional) para el link a detalle.
  - Si ya existe fila para hoy → precargada (upsert editable); guardar hace upsert en `daily_summaries` con `created_by` del staff.
- **Sidebar familia:** ítem "Resumen del día" (ícono sol del mockup) → `/summary`, activo con `startsWith`.
- Actualización de `supabase/README.md` (tabla, RLS, columnas nuevas, APIs).

**Fuera del alcance (specs futuros):**

- Resumen histórico por fecha (solo "hoy"; date picker diferido).
- Notificación/email del resumen (`daily_summary_enabled` queda intacto).
- Highlights con foto propia (solo texto + post vinculado).
- Vista de resumen para staff (solo modal).
- Resumen semanal/mensual, exportar PDF.

## Modelo de datos

```sql
-- siguiente migración libre
alter table public.posts add column duration_minutes int;
alter table public.posts add constraint posts_duration_check
  check (duration_minutes is null or (type = 'nap' and duration_minutes between 0 and 1440));

create table public.daily_summaries (
  id uuid primary key default gen_random_uuid(),
  child_id uuid not null references public.children (id),
  summary_date date not null,
  mood text,
  highlights jsonb not null default '[]',  -- [{title, note, time, postId?}] (camelCase: contrato interno de la app)
  created_by uuid not null references public.users (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (child_id, summary_date)
);
```

- `highlights` como jsonb: el número de items es libre, no exige tabla hija; cada item `{ title: string, note: string | null, time: string "HH:MM", postId: string | null }` — la clave del post es `postId` (camelCase): es el contrato interno que escriben/leen `POST /api/summaries`, `HighlightVM` y la vista `/summary` (ronda 2 lo confirmó: una fila sembrada por SQL con `post_id` no genera el link; con `postId` sí).
- RLS: select `authenticated` limitado a la guardería del usuario; los parents solo ven filas de hijos en `parent_children` (el resumen es dato sensible del niño). Escritura solo staff — el handler valida `isStaffRole` (defensa en profundidad).
- Límite de "hoy": zona `America/Argentina/Buenos_Aires` (offset fijo −03, helper `dayRangeAR()` en `data/summary.ts` que devuelve el intervalo UTC de hoy en AR); `summary_date` es esa fecha local (`YYYY-MM-DD`).

Conteos (una query por página, filtrando `posts.published_at` en el rango del día + `post_children.child_id`):

```ts
// data/summary.ts
export interface DayStats {
  meals: number;
  napMinutes: number;
  moments: number;
}
export interface DailySummaryVM {
  mood: string | null;
  highlights: HighlightVM[];
  date: string;
}
export interface SummaryForChild {
  child: { id; name };
  stats: DayStats;
  summary: DailySummaryVM | null;
  todaysPosts: Array<{ id; type; body; time }>;
} // para el picker del modal
```

## Plan de implementación

1. Migración: columna `posts.duration_minutes` + tabla `daily_summaries` + RLS + índice `(child_id, summary_date)` vía unique. Aplicar remoto vía MCP; verificar con query de control.
2. `NewPostModal`: campos duración solo en Siesta; `POST /api/posts` valida/persiste `duration_minutes`; `PostCard` la muestra. Verificar: publicar siesta con duración → fila correcta.
3. `data/summary.ts`: helper de rango del día AR + `fetchSummaryForChild(childId)` (conteos + fila del día + posts de hoy) y `upsertDailySummary`. Test manual con datos de prueba.
4. `app/summary/page.tsx` (familia): guard + página al mockup (pills de hijos, header, 3 cards, ánimo, highlights con link a detalle SPEC 17); estados vacíos. Sidebar: ítem nuevo.
5. `POST /api/summaries` (staff only): upsert `(child_id, summary_date)`; validar highlights (título req, ≤ ~20 items). `GET` vía helper server en el modal.
6. `DailySummaryModal` en `/kids/[id]`: botón existente lo abre (client), precarga si hay fila, editor de ánimo + highlights con picker de posts de hoy, guardar → upsert + feedback.
7. Verificación E2E Playwright (`.playwright-mcp/`): flujo staff (publicar comidas/siesta/momientos → modal con ánimo+más lindos → upsert) y flujo parent (pills, cards con números reales, link de highlight a detalle). Screenshots vs mockup.
8. `pnpm lint` + `npx tsc --noEmit`; actualizar `supabase/README.md`.

## Criterios de aceptación

- [x] Existe la migración con `posts.duration_minutes` (check solo nap, 0–1440) y `daily_summaries` con `unique (child_id, summary_date)`. _(Evidencia: query de control.)_
- [x] RLS: un parent solo lee `daily_summaries` de sus hijos (vía `parent_children`); un parent no puede insert/update/delete; staff de la guardería sí escribe. _(Evidencia: `pg_policies` + test con parent.)_ ✅ **Re-verificado 2026-12-26 tras fix:** `0011_fix_daily_summaries_select_policy.sql` aplicada al remoto vía MCP (drop + recreate calificando `daily_summaries.child_id`; la tautología de 0010 permitía a un parent leer resúmenes de niños ajenos de su guardería). Test conductual post-fix (parent `ab943434…` con JWT claims, transaction-local): niño ajeno `3f17649a…` → 0 filas; hijo propio `3da12313…` → 1 fila. INSERT del parent → 42501 (bloqueo correcto). Rollback, 0 leftovers. ✅ **Ronda 2 (spec-verifier, test independiente):** policy vigente en `pg_policies` coincide con `0011` (ambas subqueries califican `daily_summaries.child_id`); test conductual propio con seeds reales: parent → solo fila del hijo propio (ajeno bloqueado), INSERT → 42501, UPDATE/DELETE → 0 filas afectadas, staff ve ambas filas y escribe OK; sin tautologías `x = x` en ningún policy; 0 leftovers.
- [x] Al publicar un post tipo Siesta, el modal muestra campos de duración y `POST /api/posts` la persiste; otros tipos no la aceptan. _(Evidencia: Playwright + fila en BD.)_
- [x] `/summary` para un parent muestra solo sus hijos en los pills; el header con la fecha de hoy en formato del mockup ("El día de X" + fecha larga). _(Evidencia: Playwright.)_
- [x] Cards con datos reales: comidas = posts `meal` etiquetados hoy; siesta = suma de duraciones de `nap` de hoy ("1h 30"); momentos = `activity`+`achievement`+`photo` de hoy. Posts de ayer no cuentan. _(Evidencia: seed de posts de prueba hoy/ayer + números en UI vs query BD; datos de prueba eliminados después.)_
- [x] Ánimo y "Lo más lindo de hoy" salen de `daily_summaries` de hoy; sin fila → estados vacíos ("Sin registro todavía" / sección oculta o vacía) sin romper el layout. _(Evidencia: Playwright con y sin fila.)_
- [x] Cada highlight con post vinculado (`postId`) linkea a la ruta de detalle del SPEC 17. _(Evidencia: DOM — `<a href="/posts/<id>">` solo cuando el item tiene `postId`.)_
- [x] En `/kids/[id]` (staff), el botón "Resumen del día" abre el modal precargado si hay fila de hoy; guardar hace upsert y un reload muestra lo persistido. _(Evidencia: Playwright + query BD.)_
- [x] El picker del modal lista solo posts de hoy de ese niño; vincular uno genera el link en la vista de familia. _(Evidencia: flujo E2E.)_
- [x] `POST /api/summaries` rechaza parents (403) y rechaza payload inválido (sin título, >20 items). _(Evidencia: test de API.)_
- [x] `pnpm lint` y `npx tsc --noEmit` sin errores; `supabase/README.md` actualizado. _(Evidencia: comandos + archivo.)_

> **Verificación de aceptación (2026-12-26, spec-verifier + fix del agente principal):** 11/11 ✅. El criterio de RLS quedó resuelto con `0011_fix_daily_summaries_select_policy` → ver nota en el criterio (tautología de 0010 corregida, test conductual re-verificado: ajeno 0 / propio 1). No se detectaron otros `x = x` en `pg_policies`. Datos de prueba eliminados (0 leftovers).
>
> **Ronda 2 (2026-12-26, spec-verifier independiente — re-verificación completa):** 11/11 ✅ re-confirmados con evidencia propia: schema del remoto (columna + check + unique vía `pg_constraint`/`information_schema`), test conductual RLS propio (parent ajeno 0 / propio 1 / INSERT 42501 / UPDATE+DELETE 0 filas / staff escribe OK, rollback y 0 leftovers), E2E runtime completo (cards reales 1/"1h 30"/1 con seeds de hoy, post del 20-dic no cuenta, estados vacíos, highlight con `postId` → link `/posts/<id>` en DOM, modal precargado + upsert verificado en BD + reload persistente, picker solo posts de hoy, parent POST 403, sin título 400, >20 items 400, nap persistido vía API real 201 + "Durmió 1h 30" en PostCard, meal+duración 400), `pnpm lint` 0 errores / `npx tsc --noEmit` exit 0, `supabase/README.md` con sección SPEC 13 + nota del fix. Correcciones al spec: la clave del item de highlights se documentó como `postId` (camelCase, contrato real de la app; el texto previo decía `post_id`). Nota menor: el guard de staff para `/summary` lo resuelve el proxy cross-role (redirige a `/`), no el `redirect("/kids")` de la página, que queda como defensa en profundidad — el bloqueo staff se cumple igual en runtime.

## Decisiones

- **Sí:** vista `/summary` (familia) + modal de staff desde el perfil (decisión del usuario: "ambas"). El staff no tiene vista de resumen (decisión: solo modal).
- **Sí:** duración de siesta como columna `duration_minutes` en `posts` (decisión del usuario), no tabla aparte: los posts ya tienen autor, etiquetado y fotos; la siesta es un post más con dato extra.
- **Sí:** "momentos" = `activity` + `achievement` + `photo` (decisión del usuario, recomendación aceptada).
- **Sí:** `daily_summaries` una fila por niño/día con `highlights jsonb` (decisión del usuario): upsert simple, editable; tabla hija de highlights descartada por innecesaria.
- **Sí:** cada highlight admite vincular un post existente del niño (picker) para el link a detalle (decisión del usuario: "sí, link si hay post").
- **Sí:** día calendario en zona Argentina (offset fijo −03, helper dedicado) (decisión del usuario): "hoy" debe coincidir con el horario de la guardería.
- **Sí:** RLS granular en `daily_summaries` (parents solo sus hijos) — a diferencia de `posts` (SPEC 12), el resumen es un dato sensible por niño y la tabla es nueva.
- **No:** date picker/histórico, notificaciones, highlights con foto, vista staff, exportes: cada uno en spec futuro si aterriza.

## Riesgos

| Riesgo                                                                          | Mitigación                                                                                                            |
| ------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| Sin duración en siestas viejas, la card muestra "0" aunque haya posts de siesta | Aceptado: los posts anteriores no tienen el dato; se cuenta solo lo publicado desde la migración (queda documentado). |
| Zona horaria fija −03 (AR no usa DST hoy, pero si cambia)                       | Helper único `dayRangeAR` centraliza el cálculo; un solo lugar para corregir.                                         |
| Upsert concurrente (dos staff editando a la vez)                                | `unique (child_id, summary_date)` + upsert; gana el último save (aceptado, equipo chico).                             |
| Posts de hoy con `published_at` futuro u horario distinto al AR del server      | El rango se calcula en UTC desde el helper; `published_at` es timestamptz.                                            |
| El picker de posts del modal puede listar muchos posts                          | Solo posts de hoy etiquetados al niño (set chico); límite 50.                                                         |

## Qué **no** está en este spec

- Histórico por fecha, resúmenes semanales, exportes.
- Notificación/email del resumen del día.
- Highlights con foto propia; edición de quién creó la fila.
- Vista de resumen para staff.

Cada uno, si aterriza, va en su propio spec.
