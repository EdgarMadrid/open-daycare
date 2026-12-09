# SPEC 04 — Escalado a pantallas grandes (≥1440px): contenedor con max-width y márgenes laterales

> **Estado:** Implemented
> **Depende de:** SPEC 01, SPEC 02, SPEC 03 (todas implementadas)
> **Fecha:** 2026-12-09
> **Objetivo:** Hacer que todas las pantallas ya implementadas (`/`, `/kids`, `/kids/[id]`, `/auth/login`, `/auth/activate-account`) escale a resoluciones grandes: hasta 1280px el contenido se comporta como hoy, y a partir de 1440px el contenido se limita con un max-width y se centra, quedando espacio a los lados.

## Alcance

**Incluye:**

- Un contenedor global de contenido con max-width `1440px` centrado (`mx-auto`) dentro del área principal de `AppShell`; afecta `/`, `/kids` y `/kids/[id]`.
- Regla de breakpoints:
  - `< 1440px`: comportamiento actual (sin cambios; el contenido ocupa el ancho disponible hasta 1280px y debajo responsive móvil como ya está).
  - `≥ 1440px`: el contenido queda limitado a `max-w-[1440px]` y centrado dentro del espacio restante junto a la sidebar; aparecen márgenes laterales automáticos.
- `Sidebar` y `Topbar` conservan su ancho fijo (no escalan).
- Tipografía, cards del feed, grid de niños y perfil no cambian de tamaño ni de columnas en pantallas grandes (solo aparecen los márgenes).
- Verificación con Playwright a 1440px, 1920px y 2560px en las cinco rutas.
- `/auth/login`: sin contenedor con márgenes (pantalla full-viewport); a ≥1440px el panel gradiente y el panel del formulario reparten el extra (los paneles son fluidos y absorben el ancho). Se verifica que no se deforme (titular 42px sigue en 2 líneas, formulario no se estira ilegiblemente).
- `/auth/activate-account`: ya es max-width 440px centrado; no requiere cambios, solo verificación.

**Fuera del alcance (para specs futuros):**

- Modo "crecer por tramos" (max-width dinámico a 1920/2560).
- Columnas extra del feed o del grid de niños en pantallas grandes (2 cards por fila, etc.).
- Cambios de tamaño de tipografía/espaciados para grandes resoluciones.
- Nuevas pantallas o funcionalidad; nada de datos, auth ni backend.

## Modelo de datos

Este spec no introduce nuevas estructuras de datos. Es solo presentación.

## Plan de implementación

1. En `components/layout/AppShell.tsx`: envolver el área principal (lo que hoy contiene el contenido de la ruta) en un contenedor `mx-auto w-full max-w-[1440px]` (o equivalente con `2xl:` si Tailwind lo permite sin custom). Verificar con `pnpm run dev` que `/` a 1440px se centra y a 1280px no cambia.
2. Ajustar `app/kids/page.tsx` y `app/kids/[id]/page.tsx` si su contenido rompe fuera del contenedor (los grids `max-w-880` internos se conservan). Verificar a 1440px.
3. Revisar `/auth/login` a 1440px y 1920px: confirmar que los dos paneles fluidos se reparten el extra sin deformar el contenido; si el formulario queda demasiado ancho, limitar el ancho útil del panel derecho con un max-width interno centrado (solo en ≥1440px).
4. Calibración: comparar las rutas con Playwright a 1440 / 1920 / 2560 y móvil ~390px; verificar sin scroll horizontal y sin desvíos de fidelidad en 1280px.

## Criterios de aceptación

Rutas con AppShell (`/`, `/kids`, `/kids/[id]`):

- [x] A 1280px: el render es idéntico al actual (sin cambios visuales).
- [x] A 1440px: el contenido queda limitado a 1440px de ancho y centrado dentro del espacio restante junto a la sidebar.
  - Verificado 2026-12-09: `max-width` computado del contenedor = `1440px` con `mx-auto`. Nota: a 1440px exactos el área junto a la sidebar es 1192px (1440−248), por lo que el tope aún no recorta y no hay bandas visibles; el tope se vuelve visible desde ~1688px de viewport (a 1920/2560 el contenedor mide exactamente 1440px y los márgenes laterales son simétricos).
- [x] A 1920px y 2560px: aparecen bandas laterales de espacio vacío; el contenido nunca supera 1440px.
  - Verificado: contenedor = 1440px en las tres rutas a 1920 y 2560; márgenes `/kids` y `/kids/[id]` perfectamente simétricos (116/116 a 1920, 436/436 a 2560). En `/` son 111/121: los 10px extra a la derecha son el gutter del scrollbar vertical preexistente de `main` (`md:overflow-y-auto`, anterior a este spec), no del contenedor nuevo; el contenido sigue centrado dentro del área útil.
