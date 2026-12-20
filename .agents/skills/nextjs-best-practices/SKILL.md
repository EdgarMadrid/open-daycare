# Skill: nextjs-best-practices

Audita estáticamente archivos del repo contra las prácticas oficiales actuales de **Next.js** y **React**, validadas en vivo vía **Context7**. Reporta veredictos y fixes sugeridos. **Nunca edita archivos.**

## Invocación

El usuario pasa uno o más paths (archivos o carpetas) como argumento:

```
/nextjs-best-practices app/page.tsx components/layout/
```

Si no hay argumento, pide los paths antes de empezar. No asumas alcance.

## Fases

### Fase 1 — Resolver archivos

1. Expande cada argumento: archivo → ese archivo; carpeta → todos sus `*.ts` y `*.tsx` recursivos.
2. Ignora: `node_modules/`, `.next/`, `references/`, `.playwright-mcp/`.
3. Si algún path no existe, dilo y continúa con el resto.
4. Límite práctico: ~15 archivos por corrida. Si hay más, pregunta cuáles priorizar.

### Fase 2 — Leer y marcar señales

Lee cada archivo completo y recorre `checklist.md` categoría por categoría, marcando señales (solo señales, no veredictos). Un archivo sin señales queda como ✅ potencial — no lo declares conforme hasta pasar la Fase 3 para las categorías donde hubo dudas.

### Fase 3 — Validar contra Context7

Para **cada señal marcada**, consulta Context7 antes de emitir veredicto:

1. `resolve-library-id` con el library name (`next.js` o `react`) y el concepto.
2. `query-docs` con el library ID y el concepto puntual (una query por concepto).

Reglas:

- **Context7 es la fuente de verdad**, no el checklist ni tu training data. El checklist solo dice qué buscar.
- Si la doc actual contradice la señal, la señal no es hallazgo.
- Si Context7 falla, no tiene match o la query no devuelve nada útil: **no emitas ❌**. Marca el hallazgo como ⚠️ y anota en el reporte "no verificado contra docs (Context7: <motivo>)".
- No reintentes Context7 tras un error de cuota o sign-in para la misma query.

### Fase 4 — Reporte

Formato fijo:

```markdown
## Reporte de buenas prácticas Next.js + React

### Resumen

| Archivo | ✅ | ⚠️ | ❌ |
| ------- | -- | -- | -- |
| app/page.tsx | 5 | 1 | 0 |

### Hallazgos

#### [❌] app/page.tsx:42 — fetch sin manejo de estado pendiente bajo `cacheComponents`

- **Problema:** <descripción concreta>.
- **Práctica oficial:** <lo que dice la doc, citado de Context7 — fuente: `vercel/next.js`>.
- **Fix sugerido:** <cambio concreto, descrito, no aplicado>.
```

Cada hallazgo lleva: `archivo:línea`, problema, práctica oficial con su fuente de Context7, fix sugerido como texto. Cierre con conteo total y lista de fixes sugeridos ordenados por impacto.

### Fase 5 — Cierre

No edites nada. Si el usuario pide aplicar los fixes, recuérdale que esa tarea corresponde al agente principal (o un spec si es grande).

## Reglas duras

- Verificación **solo estática**: nunca corre `pnpm run dev`, nunca usa Playwright, nunca hace build.
- Cobertura **solo Next.js + React**: reglas de Supabase/RLS/@supabase/ssr quedan fuera (para eso están las skills `supabase` y `supabase-postgres-best-practices`).
- Nunca edita archivos.
- Antes de cualquier ❌ o ⚠️ debiera haber consulta a Context7 (salvo ⚠️ por Context7 caído, que se marca como no verificado).
