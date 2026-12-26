# SPEC 18 — Mi cuenta de staff: pantalla `/account` con perfil, toggles, contraseña y logout

> **Estado:** implemented
> **Depende de:** SPEC 13 (guards por rol, cross-role redirect), SPEC 09 (tabla `users`: `full_name`, `notify_on_post`, `daily_summary_enabled`), SPEC 16 (modales de nombre/contraseña y toggles persistidos, ya implementados en familia)
> **Fecha:** 2026-12-26
> **Objetivo:** Crear la pantalla `/account` del panel de staff (mockup `references/Open-DayCare/pantallas/mi-cuenta.dc.html`) reutilizando los componentes de familia del SPEC 16, con guard solo-staff y el link de la sidebar dejando de ser un dead link.

> **Verificación (2026-12-26, spec-verifier):** 10/11 criterios ✅ verificados en runtime (Playwright contra dev server + queries de BD + `pnpm lint` / `npx tsc --noEmit`); 1 ⚠️ parcial (criterio 2: la meta de la tarjeta nunca muestra "· Daycare" — el embed `daycares(name)` es many-to-one y PostgREST devuelve **objeto**, pero el código lo indexa como array; bug latente compartido con la sidebar, `utils/profile.ts:42`). Evidencia: `.playwright-mcp/spec18-account-*.png` + snapshots `.playwright-mcp/page-*.yml`; diff vs `main` aislado a `app/account/page.tsx` + `Sidebar.tsx` + este spec. Estado de BD restaurado al terminar (nombre y toggles). Fix de código sugerido en el criterio 2 (aplica el agente principal, no el verificador).

## Alcance

**Incluye:**

- **Nueva ruta `app/account/page.tsx`** (ruta en inglés, regla del repo): layout idéntico al mockup y al patrón de `/family/account`: encabezado "AJUSTES / Mi cuenta" (`max-w-[680px]`), tarjeta de perfil, bloque NOTIFICACIONES con dos toggles, tarjeta con filas "Cambiar contraseña" y "Ayuda y soporte", y botón "Cerrar sesión".
- **Tarjeta de perfil:** avatar con inicial (color `#F2937A`, mockup staff), nombre (`users.full_name`), email (solo lectura), meta "Rol · Daycare" derivados del usuario logueado (rol capitalizado + `daycare_name`, mismo cálculo que la sidebar). Botón "Editar" activo → `EditNameModal` (SPEC 16, reutilizado).
- **Toggles de notificaciones:** labels de staff según mockup — "Nuevos comentarios de familias" y "Recordatorio de resumen (17:00)". Persistidos en las columnas existentes `users.notify_on_post` / `users.daily_summary_enabled` (decisión del usuario: reutilizar, sin migración).
- **Cambiar contraseña:** reutiliza `ChangePasswordRow` / `ChangePasswordModal` del SPEC 16 sin cambios.
- **Ayuda y soporte:** `mailto:` vía `getSupportEmail()` (`data/support.ts`), igual que familia.
- **Cerrar sesión:** reutiliza `LogoutButton` (SPEC 16).
- **Guard solo-staff:** en el server component, tras `getUser()`, leer `users.role`; si `role === "parent"` → `redirect("/family/account")`; sin sesión → login (proxy). Patrón existente de `app/kids/page.tsx` en espejo.
- **Sidebar:** `NAV_ITEMS` de staff pasa de `href: "/mi-cuenta"` a `href: "/account"` y el `activeItem` cambia `pathname.startsWith("/mi-cuenta")` → `pathname.startsWith("/account")`. Diff mínimo; el resto de `Sidebar.tsx` intacto.

**Fuera del alcance (specs futuros):**

- Edición de avatar (imagen) o datos de la guardería.
- Cambio de email (flujo de confirmación de Supabase).
- Envío real de emails según toggles (spec de notificaciones/Edge Function).
- Toggles con semántica distinta para staff (columnas nuevas en `users`).
- Renombrar la ruta existente `/avisos` a `/notices` (rutas en inglés): cambio aparte que toca links y `activeItem` propios.

