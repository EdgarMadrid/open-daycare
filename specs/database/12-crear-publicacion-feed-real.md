# SPEC 12 — Publicaciones reales con fotos, feed real filtrado por rol y interacciones (reacciones y comentarios)

> **Estado:** Implemented
> **Depende de:** SPEC 07 (modal "Nueva publicación" + `FeedList` existentes), SPEC 09 (tabla `users` + usuario staff de prueba), SPEC 10 (tablas `rooms`/`children`), SPEC 11 (`parent_children` + padres registrados), SPEC 08 (patrón de migraciones)
> **Fecha:** 2026-12-20
> **Objetivo:** El modal "Nueva publicación" publica posts reales en Supabase (con hasta 4 fotos reales en Storage o sin fotos), el feed del home lee posts reales de la BD filtrados por rol (staff ve todo; padres solo sus hijos + anuncios de su sala) con paginación "Cargar más", y las reacciones (❤️ toggle) y comentarios (lista inline 1 nivel) pasan a ser funcionales.

## Alcance

**Incluye:**

- Migración `supabase/migrations/0007_create_posts_feed.sql` que crea:
  - Enum `post_type` (`meal`, `nap`, `activity`, `achievement`, `announcement`, `photo`) según el schema de referencia, con `photo` agregado (decisión del usuario).
  - Tabla `posts` (`id uuid PK`, `author_id uuid FK → users not null`, `room_id uuid FK → rooms nullable` — solo se setea en posts de sala, `type post_type not null`, `title text nullable`, `body text not null`, `published_at timestamptz not null default now()`, `created_at`/`updated_at timestamptz not null default now()`).
  - Tabla `post_children` (`post_id uuid FK → posts`, `child_id uuid FK → children`, PK compuesta).
  - Tabla `post_photos` (`id uuid PK`, `post_id uuid FK → posts not null`, `url text not null`, `width int nullable`, `height int nullable`, `position int not null default 0`, `created_at timestamptz not null default now()`).
  - Tabla `reactions` (`id uuid PK`, `post_id uuid FK → posts not null`, `user_id uuid FK → users not null`, `type text not null default 'love'`, `created_at timestamptz not null default now()`, UNIQUE (`post_id`, `user_id`)).
  - Tabla `comments` (`id uuid PK`, `post_id uuid FK → posts not null`, `author_id uuid FK → users not null`, `body text not null`, `created_at`/`updated_at timestamptz not null default now()`).
  - RLS habilitada en las 5 tablas con políticas select/insert para `authenticated` (patrón de SPEC 10/11) + política `delete` en `reactions` restringida al propio usuario (`user_id = auth.uid()`), necesaria para el toggle.
- Bucket público de Storage `post-photos` (creado una vez vía MCP/dashboard durante la implementación); archivos en `posts/{post_id}/{position}.{extension}`.
- Seed idempotente en `supabase/seed.sql`: 2 posts de texto de ejemplo del staff de prueba (uno etiquetando niños existentes del seed, uno de sala). El post de ejemplo con foto se crea **manualmente una sola vez** durante la implementación (subida vía MCP/dashboard) y se documenta en `supabase/README.md`.
- Modal real (`NewPostModal`):
  - Pills PARA cargadas de la tabla `children` (todos los niños de la guardería del staff logueado; el staff tiene acceso a la información de todos los niños de todas las salas — decisión del usuario). Sin MOCK_KIDS.
  - Los pills de sala de la tabla `rooms` (misma guardería) **reemplazan** al pill "Toda la sala" del mockup, manteniendo el mismo comportamiento excluyente: activar una sala deselecciona niños; tocar un niño desactiva la sala activa.
  - TIPO: los 7 pills existentes mapean 1:1 al enum (`Comida→meal`, `Siesta→nap`, `Actividad→activity`, `Logro→achievement`, `Ánimo→mood`, `Foto→photo`, `Anuncio→announcement`). El enum incluye `mood` (desvío registrado del schema de referencia; ver Decisiones).
  - FOTOS: tile "Agregar" abre file picker (`<input type="file" multiple accept="image/jpeg,image/png,image/webp">`); cada archivo elegido se muestra como tile con preview real e ícono ✕ para quitarlo; máx 4; validación client-side de extensión y tamaño (≤5MB c/u) con mensaje inline.
  - Publicar: envía `POST /api/posts` (FormData) y muestra spinner en "Publicar"; todo-o-nada (si falla una subida no se publica nada y muestra el error inline).
