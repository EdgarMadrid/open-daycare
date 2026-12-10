# SPEC 02 — Pantallas de Niños: `/kids` y `/kids/[id]` estilo mockups `ninos.dc.html` + `perfil-nino.dc.html`

> **Estado:** Implemented
> **Depende de:** SPEC 01
> **Fecha:** 2026-12-07
> **Verificado:** 21/21 criterios ✅ (segunda pasada post-fixes)
> **Objetivo:** Implementar las plantillas `references/Open-DayCare/pantallas/ninos.dc.html` y `perfil-nino.dc.html` como las rutas `/kids` (lista) y `/kids/[id]` (perfil dinámico), con fidelidad pixel-level al mockup en desktop, responsive con el patrón AppShell del SPEC 01, datos ficticios tipados en `data/mock-kids.ts` (mismo estilo que `data/mock-posts.ts`), búsqueda funcional client-side, reutilizando primitivas del SPEC 01, y sin autenticación ni base de datos.

## Alcance

**Incluye:**

- Ruta `/kids`: encabezado "GESTIÓN / Niños" + botón gradiente "Agregar niño", buscador funcional, separador "SALA SOLES · 8 niños", grid de 8 tarjetas de niño (2 columnas desktop).
- Ruta `/kids/[id]`: perfil del niño con avatar 84px, nombre/edad/sala, botón "Editar" outline, bloque "Alergias y notas" (solo si el niño tiene), tabla de datos (nacimiento/sala/ingreso), botón oscuro "Resumen del día", panel "PADRES VINCULADOS" con estados ACTIVA/PENDIENTE y acción "Vincular otro padre".
- `id` por slug del niño (ej. `/kids/mateo-fernandez`); id desconocido → 404 con `notFound()` de Next.js.
- Datos ficticios tipados en `data/mock-kids.ts` con los 8 niños del mockup (con sus alergias, notas, padres, tags MANÍ/LACTOSA/VINCULAR).
- Búsqueda: input "Buscar niño…" filtra el grid client-side (componente cliente que filtra por nombre).
- Nav activo: `Sidebar` pasa a marcar "Niños" como activo en estas rutas (AppShell calcula con `usePathname`).
- Responsive con el patrón AppShell del SPEC 01: topbar + drawer bajo `md`; en móvil grid de 1 columna y perfil apilado, sin scroll horizontal.

**Fuera del alcance (para specs futuros):**

- Rutas `agregar-nino`, `vincular-padre`, `resumen-dia` (los enlaces apuntan a `/agregar-nino`, etc. y dan 404).
- `editar-nino`: el botón "Editar" del perfil apunta a `/agregar-nino` (como en el mockup) y da 404.
- Autenticación, base de datos, API, persistencia.
- Pantallas "Avisos", "Mi cuenta", "Crear publicación", "Login", "Resumen del día" (cada una en su spec).
- Interactividad extra: vincular padre, editar niño, resumen — todos visuales.

## Arquitectura de componentes

```
app/
  kids/
    page.tsx          ← lista: AppShell + KidsPageHeader + KidsSearch(?) + KidGrid
    [id]/page.tsx     ← perfil dinámico: AppShell + KidProfileHeader + AllergyNotice
                        + KidInfoTable + KidActionsPanel + ParentLinksCard
components/
  kids/
    KidsPageHeader.tsx    ← "GESTIÓN" / "Niños" + ActionButton "Agregar niño"
    KidsBrowser.tsx       ← "use client"; input "Buscar niño…" + filtro por nombre + KidListSection
                            (fusiona lo que el borrador llamaba KidsSearch + wrapper)
    KidCard.tsx           ← tarjeta del grid (Avatar 48 + nombre/meta + tag o chevron)
    KidListSection.tsx    ← separador "SALA SOLES · N niños" + grid de KidCard
    KidProfileHeader.tsx  ← back link + avatar 84px + nombre + "Editar"
    AllergyNotice.tsx     ← bloque rojo "Alergias y notas"
    KidInfoTable.tsx      ← filas label/valor (nacimiento, sala, ingreso)
    KidActionsPanel.tsx   ← columna derecha: botón "Resumen del día" + panel padres
    ParentLinksCard.tsx   ← lista de padres con Badge (ACTIVA/PENDIENTE) + "Vincular otro padre"
  ui/
    Badge.tsx             ← NUEVO: pill de estado parametrizada (tag de alergia, ACTIVA/PENDIENTE)
    SearchIcon            ← "search", "chevron-right", "chevron-left", "alert-triangle" añadidos a ui/Icon.tsx
data/
  mock-kids.ts        ← MockKid, MockParent, MOCK_KIDS
```

