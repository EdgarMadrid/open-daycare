# SPEC 03 — Pantallas de autenticación: `/auth/login` y `/auth/activate-account` estilo mockups `login.dc.html` + `activar-cuenta.dc.html`

> **Estado:** Implemented
> **Depende de:** — (independiente de SPEC 01/02; no usa AppShell)
> **Fecha:** 2026-12-09
> **Objetivo:** Implementar los mockups `references/Open-DayCare/pantallas/login.dc.html` y `activar-cuenta.dc.html` como las rutas `/auth/login` (layout partido con panel gradiente) y `/auth/activate-account` (layout centrado), con fidelidad pixel-level, sin el selector "Personal / Familia" del login, inputs controlados con valores default del mockup, botones y submits solo visuales (sin auth real), cross-links funcionales entre ambas pantallas y textos en español neutro (sin voseo).

## Alcance

**Incluye:**

- Ruta `/auth/login`: layout de 2 columnas (grid `1.05fr 1fr`).
  - Panel izquierdo: fondo gradiente `155deg #F6A98E → #F2937A 45% → #EC7E62`, dos círculos decorativos blancos translúcidos, logo (caja rgba(255,255,255,.22) + icono sol) + "OpenDayCare" (Fredoka 600 21px), titular "El día de cada niño, compartido con su familia." (Fredoka 42px), párrafo descriptivo y pie "🌿 Guardería Sala Soles".
  - Panel derecho: título "Iniciar sesión" (Fredoka 600 30px), subtítulo, campos EMAIL y CONTRASEÑA (labels uppercase 12px/700/letter-spacing .7px, inputs radio 14px borde `#EADFD0`), link "¿Olvidaste tu contraseña?" (`#C5503A`, solo visual), botón gradiente "Iniciar sesión" (`#F4977E → #EE8164`, sombra naranja) y footer "¿Te invitó la guardería? Activa tu cuenta" con link a `/auth/activate-account`.
  - **Sin** selector "INGRESO COMO / Personal / Familia" (decisión del usuario: fuera).
- Ruta `/auth/activate-account`: layout centrado (`min-height 100vh`, max-width 440px).
  - Logo cuadrado gradiente 58px radio 18px con icono sol y sombra naranja.
  - Título "Bienvenida a OpenDayCare" (Fredoka 600 32px), subtítulo explicativo.
  - Card "Te invitaron a seguir a" + avatar circular 44px `#A9D9E8`/`#1F7A93` "M" + "Mateo · Sala Soles".
  - Campos CÓDIGO DE INVITACIÓN (letras espaciadas 3px, Fredoka 18px, default `7K4P9`), EMAIL (default `lucia.fernandez@gmail.com`), CREAR CONTRASEÑA (borde `#F2A78E`).
  - Label de autorización: fondo `#FBF1D6`, checkbox custom 24px radio 8px `#5FB97E` con check (default marcado, toggleable), texto sobre fotos.
  - Botón gradiente "Activar mi cuenta" (solo visual) y footer con link a `/auth/login`.
- Ambas rutas: fuente Fredoka + Nunito (ya cargadas en el proyecto via SPEC 01), fondo `#FBF4EC`, placeholder `#B6A99B`.
- Inputs controlados en componente cliente con los valores default del mockup; checkbox toggleable; **sin** validación ni estados de error.
- Responsive: bajo el breakpoint de 2 columnas el panel gradiente del login se apila como header compacto; activate-account ya es de una columna; sin scroll horizontal a ~390px.

**Fuera del alcance (para specs futuros):**

- Autenticación real, API, base de datos, sesión, redirección post-login (los botones "Iniciar sesión" / "Activar mi cuenta" no navegan).
- Pantalla "¿Olvidaste tu contraseña?" (el link es solo visual).
- Selector de rol "Personal / Familia" del mockup de login (el usuario lo excluyó explícitamente).
- Estados de error/validación (contraseña corta, código inválido, checkbox sin marcar).
- Resto de pantallas del sistema de diseño (cada una en su spec).

## Arquitectura de componentes

```
app/auth/
  login/page.tsx              ← server component; compone AuthLoginScreen
  activate-account/page.tsx   ← server component; compone AuthActivateScreen
components/auth/
  AuthLoginScreen.tsx         ← layout partido; panel gradiente (server) +
                                LoginForm (cliente)
  AuthBrandPanel.tsx          ← panel izquierdo: logo, titular, círculos decorativos
  LoginForm.tsx               ← "use client"; email/password controlados + botón visual
  AuthActivateScreen.tsx      ← layout centrado
  ActivateForm.tsx            ← "use client"; código/email/password/checkbox controlados
  InviteeCard.tsx             ← card "Te invitaron a seguir a Mateo · Sala Soles"
  FieldLabel.tsx              ← label uppercase compartido (12px/700/`.7px`/`#94887B`)
  GradientButton.tsx          ← botón/link gradiente compartido por ambas pantallas
  LogoSquare.tsx              ← caja gradiente con icono sol (58px y 46px variantes)