- API server-side:
  - `POST /api/posts` (Route Handler con `utils/supabase/server.ts`): valida input, inserta el post con `author_id` del usuario de sesión, inserta filas `post_children`, sube fotos a Storage con `utils/supabase/admin.ts` e inserta `post_photos` con `position` por orden; si algo falla después del insert del post, borra el post y los archivos subidos con el cliente admin (cleanup real; lección del hallazgo 2 de SPEC 11). Devuelve el post creado serializado o `{ error }`.
  - `GET /api/posts?limit=20&offset=0` (Route Handler): devuelve posts ordenados por `published_at` desc con `post_children` (niños embebidos), `post_photos` ordenadas por `position`, cantidad de reacciones, si el usuario actual reaccionó, y comentarios con nombre del autor. **Filtrado por rol** (decisión del usuario): staff/admin ven todos los posts de su guardería; parents solo los posts etiquetados con alguno de sus hijos (vía `parent_children`) + los posts de tipo `announcement` de las salas de sus hijos.
- Feed real (`app/page.tsx` + `FeedList`):
  - `page.tsx` (server) trae la primera página vía el helper server y la pasa como prop inicial; `FeedList` renderiza `PostCard` desde el view model real.
  - Botón "Cargar más" al final: pide la siguiente página a `GET /api/posts` y la agrega; se oculta cuando la página vino con menos de `limit` items.
  - `MOCK_POSTS`/`MOCK_KIDS` dejan de alimentar el feed del home (los archivos mock permanecen para las pantallas aún no migradas).
  - `PostCard` muestra: nombre real del autor + iniciales/avatar con color derivado de su nombre, hora relativa ("hace 5 min · hace 2 h · Ayer 15:40 · fecha completa si >48h", calculada en cliente con `suppressHydrationWarning`), chip del tipo, audience ("toda la sala {nombre}" o "familias de …"), texto, grid de fotos reales (1: una grande; 2: dos columnas; 3: 1 grande + 2 apiladas; 4: grilla 2×2) y viewer fullscreen (overlay con imagen grande, prev/next con teclado ←/→ y click fuera cierra) al click en una foto.
- Reacciones funcionales: el corazón de `PostCardFooter` hace toggle (insert/delete de `reactions` con el browser client de `utils/supabase/client.ts`), optimista con rollback si falla; contador = cantidad de reacciones; corazón lleno si el usuario actual ya reaccionó.
- Comentarios funcionales: "N comentarios" expande una lista inline (autor, tiempo relativo, texto) más input para escribir (Enter o botón enviar; insert vía browser client, append optimista con rollback); sin respuestas anidadas ni edición/borrado.
- Actualización de `supabase/README.md`: tablas nuevas, bucket de Storage, seed, APIs y cómo se consume desde la app.

**Fuera del alcance (para specs futuros):**

- Edición y borrado de posts publicados (el modal de edición de `PostCardFooter` sigue visual).
- RLS granular por rol en `posts` (el filtrado por rol es a nivel del handler `GET /api/posts`; un usuario autenticado con acceso directo a la API de Supabase aún puede leer todas las filas — riesgo aceptado y documentado, igual filosofía que SPEC 10/11).
- Notificaciones por email de posts (`notify_on_post`) y resúmenes diarios.
- Compresión/resize de imágenes en el server (se sube el archivo tal cual).
- Múltiples tipos de reacción (solo `love`/❤️).
- Respuestas anidadas, edición y borrado de comentarios.
- Scroll infinito automático (solo botón "Cargar más").
- `daily_summaries` y la pantalla de resumen.

## Modelo de datos

