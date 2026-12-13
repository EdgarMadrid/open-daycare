# SPEC 07 — Modal "Nueva publicación" global, estilo mockup `crear-publicacion.dc.html`

> **Estado:** Implemented
> **Depende de:** SPEC 01, SPEC 02 (ambas implementadas; patrón de modal de SPEC 05/06)
> **Fecha:** 2026-12-13
> **Objetivo:** Al presionar "Nueva publicación" (sidebar) o "Compartí un momento…" (ComposeBox) se abre un overlay modal global fiel al mockup `references/Open-DayCare/pantallas/crear-publicacion.dc.html`, que con destinatarios, tipo y descripción agrega un post al tope del feed en memoria del cliente.

## Alcance

**Incluye:**

- Provider global de cliente (`NewPostProvider`) montado en `app/layout.tsx`: expone `openNewPostModal()` vía contexto y renderiza el modal cuando `open`. Funciona desde cualquier ruta (feed, `/kids`, etc.).
- Disparadores: `ActionButton` del `Sidebar` ("Nueva publicación") y `ComposeBox` ("Compartí un momento…") dejan de ser links a `/crear-publicacion` y pasan a disparar `openNewPostModal()`. El link `/crear-publicacion` desaparece (como `/vincular-padre` en SPEC 06).
- Overlay modal: fondo atenuado (overlay oscuro translúcido), URL no cambia; cierre con "Cancelar", click en el overlay o tecla Esc.
- Modal card: max-width 580px, fondo `#FBF4EC`, borde `#ECE0D0`, radio 24px, sombra grande; header con "Cancelar" (`#94887B` 700 15px), título "Nueva publicación" (Fredoka 600 18px `#3F362E`) y "Publicar" (`#D9583C` 800 15px), separados por borde inferior `#ECE0D0`.
- Sección PARA: pills de los niños reales de `MOCK_KIDS` (multi-selección, avatar circular 26px con iniciales y colores reales de cada niño) + pill "Toda la sala". Activa: borde y fondo `#3F362E`, texto blanco. Inactiva: borde `#ECE0D0`, fondo `#FFFDF9`, texto `#6E6359`. "Toda la sala" es **excluyente**: al activarla se deseleccionan los niños; al tocar un niño se desactiva "Toda la sala".
- Sección TIPO: 7 pills con los colores exactos del mockup — Comida (activa: `#9A7B1E` fondo, texto blanco), Siesta (`#E7DCF6`/`#7B5FC0`), Actividad (`#2E89A6` fondo, blanco), Logro (`#CFEBD8`/`#3E9B6C`), Ánimo (`#F9D2DE`/`#C56486`), Foto (`#FBD8CC`/`#D9684A`), Anuncio (`#CCD8F4`/`#4E72C8`). "Comida" preseleccionada (como el mockup); una sola activa a la vez.
- Sección DESCRIPCIÓN: textarea, placeholder "Contá cómo le fue hoy…", min-height 120px, radio 14px, borde `#EADFD0`, fondo blanco.
- Sección FOTOS: tile "Agregar" 96px (borde dashed `#DBCDBA`, fondo `#F4ECE1`, ícono + `#C5503A`, texto `#B0A290`); cada click agrega un tile placeholder sólido (fondo `#F4ECE1`, borde `#ECE0D0`, ícono imagen `#CBB89F`), máximo 4. Sin subida real de archivos.
- Validación al presionar Publicar: PARA y DESCRIPCIÓN requeridos; inválidos marcados con borde rojo + mensaje inline ("Elegí al menos un destinatario", "La descripción es requerido") y el modal no se cierra; los errores desaparecen al editar.
- Al publicar con datos válidos: se agrega un `MockPost` al **tope** del feed en memoria del cliente, el modal se cierra y el form se resetea.
- Accesibilidad mínima: focus inicial en la primera pill de PARA, cierre con Esc, foco atrapado dentro del modal.

**Fuera del alcance (para specs futuros):**

