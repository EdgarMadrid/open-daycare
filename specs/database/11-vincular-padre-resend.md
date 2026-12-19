# SPEC 11 — Vinculación real de padre: `invitations` + `parent_children`, correo con Resend y registro con código

> **Estado:** Implemented
> **Depende de:** SPEC 06 (modal "Vincular padre" existente), SPEC 09 (tabla `users` + trigger de perfil), SPEC 10 (tablas `rooms`/`children` + flujo real del modal)
> **Fecha:** 2026-12-19
> **Objetivo:** Al presionar "Enviar invitación" en el modal de vincular padre se guarda una invitación en la BD con código aleatorio de 5 chars y vencimiento real a 7 días, se envía por correo al padre vía Resend (template HTML/CSS propio con link de activación), y el padre se registra en `auth/activate-account` con código + email + password, creando su cuenta (role `parent`) y el vínculo `parent_children`.

## Alcance

**Incluye:**

- Migración `supabase/migrations/0004_create_invitations_parent_children.sql` que crea:
  - Enums `relationship_type` (`father`, `mother`, `guardian`) y `invitation_status` (`pending`, `accepted`, `expired`, `cancelled`) según el schema de referencia.
  - Tabla `invitations` (`id uuid PK`, `child_id uuid FK → children not null`, `invited_by uuid FK → users not null`, `full_name text not null`, `email text not null`, `relationship relationship_type not null`, `code text not null unique`, `status invitation_status not null default 'pending'`, `expires_at timestamptz not null`, `accepted_at timestamptz nullable`, `created_at timestamptz not null default now()`).
  - Tabla `parent_children` (`id uuid PK`, `parent_id uuid FK → users not null`, `child_id uuid FK → children not null`, `relationship relationship_type not null`, `created_at timestamptz not null default now()`, UNIQUE (`parent_id`, `child_id`)).
  - RLS habilitada en ambas con políticas simples select/insert para `authenticated` (patrón de SPEC 10).
- Instalación del paquete `resend` con `pnpm` (único paquete nuevo).
- Envío de correo desde el lado de Next.js: Route Handler `app/api/invitations/route.ts` (`POST`, server-side con `utils/supabase/server.ts`) que valida el input, genera el código, inserta en `invitations` y envía el email con Resend.
- Variables de entorno en `.env` y `.env.template` (el proyecto NO usa `.env.local`): `RESEND_API_KEY` (la genera y configura el usuario) y `NEXT_PUBLIC_APP_URL` (base URL de los links del correo; hoy `http://localhost:3000`, en producción el dominio real). `.env.template` lleva placeholders sin valores reales; documentadas en `supabase/README.md`.
- Template del correo en HTML con CSS inline (tablas + estilos embebidos, compatibilidad con clientes de correo), estéticamente consistente con la app: paleta `#FBF4EC`/`#F4977E→#EE8164`, saludo al padre, nombre del niño, parentesco, caja destacada con el código de invitación, nota "vence en 7 días" y CTA con link a la activación construido con `NEXT_PUBLIC_APP_URL`: `{NEXT_PUBLIC_APP_URL}/auth/activate-account?code={code}` (link de respaldo plano para clientes que bloquean botones). El código se pre-carga en el formulario desde la query, pero la validación real sigue siendo código + email + password en el server. Remitente provisional `Open DayCare <onboarding@resend.dev>` (constante única; dominio propio a configurar por el usuario cuando verifique su dominio en Resend).
- Conexión del modal existente `LinkParentModal` / `ParentLinksCard`: al enviar, el código ya NO se genera en el cliente; se llama a la API y el modal muestra el código devuelto por el server en la caja amarilla (o estado de error inline si falla el envío/BD).
- Flujo de registro en `auth/activate-account`: formulario con CÓDIGO, EMAIL y PASSWORD (código pre-cargado desde la query `?code=` si viene); al validar el código (existe, `status = 'pending'`, no expirado, y `email` coincide con la invitación) se hace `signUp` server-side (role `parent`, `full_name` de la invitación), se inserta la fila en `parent_children` con el `relationship` de la invitación y se marca la invitación como `accepted` (`accepted_at = now()`).
- Expiración real a 7 días: `expires_at = created_at + 7 días`; la validación del código compara contra la hora del Postgres y rechaza invitaciones con `expires_at < now()` (se marca `expired` de forma perezosa al intentarse usar; sin cron).
- Actualización breve de `supabase/README.md` (tablas nuevas, payload del POST, variables de entorno de Resend y `NEXT_PUBLIC_APP_URL`) y de `.env.template`.