- `KidsBrowser` es el único `"use client"` nuevo (además de `AppShell` que ya existe). El resto server components.
- En `/kids` la lista se filtra en cliente: `app/kids/page.tsx` renderiza server-side el grid completo envuelto por el cliente `KidsBrowser` (search + grid) para poder filtrar sin perder SSR — decisión registrada abajo.
- `Sidebar` gana prop opcional `active?: "feed" | "kids" | "notices" | "account"` (default `"feed"`); `AppShell` la calcula con `usePathname`.

## Modelo de datos

```ts
// data/mock-kids.ts
export type AllergyTag = "allergy" | "warning"; // MANÍ, LACTOSA | VINCULAR

export interface MockParent {
  id: string;
  name: string; // "Lucía Fernández"
  relation: string; // "Mamá" | "Papá"
  initials: string; // "L"
  avatarColor: string; // "#C9B6E8"
  status: "active" | "pending";
  note: string; // "activa" | "invitación enviada"
}

export interface MockKid {
  id: string; // slug URL: "mateo-fernandez"
  firstName: string; // "Mateo" (inicial de avatar)
  fullName: string; // "Mateo Fernández"
  initials: string; // "M"
  avatarColor: string; // "#A9D9E8"
  avatarTextColor: string; // "#1F7A93"
  age: number; // 3
  ageLabel: string; // "3 años"
  room: string; // "Soles"
  linkedParentsLabel: string; // "2 padres vinculados" | "1 padre vinculado" | "sin padres vinculados"
  tag?: { type: AllergyTag; label: string }; // MANÍ / LACTOSA / VINCULAR
  allergiesNote?: string; // solo perfil
  birthDate: string; // "12 mar 2022"
  admission: string; // "feb 2025"
  parents: MockParent[];
}

export const MOCK_KIDS: MockKid[] = [
  /* los 8 del mockup */
];
```

Los 8 niños del mockup: Mateo Fernández (maní), Sofía Méndez, Benjamín Ruiz, Valentina Soto (vincular), Tomás Díaz (lactosa), Emma Castro, Lucas Romero, Olivia Vega. Solo Mateo tiene perfil completo con datos (alergia, padres Lucía/Diego); para los demás se generan padres y notas coherentes con el perfil (sin inventar fuera del patrón del mockup).

Regla: identificadores en inglés; textos visibles en español ("2 padres vinculados", "PADRES VINCULADOS", "ACTIVA").

## Plan de implementación

1. Extender `ui/Icon.tsx` (`search`, `chevron-right`) y crear `ui/Badge.tsx` (pill parametrizada con `bg`/`text` por props). La app compila.
2. Crear `data/mock-kids.ts` con `MockKid`/`MockParent` y los 8 niños. Compila, sin montar.
3. Nav activo: prop `active` en `Sidebar`, calculado en `AppShell` con `usePathname` (empieza con `/kids` → "kids"). Compila; sidebar no cambia visualmente en `/`.
4. Piezas de lista en `components/kids/`: `KidsPageHeader`, `KidCard`, `KidListSection`. Ruta `/kids` (`app/kids/page.tsx`) con AppShell, desktop: grid `max-w-880` 2 columnas. Verificar vs mockup.
5. `KidsBrowser` (cliente: search + filtro + grid); conectar en `/kids`.
6. Piezas de perfil: `KidProfileHeader`, `AllergyNotice`, `KidInfoTable`, `KidActionsPanel`, `ParentLinksCard`. Ruta `app/kids/[id]/page.tsx` con `notFound()` para ids desconocidos y `generateStaticParams` desde `MOCK_KIDS`.
7. Responsive: verificar bajo `md` — grid 1 columna, perfil apilado (min-width 300px → full width), topbar + drawer, sin scroll horizontal a ~390px.
8. Calibración de fidelidad: comparar ambas rutas contra los mockups en desktop (~1280px) y móvil (~390px) con Playwright; corregir desvíos con clases arbitrarias exactas (colores `#FBD8CC`/`#D9684A`, `#F9D2DE`/`#C56486`, `#FBDAD6`/`#F4A8A0`, `#F7E7A6`/`#9A7B1E`, hover `.kid`, botón oscuro `#3F362E`).

## Criterios de aceptación

Lista `/kids` (desktop):

- [x] Renderiza sin errores de consola ni hidratación.
- [x] Sidebar con "Niños" activo (`#FBE3D8`/`#D9583C`), resto igual al spec 01.
- [x] Header: "GESTIÓN", "Niños" (Fredoka 600/30px) y botón gradiente "Agregar niño" (idéntico al del sidebar).
- [x] Buscador: caja `#FFFDF9` borde `#ECE0D0` radio 14px con lupa y placeholder "Buscar niño…".
- [x] Separador "SALA SOLES · 8 niños" + línea.
- [x] Grid 2 columnas, gap 14px, 8 tarjetas: avatar 48px con colores exactos del mockup, nombre Fredoka 16px, meta "N años · X padres vinculados", tag MANÍ (`#FBD8CC`/`#D9684A`), LACTOSA, VINCULAR (`#F9D2DE`/`#C56486`) o chevron.
- [x] Hover de tarjeta: borde `#F2A78E` + translateY(-2px), transición 0.15s.
- [x] Escribir en el buscador filtra por nombre (ej. "mat" → solo Mateo); vaciar muestra los 8.
- [x] Cada tarjeta enlaza a `/kids/<id>`.

