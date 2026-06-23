## Objetivo técnico

Introducir el modelo financiero base de tesorería trazable sin romper las superficies actuales. La cuenta debe poder tener saldo inicial y ajustes manuales persistidos, y el backend debe exponer una API mínima de tesorería para operar esos datos antes de construir el hub visual completo.

## Archivos a tocar

- `src/shared/domain/src/index.ts`
- backend:
  - `src/backend/src/common/finance.service.ts`
  - `src/backend/src/app.module.ts`
  - `src/backend/src/modules/treasury/treasury.controller.ts`
  - `src/backend/src/infrastructure/repositories/workspace-data.repository.ts`
  - `src/backend/src/infrastructure/repositories/google-sheets.gateway.ts`
  - `src/backend/src/infrastructure/repositories/postgres.gateway.ts`
- `tests/api.integration.test.mjs`

## Firmas nuevas o modificadas

- `Account` añade:
  - `openingBalance: number`
  - `openingBalanceDate: string`
- nueva entidad `AccountAdjustment`
- `WorkspaceData` añade `accountAdjustments`
- `FinanceRepository` añade:
  - `listAccountAdjustments(workspaceId, accountId)`
  - `createAccountAdjustment(input)`
- nueva API mínima:
  - `GET /treasury/accounts/:id/adjustments`
  - `POST /treasury/accounts/:id/opening-balance`
  - `POST /treasury/accounts/:id/adjustments`

## Decisiones técnicas y tradeoffs

- En esta fase no se sustituye aún `listAccounts` por balances completamente recalculados en toda la app. El modelo nuevo convivirá con `currentBalance` por compatibilidad.
- La reproducibilidad se garantiza mediante un cálculo explícito en backend para la API de tesorería mínima y mediante tests dirigidos.
- Para datasets existentes, `openingBalance` se inicializará con un valor compatible y estable cuando falte en repositorios persistidos.
- No se introduce todavía `GET /treasury/summary` ni ledger completo; eso queda para F3.

## Dependencias o constraints del repositorio

- La app ya usa un contrato compartido `FinanceRepository` sobre `local-json`, `google-sheets` y `postgres`.
- El repo actual conserva `currentBalance` como dato operativo visible en varias pantallas; no debe romperse esa compatibilidad en esta fase.
- El flujo SDD exige una sola feature activa, verificación ejecutable verde y trazabilidad en tests.

## Alternativa descartada

- Reemplazar desde ya `currentBalance` por un balance totalmente derivado en todas las superficies existentes.
  Motivo: el dataset actual no garantiza todavía trazabilidad total por cuenta para todos los movimientos históricos, así que el corte seguro en esta fase es coexistencia y API explícita.