```sql
-- supabase/migrations/0007_create_posts_feed.sql
create type public.post_type as enum ('meal', 'nap', 'activity', 'achievement', 'mood', 'announcement', 'photo');

create table public.posts (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references public.users (id),
  room_id uuid references public.rooms (id),
  type public.post_type not null,
  title text,
  body text not null,
  published_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.post_children (
  post_id uuid not null references public.posts (id),
  child_id uuid not null references public.children (id),
  primary key (post_id, child_id)
);

create table public.post_photos (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts (id),
  url text not null,
  width int,
  height int,
  position int not null default 0,
  created_at timestamptz not null default now()
);

create table public.reactions (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts (id),
  user_id uuid not null references public.users (id),
  type text not null default 'love',
  created_at timestamptz not null default now(),
  unique (post_id, user_id)
);

create table public.comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts (id),
  author_id uuid not null references public.users (id),
  body text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
```

RLS (misma filosofía de SPEC 10/11; el delete de `reactions` es propio para el toggle):

```sql
alter table public.posts enable row level security;
alter table public.post_children enable row level security;
alter table public.post_photos enable row level security;
alter table public.reactions enable row level security;
alter table public.comments enable row level security;

create policy "posts_select_authenticated" on public.posts for select to authenticated using (true);
create policy "posts_insert_authenticated" on public.posts for insert to authenticated with check (true);

create policy "post_children_select_authenticated" on public.post_children for select to authenticated using (true);
create policy "post_children_insert_authenticated" on public.post_children for insert to authenticated with check (true);

create policy "post_photos_select_authenticated" on public.post_photos for select to authenticated using (true);
create policy "post_photos_insert_authenticated" on public.post_photos for insert to authenticated with check (true);

create policy "reactions_select_authenticated" on public.reactions for select to authenticated using (true);
create policy "reactions_insert_authenticated" on public.reactions for insert to authenticated with check (true);
create policy "reactions_delete_own" on public.reactions for delete to authenticated using (user_id = auth.uid());

create policy "comments_select_authenticated" on public.comments for select to authenticated using (true);
create policy "comments_insert_authenticated" on public.comments for insert to authenticated with check (true);
```

Storage: bucket `post-photos` público. El server sube con el cliente admin (no depende de políticas de Storage del usuario); la URL pública guardada en `post_photos.url` es `{SUPABASE_URL}/storage/v1/object/public/post-photos/posts/{post_id}/{position}.{ext}`.

Contratos de API:

- `POST /api/posts` — FormData: `type` (enum), `body` (string, requerido), `childIds` (repetido, opcional), `roomId` (opcional, excluyente con `childIds`), `photos` (repetido, 0–4 archivos ≤5MB jpg/png/webp). Validaciones: `body` no vacío, (`childIds` no vacío XOR `roomId` presente), tipo válido, archivos válidos. Flujo: insert `posts` → insert `post_children` → upload fotos (admin) → insert `post_photos`. Si un paso posterior falla: cleanup (delete post + objetos subidos) y `{ error }`. Éxito: `{ post: PostViewModel }`.
- `GET /api/posts?limit=20&offset=0` — autenticado. Rol del usuario desde `users` (`role`, `daycare_id`). Staff/admin: posts de su `daycare_id` (por `post_children → children → rooms → daycares`, o por `posts.room_id`, o posts de tipo `announcement` con `room_id` de su guardería). Parent: posts con algún `post_children.child_id` en `parent_children` del usuario + `announcement` de las salas de sus hijos. Embeds: `post_children(children)`, `post_photos(order position)`, conteo de `reactions`, `mineReaction` (si el usuario actual tiene fila), `comments(author: users(full_name))` ordenados por `created_at` asc. Devuelve `{ posts: PostViewModel[], hasMore }`.

View model compartido (`data/posts.ts`, nuevo, reemplaza el rol de mock-posts en el feed):

