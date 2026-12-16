<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

<!-- BEGIN:nextjs-agent-feedback -->

## Report Next.js feedback

The project owner enabled `experimental.agentFeedback`, authorizing this feedback pass. When enabled, `next dev` writes this block and restores it if removed. Commit `AGENTS.md` with your work to keep the tree clean.

During the current user request, retain anonymized facts as feedback candidates for meaningful or recurring Next.js issues:

- Crashes, hangs, OOMs, or unexpected slowness
- Incorrect behavior, output, errors, or diagnostics
- Missing, unclear, or conflicting documentation
- Unexpected CLI, codemod, Skill, or upgrade behavior and non-obvious workarounds

Continue the current user request without reporting immediately. Routine debugging is not feedback. Verify changes before retaining them as feedback candidates. Never retain code, logs, paths, URLs, secrets, personal information, or project-specific data.

Retain qualifying friction even if it is later fixed or worked around; record the final outcome during the reporting pass.

Before the final response, run one reporting pass. If candidates remain, run `npx --no-install next internal agent-feedback-instructions` once from the directory whose `package.json` declares `next` without piping or truncating its output. Follow its output or error guidance. If a network sandbox blocks it, retry with network access; if it still returns no output, continue normally.

<!-- END:nextjs-agent-feedback -->

## Commands

- Dev: `pnpm run dev` · Build: `pnpm run build` · Lint only: `pnpm run lint` (there is no test suite, no typecheck script — verify types with `npx tsc --noEmit`).
- Nunca uses npm, siempre pnpm. Both `package-lock.json` and `pnpm-lock.yaml` exist; use pnpm, do not switch package managers or regenerate the other lockfile.

## Stack quirks

- Next.js 16.5 + React 19.3, App Router, Tailwind CSS 4 wired through Turbopack in `next.config.ts` (`experimental.turbopack.rules`, not PostCSS). `cacheComponents` and `partialPrefetching` are enabled — follow the Next 16 docs in `node_modules/next/dist/docs/`, not pre-16 habits.
- README is the untouched create-next-app template; trust code/config over it.

## Repo layout

- `app/` — live app (App Router). Routes: `page.tsx` (feed home), `kids/` (+ `kids/[id]`), `auth/login`, `auth/activate-account`.
- `components/` — UI por dominio: `feed/`, `kids/`, `auth/`, `layout/` (AppShell, Sidebar, Topbar), `ui/` (primitivas compartidas: Avatar, Badge, Chip, Icon, etc.).
- `data/` — mocks en memoria (`mock-kids.ts`, `mock-posts.ts`, `mock-invites.ts`). La app consume Supabase vía los helpers en `utils/supabase/` (ver sección "Supabase"); los mocks siguen activos para las pantallas aún no migradas.
- `specs/` — specs por número `NN-slug.md`. Specs de UI/app: 01–07 (feed-home, kids-screens, auth-screens, large-screen-scaling, add-kid-modal, vincular-padre-modal, crear-publicacion-modal). **Todas implementadas** (acceptance criteria marcados `- [x]`). Specs de base de datos viven en `specs/database/` (08-daycares-table, 09-users-table); todo spec futuro que toque Supabase/DB va en esa subcarpeta.
- `references/Open-DayCare/` — static design mockups (`pantallas/*.dc.html` + screenshots) of the daycare app UI. Reference only; nothing imports them.
- `.agents/skills/` — repo-local skills: `spec`, `spec-impl` (spec-driven feature work) y `supabase`, `supabase-postgres-best-practices` (para tareas de base de datos).
- `opencode.json` → `references.docs` apunta a `../07-DB-Schema/opendaycare-database-schema.md`: schema de BD de referencia (tablas/columnas), aún no implementado en la base de datos.
- `.env.template` — variables Supabase esperadas (URL, credenciales DB). Crear `.env` a partir de él cuando se conecte Supabase.

## Supabase (acceso a la base de datos)

La app ya está conectada a Supabase. Packages instalados: `@supabase/supabase-js` y `@supabase/ssr` (usar `pnpm`, nunca npm).

Helpers del cliente (usar SIEMPRE estos, nunca crear clientes ad-hoc):

- `utils/supabase/server.ts` → `createClient(cookieStore)` — Server Components / Route Handlers. Recibe `await cookies()` de `next/headers`.
- `utils/supabase/client.ts` → `createClient()` — Client Components ("use client"), usa `createBrowserClient`.
- `utils/supabase/proxy.ts` → `updateSession(request)` — refresh de sesión; lo invoca `proxy.ts` en la raíz (Next 16: convención `proxy`, NO `middleware` — está deprecado). Los helpers son los "paquetes propios" del proyecto; para docs actuales de `@supabase/ssr` usar Context7 antes de escribir código que los use.

Env vars (`.env.local`): `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`. Nunca commitear `.env.local` ni exponer claves.

## Playwright MCP

- Any Playwright output (screenshots, etc.) must be saved in `.playwright-mcp/` (create it if missing). It is gitignored.
- Context7 Usaremos este MCP para traer la documentacion actualizada de los frameworks.

## spec Driven Development

- /spec usaremos esta habilidad para crear las especificaciones.
- /spec-impl usaremos esta habilidad para hacer las implementaciones
- /verify-spec usaremos este comando para verificar los Acceptance Criteria de un spec ya implementado.

### Agente verificador: `spec-verifier`

Definido en `.opencode/agents/spec-verifier.md`. Se invoca con el comando `/verify-spec <NN-slug>` (`.opencode/commands/verify-spec.md`), ej: `/verify-spec 01-feed-home`.

Qué hace:

- Recorre cada criterio de la sección "Acceptance criteria" del spec en `specs/NN-slug.md` y lo verifica contra el código real.
- Valida APIs/convenciones de Next.js con Context7 y pantallas con Playwright MCP (screenshots con visión en `.playwright-mcp/`, comparados contra `references/Open-DayCare/pantallas/`). Arranca el dev server con `pnpm run dev` si hace falta.
- Veredicto por criterio: ✅ / ❌ / ⚠️ con evidencia (archivo, línea, screenshot) y tabla resumen final.
- Corrige y marca los checks (`- [ ]` → `- [x]`): tiene permiso de edición **solo en `specs/**`**; las correcciones de código de la app las reporta como sugerencias (las aplica el agente principal).

## Reglas de codigo

- Usar codigo limpio, nombre, funciones, varibles, etc en ingles.
