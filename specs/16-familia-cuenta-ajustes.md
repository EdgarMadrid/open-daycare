# SPEC 16 — Mi cuenta de familia: editar nombre, cambiar contraseña, toggles persistidos y soporte por email

> **Estado:** implemented
> **Depende de:** SPEC 15 (pantalla `/family/account` completa, guard de parents), SPEC 09 (tabla `users`: `full_name`, `notify_on_post`, `daily_summary_enabled`), SPEC 08 (auth Supabase)
> **Fecha:** 2026-12-25
> **Objetivo:** Activar en `/family/account` las acciones hoy inertes: edición del nombre completo vía modal, cambio de contraseña verificado, persistencia de los toggles de notificaciones en `users`, y fila "Ayuda y soporte" que abre `mailto:` al email de staff.

## Alcance

**Incluye:**

- **Editar perfil:** el botón "Editar" de la tarjeta de perfil deja de estar deshabilitado y abre un **modal** (patrón de los specs 05–07) con un solo campo: nombre completo. Email mostrado como solo lectura. Al guardar: `update` en `users.full_name` (client de browser) y re-render de la página (`router.refresh()`).
- **Cambiar contraseña:** la fila abre un modal con "Contraseña actual", "Nueva contraseña" y "Confirmar nueva contraseña". Verificación de la actual vía `signInWithPassword` (patrón estándar: falla → "La contraseña actual es incorrecta"); éxito → `auth.updateUser({ password })`. Validaciones cliente: nueva ≥ 8 caracteres, coincide con la confirmación. Al terminar: modal cerrado + estado de éxito.
- **Toggles de notificaciones persistidos:** `NotificationToggles` lee los valores iniciales de `users.notify_on_post` / `users.daily_summary_enabled` (server → props) y persiste cada cambio con `update` en `users` desde el client de browser, con estado optimista y rollback si falla.
- **Ayuda y soporte:** la fila abre `mailto:` al email de soporte de la guardería, tomado de `process.env.SUPPORT_EMAIL` con fallback a una constante hardcodeada en el código.
- Todo vive bajo el guard de parents del layout familia (SPEC 13). Nada nuevo para staff.

**Fuera del alcance (specs futuros):**

- **Envío real de emails** de notificación (publicaciones, resumen diario, confirmación de cambio de contraseña): requiere Edge Function + proveedor (Resend). Este spec solo persiste los toggles; el spec de emails los consumirá.
- Cambio de email (flujo de confirmación de Supabase): pendiente de decisión posterior del usuario.
- Edición de avatar, datos de niños, y soporte desde el panel de staff.

## Modelo de datos

Sin migraciones: reutiliza `users` (SPEC 09) — columnas existentes `full_name text not null`, `notify_on_post boolean not null default true`, `daily_summary_enabled boolean not null default true`.

```ts
// components/family/EditNameModal.tsx (nuevo, client)
export function EditNameModal({
  currentName,
  onClose,
}: {
  currentName: string;
  onClose: () => void;
}): JSX.Element;

// components/family/ChangePasswordModal.tsx (nuevo, client)
export function ChangePasswordModal({
  onClose,
}: {
  onClose: () => void;
}): JSX.Element;

// components/family/NotificationToggles.tsx (ampliado, hacia atrás compatible)
export function NotificationToggles({
  labels,
  initialValues, // ← nuevo: valores reales de users
  userId, // ← nuevo: para el update
}: {
  labels: [string, string];
  initialValues: [boolean, boolean];
  userId: string;
}): JSX.Element;

// data/support.ts (nuevo)
export const DEFAULT_SUPPORT_EMAIL = "soporte@opendaycare.app";
export function getSupportEmail(): string; // process.env.SUPPORT_EMAIL ?? default
```

## Plan de implementación

1. Crear `data/support.ts` y conectar la fila "Ayuda y soporte" de `app/family/account/page.tsx` como `<a href="mailto:…">` (manteniendo el chevron). Agregar `SUPPORT_EMAIL` a `.env.template` (comentado, con default).
2. Crear `components/family/EditNameModal.tsx` (client): modal reutilizando el patrón visual de los specs 05–07, campo nombre, guardar → `update users.full_name` → `router.refresh()`. Activar el botón "Editar" de la tarjeta de perfil.
3. Crear `components/family/ChangePasswordModal.tsx`: tres campos, verificación con `signInWithPassword`, luego `auth.updateUser({ password })`; estados de error por regla (actual incorrecta / muy corta / no coincide / error de Supabase) y de éxito.
4. Ampliar `NotificationToggles.tsx` a props `initialValues` + `userId`, persistencia en `users` con rollback optimista; `page.tsx` pasa los valores leídos de `users` (agregar las dos columnas al select).
5. Verificación E2E con Playwright (dev server, parent real): editar nombre se refleja en la tarjeta; cambio de contraseña falla con la actual incorrecta y funciona con la correcta (y re-login con la nueva); toggles persisten tras recargar la página; mailto correcto. Screenshots en `.playwright-mcp/`.
6. `pnpm lint` + `npx tsc --noEmit` sin errores.

## Criterios de aceptación