```ts
export interface PostPhotoVM {
  id: string;
  url: string;
  position: number;
}

export interface PostCommentVM {
  id: string;
  authorId: string;
  authorName: string;
  body: string;
  createdAt: string; // ISO
}

export interface PostViewModel {
  id: string;
  authorId: string;
  authorName: string;
  type: PostType; // mismos ids del modal; el enum incluye "mood" (desvío registrado)
  body: string;
  publishedAt: string; // ISO
  roomName: string | null; // solo posts de sala
  childrenNames: string[]; // etiquetados
  photos: PostPhotoVM[];
  reactionCount: number;
  reactedByMe: boolean;
  comments: PostCommentVM[];
}

export function formatRelativeTime(iso: string, now: Date): string;
// < 1 min: "ahora"; < 60 min: "hace N min"; < 24 h: "hace N h";
// mismo calendario ayer: "Ayer HH:MM"; resto: "DD/MM/AAAA" (o fecha + hora si >48h y <=7d: "DD de MES, HH:MM" — decidir en implementación con es-AR Intl)
```

Mapeo de pills del modal al enum (identificadores en inglés, UI en español): `Comida→meal`, `Siesta→nap`, `Actividad→activity`, `Logro→achievement`, `Ánimo→mood`, `Anuncio→announcement`, `Foto→photo`. El enum de la migración incluye `mood` aunque el schema de referencia no lo tiene (ver Decisiones).

## Plan de implementación

1. Crear `supabase/migrations/0007_create_posts_feed.sql` con el enum `post_type` y las 5 tablas exactas al schema de referencia (verificar contra `references.docs`: columnas, tipos, nullability, PK compuesta y UNIQUE de `reactions`). Aplicar al remoto vía MCP. Verificar: tablas con RLS activa.
2. Agregar al mismo archivo las políticas RLS (select/insert para `authenticated` en las 5 tablas + `reactions_delete_own`). Verificar con SQL: un usuario autenticado puede insertar/select; `delete` en `reactions` solo filtra filas propias.
3. Crear el bucket público `post-photos` vía MCP/dashboard. Verificar: upload manual de prueba genera URL pública accesible. Documentar en `supabase/README.md`.
4. Seed: agregar a `supabase/seed.sql` 2 posts de ejemplo del staff de prueba (uno `announcement` de sala Soles, uno etiquetando niños existentes del seed de SPEC 10), idempotente por id fijo. Crear manualmente el post de ejemplo con foto (vía MCP/dashboard: subir imagen al bucket + insertar filas `posts`/`post_photos`). Verificar: queries de control devuelven los 3 posts.
5. Crear `data/posts.ts` con `PostViewModel`, `formatRelativeTime` y el mapper DB → VM (`mapPostRow`). Test manual: mapear los posts del seed y loguear el VM.
6. Crear `app/api/posts/route.ts` con `GET` (paginación + filtrado por rol con embeds y counts) y `POST` (FormData: validaciones, insert post + post_children, upload con admin client, insert post_photos, cleanup en fallo). Test manual: `fetch` con sesión de staff publica un post con 2 fotos y sin fotos; con sesión de parent el `GET` devuelve solo lo de sus hijos + anuncios de su sala.
7. Conectar el modal: `NewPostModal` carga children y rooms (browser client, lazy al abrir), reemplaza "Toda la sala" por pills de sala, agrega file picker con previews reales (✕ para quitar, máx 4, validación de tipo/tamaño inline) y al Publicar llama `POST /api/posts` con FormData (spinner en el botón, error inline, todo-o-nada). Al éxito: cierra, resetea y el post nuevo aparece al tope del feed (refetch de primera página). Verificar: flujo completo modal → fila en BD → foto en Storage.
8. Conectar el feed: `page.tsx` (server) trae primera página con el helper server y la pasa a `FeedList`; `PostCard` renderiza el `PostViewModel` real (autor real, tiempo relativo con `suppressHydrationWarning`, grid de fotos 1/2/3/4, chip del tipo). `MOCK_POSTS` deja de alimentar el feed. Verificar: el home muestra los 3 posts del seed con sus datos reales.
9. Agregar "Cargar más" (`FeedList` pide `GET /api/posts?offset=…`) y el viewer fullscreen de fotos (overlay, prev/next, teclado, click fuera). Verificar: paginación real con >20 posts insertados de prueba; viewer navega las 4 fotos.
10. Reacciones y comentarios: toggle ❤️ optimista (insert/delete browser client), contador real, corazón lleno si `reactedByMe`; "N comentarios" expande lista inline + input con insert optimista y rollback en error. Verificar: toggle persiste tras recargar; comentario insertado aparece tras recargar.
11. Calibración visual con Playwright (desktop 1280px y móvil ~390px) del feed real, modal con previews, grid de fotos, viewer y comentarios, comparando contra `references/Open-DayCare/pantallas/` (screenshots en `.playwright-mcp/`). Correr `pnpm lint` + `npx tsc --noEmit` y actualizar `supabase/README.md`.