- [x] La sidebar conserva su ancho fijo en 1440 / 1920 / 2560px.
  - Verificado: `aside` mide exactamente 248px (`w-[248px] flex-none`, `components/layout/Sidebar.tsx:28`) en todas las resoluciones.
- [x] Tipografía, cards y grids no cambian de tamaño ni de columnas a ≥1440px.
  - Verificado: contenedores internos constantes (760/880/820px) de 1280 a 2560px; no existe ninguna clase `xl:`/`2xl:` en el codebase, así que nada cambia por encima de `md:`.
- [x] Sin scroll horizontal en ninguna resolución probada.
  - Verificado: `scrollWidth ≤ innerWidth` en las 15 combinaciones ruta×resolución medidas (3 rutas AppShell × 1440/1920/2560/1280, login × 3, activate × 2, móvil 390 × 3).
- [x] Móvil ~390px: sin regresiones (topbar + drawer siguen funcionando).
  - Verificado a 390×844 en `/` y `/kids`: topbar y botón menú visibles, sidebar oculta, drawer abre (overlay + panel), cierra por click en overlay y cierra + navega al tocar "Niños" (URL → `/kids`).

Auth:

- [x] `/auth/login` a 1440px y 1920px: los dos paneles se reparten el ancho extra sin deformarse; titular sigue en 2 líneas; formulario legible (si se aplicó max-width interno, centrado).
  - Verificado: paneles 738/702px a 1440 y 983/937px a 1920 (proporción `1.05fr/1fr` se mantiene, ambos absorben el extra); titular 42px con altura 94px = exactamente 2 líneas (47.04px de line-height); `LoginForm` mantiene 392px de ancho (su `max-w-[392px]`, `components/auth/LoginForm.tsx:16`) — no hizo falta max-width interno adicional. Sin scroll horizontal también a 2560px (paneles 1311/1249px).
- [x] `/auth/activate-account` a 1440px+ sigue centrado con max-width 440px.
  - Verificado: caja de 440px con márgenes idénticos a ambos lados (500/500 a 1440, 740/740 a 1920); sin scroll horizontal.

General:

- [x] `pnpm lint` y `npx tsc --noEmit` sin errores.
  - Verificado 2026-12-09: `pnpm run lint` → exit 0; `npx tsc --noEmit` → exit 0.
- [x] Verificación Playwright a 1440 / 1920 / 2560 / 1280 / 390px con screenshots en `.playwright-mcp/`.
  - Verificado: 23 screenshots `spec04-verif-*` en `.playwright-mcp/` (rutas AppShell × 4 anchos, login × 3, activate × 2, móvil × 5 incl. drawer abierto y post-navegación).

## Decisiones

- **Sí:** contenedor único con max-width fijo 1440px y márgenes automáticos: opción (a) elegida por el usuario; mínimo riesgo y máxima fidelidad al mockup.
- **Sí:** sidebar y topbar con ancho fijo, sin escalar: decisión del usuario.
- **Sí:** nada crece de tamaño ni gana columnas a ≥1440px: recomendación aceptada (fidelidad al mockup; el extra de resolución se traduce solo en aire lateral).
- **Sí:** verificar hasta 2560px: recomendación aceptada (cubre monitores comunes; el comportamiento a más resolución es el mismo max-width).
- **Sí:** `/auth/login` sin márgenes laterales ni contenedor: pantalla full-viewport por diseño; los paneles fluidos absorben el extra de forma natural.
- **No:** max-width por tramos (1520/1680): descartado, el usuario eligió el max-width fijo simple.
- **No:** tocar el responsive móvil existente (<1280px queda intacto).

## Riesgos

| Riesgo                                                               | Mitigación                                                                               |
| -------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| `AppShell` tiene estados de drawer/topbar que envuelven al contenido | Aplicar el contenedor solo al área principal desktop, no al drawer ni a la topbar móvil. |
| El formulario del login se estira demasiado ancho a 1920px+          | Si ocurre, max-width interno en el panel derecho solo en ≥1440px (paso 3 del plan).      |
| Grids internos (`max-w-880`) interfiieren con el contenedor nuevo    | Los grids internos quedan dentro del contenedor; verificar centrado compuesto a 1440px.  |

## What is **not** in this spec

- Layout alternativo para 1920px+ (columnas extra, tamaño mayor).
- Cambios a la sidebar/topbar.
- Nuevas pantallas, datos o funcionalidad.

Cada uno, si aterriza, va en su propio spec.