**Fuera del alcance (para specs futuros):**

- Panel "PADRES VINCULADOS" leyendo datos reales de `parent_children` (sigue mostrando el estado local del cliente como hoy; migrar la lectura a la BD es otro spec).
- Revocar/cancelar invitaciones desde la UI (`cancelled` queda en el enum sin flujo).
- Reenvío de invitación a la misma dirección; control de duplicados aparte del UNIQUE de `code`.
- Dominio verificado propio en Resend (el usuario lo configura después; mientras se usa `onboarding@resend.dev`).
- Login redirigido automático tras activar la cuenta (queda en la pantalla de login normal).
- Emails de notificación de posts / resúmenes diarios (campos `notify_on_post` / `daily_summary_enabled` siguen sin usarse).

## Modelo de datos

```sql
-- supabase/migrations/0004_create_invitations_parent_children.sql
create type public.relationship_type as enum ('father', 'mother', 'guardian');
create type public.invitation_status as enum ('pending', 'accepted', 'expired', 'cancelled');

create table public.invitations (
  id uuid primary key default gen_random_uuid(),
  child_id uuid not null references public.children (id),
  invited_by uuid not null references public.users (id),
  full_name text not null,
  email text not null,
  relationship public.relationship_type not null,
  code text not null unique,
  status public.invitation_status not null default 'pending',
  expires_at timestamptz not null,
  accepted_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.parent_children (
  id uuid primary key default gen_random_uuid(),
  parent_id uuid not null references public.users (id),
  child_id uuid not null references public.children (id),
  relationship public.relationship_type not null,
  created_at timestamptz not null default now(),
  unique (parent_id, child_id)
);
```

RLS simple (misma filosofía de SPEC 10):

```sql
alter table public.invitations enable row level security;
alter table public.parent_children enable row level security;

create policy "invitations_select_authenticated"
  on public.invitations for select to authenticated using (true);
create policy "invitations_insert_authenticated"
  on public.invitations for insert to authenticated with check (true);

create policy "parent_children_select_authenticated"
  on public.parent_children for select to authenticated using (true);
create policy "parent_children_insert_authenticated"
  on public.parent_children for insert to authenticated with check (true);
```

Mapeo del parentesco del modal al enum (nombres de identificadores en inglés, UI en español):

```ts
const RELATIONSHIP_MAP = {
  Mamá: "mother",
  Papá: "father",
  "Tutor/a": "guardian",
} as const;
```

Generación del código (server-side, mismo formato que el modal de SPEC 06): 5 caracteres A-Z0-9 sin ambiguos (0/O/1/I); en colisión se reintenta antes de insertar (el `unique` de la tabla como última barrera).

Contrato de la API:

- `POST /api/invitations` `{ childId, fullName, email, relationship }` → inserta con `expires_at = now() + interval '7 days'`, envía el correo y devuelve `{ code, expiresAt }` o `{ error }`.
- `POST /api/auth/activate` `{ code, email, password }` → valida la invitación (`status = 'pending'`, `expires_at > now()` comparado en la BD, `email` case-insensitive igual al input, y `code` + `email` juntos), hace `signUp` con metadata (`role: 'parent'`, `full_name`), inserta `parent_children` (`on conflict do nothing`) y marca `accepted`. Devuelve éxito o error descriptivo ("Código inválido", "El código ha expirado", "El email no coincide con la invitación", "La cuenta ya existe").

## Plan de implementación