## Criterios de aceptación

> **Nota de verificación (2026-12-20, /verify-spec):** dos divergencias respecto al texto original, ambas por decisión posterior del usuario durante la implementación:
> 1. **4+ fotos → carrusel en vez de grilla 2×2**: los posts con **más de 3 fotos** muestran un carrusel inline (wipe, drag con mouse, dots, flechas y auto-avance cada 15s) en lugar de la grilla 2×2; click en una foto abre el viewer fullscreen. ≤3 fotos mantienen el grid del mockup. Verificado con Playwright (swipe, flechas, dots, viewer).
> 2. **El staff de prueba real es `…0011`** (`emadridpol@gmail.com`), no `…0010`; el seed resuelve autor con ese uuid.
> 3. El post de ejemplo con foto quedó en la BD (creado vía la app/API, con 2 fotos en Storage); ver supabase/README.md para recrearlo si se re-seedea.

Migración / BD:

- [x] Existe `supabase/migrations/0007_create_posts_feed.sql` que crea `post_type` (`meal`/`nap`/`activity`/`achievement`/`announcement`/`photo` + `mood`, desvío registrado) y las tablas `posts`, `post_children`, `post_photos`, `reactions`, `comments` con las columnas del schema de referencia. *(Evidencia: archivo en repo; aplicada al remoto vía MCP — `apply_migration "create_posts_feed"`; tablas verificadas con query de control.)*
- [x] `post_children` tiene PK compuesta (`post_id`, `child_id`); `reactions` tiene UNIQUE (`post_id`, `user_id`); `post_photos` tiene `position` para el orden. *(Evidencia: líneas del DDL; re-reacción de duplicados ignorada — count no sube.)*
- [x] RLS habilitada en las 5 tablas con políticas select/insert para `authenticated`; `reactions` tiene política delete restringida a `user_id = auth.uid()`. *(Evidencia: query `pg_policies` devuelve 11 políticas incluyendo `reactions_delete_own` DELETE.)*
- [x] Existe el bucket público `post-photos`; una imagen subida es accesible por URL pública. *(Evidencia: `storage.buckets` (`public=true`); URL pública de foto devolvió HTTP 200.)*
- [x] El seed deja 2 posts de texto (idempotente, ids `…101`/`…102` en `seed.sql`) y existe 1 post de ejemplo con foto real en Storage (2 fotos, creado vía la app). *(Evidencia: 3 posts en BD; archivos en `post-photos/posts/{post_id}/0.jpg` y `1.jpg`.)*

Modal:

- [x] Los pills de PARA se cargan de la tabla `children` (todos los niños de la guardería del staff, de todas las salas) y ya no de `MOCK_KIDS`. *(Evidencia: `components/feed/NewPostModal.tsx` — select de `children` con browser client; snapshot muestra pills Lucía/Fraid reales.)*
- [x] Los pills de sala (de la tabla `rooms` de la guardería) reemplazan a "Toda la sala"; activar una sala deselecciona niños y tocar un niño desactiva la sala. *(Evidencia: snapshot con Soles activo tras click (Lucía deseleccionada); `toggleRoom`/`toggleKid` limpean el otro grupo.)*
- [x] Se puede elegir solo sala (post con `room_id`), solo niños, o ambos excluyentes; no se puede publicar sin destinatario ("Elegí al menos un destinatario"). *(Evidencia: exclusividad verificada en UI; `POST /api/posts` rechaza ambos a la vez y sin destinatario.)*
- [x] "Agregar" abre el file picker; cada archivo elegido muestra preview real con ✕ para quitarlo; máximo 4; jpg/png/webp hasta 5MB c/u; un archivo inválido muestra mensaje inline y no se agrega. *(Evidencia: `browser_file_upload` → preview `img[alt^="Foto"]`; validaciones en `addFiles` con mensajes inline.)*
- [x] Al Publicar con datos válidos el botón muestra spinner, se llama `POST /api/posts` y, si todo sale bien, el modal se cierra y el post aparece al tope del feed sin recargar. *(Evidencia: spinner condicional en el botón; post publicado apareció con "ahora" sin reload; fila `room_id` correcta en BD.)*
- [x] Si la API falla, se muestra error inline y el modal no se cierra; si falla después de insertar el post, en la BD no queda el post huérfano (cleanup con cliente admin en `route.ts`; verificado por revisión de código — la ruta de fallo no se provocó en runtime). *(Evidencia: `cleanup()` en `app/api/posts/route.ts` borra archivos + post_children + post; error inline en el modal.)*

