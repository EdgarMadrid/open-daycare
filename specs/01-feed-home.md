# SPEC 01 — Home `/` con el feed estilo mockup `feed.dc.html`

> **Estado:** approved
> **Depende de:** ninguna
> **Fecha:** 2026-12-06
> **Objetivo:** Implementar la plantilla `references/Open-DayCare/pantallas/feed.dc.html` como la ruta `/`, con fidelidad pixel-level al mockup en desktop y versión responsive (topbar + drawer) en móvil, con datos ficticios, componentes finamente descompuestos para máxima reutilización, y sin autenticación ni base de datos.

## Alcance

**Incluye:**

- Layout global en `app/layout.tsx`: fuentes Fredoka (400–700) + Nunito (400–800) vía `next/font/google`, fondo `#F6ECDF`, color de texto `#3F362E`.
- Primitivas reutilizables en `components/ui/`: `Icon`, `Logo`, `Avatar`, `Chip`, `NavItem`, `ActionButton`, `SectionSeparator`.
- Shell del layout en `components/layout/`: `AppShell` (único componente cliente, maneja estado del drawer), `Sidebar`, `SidebarDrawer`, `Topbar`.
- Piezas del feed en `components/feed/`: `FeedHeader`, `ComposeBox`, `PostCard` con `PostCardHeader`, `PostCardFooter`, `PhotoPlaceholder`.
- Datos ficticios tipados en `data/mock-posts.ts` con los 3 posts del mockup.
- Responsive con breakpoint Tailwind `md` (768px): debajo, topbar fija (logo + hamburguesa) y sidebar como drawer con overlay; encima, sidebar fijo de 248px como el mockup.
- Contenido móvil apilado simple: tarjetas a ancho completo, padding reducido, sin ocultar textos.

**Fuera del alcance (para specs futuras):**

- Rutas reales para `crear-publicacion`, `ninos`, `avisos`, `mi-cuenta`, `login`, `detalle-publicacion`, `foto`. Los enlaces apuntan a esas rutas y dan 404 por ahora.
- Autenticación (el logout y el usuario son estáticos).
- Base de datos, persistencia o API.
- Interactividad: likes, comentarios y "Editar" son visuales, sin handlers reales.
- Tokens de diseño en el theme de Tailwind (se usan clases arbitrarias con los valores exactos del mockup; un spec de design tokens vendrá después si hace falta).
- Las demás pantallas del set de mockups (cada una en su propio spec).

## Arquitectura de componentes

```
components/
  layout/
    AppShell.tsx        ← "use client"; topbar/drawer responsive + estado sidebarOpen
    Sidebar.tsx         ← aside completo (lo reutilizan desktop y drawer)
    SidebarDrawer.tsx   ← wrapper móvil del Sidebar (fixed + overlay + cierre)
    Topbar.tsx          ← barra móvil: logo + hamburguesa
  ui/
    Icon.tsx            ← SVGs del mockup centralizados (sol, campana, cámara, corazón, chat, etc.)
    Logo.tsx            ← icono sol + "OpenDayCare" + subtítulo (topbar, sidebar, drawer)
    NavItem.tsx         ← item del nav (icono, label, active)
    ActionButton.tsx    ← botón gradiente ("Nueva publicación")
    Avatar.tsx          ← círculo con iniciales (usuario, niños, caja "Compartí")
    Chip.tsx            ← pill de tipo (LOGRO/ACTIVIDAD/ANUNCIO) parametrizada por color
    SectionSeparator.tsx← "PUBLICADO HOY" + línea
  feed/
    FeedHeader.tsx      ← "GUARDERÍA · SALA SOLES" / "Buenas, Caro" / meta
    ComposeBox.tsx      ← caja "Compartí un momento…"
    PostCard.tsx        ← tarjeta; compone:
      PostCardHeader.tsx    (Avatar + nombre/hora + Chip)
      PostCardFooter.tsx    (corazones, comentarios, Editar)
      PhotoPlaceholder.tsx  ← bloque punteado de foto
data/
  mock-posts.ts
app/
  layout.tsx            ← fuentes + body base
  page.tsx              ← AppShell + FeedHeader + ComposeBox + SectionSeparator + map de PostCard
```

## Convenciones de código

- Código limpio: todos los nombres (funciones, variables, props, componentes, archivos) en **inglés**. Solo los comentarios pueden estar en español (regla de `AGENTS.md`).
- Todo con **interfaces y tipos** explícitos en TypeScript: props de cada componente como `type XProps = {...}` o `interface XProps {...}`, sin `any`, sin props implícitas.
- Tipos compartidos (`MockPost`, `PostType`) viven en `data/mock-posts.ts` y se importan donde se usan; los tipos de UI (props de primitivas) viven junto a cada componente.

