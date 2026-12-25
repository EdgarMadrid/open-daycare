# SPEC 17 — Vista de detalle de publicación (`/posts/[id]`)

> **Estado:** approved
> **Depende de:** SPEC 12 (feed real: `posts`/`comments`/`reactions`/`post_photos` + API `/api/posts`), SPEC 13 (layouts por rol + guard), SPEC 15 (feed familia con filtro `?child=`)
> **Fecha:** 2026-12-25
> **Objetivo:** Agregar una página de detalle de publicación en `/posts/[id]` según el mockup `references/Open-DayCare/pantallas/detalle-publicacion.dc.html`, accesible con click en cualquier post del feed (staff y familia), con reacciones y comentarios paginados — sin edición en el detalle.

## Alcance

**Incluye:**

- **Ruta única `app/posts/[id]/page.tsx`:** Server Component con guard de sesión; parents solo ven posts que les corresponden por rol (misma lógica de acceso del feed, 404 si no es visible). Vive fuera de `app/family/`, así el AppShell/Sidebar se renderiza según el rol.
- **Acceso desde el feed:** `PostCard` pasa a ser `Link` a `/posts/[id]`; los controles del footer usan `stopPropagation`/`preventDefault`.
- **Feed simplificado (decisión del usuario):** footer del `PostCard` pasa a resumen "N reacciones · M comentarios", **sin** comentarios inline en el feed. La lógica de `CommentsSection` se reutiliza en el detalle. **Edit/delete del staff permanecen solo en el feed.**
- **Detalle según mockup (solo lectura + interacciones, sin edición — decisión del usuario):**
  - "Volver al feed" **según rol**: staff → `/`, parent → `/family` (preservando `?child=<childId>` si venía filtrado).
  - Tarjeta grande: avatar, nombre del niño, hora + autor + sala, pill de tipo, cuerpo completo, foto(s) con `PhotoGrid` + viewer fullscreen existente.
  - Fila de reacciones: **avatares reales** (hasta 3, join `reactions → users`) + "A N personas les gusta".
  - "Me encanta" (toggle real en `reactions`, optimista; activo = relleno naranja) y "Comentar" (foco el input).
  - **Sin** botones de editar/eliminar en el detalle (ni para staff). Esas acciones viven únicamente en el footer del feed.
- **Comentarios:** lista completa estilo mockup (autor + rol + hora + cuerpo), paginada: **20 por página**, "Cargar más" (más antiguos primero). Input sticky con avatar y envío optimista. Ambos roles comentan.
- **API:**
  - `fetchPostById(supabase, profile, userId, postId, commentLimit, commentOffset)` en `posts-server.ts`, validando visibilidad por rol.
  - `GET /api/posts/[id]?commentLimit=20&commentOffset=0` (convive con el PATCH existente). Máx 50 por página.
  - Mutaciones de comentarios/reacciones reutilizan los endpoints/inserts actuales del feed. El PATCH de edición no cambia y no se expone en el detalle.
- **Actualización de `supabase/README.md`** con el nuevo GET.

**Fuera del alcance (specs futuros):** edición/borrado desde el detalle (queda en el feed), notificaciones push, comentarios anidados, editar/eliminar comentarios, viewer nuevo, cambios de esquema.

## Modelo de datos

Sin migraciones. Solo se amplía el select de reacciones.

```ts
// app/api/posts/posts-server.ts
export async function fetchPostById(
  supabase: SupabaseClient,
  profile: ProfileLike,
  userId: string,
  postId: string,
  commentLimit = 20,
  commentOffset = 0,
): Promise<PostViewModel | null>;

// data/posts.ts — PostViewModel gana campo opcional:
//   reactionUsers?: string[] // full_name de hasta 3 usuarios que reaccionaron
```

## Plan de implementación

