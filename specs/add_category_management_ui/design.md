# Design

## Objetivo técnico

Añadir un flujo mínimo de gestión de categorías para que el usuario pueda crear categorías desde la app sin depender del dataset semilla ni de la importación de backups. La solución debe mantener el aislamiento por workspace y reutilizar el contrato compartido del dominio.

## Archivos a tocar

- `src/shared/domain/src/index.ts`
- `src/backend/src/infrastructure/repositories/workspace-data.repository.ts`
- `src/backend/src/common/finance.service.ts`
- `src/backend/src/modules/settings/settings.controller.ts`
- `src/frontend/src/app/api.ts`
- `src/frontend/src/pages/SettingsPage.tsx`
- `tests/api.integration.test.mjs`

## Firmas nuevas o modificadas

- `FinanceRepository.createCategory(input: Omit<Category, "id">): Promise<Category>`
- `FinanceService.createCategory(input: Omit<Category, "id">): Promise<Category>`
- `POST /settings/categories`
- `api.createCategory(input: { workspaceId: string; name: string; kind: Category["kind"] })`

## Decisiones técnicas

- La persistencia se añadirá en el repositorio compartido `WorkspaceDataRepository` para que el comportamiento base quede disponible en `local-json`, `google-sheets` y `postgres` a través del mismo `WorkspaceData`.
- La UI se implementará en `SettingsPage` porque ya concentra la administración operativa del workspace y ya consume la lista de categorías.
- La validación mínima exigirá `name.trim()` no vacío y `kind` dentro del conjunto permitido por el dominio.
- La recarga de categorías tras alta será inmediata para que presupuestos, reglas recurrentes y otras pantallas que dependen del catálogo mantengan coherencia en la misma sesión.

## Dependencias y constraints

- El contrato de categorías ya existe en `@family-finance/domain` y el backend ya expone lectura por `GET /settings/categories`.
- El repositorio usa `WorkspaceData` completo como fuente de persistencia, así que el alta debe respetar el modelo actual sin introducir migraciones de esquema.
- La feature debe cerrar con `npm run typecheck`, `npm run test` y `./init.sh` en verde.

## Alternativa descartada

- Editar categorías exclusivamente a través del flujo de backup/import.
  Motivo: técnicamente evita añadir endpoints, pero es demasiado indirecto para una operación cotidiana y rompe la expectativa de gestión normal desde la UI.
