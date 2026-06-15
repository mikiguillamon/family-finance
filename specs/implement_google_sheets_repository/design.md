# Design

## Objetivo técnico

Implementar un adaptador real de Google Sheets detrás de `FinanceRepository`, conectado por `DATA_PROVIDER`, manteniendo intactos los contratos del dominio y el comportamiento del proveedor local actual.

## Estado actual observado

- `src/backend/src/app.module.ts` fija `LocalJsonFinanceRepository` para el token `"FinanceRepository"`.
- `src/backend/src/infrastructure/repositories/google-sheets.repository.ts` es un stub vacío.
- `src/backend/data/sheets-db.json` ya representa la forma canónica de `WorkspaceData`.
- `README.md` y `src/backend/.env.example` ya anuncian soporte futuro para:
  - `DATA_PROVIDER=google-sheets`
  - `GOOGLE_SHEETS_SPREADSHEET_ID`
  - `GOOGLE_SERVICE_ACCOUNT_EMAIL`
  - `GOOGLE_PRIVATE_KEY`

## Dirección propuesta

### Selección de proveedor

Se introducirá una factoría o provider explícito para `"FinanceRepository"` que seleccione:

- `LocalJsonFinanceRepository` cuando `env.dataProvider === "local-json"`
- `GoogleSheetsFinanceRepository` cuando `env.dataProvider === "google-sheets"`

La feature no tocará todavía `postgres`.

### Modelo de persistencia en Sheets

Google Sheets usará una pestaña por colección principal del `WorkspaceData` actual:

- `users`
- `workspaces`
- `memberships`
- `invitations`
- `categories`
- `accounts`
- `transactions`
- `goals`
- `goalContributions`
- `budgets`
- `recurringRules`
- `snapshots`
- `imports`
- `auditLog`
- `fxRates`

Cada pestaña almacenará una cabecera estable derivada de las propiedades del contrato de dominio. Las filas se leerán como registros planos y se reconstruirán a tipos del dominio en memoria antes de aplicar la lógica existente del repositorio.

### Estrategia de implementación

La implementación reutilizará el comportamiento del proveedor local como referencia funcional:

1. cargar todo el spreadsheet en una estructura `WorkspaceData`
2. ejecutar la lógica de consulta o mutación sobre esa estructura
3. persistir solo las pestañas afectadas cuando la operación sea de escritura

Esto prioriza corrección funcional sobre optimización. No se intentará en esta iteración un acceso incremental fino por celda.

### Validación de configuración

El adaptador validará en bootstrap:

- `GOOGLE_SHEETS_SPREADSHEET_ID`
- `GOOGLE_SERVICE_ACCOUNT_EMAIL`
- `GOOGLE_PRIVATE_KEY`

Si falta alguno, el provider fallará con un error claro y no arrancará en modo ambiguo.

### Verificación ejecutable

Se añadirá un script de verificación específico del repositorio que:

- use un fixture determinista de spreadsheet o una abstracción mock del cliente de Sheets
- verifique lectura completa al contrato `WorkspaceData`
- verifique operaciones de escritura clave
- verifique errores de configuración

El harness general seguirá usando `npm run smoke` para proteger `local-json`, pero la feature necesitará además esta verificación específica antes de cerrarse como `done`.

## Archivos a tocar

- [src/backend/src/app.module.ts](/Users/mikiguillamon/ZZ_Dev/Family%20Finance/Finance%20Dashboard/src/backend/src/app.module.ts)
- [src/backend/src/config/env.ts](/Users/mikiguillamon/ZZ_Dev/Family%20Finance/Finance%20Dashboard/src/backend/src/config/env.ts)
- [src/backend/src/infrastructure/repositories/google-sheets.repository.ts](/Users/mikiguillamon/ZZ_Dev/Family%20Finance/Finance%20Dashboard/src/backend/src/infrastructure/repositories/google-sheets.repository.ts)
- [src/backend/src/infrastructure/repositories/local-json.repository.ts](/Users/mikiguillamon/ZZ_Dev/Family%20Finance/Finance%20Dashboard/src/backend/src/infrastructure/repositories/local-json.repository.ts)
- [README.md](/Users/mikiguillamon/ZZ_Dev/Family%20Finance/Finance%20Dashboard/README.md)
- [src/backend/.env.example](/Users/mikiguillamon/ZZ_Dev/Family%20Finance/Finance%20Dashboard/src/backend/.env.example)
- `scripts/` verification entrypoint for the adapter
- `harness.config.json` only if a stable executable verification command is added at root level

## Firmas nuevas o modificadas

- `GoogleSheetsFinanceRepository` pasará a implementar `FinanceRepository`
- se añadirá un cliente o helper interno para:
  - cargar pestañas como registros tipados
  - escribir pestañas completas o parciales
- el token `"FinanceRepository"` pasará de `useClass` fijo a selección condicionada por `env.dataProvider`

No se prevén cambios en:

- endpoints HTTP
- contratos exportados por `src/shared/domain`
- payloads consumidos por frontend

## Decisiones técnicas y tradeoffs

1. Implementar el repositorio de Sheets como adaptación completa de `WorkspaceData`.
   - Ventaja: reutiliza el contrato existente y reduce divergencias funcionales.
   - Coste: más lecturas/escrituras por operación que una integración hiper-optimizada.

2. Mantener `LocalJsonFinanceRepository` como referencia y fallback local.
   - Ventaja: permite comparar comportamiento y conservar el smoke actual.
   - Coste: existen dos backends persistentes con lógica similar.

3. Validar configuración en bootstrap.
   - Ventaja: errores tempranos y claros.
   - Coste: el servicio no arranca con configuración incompleta, aunque el resto del código compile.

4. No introducir cambios en el frontend.
   - Ventaja: limita el riesgo a infraestructura backend.
   - Coste: la feature no expone UI específica para estado de conexión a Sheets.

## Dependencias y constraints existentes

- Solo puede haber una feature `in_progress`.
- La feature no puede cerrarse sin verificación ejecutable.
- `./init.sh` debe seguir verde con `DATA_PROVIDER=local-json`.
- El entorno actual ya depende de `googleapis`.
- La app actual no tiene suite formal de tests; habrá que añadir verificación ejecutable específica de esta feature.

## Alternativa descartada

### Conectar el frontend directamente a Google Sheets

Descartada.

Motivo:

- rompe el boundary actual entre frontend y backend;
- expone credenciales y complejidad de integración en el cliente;
- contradice la arquitectura ya documentada del proyecto.