1. Ampliar `POST_SELECT`/`toViewModel` para traer reacciones con `users(full_name)` (hasta 3) y exponer `reactionUsers`. Verificación: `GET /api/posts` sin regresión.
2. Crear `fetchPostById` con visibilidad por rol (staff: su guardería; parent: etiquetados con sus hijos, announcements de sus salas, generales de la guardería). Verificación: parent no ve posts ajenos (404).
3. Agregar `GET` a `app/api/posts/[id]/route.ts`: sesión + perfil + paginación de comentarios. Verificación: curl con sesión de ambos roles.
4. Crear `app/posts/[id]/page.tsx`: guard + render server de la tarjeta del mockup (sin acciones de edición).
5. Crear `components/feed/PostDetailInteractions.tsx` (client): "Me encanta", "Comentar", lista paginada con "Cargar más" e input sticky optimista (refactor de `CommentsSection` a módulo compartible).
6. `PostCard` como link + footer resumen, quitando comentarios inline del feed; el edit/delete del staff queda intacto en el footer del feed. Verificación: navegación y "Volver" con `?child=` preservado.
7. Actualizar `supabase/README.md`.

## Acceptance criteria

- [x] Click en cualquier post del feed de staff (`/`) navega a `/posts/<id>` con los datos reales. *(ronda 1 ✅; ronda 2 ❌ regresión del fix del proxy; ronda 3 ✅ tras early-return de `/posts` antes del bloque cross-role: click en post ANUNCIO desde `/` → `/posts/1044b7c3…` sin redirect, y `GET /posts/<id>` directo con sesión staff → 200, `redirected: false` — ver Verificación, ronda 3)*
- [x] Click en cualquier post del feed de familia (`/family`) navega a `/posts/<id>`. *(verificado en runtime, ronda 2: click en post COMIDA desde `/family` → `/posts/00000000-…-102`, sin redirect)*
- [x] El detalle muestra avatar, nombre, hora + autor + sala, pill de tipo, cuerpo y foto(s) con viewer fullscreen (Escape y flechas funcionan). *(Header compartido del feed: autor + hora + pill; sala/niños en la línea "Para: …" — patrón aceptado en SPEC 12.)*
- [x] Fila de reacciones con hasta 3 avatares reales + "A N personas les gusta".
- [x] "Me encanta" hace toggle real en `reactions` con update optimista.
- [x] "Comentar" enfoca el input.
- [x] Comentarios paginados 20/página con "Cargar más" funcional.
- [x] Staff y parents comentan desde el input sticky; persiste tras recargar. *(staff: ronda 1; parent: ronda 2 — comentario insertado vía Enter, confirmado en SQL y visible tras reload; luego borrado en cleanup)*
- [x] "Volver al feed" → `/` para staff, `/family` para parent (con `?child=` preservado si aplica). *(ronda 3 ✅ cadena completa: `/family?child=3da12313…` → click en post → `/posts/<id>?child=3da12313…` → "Volver al feed" → `/family?child=3da12313…` — `PostCard` propaga `?child=` vía `useSearchParams`; sin filtro, links limpios y "Volver" → `/family`; staff → `/`)*
- [x] El detalle **no** muestra botones de editar/eliminar, tampoco para staff; esas acciones solo existen en el footer del feed y siguen funcionando ahí. *(ronda 2: Guardar → PATCH 200 OK persistido en BD + feed actualizado, URL constante en `/`; Cancelar, overlay y pills de tipo cierran/cambian sin navegar; detalle sin acciones verificado en runtime y por código — `page.tsx` no renderiza canEdit/Editar/Eliminar)*
- [x] Parent por URL a un post que no le corresponde ve 404; no autenticado → login. *(ronda 2: parent a `/posts/a1da30b3…` (photo de sala sin tags) → 404 real, guard de la página sin máscara del proxy; sin sesión → `/auth/login`)*
- [x] Footer del `PostCard` en el feed muestra resumen y ya no renderiza comentarios inline.
- [x] `GET /api/posts/[id]?commentLimit=&commentOffset=` devuelve post + página de comentarios (máx 50).
- [x] `supabase/README.md` documenta el endpoint.

## Decisiones