## Modelo de datos

Sin migraciones: reutiliza `users` (SPEC 09) — `full_name`, `notify_on_post`, `daily_summary_enabled`, `role`, `daycare_id`/`daycare_name`. El SPEC 16 ya implementó el update de `full_name` y de los toggles; nada nuevo.

```ts
// app/account/page.tsx (nuevo) — server component
// select: role, full_name, notify_on_post, daily_summary_enabled (mismo patrón que SPEC 16)
// guard: role === "parent" → redirect("/family/account")
```

Componentes reutilizados de `components/family/`: `EditNameModal`, `ChangePasswordRow`, `NotificationToggles` (con labels de staff pasados por props), `LogoutButton`. Ninguno se modifica.

## Nota de implementación (Context7)

- Usar SIEMPRE `utils/supabase/server.ts` (wrapper de `createServerClient` con el `cookieStore` de `next/headers`); nunca clientes ad-hoc. Context7 (`/supabase/ssr`) confirma el patrón y que el refresh de sesión vive en el proxy (`proxy.ts` → `updateSession`), no en la página.
- El guard de página es verificación de rol, no sustituye al proxy (SPEC 13); ambos idempotentes.
- Las llamadas `updateUser({ password })` y updates en `users` con RLS ya están implementadas en SPEC 16; no se tocan.

## Plan de implementación

1. Crear `app/account/page.tsx` (server): guard + lectura de `users` (role, full_name, toggles, daycare) + estructura estática del mockup con fallback `Cargando…` en `<Suspense>` (patrón de `/family/account`, `await io()` antes de Supabase).
2. Conectar tarjeta de perfil: avatar color `#F2937A` (mockup staff), meta "Rol · Daycare", y `EditNameButton` (props `currentName`/`email`).
3. Conectar bloque NOTIFICACIONES: `NotificationToggles` con `labels={["Nuevos comentarios de familias", "Recordatorio de resumen (17:00)"]}`, `initialValues` de BD y `userId` — persistencia ya implementada en SPEC 16.
4. Conectar filas "Cambiar contraseña" (`ChangePasswordRow`), "Ayuda y soporte" (mailto) y `LogoutButton`.
5. Actualizar `Sidebar.tsx`: `href: "/account"` en `NAV_ITEMS` y `pathname.startsWith("/account")` en `activeItem`.
6. Verificar guard: parent logueado en `/account` → redirect a `/family/account`; staff sin regresiones. Verificación E2E con Playwright (screenshots en `.playwright-mcp/`, comparación contra el mockup).
7. `pnpm lint` + `npx tsc --noEmit` sin errores.

## Criterios de aceptación

