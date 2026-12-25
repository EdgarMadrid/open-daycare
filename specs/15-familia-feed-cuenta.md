# SPEC 15 — Panel familia según mockup: nav Feed/Resumen/Mi cuenta, chips de niños en el feed y pantalla Mi cuenta

> **Estado:** approved
> **Depende de:** SPEC 13 (layout familia + guard de rol), SPEC 12 (feed real con filtrado parent en `fetchPosts`), SPEC 11 (tabla `parent_children`), SPEC 09 (tabla `users` + perfil), SPEC 10 (tablas `rooms`/`children`), SPEC 08 (auth + protección de rutas)
> **Fecha:** 2026-12-25
> **Objetivo:** Alinear el panel de familia con los mockups `familia-feed.dc.html` y `familia-cuenta.dc.html`: nav "Feed · Resumen del día · Mi cuenta" (sin "Niños"), chips de los niños asociados al tope del feed con filtrado server-side por niño, y la pantalla `/family/account` completa.

## Alcance

**Incluye:**

- **Nav familia (`components/layout/Sidebar.tsx`):** `FAMILY_NAV_ITEMS` pasa a los 3 ítems del mockup:
  - Feed → `/family` (ícono home, igual que hoy).
  - Resumen del día → `/family/daily-summary` (ícono sol; se agrega `sun` a `components/ui/Icon`).
  - Mi cuenta → `/family/account` (ícono user, igual que el staff).
  - Se **quita el ítem "Niños"** (decisión del usuario); **decisión posterior (2026-12-25): las rutas `/family/kids` y `/family/kids/[id]` se eliminan** — el parent usa el feed con chips; la info de niños vive en `/family/account` (MIS HIJOS).
  - `activeItem` en el Sidebar reconoce `/family/daily-summary` y `/family/account`.
- **Placeholder `/family/daily-summary`:** página simple (solo parents, guard del layout) con encabezado "Resumen del día" y texto "Próximamente vas a ver el resumen del día de tus pequeños aquí". La pantalla real depende de `daily_summaries`, que va en su propio spec.
- **Chips de niños en el feed de familia (mockup `familia-feed.dc.html`):**
  - Componente server `FamilyKidChips` (en `components/feed/`): lee los niños del parent vía `parent_children → children` (id + `full_name`), y renderiza la fila de chips pill del mockup: un chip por niño (avatar circular de iniciales con color derivado del nombre, `initialsFromName`/`avatarColorsFor` de `data/posts.ts`) + chip "Todos".
  - El chip activo es un **link** a `/family?child=<childId>`; "Todos" es link a `/family`. El filtrado vive en la URL (server re-render, patrón existente de la app); no hay estado de cliente ni fetch extra.
  - Con un solo niño asociado se muestran su chip + "Todos" igual (comportamiento uniforme). Sin niños: no se renderiza la fila (el feed ya maneja el caso vacío).
- **Filtrado por niño en la API (param `childId`):**
  - `fetchPosts` (`app/api/posts/posts-server.ts`) acepta un parámetro opcional `childId`. Para parent: los posts etiquetados (`tagged`) se filtran a `post_children.child_id = childId`, los announcements de sala se limitan a la sala de ese niño, y los posts generales de la guardería (`daycareWide`) **se mantienen** (decisión del usuario). "Todos" (= sin param) reproduce el comportamiento actual de SPEC 12 exacto.
  - `GET /api/posts?childId=` (Route Handler): solo aplica si el usuario es parent **y** el niño está en su `parent_children` (si no, el param se ignora → equivale a "Todos"; sin 400, degradación suave). Staff: el param se ignora siempre.
  - `FeedPosts` (`components/feed/FeedPosts.tsx`) lee `searchParams` (lo recibe la página `/family/page.tsx` de Next 16 como promesa) y pasa `childId` a `fetchPosts`; la paginación "Cargar más" de `FeedList` conserva el param al pedir la siguiente página.
