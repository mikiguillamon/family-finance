# Design

## Objetivo técnico

Convertir las reglas recurrentes existentes en un motor de ejecución mensual explícita, capaz de generar movimientos reales bajo demanda sin duplicarlos cuando se repite el mismo mes.

## Archivos a tocar

- `src/shared/domain/src/index.ts`
- `src/backend/src/infrastructure/repositories/workspace-data.repository.ts`
- `src/backend/src/common/finance.service.ts`
- `src/backend/src/modules/recurring-rules/recurring-rules.controller.ts`
- `src/frontend/src/app/api.ts`
- `src/frontend/src/pages/SettingsPage.tsx`
- `tests/api.integration.test.mjs`

## Firmas nuevas o modificadas

- `RecurringRule.appliedMonths?: string[]`
- `RecurringRuleExecutionResult`
- `FinanceService.executeRecurringRules(workspaceId: string, month: string): Promise<RecurringRuleExecutionResult>`
- `POST /recurring-rules/execute`
- `api.executeRecurringRules(payload: { workspaceId: string; month: string })`

## Decisiones técnicas

- La idempotencia se apoyará en `appliedMonths` persistido en cada regla. Si el mes solicitado ya existe en esa lista, la regla se omite.
- El movimiento generado usará `rule.name` como descripción y la fecha determinista `${month}-01`, suficiente para una primera versión mensual.
- La operación será explícita desde UI y API; no se ejecutará automáticamente al arrancar la app ni en background.
- La implementación residirá en `FinanceService`, reutilizando `WorkspaceDataRepository` para cargar reglas y persistir tanto transacciones como el marcado de ejecución.

## Dependencias y constraints

- El modelo actual de `RecurringRule` no contiene día del mes ni cuentas origen/destino; esta versión no intentará inferir esos datos.
- La app ya dispone de creación y listado de reglas recurrentes, por lo que esta feature debe reutilizar ese flujo sin romperlo.
- El cierre exige `npm run typecheck`, `npm run test` y `./init.sh` en verde.

## Alternativa descartada

- Detectar duplicados comparando transacciones existentes sin persistir estado en la regla.
  Motivo: es más frágil frente a ediciones manuales de descripción o importe y hace la idempotencia menos explícita y menos trazable.
