# Design

## Objetivo técnico

Quitar el año fijo del dashboard y permitir navegar el resumen analítico por ejercicio.

## Archivos a tocar

- `src/frontend/src/pages/DashboardPage.tsx`

## Dirección propuesta

- Añadir estado local `year`.
- Pasar `year` a `api.dashboard(...)`.
- Renderizar un selector simple junto al selector de moneda.

## Alternativa descartada

- Derivar el año automáticamente del último movimiento.
  Eso reduce control operativo y complica el comportamiento esperado de la vista.