- **Pantalla Mi cuenta de familia `/family/account` (mockup `familia-cuenta.dc.html`):**
  - Tarjeta de perfil: avatar de iniciales, nombre completo, email del usuario de sesión (`supabase.auth.getUser()`), y meta "Mamá/Papá/Tutor de {nombres de sus hijos}" derivada de `parent_children` (parentesco real de la fila; sin hijos → solo el nombre). Botón "Editar" **no se implementa** (estático, deshabilitado visualmente igual al mockup; va en otro spec).
  - Sección **MIS HIJOS**: lista real de los niños de `parent_children` con avatar de iniciales, nombre y "edad · Sala {room}" (edad desde `birth_date` de `children`; si falta, solo la sala). Sin toggles ni acciones por niño en esta sección.
  - Sección **NOTIFICACIONES**: dos toggles estáticos (client component con estado local, default ON, sin persistencia): "Avisos cuando se publica algo" y "Resumen diario (19:00)".
  - Bloque de filas "Cambiar contraseña" y "Ayuda y soporte": renderizadas pero **sin navegación** (decisión del usuario; difieridas a specs futuros).
  - Botón "Cerrar sesión": llama `signOut` y redirige a `/auth/login` (mismo patrón del Sidebar).
  - Ruta solo parents: vive bajo `app/family/layout.tsx` (guard ya existente, SPEC 13). La vista de Mi cuenta para staff va en un spec futuro.
- **Origen de datos (aclaración del usuario):** toda la información de los niños (chips del feed, MIS HIJOS y el meta del perfil) proviene **directamente de la base de datos** vía `parent_children → children` (los niños ya vinculados a los padres registrados). Nada de estos datos se toma de `data/mock-kids.ts` ni de ningún mock.
- Actualización de `supabase/README.md` solo si cambia el contrato de la API (`?childId=`).

**Fuera del alcance (para specs futuros):**

- Pantalla real de resumen del día (tabla `daily_summaries` no existe).
- Editar perfil (nombre/email), cambiar contraseña, ayuda y soporte (filas sin navegación).
- Persistencia de los toggles de notificaciones (campos `notify_on_post` / `daily_summary_enabled` de `users` siguen sin usarse).
- ~~Quitar las rutas `/family/kids`~~ → hecho (2026-12-25): rutas `/family/kids` y `/family/kids/[id]` eliminadas por decisión del usuario.
- Chips de filtro para el feed de staff (`/`).

## Modelo de datos

Sin migraciones: reutiliza `parent_children` (SPEC 11), `children`/`rooms` (SPEC 10) y `users` (SPEC 09).

```ts
// data/family-kids.ts (nuevo)
export interface FamilyKidVM {
  id: string;
  fullName: string;
  relationship: "father" | "mother" | "guardian";
  ageLabel: string | null; // "3 años", null si no hay birth_date
  roomName: string | null; // "Sala Soles"
}

export async function fetchFamilyKids(
  supabase: SupabaseClient,
  userId: string,
): Promise<FamilyKidVM[]>; // join parent_children → children(→rooms); usa users.role por defensive check parent

// app/api/posts/posts-server.ts — firma ampliada (hacia atrás compatible)
export async function fetchPosts(
  supabase: SupabaseClient,
  profile: ProfileLike,
  userId: string,
  limit: number,
  offset: number,
  childId?: string | null, // solo aplica para parent; validado contra parent_children
): Promise<{ posts: PostViewModel[]; hasMore: boolean }>;
```

Convención de URL del filtro: query param `?child=<childId>` en `/family`; ausente = "Todos".

## Plan de implementación

1. Agregar ícono `sun` a `components/ui/Icon` y actualizar `Sidebar.tsx`: `FAMILY_NAV_ITEMS` con los 3 ítems del mockup + `activeItem` para `/family/daily-summary` y `/family/account`. Verificación manual: nav familia = Feed · Resumen del día · Mi cuenta, con el ítem activo correcto; nav staff sin cambios.
2. Crear `app/family/daily-summary/page.tsx` (placeholder con guard del layout). Verificación manual: parent la ve.
3. Crear `data/family-kids.ts` con `fetchFamilyKids` (join `parent_children` → `children` → `rooms`; `ageLabel` desde `birth_date`). Verificación manual: log del resultado con un parent real.
4. Ampliar `fetchPosts` con `childId` (filtrado `tagged` + `announcements` del niño; `daycareWide` intacto) y el Route Handler `GET /api/posts` con validación del param (solo parent dueño del niño). Verificación manual: `/api/posts?childId=` devuelve solo posts de ese niño (+ generales); `childId` ajeno → ignorado; staff → ignorado.
5. Crear `components/feed/FamilyKidChips.tsx` (server) y conectarlo en `app/family/page.tsx`: lee `searchParams` (promesa, Next 16), pinta chips como links a `/family?child=…` / `/family`, y pasa `childId` a `FeedPosts`. Verificación manual: click en un chip re-renderiza el feed filtrado; "Todos" restaura; "Cargar más" respeta el filtro.
6. Crear `app/family/account/page.tsx`: tarjeta de perfil (email de sesión + meta de parentescos), MIS HIJOS con `fetchFamilyKids`, toggles estáticos (client component), filas sin link y botón Cerrar sesión. Verificación manual: datos reales del parent. Guard solo parents (layout/proxy); vista staff en spec futuro.
7. Verificación E2E con Playwright (dev server, parent real): nav nueva, chips filtrando el feed, pantalla de cuenta completa según mockup, staff sin regresiones en `/`, `/avisos`, `/kids`. Screenshots en `.playwright-mcp/`.
8. `pnpm lint` + `npx tsc --noEmit` sin errores; actualizar `supabase/README.md` (param `childId`).

