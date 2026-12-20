# Checklist de señales — nextjs-best-practices

Guía de **qué buscar** en el código. El veredicto final siempre se valida contra Context7 (ver Fase 3 de `SKILL.md`). Query de Context7 sugerida por categoría al final de cada bloque.

Este repo: Next.js 16.5 + React 19.3, App Router, Tailwind 4 vía Turbopack (`next.config.ts`), `cacheComponents` y `partialPrefetching` activos. Sesión Supabase vía `utils/supabase/` (proxy.ts, no middleware).

## 1. Server vs Client Components

Señales:

- `"use client"` en componente que no usa hooks, handlers, refs ni APIs de browser.
- Componente server importado desde un archivo `"use client"` cuando bastaría pasarlo como `children` o prop.
- Props no serializables (funciones, clases, símbolos) cruzando el límite server → client.
- `"use client"` innecesario en el archivo raíz de una ruta (`page.tsx` que podría ser server con un client component hijo).
- Acceso a `window`/`document`/`localStorage` sin `"use client"` ni guard.
- `async` component marcado `"use client"` (no es válido).

Query: `resolve-library-id("next.js", "server and client components use client directive serialization")`

## 2. Data fetching y caching

Señales:

- `fetch()` en client component cuando podría ir en Server Component (exposición de datos/keys, waterfall).
- `fetch` con options de cache en un árbol bajo `cacheComponents` (en Next 16 ese patrón cambió: `use cache`, `cacheLife`, `revalidateTag`).
- Waterfalls de fetch secuencial que podrían ser `Promise.all` paralelo.
- Fetch en `useEffect` en client component cuando es dato inicial renderizable en server.
- Falta de manejo de error/pendiente en fetch de server component (sin `loading.tsx`, sin try/catch ni `<Suspense>`).
- Datos mutados (POST/PUT) hechos en Server Component (los server components no deben mutar).

Query: `resolve-library-id("next.js", "data fetching caching cacheComponents use cache server components")`

## 3. Convenciones Next.js 16 App Router

Señales:

- `middleware.ts` en la raíz (en Next 16 la convención es `proxy.ts` — deprecado).
- Metadata faltante o con `<head>` manual / `<title>` en layout en vez de `export const metadata` / `generateMetadata`.
- `useRouter` de `next/router` (paquete viejo; debe ser `next/navigation`).
- `next/link` sin children válidos o con `<a>` anidada manual innecesaria.
- Params/searchParams de `page.tsx` accedidos sin `await` (en Next 15+ son Promises).
- `next/head` usado en App Router (no aplica).
- Dinámica de ruta: `getStaticPaths`/`getServerSideProps` en App Router (patrón Pages Router).

Query: `resolve-library-id("next.js", "app router conventions metadata params proxy middleware next 16")`

## 4. React 19

Señales:

- Keys ausentes o índices como key en listas mutables.
- `useEffect` para derivar estado calculable en render (patrón anti useEffect).
- Estado duplicado que puede derivarse de props (sync manual entre estados).
- `forwardRef` innecesario (React 19: `ref` es prop normal).
- Context providers con render pesado sin memoización donde importa.
- Handler inline pesado recreado en cada render de un hot path (solo señalar si hay medición o es evidente; ⚠️ por defecto).
- `setState` llamado durante render sin patrón correcto.

Query: `resolve-library-id("react", "hooks best practices ref as prop react 19")`

## 5. Imágenes y fonts

Señales:

- `<img>` donde corresponde `next/image` (salvo en `references/`, que está fuera de alcance).
- `next/image` sin `width`/`height` ni `fill` (layout shift).
- Fuentes cargadas con `<link>` a Google Fonts en layout en vez de `next/font`.
- `next/image` con dominio externo sin configuración de `images.remotePatterns` en `next.config.ts`.
- SVG inline grandes repetidos que podrían ser un componente compartido (⚠️ estilo, no ❌).

Query: `resolve-library-id("next.js", "next/image next/font images remotePatterns")`

## 6. Estilos y configuración (Tailwind 4 + Turbopack)

Señales:

- PostCSS config (postcss.config.*) añadido o modificado para Tailwind (en este repo Tailwind va por `experimental.turbopack.rules` en `next.config.ts`, no PostCSS).
- Estilos inline masivos donde Tailwind utilities bastan (⚠️ consistencia, no ❌).
- Import de CSS global fuera de `app/layout.tsx` cuando es global de verdad.
- `@import` de Tailwind mal ubicado (debe estar en el CSS de entrada global).
- Clases condicionales construidas con template strings rotas que rompen el escaneo de Tailwind (clases dinámicas no literales en el source).

Query: `resolve-library-id("next.js", "tailwind css v4 turbopack configuration")`
