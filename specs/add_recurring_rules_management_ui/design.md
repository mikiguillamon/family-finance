# Design

## Objetivo técnico

Exponer una gestión básica de reglas recurrentes para dejar preparada la futura automatización mensual sin generar todavía transacciones automáticas.

## Archivos a tocar

- `src/shared/domain/src/index.ts`
- `src/backend/src/common/finance.service.ts`
- `src/backend/src/infrastructure/repositories/workspace-data.repository.ts`
- `src/backend/src/modules/recurring-rules/recurring-rules.controller.ts`
- `src/backend/src/app.module.ts`
- `src/frontend/src/app/api.ts`
- `src/frontend/src/pages/SettingsPage.tsx`
- `tests/api.integration.test.mjs`

## Dirección propuesta

- Añadir operaciones `listRecurringRules` y `createRecurringRule` al contrato `FinanceRepository`.
- Implementarlas en `WorkspaceDataRepository`.
- Exponer endpoints `GET /recurring-rules` y `POST /recurring-rules`.
- Gestionar la UI desde configuración con listado y formulario de alta.

## Alternativa descartada

- Aplicar ya las reglas para generar movimientos automáticos.
  Eso mezcla configuración con ejecución y requiere decisiones de calendario, idempotencia y conciliación que aún no están modeladas.
