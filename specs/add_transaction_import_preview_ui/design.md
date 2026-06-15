# Design

## Objetivo técnico

Dar una entrada visible a la preview de importación para que la operativa futura de CSV/XLSX tenga una base ya usable en la UI.

## Archivos a tocar

- `src/frontend/src/app/api.ts`
- `src/frontend/src/pages/TransactionsPage.tsx`

## Dirección propuesta

- Añadir `api.transactionImportPreview(...)`.
- Crear una sección en movimientos con un formulario simple `filename` + `rows`.
- Mostrar el resultado del preview en la misma página usando el payload devuelto por backend.

## Alternativa descartada

- Intentar implementar el parser real de CSV/XLSX en esta iteración.
  Aún no existe el diseño de validación, mapeo y deduplicación, así que sería prematuro.
