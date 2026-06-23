## Objetivo técnico

Sustituir el dashboard actual por un hub ejecutivo que responda rápido a la pregunta "cómo estoy hoy" y se apoye en la nueva Tesorería. La feature debe consolidar métricas, tendencia de caja, composición de liquidez, alertas y metas destacadas en una sola respuesta backend y una nueva UI de `Inicio`.

## Archivos a tocar

- `feature_list.json`
- `progress/current.md`
- `src/shared/domain/src/index.ts`
- backend:
  - `src/backend/src/common/analytics.ts`
  - `src/backend/src/common/finance.service.ts`
  - `src/backend/src/modules/dashboard/dashboard.controller.ts`
- frontend:
  - `src/frontend/src/app/api.ts`
  - `src/frontend/src/pages/DashboardPage.tsx`
  - `src/frontend/src/styles/app.css`
- `tests/api.integration.test.mjs`

## Firmas nuevas o modificadas

- Nuevo agregado de dominio:
  - `ExecutiveHomeSummary`
  - `ExecutiveHomeAlert`
  - `ExecutiveGoalHighlight`
- Nuevo método de servicio:
  - `getExecutiveHomeSummary(workspaceId: string, currency: Currency, year: number, month: string): Promise<ExecutiveHomeSummary>`
- Nuevo endpoint:
  - `GET /dashboard/home?workspaceId=...&currency=...&year=YYYY&month=YYYY-MM`
- `DashboardPage` pasará de consumir `DashboardSummary` a consumir `ExecutiveHomeSummary` como contrato principal de `Inicio`.

## Decisiones técnicas y tradeoffs

- El cálculo de `Inicio` se centraliza en backend para reutilizar la lógica de tesorería y evitar derivaciones duplicadas en React.
- La tendencia mensual seguirá anclada al año activo, mientras las alertas y KPIs principales usarán el mes operativo seleccionado.
- El runway se estimará con una heurística simple y explicable basada en caja líquida actual y gasto medio reciente, no con predicción estadística avanzada.
- La página mantendrá accesos claros a `Tesorería`, `Planificación` y `Patrimonio` en lugar de añadir interacciones complejas dentro de los gráficos.

## Dependencias o constraints del repositorio

- La feature debe apoyarse en el modelo ya existente de `TreasurySummary` y metas, sin introducir nuevos repositorios ni romper el contrato actual de `DashboardSummary`.
- El frontend ya usa Chart.js y componentes base del shell; conviene reutilizarlos para mantener el cambio acotado.
- El baseline ejecutable debe seguir verde, incluidos smoke tests del backend.

## Alternativa descartada

- Mantener `DashboardSummary` como único contrato y recomponer todo el hub desde varias llamadas cliente.
  Motivo: dispersa la lógica ejecutiva, duplica reglas de negocio en frontend y dificulta asegurar coherencia entre Inicio y Tesorería.
