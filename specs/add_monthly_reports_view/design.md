# Design

## Objetivo técnico

Exponer en la pantalla de reportes tanto el resumen anual parametrizable como el detalle mensual ya disponible en backend.

## Archivos a tocar

- `src/frontend/src/app/api.ts`
- `src/frontend/src/pages/ReportsPage.tsx`

## Dirección propuesta

- Añadir `api.monthlyReport(workspaceId, month)`.
- Introducir estados `year` y `month` en `ReportsPage`.
- Recargar el reporte anual cuando cambie `year`.
- Cargar y renderizar el reporte mensual en una sección independiente con tabla de presupuesto vs real.

## Alternativa descartada

- Fusionar anual y mensual en un único endpoint nuevo.
  No es necesario porque el backend ya separa correctamente ambas lecturas.
