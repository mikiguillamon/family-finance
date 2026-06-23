## Objetivo técnico

Convertir la actual pantalla de `Planificación`, hoy centrada casi solo en alta/listado de presupuestos, en una superficie mensual unificada que sirva tanto para planificar como para controlar cierre esperado del mes. La iteración debe absorber el plan-vs-real operativo que ahora vive disperso entre `BudgetsPage` y `ReportsPage`, sin reconstruir todavía una suite avanzada de forecasting estadístico.

## Archivos a tocar

- `feature_list.json`
- `progress/current.md`
- `src/shared/domain/src/index.ts`
- backend:
  - `src/backend/src/common/analytics.ts`
  - `src/backend/src/common/finance.service.ts`
  - `src/backend/src/modules/budgets/budgets.controller.ts`
  - opcionalmente `src/backend/src/modules/reports/reports.controller.ts` si alguna lectura secundaria necesita simplificación o redirect lógico
- frontend:
  - `src/frontend/src/app/api.ts`
  - `src/frontend/src/pages/BudgetsPage.tsx`
  - `src/frontend/src/pages/ReportsPage.tsx` si hace falta rebajar o recolocar la lectura secundaria
  - `src/frontend/src/components/Ui.tsx` si hace falta soporte visual menor reutilizable
  - `src/frontend/src/styles/app.css`
- `tests/api.integration.test.mjs`

## Firmas nuevas o modificadas

- Nuevo agregado de dominio para la superficie unificada:
  - `PlanningSummary`
  - `PlanningCategoryStatus`
- Nuevo método de servicio:
  - `getPlanningSummary(workspaceId: string, month: string): Promise<PlanningSummary>`
- Nuevo endpoint backend:
  - `GET /budgets/planning-summary?workspaceId=...&month=YYYY-MM`
- `BudgetsPage` pasará de consumir solo `Budget[]` a consumir también `PlanningSummary` como contrato principal de la vista mensual.

## Decisiones técnicas y tradeoffs

- El cálculo del resumen de planificación se centralizará en backend reutilizando `buildMonthlyReport`, de forma que presupuesto, gasto real y forecast simple compartan una sola fuente de verdad.
- El forecast de esta fase será explicable y operativo: cierre esperado del mes basado en gasto real ya observado, presupuesto restante y flujo neto del periodo. No se intentará aún modelado predictivo por series temporales.
- La UI de `Planificación` debe resolverse como hub mensual con tres capas claras: KPIs de cierre esperado, control por categoría y edición/alta de presupuesto. Esto evita repartir la operativa entre `Planificación` y `Reportes`.
- `Reportes` seguirá existiendo como superficie analítica secundaria, pero debe dejar de ser el lugar principal para revisar plan-vs-real mensual.

## Dependencias o constraints del repositorio

- Ya existe `buildMonthlyReport` y una primera lectura de alertas de presupuesto en `Inicio`, por lo que conviene extender esa lógica antes que duplicarla.
- El frontend actual ya usa `PageIntro`, `SectionCard`, `MetricGrid` y un cliente API ligero; el rediseño debe mantener ese patrón para conservar coherencia visual y técnica.
- El repositorio exige una sola feature activa en flujo SDD y verificación ejecutable verde antes de cerrar.

## Alternativa descartada

- Crear una pantalla totalmente nueva de forecast separada de `Planificación`, manteniendo `BudgetsPage` como alta/listado simple.
  Motivo: seguiría fragmentando la operativa mensual en varias superficies, mantendría duplicidad conceptual con `Reportes` y retrasaría el objetivo principal, que es convertir `Planificación` en el lugar natural para decidir cómo cerrar el mes.
