# Design

## Objetivo técnico

Implementar un adaptador Postgres detrás de `FinanceRepository`, conectado por `DATA_PROVIDER`, reutilizando el contrato del dominio y manteniendo intactas las respuestas públicas de la API.

## Estado actual observado

- `src/backend/src/infrastructure/repositories/postgres.repository.ts` es un stub vacío.
- `src/backend/src/app.module.ts` ya selecciona proveedor por `env.dataProvider`, pero solo implementa `local-json` y `google-sheets`.
- Existe una abstracción común en `WorkspaceDataRepository` que centraliza la lógica del repositorio sobre `WorkspaceData`.
- No existe hoy configuración de conexión, esquema SQL ni verificación específica de Postgres.

## Dirección propuesta

### Selección de proveedor

Se ampliará la factoría del token `"FinanceRepository"` para soportar:

- `local-json`
- `google-sheets`
- `postgres`

### Estrategia de persistencia

El adaptador Postgres deberá cargar y guardar el `WorkspaceData` canónico sobre tablas SQL normalizadas equivalentes a los agregados actuales:

- users
- workspaces
- memberships
- invitations
- categories
- accounts
- transactions
- goals
- goal_contributions
- budgets
- recurring_rules
- snapshots
- imports
- audit_log
- fx_rates

En esta feature se priorizará una implementación correcta y transaccional. No se buscará optimización agresiva mientras el contrato funcional siga siendo estable.

### Enfoque de implementación

El repositorio Postgres debería apoyarse en una capa de gateway SQL o cliente DB aislado del repositorio, para que la verificación ejecutable no dependa de una base de datos real del entorno local.

El repositorio reutilizará la semántica de `WorkspaceDataRepository` cuando sea viable, cargando un `WorkspaceData` completo o segmentado y persistiendo cambios de forma transaccional.

### Configuración

La feature necesitará un contrato explícito para variables como:

- `DATABASE_URL` o equivalente
- opciones de pool mínimas

Si falta configuración, el proveedor debe fallar en bootstrap.

### Verificación ejecutable

Se añadirá un script de verificación específico del adaptador Postgres que cubra:

- error de configuración
- lectura del modelo canónico
- persistencia de escrituras clave
- conservación del comportamiento de `local-json` y `google-sheets`

## Archivos a tocar

- [src/backend/src/app.module.ts](/Users/mikiguillamon/ZZ_Dev/Family%20Finance/Finance%20Dashboard/src/backend/src/app.module.ts)
- [src/backend/src/config/env.ts](/Users/mikiguillamon/ZZ_Dev/Family%20Finance/Finance%20Dashboard/src/backend/src/config/env.ts)
- [src/backend/src/infrastructure/repositories/postgres.repository.ts](/Users/mikiguillamon/ZZ_Dev/Family%20Finance/Finance%20Dashboard/src/backend/src/infrastructure/repositories/postgres.repository.ts)
- [README.md](/Users/mikiguillamon/ZZ_Dev/Family%20Finance/Finance%20Dashboard/README.md)
- [src/backend/.env.example](/Users/mikiguillamon/ZZ_Dev/Family%20Finance/Finance%20Dashboard/src/backend/.env.example)
- `scripts/` verification entrypoint for Postgres

## Firmas nuevas o modificadas

- `PostgresFinanceRepository` pasará a implementar `FinanceRepository`
- se añadirá un gateway o cliente interno para acceso SQL
- la factoría de `"FinanceRepository"` incluirá la rama `postgres`

No se prevén cambios en:

- endpoints HTTP
- tipos exportados por `src/shared/domain`
- payloads del frontend

## Decisiones técnicas y tradeoffs

1. Mantener `FinanceRepository` como contrato único.
   - Ventaja: la API no cambia al variar el backend.
   - Coste: el adaptador SQL debe mapear todo el modelo existente.

2. Favorecer verificación con gateway determinista o fixture.
   - Ventaja: evita bloquear la feature por no tener un servidor Postgres real en este entorno.
   - Coste: no sustituye una prueba final contra una base real.

3. Exigir transacciones para escrituras compuestas.
   - Ventaja: reduce riesgo de corrupción parcial.
   - Coste: mayor complejidad en el gateway SQL.

## Dependencias y constraints existentes

- Solo puede haber una feature `in_progress`.
- La feature no puede cerrarse sin verificación ejecutable.
- `./init.sh` debe seguir verde con los proveedores ya implementados.
- El entorno actual no garantiza un daemon ni servicios externos accesibles, así que la verificación local debe ser determinista y autocontenida.

## Alternativa descartada

### Crear una API separada solo para Postgres

Descartada.

Motivo:

- duplicaría lógica de negocio;
- rompería la abstracción existente de `FinanceRepository`;
- aumentaría el coste de mantenimiento sin aportar valor funcional al usuario final.
