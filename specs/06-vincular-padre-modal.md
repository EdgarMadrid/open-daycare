# SPEC 06 — Modal "Vincular padre" sobre el perfil del niño, estilo mockup `vincular-padre.dc.html`

> **Estado:** Implemented
> **Depende de:** SPEC 02, SPEC 05 (ambas implementadas)
> **Fecha:** 2026-12-13
> **Objetivo:** Al presionar "Vincular otro padre" en el perfil `/kids/[id]` se abre un overlay modal (sin cambiar de ruta) fiel al mockup `references/Open-DayCare/pantallas/vincular-padre.dc.html`, que con nombre, email y parentesco agrega un padre con estado PENDIENTE a la lista del niño en memoria del cliente, con código de invitación generado al abrir.

## Alcance

**Incluye:**

- Overlay modal sobre `/kids/[id]`: el link "Vincular otro padre" de `ParentLinksCard` abre el modal; la URL no cambia y el fondo queda visible atenuado (overlay oscuro translúcido).
- Modal card: max-width 480px, fondo `#FBF4EC`, borde `#ECE0D0`, radio 24px, sombra grande; header con título "Vincular padre" (Fredoka 600 18px) + subtítulo `a {nombre del niño}` (13px `#A89A8B`) y botón de cierre (X) en un cuadrado 34px radio 10px fondo `#F0E6D8`; cierre con X, click en el overlay o tecla Esc.
- Banner informativo azul: fondo `#E3ECFB` radio 14px, icono info `#4E72C8`, texto "Le enviaremos un correo con un código para que active su cuenta. Solo verá el feed de {nombre del niño}." (13.5px `#3F5694`) — el nombre va acorde al niño real.
- Campos (fidelidad pixel-level al mockup):
  - NOMBRE DEL PADRE/MADRE — input, placeholder "Ej. Diego Fernández", **requerido**.
  - EMAIL — input `type="email"`, placeholder "correo@ejemplo.com", **requerido**, validado contra formato de email básico (`texto@texto.dominio`).
  - PARENTESCO — tres botones pill flex: "Mamá" (preseleccionado, activo: borde `#9FB8EC`, fondo `#CCD8F4`, texto `#4E72C8`), "Papá", "Tutor/a" (inactivos: borde `#ECE0D0`, fondo `#FFFDF9`, texto `#6E6359`).
- Caja de código de invitación: fondo `#FBF1D6`, borde dashed `#E6D08A` radio 16px, label "CÓDIGO DE INVITACIÓN" (`#A88526`), código Fredoka 600 34px tracking 7px `#8A7234` y "Vence en 7 días" (13px `#A88526`).
- Código generado al abrir el modal: 5 caracteres alfanuméricos uppercase (A-Z0-9, sin caracteres ambiguos 0/O/1/I), random por apertura; se regenera si se cierra y se vuelve a abrir. La caja siempre lo muestra.
- Botón "Enviar invitación": full-width, gradiente `#F4977E → #EE8164` vertical, radio 14px, icono "send", texto blanco 800 15.5px, sombra del mockup.
- Validación al presionar Enviar: si falta nombre o email, o el email no cumple formato, los campos inválidos se marcan en rojo (borde + mensaje inline corto: "El nombre es requerido", "El email es requerido", "Formato de email inválido") y el modal no se cierra; los errores desaparecen al editar el campo.
- Al enviar con datos válidos: se agrega un `MockParent` con estado `pending` a la lista de padres del niño en memoria del cliente, el modal se cierra, el form se resetea y el nuevo padre aparece en el panel "PADRES VINCULADOS" con badge PENDIENTE (`#F7E7A6`/`#9A7B1E`).
- Accesibilidad mínima: focus inicial en el input de nombre, cierre con Esc, foco atrapado dentro del modal.

**Fuera del alcance (para specs futuros):**

- Persistencia del padre creado (DB, API, localStorage): solo memoria del cliente, se pierde al recargar.
- Envío real de correo con el código (no hay backend; el banner es texto informativo).
- Expiración real del código a 7 días: es texto estático del mockup.
- Cancelar/revocar una invitación pendiente desde el panel.
- Ruta dedicada `/vincular-padre` (el link actual desaparece a favor del modal).

## Arquitectura de componentes

```
components/kids/
  ParentLinksCard.tsx    ← MODIFICADO: pasa a "use client"; estado local de la lista de
                            padres (inicializada desde kid.parents) + estado open del
                            modal; el link "Vincular otro padre" deja de ser <a href>
                            y pasa a <button> que abre el modal
  LinkParentModal.tsx    ← NUEVO "use client": overlay + card + form + validación +
                            caja de código; se renderiza dentro de ParentLinksCard
app/kids/[id]/
  page.tsx               ← SIN CAMBIOS: KidActionsPanel y ParentLinksCard reciben kid
                            igual que hoy (ParentLinksCard pasa a ser cliente por sí
                            misma, props MockKid ya son serializables)
```