- Persistencia del post creado (DB, API, localStorage): solo memoria del cliente, se pierde al recargar.
- Subida real de fotos (file input, storage, preview de imágenes reales).
- Crear la ruta `/crear-publicacion` como página (queda sin implementar, 404).
- Edición de posts existentes con este modal ("Editar" de `PostCardFooter` sigue visual).
- Notificaciones, likes/comentarios funcionales derivados del post nuevo.

## Arquitectura de componentes

```
components/
  feed/
    NewPostModal.tsx     ← NUEVO "use client": overlay + card + PARA + TIPO +
                            DESCRIPCIÓN + FOTOS + validación; lo renderiza el provider
    NewPostContext.tsx   ← NUEVO "use client": contexto { open, openModal, closeModal };
                            incluye <NewPostProvider> que monta el modal
    ComposeBox.tsx       ← MODIFICADO: pasa a "use client"; <a href> → <button> que
                            llama openModal(); pierde el href
  ui/
    ActionButton.tsx     ← MODIFICADO: pasa a "use client"; con onClick y sin href
                            renderiza <button> (hoy ya soporta onClick; se ajusta para
                            no exigir href)
  layout/
    Sidebar.tsx          ← MODIFICADO: ActionButton deja de recibir href y recibe
                            onClick={openModal} del contexto
app/
  layout.tsx             ← MODIFICADO: envuelve children con <NewPostProvider>
```

- El estado del modal vive en `NewPostContext` (único cliente nuevo junto a `NewPostModal`): cualquier componente cliente puede disparar `openModal()` sin levantar estado en páginas server.
- El post nuevo se agrega a un estado local del listado del feed → el listado se extrae a `components/feed/FeedList.tsx` ("use client", inicializado desde `MOCK_POSTS`) y `page.tsx` lo monta (server).
- Reutilizar primitivas existentes (`ui/Icon`, `ui/Avatar`) y el patrón de overlay/validación de `AddKidModal`/`LinkParentModal` (SPEC 05/06) con clases arbitrarias exactas del mockup.

## Modelo de datos

```ts
// data/mock-posts.ts (modificaciones)
export type PostType =
  | "achievement"
  | "activity"
  | "announcement" // existentes
  | "meal"
  | "nap"
  | "mood"
  | "photo"; // nuevos (Comida, Siesta, Ánimo, Foto)

// POST_TYPE_STYLES se extiende con los 4 nuevos:
//   meal:   "COMIDA", bg "#F7E7A6", dot "#9A7B1E", text "#9A7B1E"
//   nap:    "SIESTA", bg "#E7DCF6", dot "#7B5FC0", text "#7B5FC0"
//   mood:   "ÁNIMO",  bg "#F9D2DE", dot "#C56486", text "#C56486"
//   photo:  "FOTO",   bg "#FBD8CC", dot "#D9684A", text "#D9684A"

// Datos del modal (nuevo)
export interface NewPostInput {
  kidIds: string[]; // ids de MOCK_KIDS; [] si "Toda la sala"
  wholeRoom: boolean; // true = pill "Toda la sala" activa
  type: PostType; // preseleccionado "meal"
  text: string; // descripción (trim)
  photoCount: number; // tiles de foto agregados (0–4)
}

// Mapea los datos del modal a un MockPost (patrón de SPEC 05/06)
export function buildMockPost(
  input: NewPostInput,
  kidsById: Record<string, MockKid>,
): MockPost;
```

Reglas de mapeo:

- `id`: `post-` + timestamp (o contador simple) para unicidad en sesión.
- `child`: nombres de los niños elegidos join con ", " (`"Mateo, Sofía"`); si `wholeRoom`, `null` (como el anuncio general).
- `initials`/`avatarColor`/`avatarTextColor`: del **primer** niño seleccionado; si `wholeRoom`, `"C"`/`#F2937A`/`#FFFFFF` (avatar de la maestra, como el ComposeBox).
- `time`: hora actual `HH:MM` (24h).
- `meta`: `"publicado por vos"` (texto fijo del mockup).
- `type`: el pill activo.
- `audience`: `"toda la sala Soles"` si `wholeRoom`; si 1 niño, `"familia de {firstName}"`; si varios, `"familias de {nombres join con ', '}"`.
- `text`: tal cual el textarea (trim).
- `photo`: si `photoCount > 0`, etiqueta visible `"Foto · {primeras ~40 chars del texto}"` (placeholder punteado de SPEC 01); si 0, sin foto.
- `hearts`/`comments`: `0`/`0`.

Sin persistencia: memoria del cliente. Identificadores en inglés; textos visibles en español (labels exactos del mockup: "PARA", "TIPO", "DESCRIPCIÓN", "FOTOS", "Agregar", "Cancelar", "Publicar", placeholder "Contá cómo le fue hoy…").

## Plan de implementación

1. Extender `PostType` y `POST_TYPE_STYLES` en `data/mock-posts.ts` (4 nuevos tipos, chips COMIDA/SIESTA/ÁNIMO/FOTO). Verificar: los 3 posts existentes renderizan igual que hoy. La app compila.
2. Agregar `NewPostInput` y `buildMockPost` en `data/mock-posts.ts` (importando `MockKid` de `mock-kids.ts`). Aún sin montar. Compila.
3. Extraer el listado del feed a `components/feed/FeedList.tsx` ("use client", estado local `posts` inicializado desde `MOCK_POSTS`) y montarlo en `app/page.tsx`. Verificar: el feed se ve idéntico; `page.tsx` sigue server.
4. Crear `components/feed/NewPostContext.tsx` (contexto + `NewPostProvider` con estado `open`) y montarlo en `app/layout.tsx` envolviendo children. Modal aún vacío. Compila; app sin cambios visuales.
5. Crear `components/feed/NewPostModal.tsx` ("use client"): overlay + card estática con header, PARA (pills desde `MOCK_KIDS` + "Toda la sala" excluyente), TIPO (7 pills, "Comida" preseleccionada), DESCRIPCIÓN y FOTOS (Agregar agrega placeholder, máx 4). Props: `onClose`, `onSubmit(input)`. Montado con estado inicial cerrado. Compila.
6. Convertir `ComposeBox` a cliente y cambiar `<a href>` por `<button onClick={openModal}>`; ajustar `ActionButton` (cliente) y `Sidebar` para que el botón use `openModal` sin href. Verificar: ambos disparadores abren el modal desde `/` y desde `/kids/[id]`, sin cambiar la URL; Cancelar/Esc/overlay cierran; fondo atenuado; z-index sobre topbar/drawer.
7. Validación y envío: al Publicar, PARA y DESCRIPCIÓN requeridos con mensajes inline ("Elegí al menos un destinatario", "La descripción es requerido"); no cierra con errores; limpia errores al editar. Con datos válidos: `buildMockPost` → agregar al tope del estado `posts` de `FeedList` (el provider expone la publicación por el mismo contexto y `FeedList` se registra), cerrar modal y resetear form. Verificar: el post nuevo aparece arriba con hora actual, chip del tipo elegido, audience correcto y "publicado por vos", sin recargar.
8. Calibración de fidelidad: comparar el modal abierto vs `crear-publicacion.dc.html` con Playwright (desktop ~1280px y móvil ~390px); ajustar a clases arbitrarias exactas; verificar focus, Esc, responsive (card full-width con márgenes en móvil, pills de PARA envolviendo en varias filas, sin scroll horizontal) y z-index por encima de topbar/drawer.

## Criterios de aceptación

Apertura/cierre:

- [x] Click en "Nueva publicación" (sidebar) abre el overlay modal sin cambiar la URL, desde `/` y desde `/kids/[id]`.
- [x] Click en "Compartí un momento…" (ComposeBox) también abre el modal.
- [x] El fondo queda visible atenuado; click en el overlay, "Cancelar" o Esc cierran el modal.
- [x] Al cerrar y reabrir, el form está limpio (PARA vacío, "Comida" activa, textarea vacío, 0 fotos).