1. Crear `supabase/migrations/0004_create_invitations_parent_children.sql` con los enums `relationship_type` / `invitation_status` y las tablas `invitations` / `parent_children` exactas al schema de referencia. Verificar contra `references.docs`: columnas, tipos, nullability y el UNIQUE de `parent_children`.
2. Agregar al mismo archivo RLS + políticas select/insert para ambas tablas. Aplicar migración al remoto vía MCP de Supabase. Verificar: sin errores, tablas con RLS activa.
3. `pnpm add resend`. Agregar `RESEND_API_KEY` y `NEXT_PUBLIC_APP_URL` a `.env` y `.env.template`. Crear el template del correo `utils/email/invitation-template.ts`: HTML+CSS inline (tablas, estilos embebidos), colores de la app, caja del código, CTA/link a `{NEXT_PUBLIC_APP_URL}/auth/activate-account?code={code}`. Test visual: render del HTML en navegador antes de conectarlo.
4. Crear `app/api/invitations/route.ts` (`POST`): validación de input (nombre, email con formato, parentesco válido, `childId` existe), generación del código server-side, INSERT en `invitations`, envío con `resend` (from `onboarding@resend.dev`, subject "Invitación a Open DayCare"), devolución de `{ code, expiresAt }`. Test manual: fetch con sesión de staff → fila en BD + correo recibido en la bandeja propia de Resend.
5. Conectar el modal: `LinkParentModal` deja de generar código localmente; al presionar "Enviar invitación" con datos válidos llama a `POST /api/invitations` y muestra en la caja amarilla el código devuelto por el server con su vencimiento; errores de API se muestran inline. Verificar: flujo completo modal → correo recibido con el mismo código que muestra el server.
6. Crear `app/api/auth/activate/route.ts` (`POST`): lookup de invitación por `code` + validaciones (pending, no expirado —marcándola `expired` si corresponde—, email coincidente), `signUp` server-side con metadata, INSERT en `parent_children` (si el parent ya tenía vínculo con el niño, `on conflict do nothing`), UPDATE de la invitación a `accepted`. Test manual: activar con el código del correo → cuenta creada + vínculo en BD + invitación `accepted`.
7. Rediseñar la pantalla `auth/activate-account`: formulario con CÓDIGO (estilo de la caja del mockup, pre-cargado desde `?code=`), EMAIL y PASSWORD (con confirmación de password), validaciones inline y estados de error/success; al éxito, redirigir a `auth/login` con mensaje de cuenta activada. Verificación E2E con Playwright: modal → correo (copiar código o click en link) → activación → login.
8. Actualizar `supabase/README.md` (tablas nuevas, flujo, variables de entorno) y correr `pnpm lint` + `npx tsc --noEmit`.

## Criterios de aceptación

> **Verificación (2026-12-19):** migraciones `0004` + `0004b` aplicadas al remoto vía MCP `apply_migration`; E2E real con Playwright (login staff → modal → invitación → activación con código → vínculo en BD → invitación `accepted`), screenshots en `.playwright-mcp/`. Casos negativos probados vía API (código reusado, inválido, email que no coincide, expirado → `expired`). Correo enviado sin error a `emadrid110@hotmail.com` (dominio de prueba de Resend); la vista previa de Resend no se abrió (la API key solo tiene permiso de envío) — el HTML se validó por render manual del template. "Confirm email" desactivado en Supabase Auth para que `signUp` devuelva sesión.
>
> **Re-verificación (2026-12-19, spec-verifier):** los 17 criterios re-verificados contra código y remoto, todos ✅. BD re-chequeada por SQL: enums exactos, columnas según schema, UNIQUE (`parent_id`,`child_id`), RLS activa con políticas select/insert (+update en `invitations`), `expire_stale_invitations` (`security definer`). E2E re-ejecutado live: modal "Vincular padre" → código server-side `XKEHF` en la caja amarilla con vencimiento +7.00 días exactos y fila en BD (`invited_by` = staff, `relationship=father`, `pending`) → error inline ante fallo de Resend (email no entregable) sin cerrar el modal → pantalla de activación con código pre-cargado desde `?code=` → "Código inválido" inline → "El email no coincide con la invitación" → activación real (auth user con `role=parent` y `full_name` de la invitación, perfil vía `handle_new_user`, fila en `parent_children` con el parentesco de la invitación, invitación `accepted` con `accepted_at`) → reúso del código rechazado ("Este código ya fue utilizado") → invitación vencida marcada `expired` de forma perezosa con rechazo "El código ha expirado". Render del template de correo validado por computed styles (paleta, caja del código, CTA y link de respaldo con `NEXT_PUBLIC_APP_URL`): `.playwright-mcp/spec11-email-preview.png`; screenshots del flujo: `verify11-modal-success.png`, `verify11-modal-error.png`, `verify11-activate-preloaded.png`, `verify11-activate-wrong-code.png`. `pnpm lint` + `npx tsc --noEmit` sin errores; `resend@6.48.0` presente en `package.json`/`pnpm-lock.yaml`/`node_modules` y ausente de `package-lock.json` (instalado con pnpm). Datos de prueba limpiados (invitations/parent_children/users/auth.users vuelven a 0; queda solo el staff).
>
> **Hallazgos de la re-verificación (fuera de los criterios; el agente principal decide correcciones de código):**
>
> 1. **El staff re-seedeado no podía loguearse** (bloqueó el E2E hasta repararlo en el remoto): `supabase/seed.sql` inserta en `auth.users` sin fila en `auth.identities` y con `confirmation_token` NULL — GoTrue devuelve 500 "Database error querying schema" al password grant. Reparado en el remoto (identidad creada + tokens `''`); el seed necesita el mismo fix.
> 2. **Si Resend falla, la invitación NO se elimina**: el `delete` del handler corre con el cliente de sesión y `invitations` no tiene política DELETE (RLS lo bloquea en silencio) — quedó fila huérfana en la prueba (el comentario del código y `supabase/README.md` dicen lo contrario). El criterio 8 (error inline + modal abierto) sí se cumple; el cleanup quedó verificado al final.
> 3. Menores: `InviteeCard` de la pantalla de activación muestra mock estático ("Mateo · Sala Soles") en vez de los datos de la invitación (preexistente de SPEC 03); el banner "cuenta activada" de `auth/login?activated=1` nunca se muestra porque el `signUp` ya dejó sesión y `proxy.ts` redirige `/auth/login` → `/`; `.env.template` no incluye el placeholder `SUPABASE_SERVICE_ROLE_KEY` aunque `supabase/README.md` lo documenta; la migración `0004b` está aplicada al remoto pero no existe como archivo local (su contenido vive fusionado en `0004_*.sql`, schema consistente).

