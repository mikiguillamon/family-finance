# Design

## Objetivo técnico

Sustituir la preview stub de importación por un parser real de CSV/XLSX que devuelva filas válidas, errores de validación y duplicados detectados contra el workspace activo.

## Archivos a tocar

- `src/shared/domain/src/index.ts`
- `src/backend/src/common/finance.service.ts`
- `src/backend/src/modules/transactions/transactions.controller.ts`
- `src/backend/src/infrastructure/repositories/workspace-data.repository.ts` si se requiere lectura auxiliar
- `src/frontend/src/app/api.ts`
- `src/frontend/src/pages/TransactionsPage.tsx`
- `tests/api.integration.test.mjs`
- dependencias root o backend para lectura XLSX

## Firmas nuevas o modificadas

- Nueva respuesta tipada para preview de importación con:
  - filas válidas
  - errores
  - duplicados
- `POST /transactions/import` pasará de stub a aceptar contenido real del archivo.

## Decisiones técnicas y tradeoffs

- La feature se limita a parsear y revisar; no persistirá transacciones importadas todavía.
- El dedupe será básico y determinista, apoyado en combinación de fecha, descripción, importe y tipo.
- El mapeo inicial asumirá encabezados simples (`date`, `description`, `amount`, `type`, `categoryId`, etc.) con una capa razonable de alias.

## Constraints del repositorio

- Ya existe una preview UI y un endpoint placeholder.
- La verificación debe seguir funcionando sin depender de servicios externos.
- El repo ya soporta lectura y filtrado de transacciones por workspace.

## Alternativa descartada

- Implementar importación persistente completa en el mismo corte.
  Se descarta porque mezcla parsing, revisión y commit, y merece una feature separada con confirmación explícita.
