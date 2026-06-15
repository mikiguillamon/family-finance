# Design

## Objetivo técnico

Eliminar la deuda operativa de `lint` y `format_check` desconocidos añadiendo un baseline reproducible de calidad estática en el monorepo.

## Archivos a tocar

- `package.json`
- `harness.config.json`
- `docs/verification.md`
- `progress/current.md`
- `.eslintrc.*` o configuración equivalente
- `.prettierrc.*` o configuración equivalente
- posibles ignore files para build outputs

## Firmas nuevas o modificadas

- Scripts raíz nuevos:
  - `npm run lint`
  - `npm run format:check`
  - opcionalmente `npm run format`

## Decisiones técnicas y tradeoffs

- El baseline debe ser suficientemente estricto para detectar problemas reales, pero no tan ambicioso que fuerce una refactorización masiva antes de poder adoptarlo.
- Debe ignorar artefactos generados (`dist/`) y centrarse en fuentes, scripts y tests.
- Debe funcionar con dependencias instaladas localmente y no depender de red durante verificación.

## Constraints del repositorio

- El repo usa `npm workspaces`.
- La verificación real la gobierna `harness.config.json`.
- Actualmente `lint` y `format_check` aparecen como `Unknown` en la documentación de estado.
- La feature debe quedarse en un primer baseline viable, no en una política exhaustiva de estilo.

## Alternativa descartada

- Introducir una política de lint muy amplia con múltiples plugins específicos de framework desde el primer corte.
  Se descarta porque aumenta mucho el coste de adopción y el riesgo de bloquear el flujo con ruido no priorizado.
