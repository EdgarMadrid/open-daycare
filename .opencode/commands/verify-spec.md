---
description: Verifica los Acceptance Criteria de un spec
agent: spec-verifier
---

Verifica los Acceptance Criteria del spec `$1` (formato NN-slug, ej: 02-login).

Busca el spec en `specs/` que coincida con `$1`. Usa Context7 para validar recomendaciones de Next.js y Playwright MCP (screenshots con visión, guardados en `.playwright-mcp/`) para las pantallas. Revisa, corrige y marca los checks según lo verificado, y termina con la tabla resumen de criterios.