Perfil `/kids/[id]` (desktop):

- [x] Back link "Volver a Niños" con chevron `#94887B`.
- [x] Header: avatar 84px, nombre Fredoka 28px, "3 años · Sala Soles", botón "Editar" outline.
- [x] Bloque "Alergias y notas" `#FBDAD6` con icono de alerta (solo si el niño tiene nota: Mateo y Tomás); los demás no lo muestran.
- [x] Tabla 3 filas (nacimiento/sala/ingreso) con separadores `#F0E6D8`.
- [x] Botón oscuro "Resumen del día" `#3F362E` con icono sol.
- [x] Panel "PADRES VINCULADOS": lista con badges ACTIVA (`#CFEBD8`/`#3E9B6C`) y PENDIENTE (`#F7E7A6`/`#9A7B1E`), y link "Vincular otro padre" `#C5503A`.
- [x] Id desconocido → 404.
- [x] Ningún SVG inline duplicado: `search`/`chevron-right` vienen de `ui/Icon.tsx`; badges de `ui/Badge.tsx`.

General:

- [x] Datos desde `data/mock-kids.ts`, no HTML repetido; nombres en inglés, comentarios español si hay, props tipadas sin `any`.
- [x] `pnpm lint` y `npx tsc --noEmit` sin errores.
- [x] Móvil ~390px: sin scroll horizontal, grid 1 columna, perfil apilado, topbar + drawer funcionales; el drawer marca "Niños" activo.
- [x] Fidelidad pixel-level vs mockups verificada con Playwright en los dos tamaños.

## Decisiones

- **Sí:** un solo spec para las dos pantallas: comparten modelo de datos y navegación entre sí; el usuario lo pidió así.
- **Sí:** `data/mock-kids.ts` tipado constante (mock, sin DB): continúa el patrón del SPEC 01 y deja lista la conexión futura.
- **Sí:** búsqueda funcional client-side con `KidsBrowser` (cliente único: search + filtro + grid; el borrador planteaba `KidsSearch` + wrapper separado, se fusionó en un solo componente): el usuario la eligió funcional; el grid completo sigue SSR por encima del cliente wrapper.
- **Sí:** reusar AppShell/primitivas (Icon, Avatar, ActionButton, SectionSeparator-like): el separador de esta pantalla tiene contador ("8 niños"), se compone inline con la misma estructura; se reutiliza `Avatar` y `ActionButton`.
- **Sí:** `ui/Badge.tsx` nuevo: la pill de alergia/estado se reutiliza en 4 colores distintos; chips del feed (`Chip`) tienen lógica de `PostType` y no sirven acá.
- **Sí:** nav activo dinámico vía `usePathname` en `AppShell`: el mockup muestra "Niños" activo; con una prop opcional en `Sidebar` no rompe el SPEC 01.
- **Sí:** id por slug (`mateo-fernandez`), `notFound()` + `generateStaticParams`: forma Next.js 16; 404 para ids desconocidos, igual criterio que SPEC 01 para rutas inexistentes.
- **Sí:** `export const instant = false` en `app/kids/[id]/page.tsx` (config oficial Next 16.3+, `route-segment-config/instant.md`): con `cacheComponents`, leer `params` fuera de `<Suspense>` rompe el instant shell; esta ruta mock estática no necesita shell instantáneo.
- **Sí (post-verificación):** `SidebarDrawer` acepta `active?: NavActiveItem` y `AppShell` se lo pasa — el drawer móvil marca "Niños" activo igual que el sidebar desktop.
- **No:** implementar agregar-nino, vincular-padre, resumen-dia, editar-nino: 404, spec propio después.
- **No:** DB/API/persistencia: fuera de alcance según usuario.

## Riesgos

| Riesgo                                                                                | Mitigación                                                                                   |
| ------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| Wrapper cliente para el filtro puede romper el patrón "server components por defecto" | Solo `KidsBrowser` es cliente; recibe `MockKid[]` serializable como prop; sin estado global. |
| Nav activo calculado en cliente puede diferir en el primer render                     | `usePathname` es estable en Next 16; verificar hidratación sin errores en criterios.         |
| Hover `translateY(-2px)` puede desalinear el grid                                     | Es transform sobre la tarjeta, sin afectar layout; verificar en calibración.                 |
| Perfiles de niños sin datos completos en el mockup                                    | Se completan siguiendo el patrón de Mateo; el spec fija qué campos tiene cada niño.          |