data/
  mock-invites.ts             ← MockInvite: código, email, niño, sala (default 7K4P9)
```

- Solo `LoginForm` y `ActivateForm` son `"use client"`. Los demás server components.
- `data/mock-invites.ts` sigue el patrón `mock-kids.ts` / `mock-posts.ts`.
- Los cross-links "Iniciar sesión" ↔ "Activa tu cuenta" navegan entre las dos rutas; todo lo demás visual.
- Estas rutas no renderizan `AppShell` (no hay sidebar/topbar en los mockups).

## Modelo de datos

```ts
// data/mock-invites.ts
export interface MockInvite {
  code: string; // "7K4P9"
  email: string; // "lucia.fernandez@gmail.com"
  kidName: string; // "Mateo"
  kidRoom: string; // "Sala Soles"
  kidInitial: string; // "M"
  kidAvatarColor: string; // "#A9D9E8"
  kidAvatarTextColor: string; // "#1F7A93"
}

export const MOCK_INVITE: MockInvite = {
  /* valores del mockup */
};
```

Regla del proyecto: identificadores en inglés; textos visibles en español neutro.

## Normalización de textos (español neutro, sin voseo)

El mockup usa voseo; se reemplaza por formas neutras sin cambiar estructura visual:

- Login: "Ingresa para ver el día de hoy." / "¿Olvidaste tu contraseña?" (ya neutro) / "¿Te invitó la guardería? **Activa tu cuenta**" / panel izquierdo: "Publica momentos, gestiona las salas y mantiene a las familias cerca, desde un solo lugar."
- Activar: "Bienvenida a OpenDayCare" / "Te invitaron a seguir el día de tu hijo. Crea tu contraseña para activar la cuenta." / "Te invitaron a seguir a" / "Autorizo a la guardería a tomar y compartir fotos de mi hijo dentro de la app." / "¿Ya tienes cuenta? **Iniciar sesión**" (reemplaza el voseo "¿Ya tenés cuenta?").

## Plan de implementación

1. Crear `data/mock-invites.ts` con `MockInvite` y `MOCK_INVITE`. Compila, sin montar.
2. Crear primitivas compartidas: `FieldLabel`, `GradientButton`, `LogoSquare` (icono sol añadido a `ui/Icon.tsx` si falta). Compila.
3. Ruta `/auth/login`: `AuthBrandPanel` (server) + `LoginForm` ("use client", inputs controlados con email default `caro@opendaycare.com`) y `AuthLoginScreen` compuesto. Verificar desktop vs mockup.
4. Ruta `/auth/activate-account`: `InviteeCard` + `ActivateForm` ("use client", código/email/password controlados, checkbox toggleable) y `AuthActivateScreen` compuesto. Verificar desktop.
5. Conectar cross-links: footer de login → `/auth/activate-account`; footer de activar → `/auth/login`.
6. Responsive: login bajo el breakpoint — panel gradiente apilado como header compacto arriba del formulario; verificar ~390px sin scroll horizontal.
7. Calibración de fidelidad: comparar ambas rutas con Playwright contra los mockups en ~1280px y ~390px; corregir desvíos con valores exactos (`#EADFD0`, `#F2A78E`, `#FBF1D6`, `#5FB97E`, `#C5503A`, `#94887B`, `#3F362E`, gradientes `#F4977E→#EE8164` y `#F6A98E→#F2937A→#EC7E62`, sombras `rgba(238,129,100,…)`).

## Criterios de aceptación

`/auth/login` (desktop):

- [x] Renderiza sin errores de consola ni hidratación.
- [x] Layout 2 columnas `1.05fr / 1fr`, panel izquierdo gradiente exacto con 2 círculos decorativos.
- [x] Logo + "OpenDayCare" (Fredoka 600 21px), titular 42px en 2 líneas con `<br>`, párrafo y pie "🌿 Guardería Sala Soles".
- [x] Panel derecho: "Iniciar sesión" 30px, subtítulo, EMAIL con default `caro@opendaycare.com`, CONTRASEÑA con placeholder `••••••••`.
- [x] Inputs: radio 14px, borde `#EADFD0`, fondo blanco; labels uppercase estilo exacto; editables.
- [x] Link "¿Olvidaste tu contraseña?" alineado a la derecha, `#C5503A`, 13.5px, 700; solo visual.
- [x] Botón gradiente "Iniciar sesión" con sombra; al hacer click no navega (visual).
- [x] **No existe** el selector "INGRESO COMO / Personal / Familia".
- [x] Footer: "¿Te invitó la guardería? Activa tu cuenta" con link funcional a `/auth/activate-account`.