- [x] `/account` renderiza para staff con la estructura del mockup: encabezado AJUSTES/Mi cuenta, tarjeta de perfil, NOTIFICACIONES (2 toggles), filas Cambiar contraseña y Ayuda y soporte, botón Cerrar sesión. _(Evidencia: Playwright + screenshot comparado con `mi-cuenta.dc.html`.)_ _(Verificado 2026-12-26: snapshot DOM coincide elemento a elemento con el mockup — header `AJUSTES` #D9583C + "Mi cuenta" Fredoka 30px, tarjeta #FFFDF9/borde #ECE0D0 con avatar #F2937A 64px, NOTIFICACIONES con los 2 labels, filas con chevron, botón logout #FBEAE3/borde #F2C4B6. Capturas: `.playwright-mcp/spec18-account-staff.png`, `.playwright-mcp/spec18-account-final.png`. Comparación estructural DOM+CSS vs mockup HTML; 0 errores de console en render.)_
- [ ] La tarjeta muestra nombre, email y "Rol · Daycare" reales del usuario logueado. _(Evidencia: Playwright.)_ **⚠️ parcial (verificación 2026-12-26):** nombre ✅ ("Edgar Junior Madrid Julio"), email ✅ ("emadridpol@gmail.com"), rol ✅ ("Staff"), pero "· Daycare" **nunca renderiza**: `app/account/page.tsx` calcula `daycare` con `Array.isArray(profile?.daycares)`, y el embed `daycares(name)` (FK many-to-one `users.daycare_id → daycares`) devuelve **objeto** `{name}` — no array (docs Supabase/PostgREST: many-to-one se tipa `T | null`; RLS `daycares_read_authenticated` es permissive y la fila "Guardería Sala Soles" existe, así que no es un problema de permisos ni de datos). El usuario logueado tiene daycare en BD pero la meta queda en "Staff" a secas. Es el "mismo cálculo que la sidebar"… con el mismo bug latente preexistente en `utils/profile.ts:42` (`profile?.daycares?.[0]?.name` sobre un objeto → `undefined`). **Fix sugerido (código, lo aplica el agente principal):** en `app/account/page.tsx` manejar ambas formas — `const d = profile?.daycares as { name?: string } | { name?: string }[] | undefined | null; const daycare = d ? (Array.isArray(d) ? d[0]?.name : d.name) : null;` — y el equivalente en `utils/profile.ts:42` (fix aparte, la sidebar arrastra el mismo gap y muestra "Staff" sin guardería).
- [x] El botón "Editar" abre el modal con el nombre precargado; guardar actualiza `users.full_name` y la tarjeta lo refleja sin recarga manual. _(Evidencia: Playwright + query de BD.)_ _(Verificado 2026-12-26: modal "Editar perfil" abre con "Edgar Junior Madrid Julio" precargado y email readonly; guardar "Edgar Test Spec18" → BD `users.full_name` actualizada, tarjeta Y sidebar reflejan el cambio sin recarga (`router.refresh()`); nombre restaurado al terminar.)_
- [x] El toggle "Recordatorio de resumen (17:00)" persiste en `users.daily_summary_enabled` y "Nuevos comentarios de familias" en `users.notify_on_post`; tras recargar se muestra el estado guardado. _(Evidencia: Playwright + query de BD.)_ _(Verificado 2026-12-26: ambos OFF por UI → BD `notify_on_post=false, daily_summary_enabled=false`; reload de `/account` → ambos `aria-pressed="false"` con color off #DBCDBA; restaurados a `true/true` al terminar.)_
- [x] "Cambiar contraseña" abre el modal del SPEC 16 con sus validaciones funcionando. _(Evidencia: Playwright — prueba con contraseña actual incorrecta.)_ _(Verificado 2026-12-26: modal con CONTRASEÑA ACTUAL / NUEVA / CONFIRMAR; submit con actual incorrecta → banner "La contraseña actual es incorrecta" (el 400 de `token?grant_type=password` en console es esa verificación intencional). Contraseña NO fue cambiada.)_
- [x] "Ayuda y soporte" abre `mailto:{SUPPORT_EMAIL ?? default}`. _(Evidencia: DOM.)_ _(Verificado 2026-12-26: `<a href="mailto:soporte@opendaycare.app">` en el DOM — `SUPPORT_EMAIL` sin setear → default de `data/support.ts`.)_
- [x] "Cerrar sesión" cierra la sesión y redirige a `/auth/login`. _(Evidencia: Playwright.)_ _(Verificado 2026-12-26: click en el `LogoutButton` de la página → signOut + `router.replace("/auth/login")`.)_
- [x] Un parent que navega a `/account` nunca renderiza el panel de staff: el proxy lo redirige primero a `/family` (regla cross-role del SPEC 13) y el guard in-page `redirect("/family/account")` de `app/account/page.tsx` queda como defensa en profundidad (mismo patrón aceptado para `/kids` en SPEC 13); sin sesión → `/auth/login`. _(Texto corregido en verificación 2026-12-26: el redirect observable aterriza en `/family` — el proxy corre antes que el guard de página, exactamente como en `/kids`; el guard in-page existe y está en espejo. Evidencia: parent → `GET /account` → 307 → `/family` (`redirected: true, url: /family`); sin sesión → `/auth/login`.)_
- [x] La sidebar de staff enlaza "Mi cuenta" a `/account` y se marca activa al visitarlo. _(Evidencia: DOM + Playwright.)_ _(Verificado 2026-12-26: `NAV_ITEMS` href `/account` (`Sidebar.tsx:25`), en `/account` el link "Mi cuenta" renderiza con clases activas `bg-[#FBE3D8] font-extrabold text-[#D9583C]`; `activeItem` usa `pathname.startsWith("/account")` (`Sidebar.tsx:61`).)_
- [x] Sin migraciones ni cambios de schema ni de mocks; solo reutilización de `utils/supabase/*` y componentes existentes. _(Evidencia: código — diff aislado a `app/account/` + `Sidebar.tsx`.)_ _(Verificado 2026-12-26: `git diff main...HEAD` toca solo `app/account/page.tsx` (+125), `components/layout/Sidebar.tsx` (2 líneas: href y startsWith) y este spec; cero cambios en `supabase/`, `data/`, `utils/` y `components/family/`.)_
- [x] `pnpm lint` y `npx tsc --noEmit` sin errores. _(Verificado 2026-12-26: lint 0 errores — 3 warnings preexistentes en `components/feed/PostDetailActions.tsx`, archivo fuera del diff; tsc sin output/error.)_

## Decisiones

- **Sí:** paridad completa con el mockup (decisión del usuario: "exactamente lo que aparece en el archivo de referencia"): perfil editable, toggles persistidos, contraseña, soporte, logout.
- **Sí:** reutilizar componentes de `components/family/` sin copias (decisión del usuario): mismos comportamientos ya verificados en SPEC 16; solo cambian labels y guard.
- **Sí:** toggles sobre las columnas existentes `notify_on_post` / `daily_summary_enabled` (decisión del usuario, acepta recomendación): los labels de UI difieren pero los datos son los mismos; evita migración y duplicación de estado.
- **Sí:** labels de mockup "Nuevos comentarios de familias" y "Recordatorio de resumen (17:00)" para staff (decisión del usuario).
- **Sí:** meta "Rol · Daycare" derivada del usuario logueado (mismo cálculo que `Sidebar`), sin datos de sala asignada (decisión del usuario: "según el rol y el usuario que está logueado").
- **Sí:** guard solo-staff con redirect de parent a `/family/account` (decisión del usuario), espejo del patrón de `app/kids/page.tsx`.
- **Sí:** ruta `/account` en inglés (regla del repo: todas las rutas en inglés); consistente con `kids`, `family/account`, `posts`, `auth/*`. `Sidebar.tsx` es el único archivo existente que se modifica.
- **No:** columnas nuevas para toggles de staff, edición de avatar, cambio de email, renombrar `/avisos`: fuera de alcance hasta decisión posterior.

## Riesgos

| Riesgo                                                                                                                 | Mitigación                                                                                                              |
| ---------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| Toggles de staff y familia comparten las mismas columnas: un staff y un parent ven labels distintos para el mismo dato | Documentado en el spec y en el código (labels vía props); si se necesita semántica separada, spec propio con migración. |
| `users.daycare_name` / rol nulos para algún perfil                                                                     | Mismo fallback que la sidebar (`meta` vacía con `\u00A0` / "Usuario"); la página no crashea.                            |
| Guard duplicado vs proxy                                                                                               | El proxy (SPEC 13) redirige por ruta; el guard de página cubre el caso de rol cambiado en BD; ambos son idempotentes.   |
| Bookmark/mentalidad previa de `/mi-cuenta` (dead link histórico)                                                       | La ruta nunca existió en código; la sidebar apunta a `/account` desde este spec, no hay URL pública que romper.         |

## Qué **no** está en este spec

- Edición de avatar o datos de la guardería.
- Cambio de email del usuario.
- Envío real de emails de notificación.
- Toggles con columnas propias de staff.
- Renombrar `/avisos` a `/notices`.

Cada uno, si aterriza, va en su propio spec.