- **Sí:** ruta única `/posts/[id]` para ambos roles — el guard y Sidebar por rol ya existen (SPEC 13).
- **No:** rutas espejo `/posts/[id]` + `/family/posts/[id]` — duplicaría lógica.
- **Sí:** feed simplificado a resumen — el detalle concentra la interacción.
- **Sí:** avatares reales de reacciones (hasta 3) — el mockup los muestra y el join es barato.
- **Sí:** comentarios paginados 20/página — consistente con el feed.
- **Sí:** ambos roles comentan (schema lo permite).
- **Sí:** "Volver" por rol, no referer — determinista.
- **No:** edición/borrado en el detalle — decisión del usuario (2026-12-25): el detalle es solo lectura + interacciones; el staff edita desde el feed con `EditPostModal`.
- **Sí:** validación de visibilidad por rol — el detalle no es un bypass del filtrado del feed.

## Qué **no** está en este spec

- Edición/borrado desde el detalle (queda en el feed).
- Respuestas anidadas a comentarios (otro spec si aterriza).
- Editar/eliminar comentarios propios.
- Notificaciones de nuevo comentario más allá de los triggers de `activity` existentes.
- Cualquier cambio al esquema de la base de datos.

## Verificación (spec-verifier, 2026-12-25)

9/14 criterios verificados ✅ en runtime (staff, dev server + Playwright + SQL en Supabase). Dos bloqueos de código impiden cerrar el resto:

1. **Parents no llegan a `/posts/[id]`** — `utils/supabase/proxy.ts` (redirect cross-role de SPEC 13, líneas 88-99) computa `isStaffArea = !path.startsWith("/family")`, así que `/posts/*` cuenta como área staff y todo parent es redirigido a `/family` (307) antes de que el guard de la página corra. Afecta: click desde `/family`, "Volver al feed" parent, comentarios de parent y el 404 de parent (la lógica de visibilidad de `fetchPostById` es correcta — la API, que el proxy sí deja pasar, devuelve 404 para posts ajenos con sesión parent). **Fix sugerido:** tratar `/posts` como ruta compartida, p. ej. `const isStaffArea = !path.startsWith("/family") && !path.startsWith("/posts");` (mismo criterio que el guard por rol de la página ya implementa).
2. **Editar en el feed roto por el Link** — `PostCard` pasó a ser `<Link>` y `EditPostModal` se renderiza dentro del `<a>`; el div interno del modal solo hace `stopPropagation` (`EditPostModal.tsx:64-66`), sin `preventDefault`, así que clicks en Guardar/Cancelar siguen el href nativamente: navegan a `/posts/<id>` y el `PATCH` se aborta (`net::ERR_ABORTED`, verificado en network). El botón "Editar" del footer sí está correcto (`preventDefault` + `stopPropagation`). **Fix sugerido:** `event.preventDefault()` además de `stopPropagation` en el div interno del modal (y en el overlay de cierre), o renderizar el modal fuera del `<Link`. Nota: no existe acción "Eliminar" en la app (nunca estuvo en alcance).

Otros hallazgos menores (sin bloqueo): el Enter del input de comentarios funciona con eventos de teclado reales; `CommentsSection.tsx` quedó sin consumidores (código muerto tras el refactor a `utils/comment-submit.ts`); el viewer fullscreen verificado con clicks/teclado reales (Escape cierra, ←/→ navegan, dots correctos).

## Verificación ronda 2 (spec-verifier, 2026-12-25, tras fixes + refactor de fidelidad)

Re-verificado en runtime (Playwright, dev server, SQL en Supabase) tras: fix del proxy (`/posts` compartida), fix `preventDefault` del `EditPostModal`, y el refactor `PostDetailInteractions` → `PostDetailActions` + `PostDetailComments` (comentarios fuera de la tarjeta). Estado: **12/14** ✅, 1 ❌ (regresión), 1 parcial.

### Criterios cerrados en esta ronda