API / BD resultante:

- [x] Un post etiquetado genera 1 fila en `posts` + N filas en `post_children` (seed `…102`: 2 niños); un post de sala genera `room_id` seteado y 0 filas en `post_children`. *(Evidencia: query de control con count; no hay 3er niño en el seed de prueba — la lógica inserta una fila por `childIds`.)*
- [x] Las fotos subidas viven en `post-photos/posts/{post_id}/{position}.{ext}` y sus URLs públicas están en `post_photos.url` con `position` 0..n-1. *(Evidencia: upload de 2 fotos vía API devolvió URLs con position 0/1; HTTP 200.)*
- [x] `GET /api/posts` ordena por `published_at` desc, pagina con `limit`/`offset` y devuelve `hasMore` correcto. *(Evidencia: con 28 posts de prueba, primera página 20 + botón "Cargar más"; segunda página 8 y `hasMore=false` oculta el botón; posts de prueba eliminados después.)*
- [x] Con sesión de staff, `GET /api/posts` devuelve los posts de toda la guardería; con sesión de parent (`emadrid110@hotmail.com`, SPEC 11), solo posts etiquetados con sus hijos + `announcement` de las salas de sus hijos. *(Evidencia: parent ve exactamente 1 post etiquetado + 1 announcement de sala Nubes; los posts de otras salas quedan fuera — filter `post_children!inner`.)*

Feed:

- [x] El home (`/`) muestra los posts reales de la BD (los mocks ya no alimentan el feed): autor con nombre real, tiempo relativo correcto, chip del tipo con `POST_TYPE_STYLES`, audience correcta y texto. *(Evidencia: screenshots `.playwright-mcp/spec12-feed-desktop.png` / `spec12-feed-final-desktop.png`; "hace N min" renderizado client-side.)*
- [x] Un post con 1/2/3 fotos muestra el grid correspondiente; con más de 3 muestra el carrusel inline (divergencia 1 de la nota); click en una foto abre el viewer fullscreen con prev/next (click y teclado ←/→), dots y click fuera cierra. *(Evidencia: grid 2 fotos verificado; viewer con next/prev/Escape verificado; carrusel 4 fotos con swipe/flechas/dots verificado.)*
- [x] "Cargar más" agrega la siguiente página real de posts y desaparece cuando no hay más (`hasMore = false`). *(Evidencia: 20→28 artículos tras click; botón oculto después.)*
- [x] El post recién publicado aparece al tope del feed tras publicar, con sus fotos reales visibles. *(Evidencia: post con foto publicado desde el modal apareció primero con "ahora".)*

Interacciones:

- [x] Click en el corazón hace toggle: optimista en UI, insert/delete en `reactions`, y el estado persiste tras recargar (corazón lleno + contador correcto). *(Evidencia: toggle 0↔1 verificado en UI y BD; `aria-pressed`.)*
- [x] Dos usuarios distintos pueden reaccionar al mismo post (contador 2); re-reaccionar no duplica (UNIQUE) y el toggle quita la propia. *(Evidencia: staff + parent → `reactionCount:2`, `reactedByMe:true` en API; duplicado ignorado por UNIQUE.)*
- [x] "N comentarios" expande la lista inline con autor, tiempo relativo y texto de cada comentario; escribir + Enter/botón inserta y agrega optimistamente; persiste tras recargar. *(Evidencia: comentario insertado por UI visible en lista y fila en `comments`; persiste en el VM tras recargar.)*
- [x] Si falla el insert de reacción o comentario, la UI hace rollback y muestra el estado real. *(Evidencia: revisión de código — rollback en `PostCardFooter.toggleReaction` y `CommentsSection.submit` restaura estado previo y muestra error; ruta de fallo no provocada en runtime.)*

