## Objetivo técnico

Convertir `Movimientos` en una mesa operativa real en lugar de una pantalla lineal de alta y tabla básica. La iteración debe priorizar revisión rápida, corrección segura e importación con contexto, manteniendo la lógica de persistencia ya existente y sin abrir una segunda feature en paralelo.

## Archivos a tocar

- `feature_list.json`
- `progress/current.md`
- `src/shared/domain/src/index.ts`
- backend:
  - `src/backend/src/modules/transactions/transactions.controller.ts`
  - `src/backend/src/common/finance.service.ts`
- frontend:
  - `src/frontend/src/app/api.ts`
  - `src/frontend/src/pages/TransactionsPage.tsx`
  - `src/frontend/src/components/Ui.tsx` si hace falta soporte visual menor reutilizable
  - `src/frontend/src/styles/app.css`
- `tests/api.integration.test.mjs`

## Firmas nuevas o modificadas

- Extender `TransactionFilter` para soportar al menos parte del contexto operativo hoy resuelto en cliente:
  - `search?: string`
  - `accountId?: string`
  - `categoryId?: string`
- Añadir un agregado de dominio para el workspace de revisión, por ejemplo:
  - `TransactionsWorkspaceSummary`
  - `TransactionsWorkspaceFilters`
- Añadir un endpoint dedicado de soporte a la mesa operativa:
  - `GET /transactions/summary?workspaceId=...&year=YYYY&month=YYYY-MM&type=...&search=...`
- Mantener `GET /transactions`, `POST /transactions`, `PATCH /transactions/:id`, `POST /transactions/import` y `POST /transactions/import/execute` como rutas operativas base.

## Decisiones técnicas y tradeoffs

- El resumen operativo de `Movimientos` debe calcularse en backend para que filtros, contadores e importación compartan una sola fuente de verdad y escalen mejor que el filtrado puramente en cliente.
- La pantalla debe reorganizarse como una vista maestra-detalle con tres zonas claras: revisión/KPIs, importación y ledger editable. No hace falta introducir routing secundario por transacción en esta fase.
- La edición seguirá reutilizando el endpoint existente de `PATCH /transactions/:id`, pero el formulario debe exponer más contexto y no limitarse a fecha, descripción, importe y tipo.
- La importación no debe convertirse en un flujo separado: preview y ejecución deben convivir con la revisión diaria para que el operador pueda validar impacto y corregir rápido.
- Se priorizará densidad útil y legibilidad operativa antes que sofisticación visual. La mesa debe enseñar más contexto por fila sin convertir la pantalla en un wizard.

## Dependencias o constraints del repositorio

- Ya existe infraestructura funcional para alta, edición e importación de movimientos en backend y frontend; la feature debe reutilizar esos caminos.
- El shell actual ya reorganiza la app por decisiones financieras (`Inicio`, `Tesorería`, `Movimientos`, `Planificación`, `Patrimonio`, `Ajustes`), así que el rediseño debe mantener coherencia con esa narrativa.
- El repositorio exige trazabilidad SDD completa, una sola feature activa y verificación ejecutable verde antes de cerrar.
- Hay cambios locales no consolidados en el working tree actual; al pasar a implementación deberá hacerse desde una rama dedicada de feature y con cuidado de no mezclar trabajo previo.

## Alternativa descartada

- Resolver el rediseño solo con composición frontend sobre el array actual de transacciones y sin nuevo agregado backend.
  Motivo: funciona para el volumen actual, pero deja los contadores desacoplados del filtro real, obliga a duplicar reglas en React y escala peor si la mesa operativa crece en densidad, paginación o señales de importación.
