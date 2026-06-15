# Design

## Objetivo técnico

Cerrar dos huecos operativos del producto:

1. pasar de preview de CSV/XLSX a importación real de transacciones;
2. permitir poblar Postgres desde el Google Sheets actual para que el despliegue en Coolify pueda nacer ya sobre base de datos.

## Archivos a tocar

- `src/shared/domain/src/index.ts`
- `src/backend/src/common/finance.service.ts`
- `src/backend/src/modules/transactions/transactions.controller.ts`
- `src/backend/src/modules/settings/settings.controller.ts`
- `src/backend/src/infrastructure/repositories/google-sheets.repository.ts`
- `src/backend/src/infrastructure/repositories/postgres.repository.ts`
- `src/frontend/src/app/api.ts`
- `src/frontend/src/pages/TransactionsPage.tsx`
- `src/frontend/src/pages/SettingsPage.tsx`
- `tests/api.integration.test.mjs`
- `README.md`

## Firmas nuevas o modificadas

- `TransactionImportExecutionResult`
- `GoogleSheetsBootstrapResult`
- `FinanceService.executeTransactionImport(workspaceId: string, filename: string, contentBase64: string): Promise<TransactionImportExecutionResult>`
- `FinanceService.bootstrapPostgresFromGoogleSheets(workspaceId?: string): Promise<GoogleSheetsBootstrapResult>`
- `POST /transactions/import/execute`
- `POST /settings/bootstrap/google-sheets-to-postgres`

## Decisiones técnicas

- La importación real reutilizará el mismo parser del preview para evitar divergencias funcionales.
- La persistencia de transacciones importadas se resolverá mediante `createTransaction` sobre el repositorio activo, y se registrará un `ImportBatch` en `WorkspaceData.imports`.
- El bootstrap Sheets -> Postgres se implementará dentro de `FinanceService` construyendo explícitamente ambos repositorios; así puede ejecutarse aunque el proveedor activo del backend sea `postgres`.
- La migración copiará el `WorkspaceData` canónico completo y soportará dos modos:
  - todos los workspaces disponibles;
  - un `workspaceId` concreto si se quiere limitar el alcance.
- La UI expondrá:
  - confirmación de importación en la página de movimientos tras el preview;
  - acción explícita de bootstrap en configuración para entornos con Postgres.

## Dependencias y constraints

- El adaptador de Google Sheets ya existe y actúa como fuente de verdad externa.
- Postgres ya soporta persistencia del `WorkspaceData` completo, pero no existe todavía un flujo de bootstrap.
- Coolify puede desplegar apps con Dockerfile propio y bases de datos PostgreSQL one-click; la documentación debe apoyarse en esa topología.

## Alternativa descartada

- Ejecutar la migración Sheets -> Postgres como script externo único sin exponerla en la app.
  Motivo: serviría para bootstrap puntual, pero no deja un flujo operativo repetible ni visible desde el producto desplegado.