Principio: nada de HTML de un solo uso repetido. Cada pieza visual del mockup (logo, avatar, chip, item de nav, botón, footer de post, icono) vive en su propio componente con props, listo para reutilizar en las próximas pantallas. Los SVG van centralizados en `ui/Icon.tsx`, nunca inline duplicados.

## Modelo de datos

```ts
// data/mock-posts.ts
export type PostType = "achievement" | "activity" | "announcement";

export interface MockPost {
  id: string;
  child: string | null; // nombre del niño; null para announcement general
  initials: string; // letra del avatar, ej. "M"
  avatarColor: string; // fondo del avatar, ej. "#A9D9E8"
  avatarTextColor: string;
  time: string; // "14:20"
  meta: string; // contenido visible: "publicado por vos"
  type: PostType; // el chip muestra LOGRO | ACTIVIDAD | ANUNCIO vía POST_TYPE_STYLES
  audience: string; // contenido visible: "familia de Mateo"
  text: string; // cuerpo del post
  photo?: string; // si hay foto: etiqueta visible, ej. "Foto · pintando con témperas"
  hearts: number;
  comments: number;
}
```

```ts
// components/ui/Chip.tsx — mapeo type → estilo/label del chip (labels visibles en español)
export const POST_TYPE_STYLES: Record<
  PostType,
  { label: string; bg: string; dot: string; text: string }
> = {
  achievement: {
    label: "LOGRO",
    bg: "#CFEBD8",
    dot: "#3E9B6C",
    text: "#3E9B6C",
  },
  activity: {
    label: "ACTIVIDAD",
    bg: "#C7E7F1",
    dot: "#2E89A6",
    text: "#2E89A6",
  },
  announcement: {
    label: "ANUNCIO",
    bg: "#CCD8F4",
    dot: "#4E72C8",
    text: "#4E72C8",
  },
};
```

Regla: identificadores y valores de tipos en inglés. Los textos visibles ("LOGRO", "publicado por vos", "familia de Mateo") son contenido de UI, no código, y quedan en español.

Sin persistencia: el array es constante en el archivo. El estado `sidebarOpen: boolean` vive en `AppShell` y es estado de UI, no de datos.

## Plan de implementación

1. Configurar fuentes en `app/layout.tsx` con `next/font/google` (`--font-fredoka`, `--font-nunito`) y clases base del body (`bg-[#F6ECDF]`, `text-[#3F362E]`, antialias). La app compila y `/` sigue renderizando el scaffold.
2. Crear las primitivas en `components/ui/` (`Icon`, `Logo`, `Avatar`, `Chip`, `NavItem`, `ActionButton`, `SectionSeparator`), todas server components, con props tipadas. Aún sin montar. La app compila.
3. Crear `components/layout/Sidebar.tsx` componiendo las primitivas (logo, ActionButton, 4 NavItem, bloque de usuario con Avatar). Aún sin montar. La app compila.
4. Montar `Sidebar` en `app/page.tsx` dentro del flex `min-h-screen`, visible `md+`. Verificar el aside contra el mockup a simple vista.
5. Crear `data/mock-posts.ts` con los 3 posts del mockup (Mateo logro 14:20/3/1, Mateo actividad 09:40 con foto/5/2, Anuncio general 07:50/8/0).
6. Crear `components/feed/` (`FeedHeader`, `ComposeBox`, `PostCard` + `PostCardHeader`/`PostCardFooter`/`PhotoPlaceholder`) y montarlos en `page.tsx` iterando el array. Estilos desktop.
7. Crear `components/layout/AppShell.tsx` (client, `sidebarOpen`) + `Topbar.tsx` + `SidebarDrawer.tsx`: topbar fija `md:hidden`, drawer `fixed` con overlay `bg-black/40` y transición CSS simple, reutilizando `Sidebar`. La home se envuelve en `AppShell`.
8. Responsive del contenido: paddings `px-5 sm:px-10`, main sin `h-screen`/scroll propio debajo de `md` (scroll normal de página), tarjetas full-width.
9. Calibración de fidelidad: comparar `/` lado a lado con `feed.dc.html` en desktop (~1280px, zoom incluido) y en móvil DevTools (~390px); corregir cada desvío de colores, radios, sombras, gradientes y espaciados con clases arbitrarias con los valores exactos del mockup.

## Criterios de aceptación

Desktop:

- [ ] `/` renderiza sin errores de consola ni de hidratación.
- [ ] El aside mide 248px, fondo `#FFFDF9`, sticky, con logo, botón gradiente "Nueva publicación", nav de 4 items (Feed activo en `#FBE3D8`/`#D9583C`) y bloque "Caro Giménez · Maestra · Soles".
- [ ] Se cargan Fredoka y Nunito y el body usa fondo `#F6ECDF`.
- [ ] El encabezado muestra "GUARDERÍA · SALA SOLES", "Buenas, Caro" y "12 niños · martes 17 jun".
- [ ] Existe la caja "Compartí un momento…" con avatar "C" y botón de cámara.
- [ ] Aparece el separador "PUBLICADO HOY" con línea.
- [ ] Aparecen 3 tarjetas con chips LOGRO (verde `#CFEBD8`/`#3E9B6C`), ACTIVIDAD (celeste `#C7E7F1`/`#2E89A6`) y ANUNCIO (azul `#CCD8F4`/`#4E72C8`), con sus textos, contadores (3/1, 5/2, 8/0), "publicado por vos" y enlace "Editar" en `#C5503A`.
- [ ] La tarjeta de actividad muestra el placeholder de foto punteado de 200px con "Foto · pintando con témperas".
- [ ] Los posts provienen de `data/mock-posts.ts`, no de HTML repetido a mano.
- [ ] Ningún SVG ni pieza visual está duplicado inline: todo viene de `ui/Icon.tsx` o de las primitivas.
- [ ] Todos los nombres (funciones, variables, props, componentes) están en inglés; los comentarios, si los hay, en español.
- [ ] Cada componente declara sus props con un tipo/interfaz explícito; no hay `any`.
- [ ] `npm run lint` pasa y `npx tsc --noEmit` no reporta errores.
- [ ] La vista de `/` es indistinguible del mockup `feed.dc.html` en desktop (~1280px), verificado en el paso 9.

Responsive:

- [ ] Debajo de 768px: topbar fija visible con logo + hamburguesa; el sidebar no se ve.
- [ ] El hamburguesa abre el drawer con overlay oscuro; tocar el overlay o un enlace lo cierra.
- [ ] A 768px o más: sidebar fijo de 248px, sin topbar, drawer cerrado.
- [ ] A ~390px no hay scroll horizontal y las tarjetas ocupan el ancho completo.
- [ ] El drawer y el sidebar desktop renderizan el mismo `Sidebar.tsx` (cero duplicación).

## Decisiones

- **Sí:** Tailwind con clases arbitrarias exactas (`bg-[#F6ECDF]`, `shadow-[0_8px_18px_-8px_rgba(238,129,100,.75)]`, gradientes con `bg-[linear-gradient(...)]`) en vez de estilos inline: es el stack del proyecto (Tailwind 4 vía Turbopack) y el usuario lo eligió; garantiza fidelidad hex-a-hex.
- **Sí:** descomposición fina con primitivas en `components/ui/` y piezas por área (`layout/`, `feed/`): pedido del usuario para reutilización máxima en las próximas pantallas.
- **Sí:** `ui/Icon.tsx` centralizado: los SVG del mockup son muchos y repetidos.
- **Sí:** `next/font/google` para las fuentes en lugar del `<link>` de Google Fonts del mockup: es la forma Next.js y evita el render bloqueante. Pesos y familias deben coincidir exactamente.
- **Sí:** datos ficticios tipados en `data/mock-posts.ts`: deja lista la conexión a DB futura.
- **Sí:** topbar + drawer con breakpoint `md` y contenido apilado simple: elecciones del usuario para el responsive.
- **Sí:** un solo `"use client"` en `AppShell` para el estado del drawer; el resto son server components.
- **Sí:** nombres en inglés y tipos/interfaces explícitos en todo el código (comentarios opcionales en español): refuerza la regla de `AGENTS.md` y el usuario lo pidió explícitamente.
- **No:** placeholders para las otras rutas: el usuario prefirió 404 y una spec chica.
- **No:** tokens de diseño en el theme de Tailwind todavía: con clases arbitrarias exactas la fidelidad está garantizada; si más specs lo piden, spec propio de design tokens.
- **No:** swipe gestures ni animaciones sofisticadas en el drawer: transición CSS simple alcanza.
- **No:** logout funcional ni handlers de likes/comentarios: sin backend no hay nada real que hacer.

## Riesgos

| Riesgo                                                                              | Mitigación                                                                                     |
| ----------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| Tailwind 4 con Turbopack difiere en cómo resuelve clases arbitrarias                | Paso 9 de calibración cubre desvíos; verificar contra el mockup real en el navegador.          |
| Fredoka tiene pesos limitados (400–700) frente a los del mockup                     | Ya cubierto: el mockup usa solo 400–700. Confirmar en el paso de fuentes.                      |
| Fidelidad se degrada al traducir inline → Tailwind (sombras compuestas, gradientes) | Clases arbitrarias con valores exactos del mockup; comparación side-by-side al final (paso 9). |
| El scroll `h-screen` del main del mockup no sirve en móvil                          | En móvil el scroll es el de la página; en desktop se mantiene igual al mockup.                 |

## Qué **no** está en este spec

- Rutas para las demás pantallas (crear-publicacion, ninos, avisos, mi-cuenta, login, detalle-publicacion, foto): cada una en su propio spec.
- Autenticación, base de datos, API, likes/comentarios funcionales.
- Design tokens / theme personalizado de Tailwind.
- Swipe gestures en el drawer.
- Niños, avisos y cualquier otra pantalla del set de mockups.