General:

- [x] Móvil ~390px: grid de fotos, viewer, comentarios y modal sin scroll horizontal (card full-width con márgenes). *(Evidencia: screenshot `.playwright-mcp/spec12-feed-mobile.png`; `scrollWidth === innerWidth` (390/390).)*
- [x] `pnpm lint` y `npx tsc --noEmit` sin errores. *(Evidencia: ambos salen 0 tras la implementación completa.)*
- [x] `supabase/README.md` documenta tablas nuevas, bucket, seed, filtrado por rol y APIs (sección "Estado SPEC 12"). *(Evidencia: sección agregada con migración, bucket, seed, APIs, view model y usuarios de prueba.)*
- [x] Fidelidad del feed real verificada con Playwright en desktop y móvil (screenshots en `.playwright-mcp/`). *(Evidencia: `spec12-feed-desktop.png`, `spec12-feed-mobile.png`, `spec12-modal-desktop.png`, `spec12-feed-final-desktop.png`. La comparación pixel-level con el mockup es parcial: el contenido real difiere de los datos mock del diseño; estructura/estilos siguen el mock de SPEC 07.)*

## Decisiones

- **Sí:** un solo spec end-to-end (decisión del usuario, por el grilling): crear posts + feed real + reacciones + comentarios es una unidad; partirlo dejaría pasos intermedios no demostrables.
- **Sí:** migración `0007` (las `0005`/`0006` ya existen en `supabase/migrations/` del trabajo de guarderías multi-tenant).
- **Sí:** enum `post_type` con `photo` agregado (decisión del usuario): el pill Foto del mockup mapea directo al enum; las fotos adjuntas (`post_photos`) son independientes del tipo, como el schema de referencia.
- **Sí (y matización):** el enum del schema de referencia no tiene `mood` ("Ánimo"). El pill Ánimo mapea a `achievement` — ambiguo. **Decisión final:** agregar `mood` al enum en esta misma migración (`meal, nap, activity, achievement, mood, announcement, photo`), desviándose del schema de referencia a propósito: inventar un mapeo falso contaminaría los datos. Queda registrado como desvío del schema de referencia.
- **Sí:** pills de sala reemplazan a "Toda la sala" (decisión del usuario ante multi-sala): el staff no pertenece a una sala, así que "toda la sala" del mock no tiene única respuesta; el patrón excluyente del mock se mantiene idéntico.
- **Sí:** los pills de PARA cargan **todos** los niños de la guardería (decisión del usuario: "solo miembros del staff… tienen acceso a la información de todos los niños de todas las salas"). Sin filtro por sala del staff.
- **Sí:** filtrado por rol en `GET /api/posts` (decisión del usuario: "filtrado por rol ahora"), a nivel del handler y no de RLS: mantener RLS simple (patrón de SPEC 10/11) y el gap documentado como riesgo aceptado.
- **Sí:** bucket público `post-photos` con path `posts/{post_id}/{position}.{ext}` (decisión del usuario); URLs públicas en `post_photos.url`, simple para demo.
- **Sí:** upload server-side desde `POST /api/posts` con el cliente admin (decisión del usuario): no depende de políticas de Storage y permite el cleanup todo-o-nada.
- **Sí:** todo-o-nada con spinner al publicar (decisión del usuario): si falla una subida se borra el post (cliente admin, sin depender de RLS — lección del hallazgo 2 de SPEC 11) y se muestra error inline.
- **Sí:** máx 4 fotos, jpg/png/webp, ≤5MB c/u, validación client-side con mensaje inline (decisión del usuario, mantiene la fidelidad del mock de SPEC 07).
- **Sí:** previews reales en los tiles de FOTOS con ✕ para quitar (decisión del usuario), reemplazando los placeholders de SPEC 07.
- **Sí:** paginación limit 20 + botón "Cargar más" (decisión del usuario), no infinite scroll.
- **Sí:** grid de fotos 1/2/3/4 + viewer fullscreen con teclado (decisión del usuario), aprovechando el soporte de `post_photos` del schema de referencia.
- **Sí:** reacción única `love` con toggle (decisión del usuario; el UNIQUE de `reactions` lo soporta tal cual el schema).
- **Sí:** comentarios lista inline de 1 nivel con input (decisión del usuario); sin anidadas, edición ni borrado.
- **Sí:** tiempo relativo calculado en cliente sin ticker (decisión del usuario), recalculado al refrescar; `suppressHydrationWarning` para el label (server y cliente pueden diferir por segundos).
- **Sí:** seed de 2 posts de texto en `seed.sql` + post con foto creado manualmente una vez (decisión del usuario; Storage no se siembra fácil desde SQL).
- **Sí:** autor real del usuario de sesión (`author_id`), "publicado por vos" reemplazado por el nombre real; avatar con iniciales y color derivado del nombre (misma paleta de los niños).
- **No:** RLS granular por rol en `posts`: el filtrado vive en el handler; cerrar el gap de RLS merece su propio spec (igual filosofía que SPEC 10/11).
- **No:** compresión/resize de imágenes, notificaciones de posts, edición/borrado de posts, `daily_summaries`: fuera de alcance, cada uno en su spec si aterriza.
- **No:** usar los clientes mock (`MOCK_POSTS`/`MOCK_KIDS`) en el feed: los archivos persisten para las pantallas aún no migradas (perfil, etc.), pero el home ya no los consume.

