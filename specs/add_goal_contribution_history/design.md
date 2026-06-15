# Design

## Objetivo técnico

Hacer visible la trazabilidad temporal de las metas mostrando el historial de aportes ya disponible en la capa de datos.

## Archivos a tocar

- `src/shared/domain/src/index.ts`
- `src/backend/src/common/finance.service.ts`
- `src/backend/src/modules/goals/goals.controller.ts`
- `src/frontend/src/app/api.ts`
- `src/frontend/src/pages/GoalsPage.tsx`
- `tests/api.integration.test.mjs`

## Dirección propuesta

- Exponer un método de servicio para leer contribuciones de un workspace.
- Añadir un endpoint `GET /goals/contributions`.
- Cargar ese historial en la UI y agruparlo por meta.
- Refrescarlo tras crear contribuciones o tras la distribución mensual.

## Alternativa descartada

- Embebido del historial dentro de cada respuesta de `GET /goals`.
  Haría crecer innecesariamente el payload base y acoplaría dos lecturas con ritmos distintos.