Formulario (fidelidad):

- [x] Card max-width 580px, fondo `#FBF4EC`, borde `#ECE0D0`, radio 24px; header con "Cancelar" / "Nueva publicación" (Fredoka) / "Publicar" separados por borde inferior `#ECE0D0`.
- [x] Labels uppercase 12px 800 `#94887B` tracking `.7px` exactos: "PARA", "TIPO", "DESCRIPCIÓN", "FOTOS".
- [x] PARA: pills de los 8 niños de `MOCK_KIDS` con avatar circular 26px, iniciales y colores reales; activa `#3F362E`/blanco, inactiva `#ECE0D0`/`#FFFDF9`/`#6E6359`; "Toda la sala" sin avatar.
- [x] Multi-selección: se pueden activar varios niños a la vez; "Toda la sala" es excluyente (la activar deselecciona niños; tocar un niño la desactiva).
- [x] TIPO: 7 pills con colores exactos del mockup; "Comida" preseleccionada; una sola activa a la vez.
- [x] Textarea con placeholder "Contá cómo le fue hoy…", min-height 120px, radio 14px, borde `#EADFD0`, fondo blanco.
- [x] FOTOS: tile "Agregar" dashed 96px; cada click agrega un tile placeholder sólido hasta un máximo de 4; sin selector de archivos.

Validación:

- [x] Publicar sin destinatario: "Elegí al menos un destinatario", borde rojo en la sección PARA, el modal sigue abierto.
- [x] Publicar con descripción vacía: "La descripción es requerido", borde rojo en el textarea, el modal sigue abierto.
- [x] Los errores desaparecen al corregir/editar el campo o sección.

Envío:

- [x] Con datos válidos, el post nuevo aparece al tope del feed sin recargar la página.
- [x] El post muestra hora actual (`HH:MM`), "publicado por vos", chip del tipo elegido (label y color de `POST_TYPE_STYLES`), el texto y los contadores 0/0.
- [x] Si 1 niño: audience "familia de {nombre}" y avatar con los colores del primer niño; si varios: "familias de {nombres}"; si "Toda la sala": audience "toda la sala Soles", avatar "C" `#F2937A`.
- [x] Si se agregaron fotos: el post muestra el placeholder punteado con etiqueta "Foto · …"; si no, no muestra placeholder.
- [x] Se pueden publicar varios posts seguidos y todos se listan (hasta recargar, que los descarta: memoria).

General:

- [x] Móvil ~390px: card full-width con márgenes, pills de PARA envuelven en varias filas, sin scroll horizontal.
- [x] Los 3 posts originales de `MOCK_POSTS` se ven exactamente igual que antes del cambio (regresión visual del feed).
- [x] Nombres de identificadores en inglés; props tipadas sin `any`.
- [x] `pnpm lint` y `npx tsc --noEmit` sin errores.
- [x] Fidelidad pixel-level vs mockup verificada con Playwright en desktop y móvil (screenshots en `.playwright-mcp/`).

## Decisiones