## Criterios de aceptación

- [x] El sidebar familia muestra exactamente: Feed → `/family`, Resumen del día → `/family/daily-summary`, Mi cuenta → `/family/account`; sin ítem "Niños"; el ítem activo se resalta correctamente en cada ruta. _(Evidencia: `Sidebar.tsx` + Playwright.)_
- [x] `/family/daily-summary` es accesible solo para parents y muestra el placeholder "Próximamente"; staff → redirect. _(Evidencia: Playwright con ambos roles.)_
- [x] `/family` muestra arriba la fila de chips con un chip por cada niño de `parent_children` (iniciales + color derivado) y el chip "Todos", al estilo del mockup `familia-feed.dc.html`. _(Evidencia: Playwright vs mockup.)_
- [x] Click en el chip de un niño filtra el feed a sus posts (etiquetados con él + announcements de su sala + generales de la guardería), vía `/family?child=<childId>` re-renderizado en server. _(Evidencia: Playwright — comparación de listas antes/después.)_
  - ✅ **Fix aplicado (2026-12-25):** bug pre-existente de SPEC 14 en la rama multiRoom de `fetchPosts` (`app/api/posts/posts-server.ts`) — el filtro embed `.in("post_rooms.room_id", roomList)` sin `!inner` era no-op para las filas padre en PostgREST (se colaban announcements de salas ajenas). Corregido a `.select("id, post_rooms!inner(room_id)")` en la query de ids; re-verificado E2E (parent en Sala Nubes ya no ve el announcement "toda la sala Soles": 2 posts, API `/api/posts` ids `…4f28a1` + `…000102`). Screenshot: `.playwright-mcp/spec15-feed-filtro-sin-leak.png`.
- [x] "Todos" restaura el feed completo exactamente igual al comportamiento actual de SPEC 12. _(Evidencia: Playwright.)_
- [x] `GET /api/posts?childId=` con un niño que no es del parent (o siendo staff) devuelve el feed sin filtrar (param ignorado), sin error 500. _(Evidencia: fetch manual con sesión de cada rol.)_
- [x] "Cargar más" dentro de un filtro por niño sigue trayendo la siguiente página ya filtrada. _(Evidencia: código — `FeedList.tsx` conserva `childId` en el fetch de `loadMore`; E2E no disponible: el parent real solo tiene 3 posts, `hasMore=false`, sin segunda página.)_
- [x] `/family/account` muestra: tarjeta de perfil (iniciales, nombre, email real de sesión, meta "Mamá/Papá/Tutor de …" con los nombres reales), sección MIS HIJOS con los niños reales de `parent_children` (nombre + edad/sala), toggles de notificaciones conmutables (estado local), filas "Cambiar contraseña"/"Ayuda y soporte" sin navegación, y botón Cerrar sesión que desloguea → `/auth/login`. _(Evidencia: Playwright + screenshot comparado con `familia-cuenta.dc.html`.)_
- [x] Ningún dato de niños en chips, MIS HIJOS o el meta del perfil proviene de mocks; todo sale de la BD vía `parent_children`/`children`. _(Evidencia: código — solo `fetchFamilyKids`/server client.)_
- [x] `/family/account` es solo parents (guard del layout familia/proxy, SPEC 13); sin sesión → login. Staff verá una vista propia en otro spec (fuera de este). _(Evidencia: Playwright.)_
- [x] ~~`/family/kids` y `/family/kids/[id]` siguen funcionando por URL~~ (obsoleto: rutas eliminadas por decisión del usuario; 404 esperado). _(Evidencia: `git rm`, tsc OK.)_
- [x] `pnpm lint` y `npx tsc --noEmit` sin errores.
- [x] `supabase/README.md` documenta el param `childId` de `GET /api/posts`.