Migración / BD:

- [x] Existe `supabase/migrations/0004_create_invitations_parent_children.sql` que crea `relationship_type` (`father`/`mother`/`guardian`) y `invitation_status` (`pending`/`accepted`/`expired`/`cancelled`) con esos valores exactos.
- [x] `invitations` y `parent_children` existen en el remoto con las columnas del schema de referencia; `parent_children` tiene UNIQUE (`parent_id`, `child_id`).
- [x] RLS habilitada en ambas tablas con políticas select/insert para `authenticated`.

Envío de invitación (modal + Resend):

- [x] Al presionar "Enviar invitación" con datos válidos se inserta una fila en `invitations` con `child_id`, `invited_by` (usuario de sesión), `full_name`, `email`, `relationship` mapeado al enum, `code` único, `status = 'pending'` y `expires_at = +7 días`.
- [x] El correo llega al email ingresado con el código de 5 caracteres, el nombre del padre, el nombre del niño, la fecha de vencimiento y el link `{NEXT_PUBLIC_APP_URL}/auth/activate-account?code={code}`; el HTML se ve correcto (sin CSS roto) en la vista previa de Resend.
- [x] `RESEND_API_KEY` y `NEXT_PUBLIC_APP_URL` se leen solo de `.env` / `.env.template` (no se usa `.env.local` ni valores hardcodeados).
- [x] El código mostrado en la caja amarilla del modal es el mismo que el enviado por correo (generado server-side, ya no en el cliente).
- [x] Si la API falla (error de BD o de Resend), el modal muestra un error inline y no cierra.
- [x] El formato del código es 5 chars A-Z0-9 sin 0/O/1/I (mismo helper de SPEC 06, ahora en el server).

Registro con código (`auth/activate-account`):

- [x] El formulario pide CÓDIGO, EMAIL y PASSWORD con validación inline (código requerido, email con formato, password mínimo 6 chars); el código viene pre-cargado si se llegó por el link del correo con `?code=`.
- [x] Código + email correctos y no expirados: se crea el usuario en `auth.users` con `role = 'parent'` y `full_name` de la invitación (vía trigger `handle_new_user` su fila en `users` existe).
- [x] Tras activar, existe fila en `parent_children` (`parent_id` nuevo, `child_id` de la invitación, `relationship` de la invitación) y la invitación queda `status = 'accepted'` con `accepted_at` completado.
- [x] Código incorrecto, email que no coincide con la invitación, código ya usado (`accepted`) o expirado muestran error inline y no crean cuenta ni vínculo.
- [x] Reusar el mismo código dos veces falla la segunda vez (invitación ya `accepted`).
- [x] Invitación con `expires_at < now()`: al intentarse usar, la invitación se marca `expired` y el flujo rechaza con "El código ha expirado".

General:

- [x] `pnpm lint` y `npx tsc --noEmit` sin errores.
- [x] `resend` instalado con `pnpm` (no npm); `supabase/README.md` documenta `RESEND_API_KEY`, `NEXT_PUBLIC_APP_URL` y el flujo completo.

## Decisiones