- **Sí:** modal global con provider de contexto en el layout: pedido explícito del usuario ("se debe disparar al momento de dar click en nueva publicación") y elegido por él para funcionar desde cualquier ruta; evita pasar callbacks por props a través de `AppShell`/`Sidebar`.
- **Sí:** multi-selección de niños en PARA: pedido explícito del usuario ("debería poder seleccionar más de un niño"); "Toda la sala" excluyente, aceptado por el usuario.
- **Sí:** `PostType` se extiende a 7 con ids en inglés (`meal`, `nap`, `mood`, `photo`) y chips con colores derivados del mockup: los posts nuevos muestran su chip correcto en el feed; los 3 posts existentes no cambian.
- **Sí:** "Comida" preseleccionada: fidelidad al mockup (evita validación extra de tipo; siempre hay uno activo).
- **Sí:** fotos solo visual: tiles placeholder al hacer click en "Agregar" (máx 4), sin subida real; si hay ≥1 tile, el post publicado muestra el placeholder punteado de SPEC 01.
- **Sí:** PARA y DESCRIPCIÓN requeridos con mensajes inline: aceptado por el usuario, mismo patrón que SPEC 06.
- **Sí:** el post publicado se agrega al tope del feed en memoria del cliente (`buildMockPost`): mismo criterio mock de SPEC 05/06; se pierde al recargar.
- **Sí:** el listado del feed se extrae a `FeedList` ("use client") para poder insertar el post nuevo: `page.tsx` queda server y el cambio es mínimo.
- **No:** ruta `/crear-publicacion` como página: el link desaparece a favor del modal (como `/vincular-padre`); crear la página va en otro spec si hace falta.
- **No:** persistencia, subida real de fotos, edición de posts con este modal: fuera de alcance.

### Registro de verificación (2026-12-13)

Verificado con Playwright contra `crear-publicacion.dc.html` servido localmente (desktop 1280×800 y móvil 390×844). Screenshots: `spec07-app-modal-1280.png`, `spec07-mockup-modal-1280.png`, `spec07-app-modal-v2-1280.png`, `spec07-app-modal-filled-1280.png`, `spec07-app-modal-390.png`.

- Corrección de calibración: las pills de TIPO no usan un estilo "inactivo" inventado; cada pill conserva su color exacto del mockup (Actividad sólida `#2E89A6` con texto blanco, las demás claras con texto de color) y el estado activo es la variante sólida (bg = dot, texto blanco) + borde `#3F362E`.
- Flujo verificado en navegador: validación (mensajes "Elegí al menos un destinatario" / "La descripción es requerido"), publicación con 2 niños + 1 foto (post al tope: `12:33 · publicado por vos`, chip LOGRO, "Para: familias de Mateo, Sofía", placeholder "Foto · …", 0/0), publicación "Toda la sala" ("Para: toda la sala Soles"), cierre con Esc y reapertura limpia, apertura desde `/kids` vía sidebar.
- Sin scroll horizontal en móvil (scrollWidth = clientWidth = 380); modal por encima de topbar y drawer.
- `npx tsc --noEmit` y `pnpm lint` sin errores ni warnings.

## Riesgos

| Riesgo                                                                                                                                        | Mitigación                                                                                                                                       |
| --------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| `ComposeBox`, `ActionButton` y `Sidebar` pasan a (o dentro de) cliente: cambio de etiqueta semántica `<a>` → `<button>` puede alterar estilos | Mantener las mismas clases; verificar estilos hover/focus tras el cambio en la calibración (paso 8).                                             |
| Comunicación provider ↔ `FeedList` (el post se publica desde el layout, se muestra en la página)                                              | El provider expone el callback de publicación por el mismo contexto; `FeedList` se registra al montar. Verificado en el paso 7 con un post real. |
| `time` calculado en cliente puede diferir del server (hidratación)                                                                            | El post nuevo se crea en un handler de cliente (no en render inicial): no hay mismatch de hidratación.                                           |
| El modal `position: fixed` puede quedar debajo de la topbar móvil por z-index                                                                 | Z-index alto explícito (encima de topbar y drawer) y verificado en móvil con Playwright, mismo criterio que SPEC 05/06.                          |
| Regresión visual del feed al mover el listado a `FeedList`                                                                                    | Criterio de aceptación explícito de regresión; comparar screenshots antes/después en Playwright.                                                 |

## Qué **no** está en este spec

- Persistencia del post publicado (recargar la página lo pierde).
- Subida real de fotos y preview de imágenes reales.
- Ruta `/crear-publicacion` como página dedicada.
- Edición de posts existentes con este modal.

Cada uno, si aterriza, va en su propio spec.