## Decisiones

- **Sí:** nav familia con 3 ítems y placeholder para resumen del día (decisión del usuario, opción recomendada elegida): coincide con el mockup sin bloquear el spec en `daily_summaries`, que no existe.
- **Sí:** quitar el link "Niños" (decisión del usuario); **posteriormente** se eliminaron las rutas `/family/kids` (2026-12-25): el parent usa el feed con chips y MIS HIJOS en `/family/account`.
- **Sí:** filtrado por chip vía query param `?child=` y re-render server (decisión del usuario: param en la API): el filtrado real ocurre en `fetchPosts` (server), correcto con paginación; la UI no duplica lógica de cliente.
- **Sí:** los posts generales de la guardería (`daycareWide`) se mantienen al filtrar por un niño: son comunicados para todos; filtrarlos dejaría un feed confuso. "Todos" = comportamiento de SPEC 12 sin cambios.
- **Sí:** param `childId` ignorado (no 400) si el niño no pertenece al parent: degradación suave, sin superficie de error nueva; la validación real es `parent_children`.
- **Sí:** pantalla Mi cuenta completa en este spec (decisión del usuario): perfil, MIS HIJOS real, toggles estáticos y logout.
- **Sí:** toda la información de los niños viene directo de la BD (`parent_children` → `children`, aclaración del usuario): los niños ya están vinculados a los padres registrados; cero mocks en las pantallas nuevas.
- **Sí:** toggles de notificaciones solo estado local (sin persistencia): `daily_summaries` no existe y los campos de `users` siguen sin usarse; persistirlos es trivial cuando aterrice el spec de resumen/notificaciones.
- **No:** pantalla real de resumen del día: requiere la tabla `daily_summaries` (propia spec futura, ya identificada en SPEC 14 como pendiente).
- **No:** editar perfil, cambiar contraseña ni ayuda y soporte: filas estáticas del mockup; cada una en su spec si aterriza.
- **No:** chips de filtro en el feed de staff (`/`): el mockup de staff no los tiene.

## Riesgos

| Riesgo                                                                                                     | Mitigación                                                                                                                                                                                       |
| ---------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `fetchPosts` ya tiene una lógica de merge delicada (SPEC 12); tocar `childId` puede romper el caso "Todos" | El param es opcional y su default reproduce el flujo actual; los branches con `childId` solo modifican los `in()` de `tagged` y `roomList`; E2E compara "Todos" contra el comportamiento previo. |
| `searchParams` en Next 16 es una promesa y `/family` es dinámica                                           | La página ya vive tras `<Suspense>` (patrón actual); leer `await searchParams` en el server component, sin sorpresas de `cacheComponents` (verificar contra docs locales de Next 16).            |
| Parent con muchos niños satura la fila de chips                                                            | `flex-wrap` como en el mockup; caso real esperado ≤ 3.                                                                                                                                           |
| `birth_date` ausente o futura en `children`                                                                | `ageLabel` null → se muestra solo la sala; edad calculada con clamp a ≥ 0.                                                                                                                       |
| Staff navegando por URL a `/family/account` o `/family/daily-summary`                                         | Guard del layout familia (SPEC 13/proxy, solo parents). Vista propia de staff (Mi cuenta) en spec futuro.                                                                                                   |
| Un parent sin hijos vinculados (sin filas en `parent_children`)                                            | Chips no se renderizan; MIS HIJOS muestra "Aún no tienes niños vinculados"; el meta del perfil queda solo con el nombre.                                                                         |

## Qué **no** está en este spec

- Pantalla real de resumen del día y la tabla `daily_summaries`.
- Editar perfil, cambiar contraseña, ayuda y soporte.
- Persistencia de preferencias de notificaciones.
- ~~Eliminación de las rutas `/family/kids`~~ (incluida en este spec, 2026-12-25).
- Filtros por niño en el feed de staff.

Cada uno, si aterriza, va en su propio spec.
