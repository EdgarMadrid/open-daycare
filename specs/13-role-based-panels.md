# SPEC 13 — Paneles separados por rol con rutas propias (staff vs familiares)

> **Estado:** approved
> **Depende de:** SPEC 08 (auth + protección de rutas), SPEC 11 (`parent_children` + padres registrados), SPEC 12 (feed real filtrado por rol)
> **Fecha:** 2026-12-25
> **Objetivo:** Separar los paneles en dos grupos de rutas — staff en `/` (panel completo actual) y familiares en `/family/*` (feed propio, sus hijos asociados con perfil read-only) — con redirect cruzado por rol en el proxy y post-login.

## Alcance

**Incluye:**

- **Grupos de rutas nuevos (Next.js App Router):**
  - `app/family/page.tsx` — feed del familiar (home del panel de familia).
  - `app/family/kids/page.tsx` — lista de los hijos asociados del parent.
  - `app/family/kids/[id]/page.tsx` — perfil read-only de un hijo asociado.
  - `app/family/layout.tsx` — layout del panel de familia (reutiliza `AppShell` con props de rol).
  - Rutas compartidas con staff en `app/family/*`: ninguna; `/` y `/kids` quedan 100% staff.
- **Fuente de rol:** `users.role` leído en server components (ya existe `getUserRole` en `utils/supabase/server.ts` y `getViewerProfile()` en `utils/profile.ts`). Un usuario autenticado **sin fila en `users` o con rol desconocido se trata como parent** (seguro por defecto).
- **Redirect cruzado por rol en `utils/supabase/proxy.ts`** (después de la protección por sesión existente de SPEC 08):
  - Con sesión y `role === "parent"`: si la ruta NO empieza con `/family` (y no es pública de auth) → redirect a `/family`.
  - Con sesión y rol staff (`staff`/`admin`): si la ruta empieza con `/family` → redirect a `/`.
  - El proxy NO puede leer `users.role` directo (usa cookies/token): leerlo con una query a `users` con el server client dentro del proxy, o cachearlo en un header/cookie al login — decidir en implementación con el patrón `@supabase/ssr` actual (la sesión ya se refresca ahí).
- **Login:** `LoginForm.tsx` redirige según rol tras `signInWithPassword` (decisión del usuario, reemplaza el "siempre a `/`" de SPEC 08): staff → `/`, parent → `/family`.
- **Panel de familia (todo server-rendered, filtrado por rol):**
  - `app/family/page.tsx`: feed real con el mismo `fetchPosts`/`PostViewModel` de SPEC 12 (el filtrado parent ya existe ahí); sin `ComposeBox`, sin botón de nueva publicación. Header simple para familia ("Hola {nombre}") en vez del header del staff.
  - `app/family/kids/page.tsx`: hijos asociados vía `parent_children` (SPEC 11) con el server client; reutiliza los componentes de card/lista de `components/kids/` pero sin acciones de staff (sin "Agregar niño", sin editar, sin vincular padre).
  - `app/family/kids/[id]/page.tsx`: perfil del hijo **read-only** — reutiliza los componentes de detalle de `components/kids/` con todos los controles de edición ocultos. Si el hijo no pertenece a `parent_children` del usuario → redirect a `/family/kids`.
  - Sidebar del panel de familia (`Sidebar` con prop `variant="family"` o `NavItem` filtrado): items Feed (`/family`) + Niños (`/family/kids`) + logout; sin "Nueva publicación", sin "Avisos"/"Mi cuenta".
- **Panel de staff:** `/` y `/kids`/\* quedan como hoy, sin cambios de comportamiento. Los redirects de parent en `app/kids/page.tsx` y `app/kids/[id]/page.tsx` se mantienen (ahora a `/family/kids` en vez de `/`, como defensa en profundidad junto al proxy).
- **Helper compartido** `isStaffRole(role)` en `utils/profile.ts` para no repetir la comparación.

**Fuera del alcance (para specs futuros):**

- Página "Mi cuenta"/perfil del propio parent.
- Avisos, notificaciones, `daily_summaries`.
- Permisos granulares por rol en RLS (gap ya documentado en SPEC 12).
- Pantallas nuevas para el staff (nada cambia en `/`).

