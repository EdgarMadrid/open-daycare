# SPEC 05 — Modal "Agregar niño" sobre `/kids` estilo mockup `agregar-nino.dc.html`

> **Estado:** Implemented
> **Depende de:** SPEC 02, SPEC 04 (ambas implementadas)
> **Fecha:** 2026-12-09
> **Objetivo:** Al presionar "Agregar niño" en `/kids` se abre un overlay modal (sin cambiar de ruta) fiel al mockup `references/Open-DayCare/pantallas/agregar-nino.dc.html`, que agrega el niño a la lista en memoria del cliente con nombre y fecha requeridos, salas temporales hardcodeadas y placeholders en todos los campos.

## Alcance

**Incluye:**

- Overlay modal sobre `/kids`: el botón gradiente "Agregar niño" de `KidsPageHeader` abre el modal; la URL no cambia y el fondo queda visible atenuado (overlay oscuro translúcido).
- Modal card: max-width 520px, fondo `#FBF4EC`, borde `#ECE0D0`, radio 24px, sombra grande, centrado; header con "Cancelar" (`#94887B`), título "Agregar niño" (Fredoka 600 18px) y "Guardar" (`#D9583C`); cierre con Cancelar, click en el overlay o tecla Esc.
- Campos (fidelidad pixel-level al mockup):
  - NOMBRE COMPLETO — input, placeholder "Ej. Martina López", **requerido**.
  - FECHA DE NACIMIENTO — input de texto, placeholder "dd/mm/aaaa", **requerido**, validado contra formato `dd/mm/aaaa` (fecha real: día/mes válidos y no futura).
  - SALA — select estilizado como el mockup (valor + chevron), opciones temporales: Soles, Estrellas, Lunas.
  - ALERGIAS (ETIQUETAS) — input simple, placeholder "Ej. Maní, Lactosa", opcional.
  - NOTAS MÉDICAS — textarea (min-height 90px, resize vertical), placeholder "Indicaciones, medicación, contactos…", opcional.
- Placeholders en todos los campos, color `#B6A99B`; labels uppercase 12px 800 `#94887B` con tracking `.7px`.
- Validación al presionar Guardar: si falta nombre o fecha, o la fecha no cumple el formato, los campos inválidos se marcan en rojo (borde + mensaje inline corto) y el modal no se cierra.
- Al guardar con datos válidos: el niño se agrega a la lista de `/kids` en memoria (estado del cliente `KidsBrowser`), el modal se cierra y el nuevo niño aparece filtrable en la búsqueda y navegable a su perfil.
- Accesibilidad mínima: focus inicial en nombre completo, cierre con Esc, foco atrapado dentro del modal.

**Fuera del alcance (para specs futuros):**

- Persistencia del niño creado (DB, API, localStorage): solo memoria del cliente, se pierde al recargar.
- Chips de alergias (input simple ahora; chips Enter/coma en spec futuro).
- Salas dinámicas: la lista de salas es constante temporal, no CRUD de salas.
- Editar niño real desde el modal (el botón "Editar" del perfil sigue apuntando donde está).
- Selector de fecha nativo (date picker): spec futuro si el usuario lo pide.

## Arquitectura de componentes

```
components/kids/
  AddKidModal.tsx        ← NUEVO "use client": overlay + card + form + validación
  KidsBrowser.tsx        ← MODIFICADO: estado open del modal + lista viva (kids) que
                            arranca de MOCK_KIDS y acumula los creados
app/kids/
  page.tsx               ← MODIFICADO: KidsPageHeader dispara apertura vía KidsBrowser
                            (header pasa a estar envuelto/prop onAddKid)
data/
  mock-kids.ts           ← MODIFICADO: export const ROOMS = ["Soles", "Estrellas", "Lunas"]
```

- `AddKidModal` es el único `"use client"` nuevo; `KidsBrowser` ya lo es.
- El estado del modal vive en `KidsBrowser` (o en un wrapper mínimo si `KidsPageHeader` es server component y está fuera del árbol cliente): el botón "Agregar niño" debe abrir el modal sin recargar la ruta. Criterio: un solo estado de modal en un cliente.
- Reutilizar primitivas existentes (`ui/Icon` para chevron) y estilos del mockup con clases arbitrarias exactas (`#EADFD0`, radio 14px, padding 13/16, etc.).

## Modelo de datos