## Riesgos

| Riesgo                                                                                                                             | Mitigación                                                                                                                                                                                                                       |
| ---------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| RLS simple + filtrado solo en el handler: un usuario autenticado que consulte Supabase directo (browser client) ve todos los posts | Aceptado y documentado (misma filosofía que SPEC 10/11); el spec de RLS granular futuro cerrará el gap.                                                                                                                          |
| Tiempo relativo calculado en cliente puede diferir entre server y primer render (hidratación)                                      | `suppressHydrationWarning` en el span del label; el post nuevo se renderiza solo en cliente (no hay mismatch de datos, solo de segundos).                                                                                        |
| Cleanup en fallo de subida puede dejar post huérfano si el delete también falla (lección de SPEC 11)                               | Cleanup con el cliente admin (no depende de políticas RLS); si aun así falla, el error se muestra y el estado se registra en el log del handler.                                                                                 |
| `GET /api/posts` con embeds + counts puede hacer N+1 o traer de más                                                                | Una sola query con `select` anidado (`post_children(children)`, `post_photos`, `comments(users(full_name))`) y `count` de `reactions` agregado; límite de comentarios por post (últimos 50) y "cargar más" por cursor de offset. |
| El FormData con 4 fotos de 5MB puede exceder límites del Route Handler                                                             | Validación client-side de tamaño antes de enviar; el handler rechaza >5MB por archivo con error explícito; Next 16 permite configurar el límite del body si hace falta.                                                          |
| Los niños/rooms cargados en el modal crecen (decenas de pills)                                                                     | Los pills ya envuelven en varias filas (verificado en SPEC 07); carga lazy al abrir el modal.                                                                                                                                    |
| El post con foto del seed se puede perder si se re-seedea la BD                                                                    | Documentado en `supabase/README.md` cómo recrearlo (subida + inserts); no forma parte de `seed.sql`.                                                                                                                             |
| `Ánimo` sin tipo propio en el schema de referencia                                                                                 | Desvío registrado: se agrega `mood` al enum en `0007` (decisión explícita arriba).                                                                                                                                               |

## Qué **no** está en este spec

- Edición/borrado de posts publicados.
- RLS granular por rol (el gap del filtrado en handler).
- Notificaciones de posts y resúmenes diarios.
- Compresión/resize de imágenes y foto de perfil de niños.
- Tipos múltiples de reacción, comentarios anidados, edición/borrado de comentarios.
- Scroll infinito automático y paginación por cursor de tiempo.
- `daily_summaries` y la pantalla de resumen del día.

Cada uno, si aterriza, va en su propio spec.
