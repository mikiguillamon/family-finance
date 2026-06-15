# Design

## Objetivo técnico

Exponer las cuentas del workspace activo en configuración y permitir ajustar su saldo actual usando los endpoints ya existentes.

## Archivos a tocar

- `src/frontend/src/app/api.ts`
- `src/frontend/src/pages/SettingsPage.tsx`

## Dirección propuesta

- Añadir métodos `accounts(workspaceId)` y `updateAccountBalance(...)` al cliente API.
- Cargar cuentas en `SettingsPage` junto con el resto de datos operativos.
- Renderizar una lista con nombre, tipo, moneda, liquidez y un input numérico por cuenta.
- Guardar saldo por cuenta con un botón explícito y refrescar la lista tras la actualización.

## Alternativa descartada

- Crear una página nueva de navegación solo para cuentas.
  Para esta iteración añade más fricción y no aporta separación funcional suficiente frente a la sección de configuración.