- El estado del modal y de la lista de padres vive en `ParentLinksCard` (único cliente nuevo necesario junto a `LinkParentModal`): el disparo y el resultado están en el mismo componente, sin levantar estado.
- `KidActionsPanel` y `page.tsx` siguen siendo server components; `ParentLinksCard` cliente recibe el `MockKid` serializable como hoy.
- Reutilizar primitivas existentes (`ui/Icon`, `ui/Avatar`, `ui/Badge`) y estilos del mockup con clases arbitrarias exactas (`#EADFD0`, radio 14px, padding 13/16, etc.). Patrón de overlay/validación idéntico al de `AddKidModal` (SPEC 05).

## Modelo de datos

```ts
// data/mock-kids.ts (agregado)
export interface NewParentInput {
  name: string;
  email: string; // validado por el modal; no se guarda en el MockParent (no existe campo)
  relation: "Mamá" | "Papá" | "Tutor/a";
  invitationCode: string; // 5 chars A-Z0-9, generado al abrir el modal
}

// Mapa a MockParent (misma interface existente, status: "pending")
function buildMockParent(input: NewParentInput): MockParent;
```

Reglas de mapeo (mismo patrón que SPEC 05):

- `id`: slug del nombre (mismo `slugifyName` que ya existe); sufijo `-2` si colisiona con un id de padre existente en ese niño.
- `name`: tal cual el input (trim).
- `relation`: el valor del botón activo.
- `initials`: primera letra del nombre.
- `avatarColor`: de la paleta existente `AVATAR_PALETTE` en `mock-kids.ts`, rotando según cantidad de padres ya existentes (no se inventan colores nuevos).
- `status`: siempre `"pending"` (badge PENDIENTE).
- `note`: texto fijo derivado de la invitación: `invitación enviada (${invitationCode})` — muestra el código usado en el panel, sin inventar datos.

Identificadores en inglés; textos visibles en español (labels exactos del mockup: "NOMBRE DEL PADRE/MADRE", "EMAIL", "PARENTESCO", "CÓDIGO DE INVITACIÓN", "Vence en 7 días", "Enviar invitación").

## Plan de implementación

1. Crear `components/kids/LinkParentModal.tsx`: overlay + card estática con header, banner azul, los 3 campos, botones de parentesco, caja de código y botón gradiente. Props: `kidFullName`, `onClose`, `onSubmit(input)`. Código generado al montar con `useState(() => generateCode())`. Montado con estado inicial `closed`. Compila; perfil sin cambios visuales.
2. Agregar `generateCode()` (5 chars A-Z0-9 sin 0/O/1/I) como helper en `LinkParentModal` (o `data/mock-kids.ts` si se reutiliza). Verificar: al abrir el modal se ve un código distinto por apertura.
3. Convertir `ParentLinksCard` a `"use client"`: estado local `parents` (init desde `kid.parents`) + `open`; el link pasa a `<button>`; renderizar `LinkParentModal` cuando `open`. Verificar: click abre el modal, X/Esc/click en overlay cierran, fondo atenuado, sin cambiar la URL.
4. Validación: al Enviar, marcar inválidos en rojo con mensajes inline ("El nombre es requerido", "El email es requerido", "Formato de email inválido"); no cierra si hay errores; limpia errores al editar el campo.
5. Envío: mapear a `MockParent` (reglas del modelo de datos), agregarlo al estado local `parents`, cerrar modal, resetear form y código. Verificar que el nuevo padre aparece con badge PENDIENTE debajo de los existentes, sin recargar.
6. Calibración de fidelidad: comparar el modal abierto vs `vincular-padre.dc.html` con Playwright (desktop ~1280px y móvil ~390px); ajustar a clases arbitrarias exactas; verificar focus, Esc, responsive (card full-width con márgenes en móvil, sin scroll horizontal) y z-index por encima de topbar/drawer.

## Criterios de aceptación

Apertura/cierre:

- [x] En `/kids/mateo-fernandez`, click en "Vincular otro padre" abre el overlay modal sin cambiar la URL.
- [x] El fondo queda visible atenuado; click en el overlay, la X o Esc cierran el modal.
- [x] Al cerrar, el perfil queda como antes (padres y panel intactos) y el form limpio si se reabre.
- [x] Cada apertura muestra un código de invitación nuevo (no siempre `7K4P9`).

Formulario (fidelidad):

