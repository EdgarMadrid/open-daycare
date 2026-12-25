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

- [ ] Click en cualquier post del feed de staff (`/`) navega a `/posts/<id>` con los datos reales.
- [ ] Click en cualquier post del feed de familia (`/family`) navega a `/posts/<id>`.
- [ ] El detalle muestra avatar, nombre, hora + autor + sala, pill de tipo, cuerpo y foto(s) con viewer fullscreen (Escape y flechas funcionan).
- [ ] Fila de reacciones con hasta 3 avatares reales + "A N personas les gusta".
- [ ] "Me encanta" hace toggle real en `reactions` con update optimista.
- [ ] "Comentar" enfoca el input.
- [ ] Comentarios paginados 20/página con "Cargar más" funcional.
- [ ] Staff y parents comentan desde el input sticky; persiste tras recargar.
- [ ] "Volver al feed" → `/` para staff, `/family` para parent (con `?child=` preservado si aplica).
- [ ] El detalle **no** muestra botones de editar/eliminar, tampoco para staff; esas acciones solo existen en el footer del feed y siguen funcionando ahí.
- [ ] Parent por URL a un post que no le corresponde ve 404; no autenticado → login.
- [ ] Footer del `PostCard` en el feed muestra resumen y ya no renderiza comentarios inline.
- [ ] `GET /api/posts/[id]?commentLimit=&commentOffset=` devuelve post + página de comentarios (máx 50).
- [ ] `supabase/README.md` documenta el endpoint.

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
