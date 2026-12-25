# Open Daycare

Aplicación de guardería construida con [Next.js](https://nextjs.org) 16 (App Router), React 19, Tailwind CSS 4 y [Supabase](https://supabase.com) como backend (base de datos + autenticación).

## Stack

| Capa               | Tecnología                                                                                                                                                                                       |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Framework          | Next.js 16.5 (App Router, `cacheComponents` y `partialPrefetching` activados) + React 19.3                                                                                                       |
| Estilos            | Tailwind CSS 4, compilado con Turbopack vía `experimental.turbopack.rules` en `next.config.ts` (no PostCSS)                                                                                      |
| Backend            | Supabase (auth, base de datos Postgres y storage) consumido desde el servidor/cliente con `@supabase/supabase-js` y `@supabase/ssr`                                                              |
| Base de datos      | PostgreSQL gestionada por Supabase; esquema migrado con Supabase CLI. Referencia del schema: `../07-DB-Schema/opendaycare-database-schema.md` (apuntado por `opencode.json` → `references.docs`) |
| Emails             | [Resend](https://resend.com) (`resend`)                                                                                                                                                          |
| Lenguaje           | TypeScript                                                                                                                                                                                       |
| Gestor de paquetes | pnpm (obligatorio, no usar npm)                                                                                                                                                                  |

## Estructura del proyecto

```
app/                    # App Router: rutas vivas de la aplicación
  page.tsx              # Home (feed)
  kids/                 # Listado y detalle de niños (kids/[id])
  auth/login            # Login
  auth/activate-account # Activación de cuenta
components/
  feed/                 # UI del feed
  kids/                 # UI de niños
  auth/                 # UI de autenticación
  layout/               # AppShell, Sidebar, Topbar
  ui/                   # Primitivas compartidas (Avatar, Badge, Chip, Icon…)
data/                   # Mocks en memoria (mock-kids.ts, mock-posts.ts, mock-invites.ts);
                        # aún activos para pantallas no migradas a Supabase
utils/supabase/         # Helpers de cliente Supabase — usar SIEMPRE estos, nunca clientes ad-hoc:
  server.ts             # createClient(cookieStore) — Server Components / Route Handlers
  client.ts             # createClient() — Client Components ("use client")
  proxy.ts              # updateSession(request) — refresh de sesión, invocado por proxy.ts en la raíz
specs/                  # Specs por feature, NN-slug.md
  01-07/                # Specs de UI/app (todas implementadas)
  database/             # Specs de base de datos (08-daycares-table, 09-users-table);
                        # todo spec futuro que toque Supabase/DB va aquí
references/Open-DayCare/ # Mockups estáticos de diseño (pantallas/*.dc.html + screenshots). Solo referencia
opencode.json           # Config de OpenCode + MCP de Supabase + references.docs
.env.template           # Plantilla de variables de entorno
```

Convenciones importantes:

- Código limpio con nombres, funciones y variables en inglés.
- Next.js 16 usa la convención `proxy.ts` en la raíz (NO `middleware`, deprecado).
- El README original de create-next-app no aplica: confía en el código/config por encima de él.

## Requisitos

- [Node.js](https://nodejs.org) 20+
- [pnpm](https://pnpm.io) (gestor de paquetes obligatorio del proyecto — no uses npm)
- [Git](https://git-scm.com)

## Levantar el proyecto

1. Instalar dependencias:

   ```bash
   pnpm install
   ```

2. Configurar variables de entorno. Copia la plantilla y rellena los valores con los de tu proyecto Supabase (los encuentras en el dashboard de Supabase → Project Settings):

   ```bash
   cp .env.template .env
   ```

   Variables clave:

   | Variable                               | Descripción                                             |
   | -------------------------------------- | ------------------------------------------------------- |
   | `NEXT_PUBLIC_SUPABASE_URL`             | URL del proyecto Supabase (`https://xxxxx.supabase.co`) |
   | `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Clave publishable / anon key                            |
   | `NEXT_PUBLIC_APP_URL`                  | URL local (`http://localhost:3000`)                     |

3. Arrancar el servidor de desarrollo:

   ```bash
   pnpm run dev
   ```

   Abre [http://localhost:3000](http://localhost:3000) en el navegador.

Otros comandos útiles:

```bash
pnpm run build   # build de producción
pnpm run lint    # lint
npx tsc --noEmit # verificación de tipos (no hay script de test ni typecheck)
pnpm run db:push # aplicar migraciones al proyecto remoto de Supabase
pnpm run db:reset # resetear la base de datos local de Supabase
```

> **Nota:** el proyecto está conectado a Supabase (no a bases de datos locales). Los datos de las pantallas todavía no migradas provienen de mocks en `data/`. Nunca commitear `.env` ni exponer claves.

## Supabase CLI

El CLI permite hacer login, enlazar el proyecto, gestionar migraciones y ejecutar la base de datos local.

1. Instalar el CLI como dependencia del proyecto:

   ```bash
   pnpm add -D supabase
   ```

2. Hacer login. Abre el navegador para autenticar tu cuenta de Supabase (o crea un token en [Account → Access Tokens](https://supabase.com/dashboard/account/tokens) y pásalo con `--token`):

   ```bash
   pnpm dlx supabase login
   ```

   El token queda guardado en el keyring del sistema (o en `~/.supabase/access-token`). Alternativa sin login interactivo: exporta `SUPABASE_ACCESS_TOKEN`. Cada miembro del equipo debe hacer este paso con su propia cuenta.

3. Enlazar el proyecto local con el proyecto remoto de Supabase (una sola vez por proyecto, pide el Project Ref — lo ves en el dashboard en la URL del proyecto):

   ```bash
   pnpm dlx supabase link --project-ref <project-ref>
   ```

4. (Opcional) Levantar Supabase localmente para desarrollar sin tocar producción:

   ```bash
   pnpm dlx supabase start
   ```

   Requiere Docker. Al terminar: `pnpm dlx supabase stop`.

Comandos frecuentes:

```bash
pnpm dlx supabase db push     # aplicar migraciones al proyecto remoto
pnpm dlx supabase db pull     # traer el esquema del remoto como migración local
pnpm dlx supabase migration new <nombre>   # crear nueva migración
```

## MCP de Supabase

El [MCP de Supabase](https://supabase.com/docs/guides/getting-started/mcp) da al asistente acceso directo a tu proyecto (schema, logs, migraciones, etc.). Se autentica con un Personal Access Token de tu cuenta de Supabase (el mismo mecanismo que `supabase login`).

### Configuración en OpenCode

Añade el servidor MCP en `opencode.json`, junto a los demás servidores, y pasa tu token:

```json
{
  "mcp": {
    "servers": {
      "supabase": {
        "type": "local",
        "command": ["npx", "-y", "@supabase/mcp-server-supabase@latest"],
        "environment": {
          "SUPABASE_ACCESS_TOKEN": "<tu-personal-access-token>"
        }
      }
    }
  }
}
```

Alternativa: pasar el token como argumento `--access-token <tu-personal-access-token>` al comando. Si el CLI ya hizo login en la máquina, también puede omitirse el token y el MCP reutilizará las credenciales guardadas.

> En Windows, si el comando falla, prefija el arranque con `cmd /c`.

### Para tu equipo

1. Cada desarrollador instala el CLI y ejecuta `pnpm dlx supabase login` con su cuenta (o con un Personal Access Token generado en [Account → Access Tokens](https://supabase.com/dashboard/account/tokens)).
2. Reinicia OpenCode después de editar `opencode.json`.
3. Verifica con el asistente que las herramientas del MCP (`supabase`) están disponibles.

> **Seguridad:** nunca commitees `.env` ni tokens de acceso. El token de acceso equivale a acceso completo a tu organización de Supabase.

## Aprende más

- [Documentación de Next.js](https://nextjs.org/docs)
- [Documentación de Supabase](https://supabase.com/docs)
- [MCP de Supabase](https://supabase.com/docs/guides/getting-started/mcp)
- Specs del proyecto en `specs/` (UI/app: 01–07, base de datos: `specs/database/`).