- [x] Card 480px `#FBF4EC` borde `#ECE0D0` radio 24px; header "Vincular padre" (Fredoka) + subtítulo "a {nombre del niño}" + botón X 34px `#F0E6D8`.
- [x] Banner azul `#E3ECFB` con icono info y el texto del mockup (con el nombre del niño real).
- [x] Labels uppercase 12px 800 `#94887B` tracking `.7px` exactos: "NOMBRE DEL PADRE/MADRE", "EMAIL", "PARENTESCO", "CÓDIGO DE INVITACIÓN".
- [x] Placeholders exactos: "Ej. Diego Fernández", "correo@ejemplo.com".
- [x] Parentesco: 3 pills; "Mamá" activa por defecto (`#CCD8F4`/`#4E72C8`); al hacer click otra pill se activa y la anterior desactiva.
- [x] Caja de código: fondo `#FBF1D6`, borde dashed `#E6D08A`, código Fredoka 34px tracking 7px `#8A7234`, "Vence en 7 días".
- [x] Botón "Enviar invitación" con gradiente `#F4977E→#EE8164`, radio 14px, icono send y sombra del mockup.

Validación:

- [x] Enviar con nombre vacío: "El nombre es requerido", borde rojo, el modal sigue abierto.
- [x] Enviar con email vacío: "El email es requerido"; con texto sin `@` o sin dominio: "Formato de email inválido".
- [x] Guardar con nombre y email válidos: no hay mensajes y el modal se cierra.
- [x] Los errores desaparecen al corregir/editar el campo.

Envío:

- [x] Con datos válidos, el nuevo padre aparece en el panel "PADRES VINCULADOS" con badge PENDIENTE sin recargar.
- [x] El nuevo padre muestra el parentesco elegido y su nota incluye el código de invitación generado.
- [x] Si se repite el flujo, se pueden agregar varios padres y todos se listan (hasta recargar la página, que los descarta: memoria).

General:

- [x] Móvil ~390px: card full-width con márgenes, campos apilados (pills de parentesco siguen 3-up como el mockup), sin scroll horizontal.
- [x] Nombres de identificadores en inglés; props tipadas sin `any`.
- [x] `pnpm lint` y `npx tsc --noEmit` sin errores.
- [x] Fidelidad pixel-level vs mockup verificada con Playwright en desktop y móvil (screenshots en `.playwright-mcp/`).

## Decisiones

- **Sí:** overlay modal sobre el perfil sin cambiar de ruta: pedido explícito del usuario ("debe dispararse cuando le demos al botón de vincular otro padre", "como modal").
- **Sí:** el código se genera al abrir el modal (random A-Z0-9, 5 chars, sin 0/O/1/I): aceptado por el usuario; fidelidad visual a la caja amarilla sin congelar `7K4P9`.
- **Sí:** al enviar, el padre se agrega como PENDIENTE a la lista del niño en memoria del cliente: da un flujo real sin DB; se pierde al recargar, mismo criterio que SPEC 05 (mock).
- **Sí:** validación inline nombre/email + formato de email, bloqueando el cierre: aceptado por el usuario, mismo patrón que SPEC 05.
- **Sí:** "Mamá" preseleccionado: aceptado por el usuario, fidelidad al mockup.
- **Sí:** `email` se captura y valida pero no se persiste en `MockParent` (la interface no tiene campo): no se inventa campo nuevo; el banner deja claro que "se enviará un correo" (ficticio).
- **Sí:** estado del modal + lista de padres dentro de `ParentLinksCard` (cliente): disparo y resultado en el mismo componente, sin tocar `KidActionsPanel`.
- **No:** persistir, API, envío real de correo, expiración de 7 días real, revocar invitación, ruta `/vincular-padre`: fuera de alcance, specs futuros.

## Riesgos

| Riesgo                                                                                      | Mitigación                                                                                                                     |
| ------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| `ParentLinksCard` pasa de server a client: sus props (`MockKid`) deben seguir serializables | `MockKid` ya es serializable y se pasa igual que hoy; sin funciones ni clases en props.                                        |
| Duplicar el código de invitación entre aperturas                                            | El código se regenera por apertura con `useState(() => …)`; colisión de 5 chars improbable y sin impacto real (no hay lookup). |
| Slug de padre duplicado si se vincula dos veces al mismo nombre                             | Sufijo `-2` como en SPEC 05 para `MockParent.id`; React key única por id.                                                      |
| El modal `position: fixed` puede quedar debajo de la topbar móvil por z-index               | Z-index alto explícito (encima de topbar y drawer) y verificado en móvil con Playwright, mismo criterio que SPEC 05.           |

## What is **not** in this spec

- Persistencia del padre vinculado (recargar la página lo pierde).
- Envío real de correo con el código, expiración real, revocación de invitaciones.

Cada uno, si aterriza, va en su propio spec.