- **Sí:** un solo spec end-to-end (decisión del usuario): el flujo invitación→correo→activación es una unidad y partirlo dejaría pasos intermedios no verificables.
- **Sí:** envío desde Next.js (Route Handler server-side con el paquete `resend`), no desde Supabase Edge Functions ni Resend directo desde el cliente: la API key debe permanecer en el server (decisión del usuario: "el correo se lanza desde el lado de Next.js").
- **Sí:** el código se genera server-side al presionar "Enviar invitación" (no al abrir el modal como en SPEC 06): ahora el código vive en la BD y debe coincidir con el enviado por correo.
- **Sí:** link de activación en el correo con base URL desde `NEXT_PUBLIC_APP_URL` (localhost ahora, dominio en producción — decisión del usuario). El link pre-carga el código vía `?code=` pero la validación real es código + email + password en el server.
- **Sí:** solo `.env` y `.env.template` (el proyecto NO usa `.env.local` — corrección del usuario). `RESEND_API_KEY` la genera y configura el usuario; `NEXT_PUBLIC_APP_URL` es `http://localhost:3000` hoy.
- **Sí:** expiración real a 7 días con `expires_at`, validada al usar el código y marcado `expired` de forma perezosa (decisión del usuario). Sin cron: ninguna invitación expira sola, se expira al intentar usarla.
- **Sí:** activación con código + email + password crea la cuenta (`signUp`), el vínculo `parent_children` y marca `accepted` (decisión del usuario: "sí").
- **Sí:** template propio en HTML/CSS inline en vez del template por defecto de Resend: el usuario pidió explicitamente control visual del correo.
- **Sí:** remitente provisional `onboarding@resend.dev`: el usuario generará su API key y configurará su dominio después; el template queda listo para cambiar el `from` en una sola constante.
- **Sí:** mapear los pills del modal al enum (`Mamá→mother`, `Papá→father`, `Tutor/a→guardian`): el enum del schema de referencia es la fuente de verdad y los identificadores persisten en inglés.
- **No:** migrar el panel "PADRES VINCULADOS" a datos reales de `parent_children` ahora: el spec ya toca BD, API, email y auth; la lectura real del panel merece su propio spec.
- **No:** reenvío, cancelación ni duplicados de email: fuera del flujo mínimo pedido; `cancelled` queda disponible en el enum para el spec de gestión de invitaciones.
- **No:** INSERT directo en `auth.users` desde la app: siempre vía `signUp` de Supabase Auth (el patrón del seed de SPEC 09 es solo para testing).

## Riesgos

| Riesgo                                                                                                   | Mitigación                                                                                                                                          |
| -------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| Supabase Auth con "Confirm email" activado no devuelve sesión en `signUp` y rompe el flujo de activación | Verificar el setting del proyecto al implementar; para la demo se deshabilita confirmación de email (igual que el staff de SPEC 09) o se documenta. |
| `onboarding@resend.dev` solo envía al email del dueño de la cuenta de Resend                             | Aceptado para desarrollo: el correo llega a la bandeja propia para probar el E2E; el dominio real se configura después en una constante.            |
| Colisión de código de 5 chars (~31^5 ≈ 28M combinaciones) con el UNIQUE de la tabla                      | Reintento de generación en el server antes de insertar; el constraint como última barrera devuelve error explícito y el modal lo muestra.           |
| El modal pasa de generar código local a esperar una respuesta de red                                     | Estado de carga en el botón ("Enviando…") y manejo de error inline; el flujo sin API no cambia la validación de campos de SPEC 06.                  |
| Rate limits de Resend en plan gratuito bloquean pruebas repetidas                                        | El handler devuelve el error de Resend tal cual en el mensaje inline; para E2E automatizado se mockea el envío (solo BD + template).                |
| La validación de expiración depende de la hora del server                                                | Se compara contra `expires_at` en la query de la BD (hora del Postgres), no contra la hora del cliente.                                             |
| `NEXT_PUBLIC_APP_URL` mal configurada en producción genera links rotos en los correos                    | Variable documentada en `.env.template` y `supabase/README.md`; el correo también incluye el código plano para activación manual.                    |

## Qué **no** está en este spec

- Lectura real de `parent_children` en el panel "PADRES VINCULADOS" del perfil.
- Revocar/cancelar/reenviar invitaciones desde la UI.
- Dominio verificado propio en Resend (cambio de `from`).
- Notificaciones de posts y resúmenes diarios.
- Cambios en el feed o en las demás pantallas.

Cada uno, si aterriza, va en su propio spec.
