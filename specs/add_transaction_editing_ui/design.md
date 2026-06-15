# Design

## Objetivo técnico

Completar el ciclo operativo de movimientos permitiendo editar registros ya creados desde la misma página de transacciones.

## Archivos a tocar

- `src/frontend/src/app/api.ts`
- `src/frontend/src/pages/TransactionsPage.tsx`
- `tests/api.integration.test.mjs`

## Dirección propuesta

- Añadir `api.updateTransaction(...)` usando el endpoint backend ya existente.
- Mantener un estado local `editingTransactionId` y un formulario de edición separado del alta.
- Rellenar el formulario al pulsar editar y recargar la lista tras guardar.

## Alternativa descartada

- Hacer edición inline por celda dentro de la tabla.
  Tiene peor coste/beneficio aquí y complica el control de estado y validación.