```ts
// data/mock-kids.ts (agregado)
export const ROOMS = ["Soles", "Estrellas", "Lunas"] as const; // salas temporales

// Kid creado por el modal: se mapea a MockKid para entrar al grid
function buildMockKid(input: {
  fullName: string;
  birthDate: string; // "dd/mm/aaaa"
  room: string;
  allergies: string; // texto libre del input
  medicalNotes: string;
}): MockKid;
```

Reglas de mapeo (idénticas al patrón de SPEC 02):

- `id`: slug del nombre (`fullName` normalizado: minúsculas, espacios → `-`, sin acentos); sufijo `-2` si colisiona con un id existente.
- `initials` / `firstName`: primera letra del nombre.
- `avatarColor` / `avatarTextColor`: se toman de una paleta fija rotando entre los colores ya usados en `MOCK_KIDS` (sin inventar colores nuevos fuera del mockup).
- `age` / `ageLabel`: calculados de `birthDate` al momento de crear; `birthDate` en la lista se muestra con el formato del perfil ("12 mar 2022" → mismo helper si existe, si no inline).
- `room`: el valor del select.
- `tag`: si el input de alergias no está vacío, tag `{ type: "allergy", label: primera alergia en mayúsculas }` (la primera palabra antes de coma).
- `allergiesNote`: texto de alergias + notas médicas concatenadas solo si existen.
- `parents`: `[]` ("sin padres vinculados").
- `admission`: mes/año actual ("dic 2026").

Identificadores en inglés; textos visibles en español (labels del modal exactamente como el mockup: "NOMBRE COMPLETO", "FECHA DE NACIMIENTO", "SALA", "ALERGIAS (ETIQUETAS)", "NOTAS MÉDICAS").

## Plan de implementación

1. Agregar `ROOMS` a `data/mock-kids.ts`. Compila; nada cambia visualmente.
2. Crear `components/kids/AddKidModal.tsx`: overlay + card estática con los 5 campos, placeholders y estilos exactos del mockup. Se monta con estado inicial `closed` (no visible). Compila, `/kids` sin cambios visuales.
3. Conectar apertura: estado del modal en `KidsBrowser` (o wrapper cliente mínimo) y disparo desde el botón "Agregar niño" de `KidsPageHeader`. Verificar: click abre, overlay atenua el fondo, Cancelar/Esc/click en overlay cierran.
4. Validación: al Guardar, marcar inválidos en rojo con mensajes inline ("El nombre es requerido", "La fecha es requerida", "Formato dd/mm/aaaa", "Fecha inválida" / "La fecha no puede ser futura"); no cierra si hay errores; limpia errores al editar el campo.
5. Guardado: mapear a `MockKid` (reglas del modelo de datos), agregarlo al estado de lista de `KidsBrowser`, cerrar modal, resetear el form. Verificar que el nuevo niño aparece en el grid, filtra por búsqueda y navega a su perfil (404 al recargar directo, aceptado: es memoria).
6. Calibración de fidelidad: comparar el modal abierto vs `agregar-nino.dc.html` con Playwright (desktop ~1280px y móvil ~390px); ajustar a clases arbitrarias exactas; verificar focus, Esc y responsive (card ocupa ancho con márgenes en móvil, sin scroll horizontal).

## Criterios de aceptación

Apertura/cierre:

- [x] En `/kids`, click en "Agregar niño" abre el overlay modal sin cambiar la URL.
- [x] El fondo queda visible atenuado; click en el overlay, "Cancelar" o Esc cierran el modal.
- [x] El modal no rompe la página de fondo: al cerrar, `/kids` está como antes (búsqueda y grid intactos).

Formulario (fidelidad):

- [x] Card 520px `#FBF4EC` borde `#ECE0D0` radio 24px; header con "Cancelar" / "Agregar niño" (Fredoka) / "Guardar" en los colores del mockup.
- [x] Los 5 campos con labels uppercase y placeholders exactos: "Ej. Martina López", "dd/mm/aaaa", "Ej. Maní, Lactosa", "Indicaciones, medicación, contactos…".
- [x] SALA muestra el select estilizado con chevron y opciones Soles, Estrellas, Lunas.
- [x] Textarea con min-height 90px y resize vertical; inputs con radio 14px, borde `#EADFD0`, fondo blanco.
- [x] Fecha de nacimiento es input de texto (no date picker nativo).

Validación:

- [x] Guardar con nombre vacío: mensaje "El nombre es requerido", borde rojo en el campo, el modal sigue abierto.
- [x] Guardar con fecha vacía: "La fecha es requerida"; con texto que no es `dd/mm/aaaa`: "Formato dd/mm/aaaa"; con fecha imposible (31/02/2024): "Fecha inválida"; con fecha futura: "La fecha no puede ser futura".
- [x] Guardar con nombre y fecha válidos: no hay mensajes y el modal se cierra.
- [x] Los errores desaparecen al corregir/editar el campo.

Guardado:

- [x] Con datos válidos, el nuevo niño aparece en el grid de `/kids` sin recargar.
- [x] El nuevo niño se encuentra con la búsqueda (ej. escribir parte de su nombre lo filtra).
- [x] Click en el nuevo niño navega a `/kids/<slug>`; el perfil muestra 404 porque la ruta es estática (`generateStaticParams` desde `MOCK_KIDS`): decisión del usuario 2026-12-09 — la parte visual es lo importante y "si todo funciona es suficiente"; guardar en DB queda para un spec futuro.
  - Verificado: navegación client-side a `/kids/martina-lopez` con URL correcta; 404 esperado al no existir datos de perfil en el server.
- [x] El form queda limpio si se vuelve a abrir el modal.

General:

- [x] Móvil ~390px: card full-width con márgenes, campos apilados (los dos del medio van 2-up solo ≥sm como el mockup), sin scroll horizontal.
- [x] Nombres de identificadores en inglés; props tipadas sin `any`.
- [x] `pnpm lint` y `npx tsc --noEmit` sin errores.
- [x] Fidelidad pixel-level vs mockup verificada con Playwright en desktop y móvil (screenshots en `.playwright-mcp/`).

## Decisiones

- **Sí:** overlay modal sobre `/kids` sin cambiar de ruta: pedido explícito del usuario ("se debe disparar al presionar el botón… modal").
- **Sí:** guardar el niño en memoria del cliente (estado de `KidsBrowser`): da un flujo real sin DB; se pierde al recargar, aceptado por el usuario (mock, SPEC 02 ya usa mock data).
- **Sí:** salas temporales como constante `ROOMS = ["Soles", "Estrellas", "Lunas"]` en `data/mock-kids.ts`: aceptado por el usuario; CRUD de salas fuera de alcance.
- **Sí:** alergias como input simple (no chips): fidelidad al mockup; chips Enter/coma en spec futuro.
- **Sí:** fecha como texto con placeholder `dd/mm/aaaa` y validación de formato: fidelidad pixel-level al mockup; date picker nativo se descartó por romper la fidelidad.
- **Sí:** validación inline con borde rojo + mensajes cortos por campo, bloqueando el cierre del modal: especificado así por el usuario.
- **Sí:** focus inicial en el primer campo, cierre con Esc y foco atrapado: mínimos de accesibilidad sin librería extra.
- **No:** persistir, API, editar niño real, chips, salas dinámicas, date picker: fuera de alcance, specs futuros.
- **Sí (post-verificación):** perfil del niño creado → 404 (ruta estática sin datos de perfil en server): aprobado por el usuario ("si todo funciona es suficiente para validarlo"); guardar en base de datos en un spec futuro.

## Riesgos

| Riesgo                                                                        | Mitigación                                                                                                                            |
| ----------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| `KidsPageHeader` es server component y no puede mantener el estado del modal  | Estado del modal en el cliente más cercano (`KidsBrowser` o wrapper mínimo); el disparo pasa como prop/onClick de un cliente pequeño. |
| Slug duplicado si se agrega un niño con nombre existente                      | El perfil existente gana por `generateStaticParams`/`notFound()`; para el grid en memoria el `id` se sufixa si colisiona (`name-2`).  |
| Cálculo de edad con fecha inválida en el borde (29/02)                        | La validación ya rechaza fechas imposibles; el cálculo usa `Date` estándar.                                                           |
| El modal `position: fixed` puede quedar debajo de la topbar móvil por z-index | Z-index alto explícito (encima de topbar y drawer) y verificado en móvil con Playwright.                                              |

## What is **not** in this spec

- Persistencia del niño creado (recargar la página lo pierde).
- Chips de alergias, date picker nativo, CRUD de salas, editar niño real.

Cada uno, si aterriza, va en su propio spec.