- [x] El botón "Editar" abre el modal con el nombre actual precargado; guardar actualiza `users.full_name` y la tarjeta muestra el nuevo nombre sin recarga manual. _(Evidencia: Playwright + query de BD.)_
- [x] El modal de cambio de contraseña con la actual incorrecta muestra "La contraseña actual es incorrecta" y no cambia la contraseña. _(Evidencia: Playwright.)_
- [x] Cambio de contraseña válido actualiza la credencial: logout → login con la nueva contraseña funciona, con la vieja falla. _(Evidencia: Playwright — verificación API: vieja 400, nueva 200.)_
- [x] La nueva contraseña debe tener ≥ 8 caracteres y coincidir con la confirmación; errores visibles en el modal. _(Evidencia: Playwright.)_
- [x] Los toggles se inicializan con los valores reales de `users` y cada cambio se persiste: recargar `/family/account` muestra el estado guardado. _(Evidencia: Playwright + query de BD.)_
- [x] "Ayuda y soporte" abre `mailto:{SUPPORT_EMAIL ?? default}`. _(Evidencia: DOM — `mailto:soporte@opendaycare.app`.)_
- [x] Ningún cambio de schema ni de mocks; todo vía client/server de Supabase existentes (`utils/supabase/*`). _(Evidencia: código.)_
- [x] Staff no ve regresiones; las pantallas nuevas son solo parents por el guard existente. _(Evidencia: cambios aislados a `/family/account` + componentes nuevos; staff sin tocar.)_
- [x] `pnpm lint` y `npx tsc --noEmit` sin errores.

## Decisiones

- **Sí:** solo `full_name` editable; email de solo lectura (decisión del usuario): el cambio de email en Supabase implica flujo de confirmación, se revisará después.
- **Sí:** modal de edición de nombre reutilizando el patrón de los specs 05–07 (decisión del usuario): consistencia visual y de comportamiento con el resto de la app.
- **Sí:** cambio de contraseña con verificación de la actual vía `signInWithPassword` y luego `updateUser({ password })` (decisión del usuario: "se debe verificar"; patrón estándar con Supabase).
- **Sí:** toggles persistidos en `users.notify_on_post` / `daily_summary_enabled` con estado optimista y rollback (decisión del usuario); columnas ya existen desde SPEC 09.
- **Sí:** el envío real de correos de notificación se separa en su propio spec (decisión del usuario, acepta recomendación): Edge Function + Resend merecen spec propio; este spec deja los toggles persistidos listos para consumirse.
- **Sí:** "Ayuda y soporte" abre `mailto:` directo al email de staff desde `SUPPORT_EMAIL` (env) con fallback hardcodeado, sin página nueva (decisión del usuario).
- **No:** pantalla de ayuda y soporte dedicada: el mailto directo cubre el caso; una página completa es especulación.

## Riesgos

| Riesgo                                                                                         | Mitigación                                                                                                                                        |
| ---------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| `signInWithPassword` para verificar la actual puede disparar rate-limit de Supabase (attempts) | Un solo intento por submit; mensaje de error claro; no reintentos automáticos.                                                                    |
| Cambio de contraseña invalida la sesión actual                                                 | `updateUser` mantiene la sesión (no re-login forzado); si Supabase la revoca, el proxy redirige a login — comportamiento aceptable y documentado. |
| `update` en `users` falla por RLS                                                              | El usuario solo edita su propia fila (`id = auth.uid()`), cubierto por las policies de SPEC 09; verificación manual E2E.                          |
| `router.refresh()` tras editar nombre puede cachear                                            | La página ya es dinámica tras `<Suspense>`/`io()`; verificar contra docs locales de Next 16.                                                      |
| Toggles sin persistencia previa (SPEC 15) siempre en ON                                        | Default de las columnas es `true`; los valores leídos de BD serán correctos desde el primer render.                                               |

> **Nota de verificación (2026-12-25):** todos los criterios verificados E2E con Playwright contra un parent de prueba (`test.parent.spec16@opendaycare.app`, creado vía admin API). Capturas en `.playwright-mcp/spec16-*.png`. Docs Supabase (Context7) confirman el patrón `signInWithPassword` + `updateUser({ password })` y el código de error `same_password`.
>
> **Re-verificación independiente (2026-12-25, spec-verifier):** los 9 criterios re-verificados desde cero contra el código, la BD y la app corriendo — misma contraseña de prueba `NuevaClave2026` (restaurada al terminar). Evidencia adicional: `router.refresh()` validado contra docs Next 16 (Context7, `useRouter`); guard cross-role probado en vivo (parent → `/` redirige a `/family`); API auth: vieja 400 / nueva 200 tras cambio por UI; BD `users` antes/después de toggles (`true/true → false/false → true/true`); diff aislado a 7 archivos (cero migraciones, cero mocks, cero archivos staff); `pnpm lint` + `npx tsc --noEmit` sin errores; 0 errores de console. Capturas: `.playwright-mcp/spec16-verify-*.png` (account, edit-modal, pass-wrong-current, pass-validation, pass-success, toggles-off, final).

## Qué **no** está en este spec

- Envío de emails de notificación (Edge Function + Resend).
- Cambio de email del usuario.
- Edición de avatar o datos de niños.
- Soporte/ayuda desde el panel de staff.

Cada uno, si aterriza, va en su propio spec.
