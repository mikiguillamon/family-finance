# Architecture

## Status

Esta descripción refleja la arquitectura real detectada en el repositorio el 2026-06-23.

## Monorepo

- Root workspace: `package.json`
- Apps:
  - `src/frontend`: cliente React + Vite
  - `src/backend`: API NestJS
- Shared package:
  - `src/shared/domain`: contratos, tipos y utilidades de dominio

## High-Level Shape

1. El usuario interactúa con `src/frontend`.
2. El frontend llama a la API propia en `src/backend`; no toca Google Sheets directamente.
3. `src/backend` expone módulos por área funcional:
   - `dashboard`
   - `transactions`
   - `accounts`
   - `goals`
   - `budgets`
   - `reports`
   - `settings`
   - `workspaces`
   - `auth`
4. `FinanceService` centraliza la lógica de acceso a `FinanceRepository`.
5. `src/shared/domain` define el contrato estable entre frontend, backend y repositorios.

## Repository Pattern

- Token de DI: `"FinanceRepository"`
- Implementación activa detectada en `src/backend/src/app.module.ts`: selección por `env.dataProvider`
- Adaptadores detectados:
  - `local-json`: implementado y persistido en `src/backend/data/sheets-db.json`
  - `google-sheets`: implementado sobre Google Sheets API con una pestaña por agregado
  - `postgres`: implementado sobre PostgreSQL con tablas por colección y `payload JSONB`

## Data Model

`src/shared/domain/src/index.ts` define entidades y contratos para:

- usuarios
- workspaces y memberships
- categorías
- cuentas
- transacciones
- metas y contribuciones
- presupuestos
- snapshots mensuales
- imports
- auditoría
- reportes mensuales y anuales

## Frontend

- Punto de entrada: `src/frontend/src/main.tsx`
- Shell principal: `src/frontend/src/app/App.tsx`
- Navegación detectada:
  - `Inicio`
  - `Tesorería`
  - `Movimientos`
  - `Planificación`
  - `Patrimonio`
  - `Ajustes`
- Existe además la ruta legada `Reportes` como acceso secundario
- El frontend consume `SessionPayload` y otros contratos desde `@family-finance/domain`.

## Backend

- Punto de entrada: `src/backend/src/main.ts`
- Módulo raíz: `src/backend/src/app.module.ts`
- Servicio central: `src/backend/src/common/finance.service.ts`
- La lógica analítica se agrupa en `src/backend/src/common/analytics.ts`
- La lógica operativa principal se concentra en `src/backend/src/common/finance.service.ts`

## External Sources

- `Bases/Home Finance.xlsx`
- `Bases/dashboard_finanzas_chufi_miki.html`
- `Bases/tracker_metas_chufi_miki.html`

Estos artefactos parecen servir como seed o referencia visual. El alcance exacto de sincronización con el workbook sigue siendo `Unknown`.

## Gaps And Reviewable Areas

- No se detectaron workflows CI.
- La importación CSV/XLSX, el pegado tabular y el bootstrap Google Sheets -> Postgres ya existen, pero todavía dependen de activación manual explícita por operador.
- Existe `npm run smoke` como verificación ejecutable mínima del stack local.
- `Movimientos` sigue siendo la siguiente gran superficie pendiente de rediseño operativo; el spec queda preparado para iterar sin ambigüedad.
