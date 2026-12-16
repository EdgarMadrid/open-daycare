# SPEC 08 — Autenticación real con Supabase (email + password) y protección de rutas

> **Estado:** Implemented
> **Depende de:** SPEC 03 (pantallas de auth, implementado), SPEC 09 (usuario staff de prueba en Supabase, `emadrid110@hotmail.com` / `daycare123456`)
> **Fecha:** 2026-12-16
> **Objetivo:** Conectar `/auth/login` a Supabase Auth real (solo email + password, `signInWithPassword`), proteger las rutas privadas en `proxy.ts` redirigiendo a `/auth/login` a los no autenticados (patrón oficial `@supabase/ssr`), con estados mínimos de error, redirección post-login a `/` y logout en el Sidebar.

## Alcance

**Incluye:**

- **Login real** en `LoginForm.tsx`:
  - `supabase.auth.signInWithPassword({ email, password })` desde cliente (`utils/supabase/client.ts`, `createBrowserClient`) — el navegador guarda los tokens en cookies y `proxy.ts` los propaga.
  - Éxito: `router.replace("/")` (el feed carga ya autenticado; el proxy refresca la sesión).
  - Estados mínimos de error (texto bajo el botón, rojo `#C5503A`): campos vacíos → "Ingresa tu email y contraseña." ; credenciales inválidas / error de Supabase → "Email o contraseña incorrectos." ; botón deshabilitado con texto "Iniciando sesión…" mientras espera.
  - Inputs vacíos por default (se eliminan los valores default del mockup `caro@opendaycare.com` — ya no son fake data, es login real).
- **Protección de rutas** en `utils/supabase/proxy.ts` (patrón Supabase + Next.js, en Next 16 es `proxy.ts`, no `middleware.ts`):
  - Rutas públicas: `/auth/login` y `/auth/activate-account` (+ paths estáticos ya excluidos por el matcher).
  - Sin sesión (`getClaims()` sin claims) y ruta privada → `NextResponse.redirect(URL de /auth/login)`.
  - Con sesión y ruta pública de auth (`/auth/login`, `/auth/activate-account`) → redirect a `/` (no volver a mostrar login si ya está autenticado).
  - Con sesión en ruta privada → `supabaseResponse` intacto (refresh de sesión ya funciona hoy).
- **Logout** en `Sidebar.tsx` (el icono `logout` ya existe, hoy sin handler): `supabase.auth.signOut()` desde cliente y `router.replace("/auth/login")`.
- `/auth/activate-account` queda **sin auth real** (visual): los botones siguen sin navegar.

**Fuera del alcance (para specs futuros):**

- Flujo de activación real de `/auth/activate-account` (requiere tabla `invitations`; ver SPEC 09, quedó fuera).
- Pantalla y flujo "¿Olvidaste tu contraseña?" (link sigue visual).
- Protección/redirección por rol (`users.role`: staff vs parent) — no hay rutas separadas por rol todavía.
- Signup de staff desde la app, admin de Supabase, OAuth, magic links, MFA.
- Datos reales del feed/kids (siguen con mocks; solo cambia el acceso).

## Modelo de datos

Este spec no introduce estructuras nuevas. Reusa:

- `auth.users` de Supabase (sesión email/password; el usuario staff de prueba ya existe por SPEC 09).
- Cookies de sesión de `@supabase/ssr` (`getAll`/`setAll` ya configuradas en `utils/supabase/proxy.ts`).

## Plan de implementación

1. **Protección en `utils/supabase/proxy.ts`:** después de `getClaims()`, si no hay claims y el path no es público → redirect a `/auth/login`; si hay claims y el path es `/auth/login` o `/auth/activate-account` → redirect a `/`. Verificación manual: visitar `/` sin sesión → aterrizo en login; visitar `/auth/login` con sesión → voy a `/`.
2. **Login real en `LoginForm.tsx`:** inputs vacíos, handler async con `signInWithPassword` (cliente browser), estados `loading` y `error`, redirect con `router.replace("/")`. Verificación manual: login con `emadrid110@hotmail.com` / `daycare123456` → termina en `/`.
3. **Errores mínimos:** mensajes bajo el botón para campos vacíos y credenciales inválidas; botón deshabilitado con "Iniciando sesión…" durante la llamada. Verificación manual: contraseña equivocada muestra "Email o contraseña incorrectos.".
4. **Logout en `Sidebar.tsx`:** `signOut()` + `router.replace("/auth/login")`. Verificación manual: cerrar sesión → vuelvo al login y `/` vuelve a requerir sesión.
5. **Verificación E2E con Playwright** contra Supabase real (dev server `pnpm run dev`): ciclo completo — `/` sin sesión → login → feed con sesión → logout → login de nuevo. Screenshots en `.playwright-mcp/`.
6. `pnpm lint` y `npx tsc --noEmit` sin errores.

