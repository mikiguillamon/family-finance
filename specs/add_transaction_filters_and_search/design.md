# Design

## Objetivo técnico

Añadir filtros y búsqueda de texto a la vista de movimientos, reutilizando el contrato actual de backend y manteniendo el comportamiento por defecto cuando no haya filtros.

## Dirección propuesta

- Extender `src/frontend/src/app/api.ts` para aceptar filtros opcionales en `api.transactions`.
- Añadir en `TransactionsPage` controles para:
  - año
  - mes
  - tipo
  - búsqueda por descripción
- La búsqueda por descripción se resolverá en cliente sobre el resultado filtrado del backend para evitar cambios de contrato innecesarios.
- Los filtros de año, mes y tipo se enviarán al backend usando query params.

## Archivos a tocar

- `src/frontend/src/app/api.ts`
- `src/frontend/src/pages/TransactionsPage.tsx`
- `src/frontend/src/styles/app.css`

## Alternativa descartada

- Añadir búsqueda textual al backend.
  - Se descarta en esta iteración porque el valor inmediato ya se obtiene filtrando en cliente sobre un dataset pequeño.