## Modelo de datos

Este spec no introduce estructuras nuevas. Reusa:

- `users.role` (`parent`/`staff`/`admin`) — ya poblada por SPEC 09/11.
- `parent_children` (SPEC 11) para saber qué hijos son del parent.
- `ViewerProfile` (`utils/profile.ts`) que ya incluye `role`.

Snippet nuevo (helpers, no datos):

```ts
// utils/profile.ts
export function isStaffRole(role: string | null | undefined): boolean {
  return role === "staff" || role === "admin";
}
```

## Plan de implementación

1. Agregar `isStaffRole` a `utils/profile.ts`. Verificación manual: `npx tsc --noEmit` sin errores.
2. Redirect cruzado en `utils/supabase/proxy.ts`: con sesión, resolver rol (query a `users` o cookie cacheada al login) y aplicar las reglas parent↔staff descritas. Verificación manual: parent autenticado en `/` → `/family`; staff en `/family` → `/`.
3. Login por rol en `LoginForm.tsx`: tras `signInWithPassword`, leer `users.role` (browser client) y redirigir a `/` (staff) o `/family` (parent). Verificación manual: cada login aterriza en su panel.
4. `app/family/layout.tsx` + sidebar de familia: `AppShell` reutilizado con nav filtrada (Feed `/family`, Niños `/family/kids`, logout). Verificación manual: nav correcta en desktop y drawer móvil.
5. `app/family/page.tsx`: feed real con `fetchPosts` (helper server de SPEC 12), header de familia, sin compose. Verificación manual: parent ve solo lo filtrado por rol; sin acciones de publicación.
6. `app/family/kids/page.tsx`: hijos del parent vía `parent_children`, cards reutilizadas sin acciones de staff; estado vacío ("Aún no tienes niños vinculados"). Verificación manual: parent ve solo sus hijos.
7. `app/family/kids/[id]/page.tsx`: perfil read-only reutilizando los componentes de `components/kids/` con edición oculta; hijo no asociado → redirect a `/family/kids`. Verificación manual: perfil sin botones de edición; hijo ajeno → redirect.
8. Ajustar los redirects de parent en `app/kids/page.tsx` y `app/kids/[id]/page.tsx` a `/family/kids` (defensa en profundidad; el proxy ya bloquea).
9. Verificación E2E con Playwright (dev server `pnpm run dev`, usuarios reales: staff `emadridpol@gmail.com`, parent `emadrid110@hotmail.com`): login parent → aterriza en `/family`, feed filtrado, `/family/kids` con sus hijos, perfil read-only; escribir `/kids` → redirect a `/family/kids`; login staff → panel completo intacto; escribir `/family` como staff → redirect a `/`. Screenshots en `.playwright-mcp/`.
10. `pnpm lint` y `npx tsc --noEmit` sin errores.

## Criterios de aceptación

- [x] Login de staff aterriza en `/` y login de parent aterriza en `/family`.
- [x] Con sesión parent, `/` (y cualquier ruta de staff no pública) redirige a `/family`.
- [x] Con sesión staff, `/family` redirige a `/`.
- [x] `/family` muestra el feed real filtrado por rol (SPEC 12) sin `ComposeBox` ni botón "Nueva publicación".
- [x] `/family/kids` muestra únicamente los hijos asociados del parent, sin acciones de staff; con 0 hijos muestra el estado vacío.
- [x] `/family/kids/<id>` de un hijo asociado muestra el perfil completo en read-only (sin controles de edición).
- [x] `/family/kids/<id>` de un hijo NO asociado redirige a `/family/kids`.
- [x] El sidebar de familia solo tiene Feed + Niños + logout (desktop y drawer móvil).
- [x] Con sesión staff, `/` y `/kids`/\* funcionan exactamente como hoy, sin regresiones.
- [x] Con sesión parent, `/kids` o `/kids/<id>` nunca renderizan datos de staff: el proxy redirige primero a `/family` (regla general del criterio 2) y los redirects in-page a `/family/kids` de `app/kids/page.tsx` y `app/kids/[id]/page.tsx` quedan como defensa en profundidad.
- [x] Un usuario autenticado sin fila en `users` es tratado como parent (aterriza en `/family`) sin romper el layout.
- [x] Un parent puede comentar y reaccionar en su feed (SPEC 12, sin cambios).
- [x] `pnpm lint` y `npx tsc --noEmit` sin errores.