- **Criterio 2 ✅** — parent en `/family` → click en post COMIDA → URL `/posts/00000000-0000-0000-0000-000000000102`; el proxy ya no redirige a parents.
- **Criterio 8 ✅** — parent comenta desde el input sticky (Enter real): insert confirmado en SQL (id `79beb3e1…`, autor `Edgar Madrid Julio`, role `parent`), visible tras reload completo, luego borrado en cleanup. Staff ya verificado en ronda 1.
- **Criterio 10 ✅** — modal de edición: click Guardar → `PATCH /api/posts/1044b7c3…` **200 OK** (antes `ERR_ABORTED`), body persistido en BD, feed actualizado optimistamente, URL constante en `/`; Cancelar, overlay de cierre y pills de tipo (click en "Actividad": selección local, sin navegación) todos con `preventDefault`. Detalle sin editar/eliminar en runtime + código (`page.tsx` no renderiza acciones; grep sin matches en los componentes del detalle). "Eliminar" sigue sin existir (fuera de alcance).
- **Criterio 11 ✅** — parent por URL a `/posts/a1da30b3…` (photo de sala sin tags, no visible por rol) → **404** real de la página, sin máscara del proxy; sin sesión, `/posts/<id>` → `/auth/login`.
- **Criterios 3–7 re-verificados contra la estructura nueva ✅** — detalle: header (autor + hora + pill) + "Para: …" + cuerpo; fila de reacciones con 2 avatares + "A 2 personas les gusta" (singular/plural correcto); "Me encanta" toggle real con BD verificada antes/después (2→1→2, restaurado), estilos activos exactos (`#FBD8CC`/`#F2A78E`/`#D9583C`, corazón fill `#D9583C`) e inactivos (`#FFFDF9`/`#ECE0D0`/`#6E6359`); "Comentar" → `document.activeElement === #comment-input` (nuevo mecanismo `getElementById` funciona, con `scrollIntoView`); viewer fullscreen abre + Escape cierra (flechas: `PhotoGrid` intacto, verificado en ronda 1); paginación: +21 comentarios SQL de prueba → "COMENTARIOS · 23", 20 burbujas → "Cargar más" (`GET ?commentLimit=20&commentOffset=20` → 200) → 23, botón desaparece → **cleanup: 21 borrados**.

### Bloqueos y regresiones pendientes

