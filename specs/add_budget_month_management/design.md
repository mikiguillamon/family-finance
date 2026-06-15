# Design

## Objetivo técnico

Eliminar el mes fijo en la pantalla de presupuestos y hacer que la página opere sobre un mes seleccionado por el usuario.

## Archivos a tocar

- `src/frontend/src/pages/BudgetsPage.tsx`

## Dirección propuesta

- Añadir estado local `selectedMonth`.
- Hacer que `api.budgets` se invoque con el mes seleccionado.
- Sincronizar el formulario de alta con el mes activo.
- Añadir un resumen simple con el total planificado del mes.

## Alternativa descartada

- Añadir un endpoint nuevo de backend para "mes actual".
  No aporta valor aquí porque la API ya soporta filtrar por mes y el problema es puramente de interfaz.