## Criterios de aceptación

- [x] Visitando `/`, `/kids` u otra ruta privada sin sesión: redirect a `/auth/login`.
- [x] Visitando `/auth/login` o `/auth/activate-account` con sesión activa: redirect a `/`.
- [x] Login con `emadrid110@hotmail.com` / `daycare123456` (Supabase real): navega a `/` y el feed renderiza con sesión.
- [x] Login con contraseña incorrecta: mensaje "Email o contraseña incorrectos." bajo el botón, sin navegar.
- [x] Submit con email o password vacíos: mensaje "Ingresa tu email y contraseña.", sin llamada a Supabase.
- [x] Durante la llamada el botón queda deshabilitado con texto "Iniciando sesión…".
- [x] Los inputs de email/password llegan vacíos (sin valores default del mockup).
- [x] Logout en el Sidebar cierra la sesión y redirige a `/auth/login`; tras logout, `/` vuelve a redirigir al login.
- [x] `/auth/activate-account` sigue visual: el botón "Activar mi cuenta" no hace signup ni navega.
- [x] Estilo de login/activate-account sin regresiones visuales (mensajes de error no rompen el layout).
- [x] `pnpm lint` y `npx tsc --noEmit` sin errores.

## Decisiones

- **Sí:** `signInWithPassword` desde cliente con `createBrowserClient` — `LoginForm` ya es `"use client"`, es el camino más corto y el patrón documentado de `@supabase/ssr`; las cookies de sesión las escribe el navegador y el proxy las propaga.
- **Sí:** protección solo por sesión (no por rol): confirmado con el usuario; no hay rutas separadas staff/parent todavía, cuando existan llega un spec de roles.
- **Sí:** redirect post-login siempre a `/`: confirmado con el usuario (un solo destino).
- **Sí:** logout en este spec: confirmado con el usuario; sin logout no hay forma práctica de probar login con otro usuario. Va en el `Sidebar`, que ya tiene el icono `logout`.
- **Sí:** estados de error mínimos (dos mensajes, texto plano): confirmado con el usuario; sin validación de formato de email ni toasts.
- **Sí:** rutas públicas solo `/auth/login` y `/auth/activate-account`: son las únicas fuera de `AppShell` (SPEC 03).
- **Sí:** `/auth/activate-account` queda visual: no hay tabla `invitations` para validar el código (SPEC 09 la dejó fuera); el usuario eligió diferirlo.
- **Sí:** eliminar defaults del mockup en el login (`caro@opendaycare.com`): era fake data del spec visual; en login real induciría a error.
- **Sí:** protección en `utils/supabase/proxy.ts` y no en cada página: el archivo ya refresca sesión en cada request (patrón `@supabase/ssr` verificado con Context7); Next 16 usa `proxy.ts`, `middleware.ts` está deprecado.
- **No:** server actions para login/signout: el flujo cliente + cookies de navegador es suficiente y más simple para este caso.
- **No:** tabla de sesiones propia, refresh tokens manuales: Supabase Auth los maneja vía cookies.

## Riesgos

| Riesgo                                                                                                     | Mitigación                                                                                                                                 |
| ---------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| El redirect del proxy corre en cada request y puede crear bucles si la lista de rutas públicas se equivoca | Lista pública explícita (`/auth/login`, `/auth/activate-account`) con comparación exacta de path; verificación E2E del ciclo login↔logout. |
| `getClaims()` vs `getUser()`: el código actual usa `getClaims()` (más nuevo)                               | Mantener `getClaims()` ya existente para refresh y usar sus claims como fuente de "hay sesión"; no mezclar con `getUser()`.                |
| El usuario staff de prueba (SPEC 09) puede tener `email_confirm` pendiente y fallar el login               | Verificar en Supabase que el email esté confirmado antes del paso de login; si no, confirmarlo en el proyecto.                             |
| Los mocks del feed asumen datos que no dependen del usuario real                                           | El feed sigue leyendo `data/mock-*`; nada del contenido depende del `auth.uid()` en este spec.                                             |

## What is **not** in this spec

- Activación real de cuentas con código de invitación (requiere `invitations`).
- "¿Olvidaste tu contraseña?" (pantalla y flujo).
- Redirección o permisos por rol (staff vs parent).
- OAuth, magic link, confirmación de email por código, MFA.
- Datos reales detrás del feed/kids.

Cada una, si aterriza, va en su propio spec.