`/auth/activate-account` (desktop):

- [x] Layout centrado max-width 440px sobre fondo `#FBF4EC`.
- [x] Logo 58px gradiente con sombra naranja.
- [x] Card de invitación: avatar 44px "M" `#A9D9E8`/`#1F7A93`, textos "Te invitaron a seguir a" / "Mateo · Sala Soles".
- [x] CÓDIGO DE INVITACIÓN con default `7K4P9` (letras 18px Fredoka, spacing 3px), EMAIL default `lucia.fernandez@gmail.com`, CREAR CONTRASEÑA con borde `#F2A78E` — todos editables.
- [x] Label de autorización `#FBF1D6` con checkbox 24px `#5FB97E` marcado por default y toggleable al click.
- [x] Botón gradiente "Activar mi cuenta"; al hacer click no navega (visual).
- [x] Footer: "¿Ya tienes cuenta? Iniciar sesión" con link funcional a `/auth/login`.

General:

- [x] Datos desde `data/mock-invites.ts`; textos en español neutro (sin voseo); nombres de código en inglés.
- [x] `pnpm lint` y `npx tsc --noEmit` sin errores.
- [x] Móvil ~390px: sin scroll horizontal en ambas rutas; login apila el panel gradiente como header compacto.
- [x] Fidelidad pixel-level vs mockups verificada con Playwright en los dos tamaños.

## Decisiones

- **Sí:** un solo spec para las dos pantallas: se enlazan entre sí y comparten primitivas (label, botón gradiente, logo); el usuario lo pidió así (igual que SPEC 02).
- **Sí:** sin selector "Personal / Familia" en login: exclusión explícita del usuario; el resto del diseño debe quedar idéntico al mockup.
- **Sí:** rutas `/auth/login` y `/auth/activate-account`: agrupadas bajo `/auth` (elección del usuario) y con slug en inglés por regla del proyecto.
- **Sí:** inputs controlados ("use client") con valores default del mockup: interactivos sin backend; email default `caro@opendaycare.com` en login (el que usaba el estado "staff" del mockup).
- **Sí:** textos en español neutro (no voseo): pedido explícito del usuario; se lista la normalización completa en su propia sección para que la implementación no copie el voseo del mockup.
- **Sí:** botones "Iniciar sesión" / "Activar mi cuenta" solo visuales: la app es mock sin auth (mismo criterio que SPEC 01/02).
- **Sí:** sin AppShell: los mockups de auth no llevan sidebar/topbar; layout standalone.
- **Sí:** links cruzados funcionales entre las dos pantallas; "¿Olvidaste tu contraseña?" visual (no existe la pantalla).
- **Sí:** en móvil, el panel gradiente del login se apila como header compacto (conserva branding vs ocultarlo; se valida en el paso responsive).
- **No:** validación, estados de error, redirección por rol, auth real: spec futuro de autenticación.
- **No:** el estado `role` del script DC del mockup: desaparece junto con el selector de roles.

## Riesgos

| Riesgo                                                                                         | Mitigación                                                                              |
| ---------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| El panel gradiente del login con altura `100vh` puede comportarse distinto en móvil            | Definir breakpoint explícito (`lg`) y validar a ~390px en el paso responsive.           |
| Fuentes Fredoka/Nunito se cargan globalmente desde SPEC 01; si el layout de auth no las hereda | Verificar que `app/layout.tsx` ya las provee; no duplicar el `<link>` de Google Fonts.  |
| Checkbox custom sin `<input>` accesible                                                        | Usar `<input type="checkbox">` real estilizado con el span de check encima.             |
| Texto "Bienvenida" es género específico (mockup)                                               | Se mantiene tal cual el mockup: decisión de copy del diseño, no se cambia en este spec. |

## What is **not** in this spec

- Autenticación real, sesión, API, base de datos.
- Pantalla de "olvidaste tu contraseña".
- Selector Personal/Familia.
- Redirección a feed/familia-feed tras login.

Cada una, si aterriza, va en su propio spec.
