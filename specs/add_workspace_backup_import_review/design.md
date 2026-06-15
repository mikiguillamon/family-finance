# Design

## Objetivo técnico

Completar el circuito de backup con una importación revisable y segura para el workspace activo.

## Archivos a tocar

- `src/shared/domain/src/index.ts`
- `src/backend/src/common/finance.service.ts`
- `src/backend/src/infrastructure/repositories/workspace-data.repository.ts`
- `src/backend/src/modules/workspaces/workspaces.controller.ts`
- `src/frontend/src/app/api.ts`
- `src/frontend/src/pages/SettingsPage.tsx`
- `tests/api.integration.test.mjs`

## Dirección propuesta

- Añadir una revisión backend que valide:
  - existencia de un único workspace en el backup
  - coincidencia con el workspace objetivo
  - resumen de volúmenes por colección
- Añadir una importación backend con confirmación explícita.
- Implementar la persistencia como reemplazo workspace-scoped de colecciones filtradas por `workspaceId`, manteniendo otros workspaces intactos.
- Añadir en UI carga de JSON, review del backup y botón de importación solo tras review válida.

## Alternativa descartada

- Importar el fichero directamente desde frontend sin revisión backend.
  Es más frágil, duplica validación y facilita errores destructivos.