1. **REGRESIÓN — criterio 1 (staff no llega al detalle).** El fix aplicado (`proxy.ts:90`: `isStaffArea = !path.startsWith("/family") && !path.startsWith("/posts")`) desbloqueó a parents pero **invirtió el problema para staff**: con `staff=true` e `isStaffArea=false`, `staff === isStaffArea` es false → redirect. Verificado en runtime: request con sesión staff a `GET /posts/<id>` → **307, `location: /`**; `goto` aterriza en `/`; click en post del feed de staff no navega (307 instantáneo). En ronda 1 este criterio estaba ✅. **Fix correcto:** `/posts` debe ser compartida para AMBOS roles — salir del bloque cross-role antes de computarlo, p. ej.:
   ```ts
   // `/posts/*` (SPEC 17) es compartida: el guard por rol vive en la página.
   if (path.startsWith("/posts")) {
     return supabaseResponse;
   }
   const isStaffArea = !path.startsWith("/family");
   ```
   (mientras `isStaffArea` siga usándose para el resto de rutas staff: `/`, `/kids`, `/avisos`, `/mi-cuenta`).
2. **Criterio 9 parcial — `?child=` se pierde en la cadena feed → detalle.** La página preserva el filtro cuando lo recibe (verificado: backHref `/family?child=<uuid>`, click navega a `/family?child=<uuid>`), pero el flujo real lo rompe: `PostCard.tsx:22` linkea `/posts/${post.id}` **sin propagar `?child=`**, así que entrando desde `/family?child=<uuid>` el detalle nunca ve el filtro y "Volver" manda a `/family` sin él. **Fix sugerido:** que `PostCard` reciba el filtro activo (prop desde `FeedList` o `useSearchParams()`) y lo anexe al href cuando existe. La mitad sin filtro (parent → `/family`, staff → `/` de ronda 1) está verificada.
3. **Sidebar de staff para parent en el detalle (fidelidad/alcance, sin criterio propio).** `AppShell` defaultea `variant="staff"` (`AppShell.tsx:12`) y `page.tsx:25` no pasa `variant`, así que el parent en `/posts/<id>` ve el sidebar de STAFF: "Nueva publicación", Niños → `/kids`, Avisos, Mi cuenta → `/mi-cuenta` (verificado en runtime con usuario `Edgar Madrid Julio / Parent`). Contradice el alcance ("el AppShell/Sidebar se renderiza según el rol") y el mockup `detalle-publicacion.dc.html` (sidebar de familia: Feed / Resumen del día / Mi cuenta). Los links staff además rebotan vía proxy al clickearlos. Inalcanzable en ronda 1 (parents no llegaban). **Fix sugerido:** resolver el perfil antes del shell y pasar `<AppShell variant={isParent ? "family" : "staff"}>` (mover `AppShell` dentro de `PostDetailContent` o levantar el perfil al wrapper).
4. **Ambiente (sin bloqueo, reportado):** la consola de Playwright escribe `.playwright-mcp/console-*.log` dentro del workspace → watcher de Turbopack recompila en loop perpetuo (~400ms/ciclo, "Fast Refresh rebuilding" continuo). No rompió la verificación, pero conviene ignorar `.playwright-mcp/` en el watcher o mover el output del MCP fuera del proyecto.

### Fidelidad visual del bloque de comentarios vs mockup

Comparado con `references/Open-DayCare/pantallas/detalle-publicacion.dc.html` por estilos computados (sin capacidad de visión en la sesión; screenshot de referencia guardado en `.playwright-mcp/spec17-r2-detail-comments.png`). **Todos los valores medidos coinciden exacto:**

| Elemento | Mockup | App (computed) |
| --- | --- | --- |
| Heading "COMENTARIOS · N" | 12.5px, 800, tracking .8px, #8A7C6D, margin 24px 0 14px | idéntico ✓ |
| Burbuja | border #ECE0D0, radius 14px, padding 12px 15px, bg #FFFDF9 | idéntico ✓ |
| Avatar de burbuja | 38px circular | 38px circular ✓ |
| Nombre | 800, 14px, #3F362E | idéntico ✓ |
| Rol | 12px, #A89A8B | idéntico ✓ |
| Hora | 12px, #A89A8B, derecha (spacer flex) | idéntico ✓ |
| Cuerpo | 14.5px, #4A4038, line-height 1.45 | idéntico ✓ |
| Input sticky | sticky bottom 0, bg #F6ECDF; input radius 14px, border #ECE0D0, blanco, 15px | idéntico ✓ |
| Botón enviar | 46×46, radius 14px, gradient #F4977E→#EE8164 | idéntico ✓ |

Divergencia textual menor: `roleLabel` usa "· familia" para parent (mockup: "· mamá") — etiqueta genérica razonable; "· maestra" coincide. Estructura según refactor confirmada: `</article>` cierra tras `PostDetailActions`; `PostDetailComments` (heading + burbujas + sticky input) renderiza FUERA de la tarjeta, como el mockup.

### Notas de verificación

- Next.js 16: `page.tsx` usa `await io()` de `next/cache` + `<Suspense>` con fallback — validado contra docs actuales de Next 16 (`cacheComponents`), correcto. Convención `proxy` (no `middleware`) intacta.
- Datos de prueba creados y limpiados: texto del post `1044b7c3…` editado y restaurado ("un nuevo dia."); comentario de parent (`79beb3e1…`) insertado y borrado; reacción del parent toggled off/on (BD restaurada a 2 reacciones); 21 comentarios de paginación insertados y borrados (post `…102` vuelve a sus 2 comentarios originales).
- El comentario "super" (parent, preexistente) no fue creado en esta ronda — no se tocó.

## Verificación ronda 3 (spec-verifier, 2026-12-25, tras los 3 fixes post-ronda 2)

Re-verificado en runtime (Playwright + dev server) tras: (1) early-return de `/posts` en `proxy.ts` ANTES del bloque cross-role (con `isStaffArea = !path.startsWith("/family")` restaurado para el resto de rutas), (2) `PostCard` propaga `?child=` vía `useSearchParams()`, y (3) `AppShell` movido dentro de `PostDetailContent` con `variant={isParent ? "family" : "staff"}`. `tsc --noEmit` y `pnpm run build` ya en verde. Estado: **14/14 ✅ — spec cerrado.**

### Criterios cerrados en esta ronda

- **Criterio 1 ✅ (regresión ronda 2 corregida)** — staff en `/` → click en post ANUNCIO (`1044b7c3…`) → aterriza en `/posts/1044b7c3…`; la cadena de red no contiene ningún 307. Request directo con sesión staff: `fetch('/posts/<id>', { redirect: 'manual' })` → **200, `redirected: false`, sin `location`** (ronda 2: 307 → `/`). El early-return trata `/posts` como compartida para ambos roles y el guard por rol sigue viviendo en la página.
- **Criterio 9 ✅ (completo, cadena con filtro)** — parent en `/family` → chip "Fraid" → `/family?child=3da12313-1f3b-4309-896d-1849a9ce91bc` → los links de `PostCard` ahora llevan `?child=` → click en post → `/posts/1044b7c3…?child=3da12313…` → "Volver al feed" (href `/family?child=3da12313…`) → vuelve a `/family?child=3da12313…`. Filtro preservado en TODA la cadena. Sin filtro: links `/posts/<id>` limpios, "Volver" → `/family`. Staff: "Volver al feed" href `/` → navega a `/`.
- **Sidebar por rol ✅ (hallazgo 3 ronda 2 corregido)** — parent en `/posts/<id>`: sidebar de FAMILIA (Feed → `/family`, Resumen del día, Mi cuenta); búsqueda de "Nueva publicación"/"Niños"/"Avisos" en la página: **cero matches** (screenshot `.playwright-mcp/spec17-r3-parent-detail-family-sidebar.png`). Staff en `/posts/<id>`: sidebar de staff (Feed/Niños/Avisos + "Nueva publicación", screenshot `.playwright-mcp/spec17-r3-staff-detail.png`).

### Sanity post-fix (criterios 2 y 11 — sin regresiones del cambio del proxy)

- **Criterio 2 ✅** — parent: `fetch('/posts/1044b7c3…', { redirect: 'manual' })` (post visible) → 200, `redirected: false` — el proxy sigue dejando pasar a parents; la navegación por click desde `/family` funcionó en la cadena del criterio 9.
- **Criterio 11 ✅** — parent por URL a `/posts/a1da30b3…` (FOTO de sala sin tags, presente en el feed staff y ausente en el feed parent con y sin filtro) → **404 real** ("This page could not be found."), la URL no es enmascarada por el proxy; sin sesión, `/posts/<id>` → `/auth/login`.

### Spot-check del detalle (post-fix, sin SQL)

Nada roto tras el movimiento del `AppShell`: pill COMIDA/ANUNCIO, "Para: familias de Lucía, Fraid", cuerpo completo; `PhotoGrid` renderiza la foto del ANUNCIO (1 img); fila de reacciones con 2 avatares reales + "A 2 personas les gusta"; "Me encanta" toggle visual `aria-pressed` true → false → true con contador 2 → 1 → 2 (reacción del parent restaurada in situ, neto cero); "Comentar" → `document.activeElement === INPUT#comment-input` ("Escribí un comentario…"); "COMENTARIOS · 2" renderiza FUERA del `<article>` (estructura del mockup); comentarios "¡Qué buen momento!" (maestra) y "super" (familia) visibles.

### Validación Next.js (Context7, docs actuales)

`useSearchParams` en `PostCard` (introducido por el fix del criterio 9): con `cacheComponents` el hook requiere `<Suspense>` en rutas prerenderizadas, salvo cuando la ruta lee request data (cookies) — ambos feeds (`app/page.tsx`, `app/family/page.tsx`) envuelven el feed en `<Suspense fallback={<FeedSkeleton />}>` y resuelven perfil vía cookies, así que el boundary se renderiza a request time con los search params reales; `pnpm run build` en verde lo confirma. Convención `proxy` (no `middleware`) intacta; el early-return de `/posts` replica el patrón existente de `/api` (rutas que gestionan su propio auth).

### Ambiente

`.playwright-mcp/console-*.log` sigue disparando recompilaciones del watcher de Turbopack (ídem ronda 2; sin bloqueo). Sin datos de prueba creados en la BD: el único toque fue el toggle de la reacción del parent en el post `…102`, restaurada al estado original (2 reacciones).