## Decisiones

- **Sí:** grupos de rutas separados físicamente (decisión del usuario, revierte la decisión original de "mismas rutas, UI según rol"): staff en `/` y familia en `/family/*`; separación clara y fácil de proteger por prefijo en el proxy.
- **Sí:** redirect cruzado por rol en el proxy (decisión del usuario): parent nunca ve rutas de staff y viceversa; el panel de familia no es una versión degradada del de staff sino un panel propio.
- **Sí:** login redirige por rol (decisión del usuario, reemplaza el "siempre a `/`" de SPEC 08): cada rol aterriza directo en su panel.
- **Sí:** perfil de hijo read-only en ruta propia `/family/kids/[id]` (decisión del usuario): reutiliza componentes pero sin controles de edición; hijo ajeno → redirect.
- **Sí:** rol desde `users.role` en server: es la fuente ya usada por `GET /api/posts` (SPEC 12) y `getViewerProfile`; el proxy lo resuelve con la misma BD (query o cookie cacheada al login).
- **Sí:** sin fila en `users` o rol desconocido → tratar como parent (seguro por defecto; nunca se muestra UI de gestión a quien no está en la BD de la guardería).
- **Sí:** parents pueden comentar y reaccionar igual que hoy: SPEC 12 ya lo permite; no se cambia.
- **Sí:** redirects de parent existentes en `app/kids/*` se conservan (ajustados a `/family/kids`) como defensa en profundidad además del proxy.
- **Sí:** helper `isStaffRole` compartido: una sola definición de qué es staff.
- **No:** mover las rutas del staff a `/staff`: `/` y `/kids` ya están implementadas y funcionando; moverlas tocaría más archivos sin beneficio (decisión del usuario al elegir prefijo `/family`).
- **No:** tocar el filtrado del feed ni RLS: ya resuelto en SPEC 12 con su gap documentado.

## Riesgos

| Riesgo                                                                                         | Mitigación                                                                                                                                                                |
| ---------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| El proxy necesita `users.role` y leer la BD en cada request agrega latencia                    | Cachear el rol en una cookie httpOnly al login (se invalida en signOut) y refrescar si falta; el proxy ya hace trabajo por request (refresh de sesión, SPEC 08).          |
| El rol cacheado en cookie se desincroniza si un admin cambia `users.role` de un usuario activo | En desincronización, el peor caso es un redirect equivocado que el propio redirect opuesto corrige; la fuente de verdad para datos sigue siendo la BD (fetchPosts, kids). |
| Redirect cruzado en el proxy puede crear bucles con las rutas de auth                          | Las rutas públicas (`/auth/*`) se evalúan antes del redirect por rol (patrón de SPEC 08); verificación E2E del ciclo completo.                                            |
| Duplicación de páginas (`/family/*`) con copypaste de las de staff                             | Las páginas de familia son wrappers finos que reutilizan componentes de `components/kids/` y `components/feed/`; la lógica compartida no se copia.                        |
| Ocultar acciones solo en la UI no bloquea el acceso real                                       | `POST /api/posts` ya rechaza parents (SPEC 12); el gap de RLS queda documentado para el spec de RLS por rol.                                                              |
| Un parent sin hijos asociados vería `/family/kids` vacío                                       | Estado vacío esperado ("Aún no tienes niños vinculados"); SPEC 11 (vincular padre) es el flujo que los agrega.                                                            |

## Qué **no** está en este spec

- Página "Mi cuenta"/perfil del propio parent.
- Avisos, notificaciones y `daily_summaries`.
- Permisos por rol en RLS (gap de SPEC 12).
- Mover las rutas del staff a `/staff` o similar.

Cada uno, si aterriza, va en su propio spec.
