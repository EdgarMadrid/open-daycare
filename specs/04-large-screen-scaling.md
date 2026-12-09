# SPEC 04 — Escalado a pantallas grandes (≥1440px): contenedor con max-width y márgenes laterales

> **Estado:** approved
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

- [ ] A 1280px: el render es idéntico al actual (sin cambios visuales).
- [ ] A 1440px: el contenido queda limitado a 1440px de ancho y centrado dentro del espacio restante junto a la sidebar.
- [ ] A 1920px y 2560px: aparecen bandas laterales de espacio vacío; el contenido nunca supera 1440px.
- [ ] La sidebar conserva su ancho fijo en 1440 / 1920 / 2560px.
- [ ] Tipografía, cards y grids no cambian de tamaño ni de columnas a ≥1440px.
- [ ] Sin scroll horizontal en ninguna resolución probada.
- [ ] Móvil ~390px: sin regresiones (topbar + drawer siguen funcionando).

Auth:

- [ ] `/auth/login` a 1440px y 1920px: los dos paneles se reparten el ancho extra sin deformarse; titular sigue en 2 líneas; formulario legible (si se aplicó max-width interno, centrado).
- [ ] `/auth/activate-account` a 1440px+ sigue centrado con max-width 440px.

General:

- [ ] `pnpm lint` y `npx tsc --noEmit` sin errores.
- [ ] Verificación Playwright a 1440 / 1920 / 2560 / 1280 / 390px con screenshots en `.playwright-mcp/`.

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
