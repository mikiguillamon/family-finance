## Objetivo técnico

Construir la primera versión funcional del hub de tesorería sobre el nuevo modelo de saldo inicial y ajustes. La feature debe entregar un resumen global de caja, cards operativas por cuenta y un ledger reproducible por cuenta, además de permitir editar saldo inicial y registrar ajustes directamente desde la UI de `Tesorería`.

## Archivos a tocar

- `feature_list.json`
- `progress/current.md`
- `src/shared/domain/src/index.ts`
- backend:
  - `src/backend/src/common/finance.service.ts`
  - `src/backend/src/modules/treasury/treasury.controller.ts`
- frontend:
  - `src/frontend/src/app/api.ts`
  - `src/frontend/src/pages/TreasuryPage.tsx`
  - `src/frontend/src/components/Ui.tsx` si hace falta soporte visual menor
  - `src/frontend/src/styles/app.css`
- `tests/api.integration.test.mjs`

## Firmas nuevas o modificadas

- Nuevos tipos de dominio:
  - `TreasurySummary`
  - `TreasuryAccountSummary`
  - `AccountLedgerView`
  - `AccountLedgerEntry`
- Nuevos métodos de servicio:
  - `getTreasurySummary(workspaceId: string, month?: string): Promise<TreasurySummary>`
  - `getAccountLedgerView(workspaceId: string, accountId: string, month?: string): Promise<AccountLedgerView>`
- Nuevos endpoints backend:
  - `GET /treasury/summary?workspaceId=...&month=YYYY-MM`
  - `GET /treasury/accounts/:id/ledger?workspaceId=...&month=YYYY-MM`
- La respuesta de `POST /treasury/accounts/:id/opening-balance` y `POST /treasury/accounts/:id/adjustments` pasará a devolver el ledger actualizado además del snapshot.

## Decisiones técnicas y tradeoffs

- El resumen de tesorería se calculará en backend para mantener una sola fuente de verdad y evitar que el frontend replique lógica contable.
- El ledger incluirá un evento sintético inicial (`opening_balance`) y eventos derivados de transacciones y ajustes ordenados por fecha para renderizar saldo corrido de forma simple.
- El periodo operativo del hub se expresará con `month=YYYY-MM`. El resumen mostrará variación del mes, entradas y salidas del mes, pero el saldo actual calculado seguirá contemplando todo el histórico posterior al saldo inicial.
- La pantalla de `Tesorería` se resolverá en una sola vista maestra-detalle, sin introducir todavía routing secundario por cuenta. Esto reduce complejidad y permite iterar rápido sobre la UX operativa.

## Dependencias o constraints del repositorio

- El cálculo depende del contrato ya existente de cuentas, transacciones y ajustes, sin introducir contabilidad de doble partida completa.
- La UI actual usa React con estado local y un cliente API ligero en `src/frontend/src/app/api.ts`; la implementación debe seguir ese patrón.
- El repositorio exige que la feature permanezca compatible con datasets existentes y que la verificación ejecutable siga verde.

## Alternativa descartada

- Crear una pantalla de detalle de cuenta separada con rutas dedicadas como `/tesoreria/:accountId`.
  Motivo: para esta fase aporta más coste de navegación y sincronización de estado que valor funcional. La necesidad principal es operar saldos y comprender el ledger sin salir del hub.
