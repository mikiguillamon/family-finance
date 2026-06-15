# Family Finance Platform

Monorepo inicial para una app SaaS de finanzas familiares con:

- `src/frontend`: frontend React + Vite + TypeScript
- `src/backend`: backend NestJS + TypeScript
- `src/shared/domain`: tipos de dominio, contratos y utilidades compartidas

## Estado de esta implementación

Esta entrega crea una base funcional de v1:

- Shell web con módulos de dashboard, movimientos, metas, presupuestos, reportes y ajustes
- API propia desacoplada del frontend
- Contratos multi-workspace
- Repositorio abstracto `FinanceRepository`
- Proveedor local persistido en JSON con estructura alineada a Google Sheets
- Adaptadores funcionales para `google-sheets` y `postgres`
- Seed inicial derivado del workbook y de los HTML de referencia
- Importación real de movimientos por CSV/XLSX
- Bootstrap explícito de Google Sheets hacia Postgres

## Arranque

1. Instalar dependencias:

```bash
npm install
```

2. Lanzar backend:

```bash
npm run dev:backend
```

3. Lanzar frontend:

```bash
npm run dev:frontend
```

4. O lanzar ambos a la vez:

```bash
npm run dev
```

5. Verificar el adaptador de Google Sheets:

```bash
npm run verify:google-sheets
```

6. Verificar el adaptador de Postgres:

```bash
npm run verify:postgres
```

## Variables esperadas

Crear `src/backend/.env` si se quiere cambiar el proveedor:

```bash
HOST=0.0.0.0
PORT=4000
DATA_PROVIDER=local-json
DATA_FILE=src/backend/data/sheets-db.json
GOOGLE_SHEETS_SPREADSHEET_ID=
GOOGLE_SERVICE_ACCOUNT_EMAIL=
GOOGLE_PRIVATE_KEY=
DATABASE_URL=
```

Crear `src/frontend/.env` si se quiere apuntar a otra API:

```bash
VITE_API_BASE_URL=http://localhost:4000
```

Valores soportados de `DATA_PROVIDER`:

- `local-json` para desarrollo local
- `google-sheets` para el adaptador real de Sheets
- `postgres` para usar PostgreSQL como persistencia activa

## Importadores disponibles

### 1. Importador de movimientos CSV/XLSX

La app ya soporta:

- preview real de CSV/XLSX en `Movimientos`
- importación persistente de las filas válidas
- detección de duplicados e invalidaciones antes de guardar

Flujo:

1. Abre `Movimientos`.
2. Sube un `.csv` o `.xlsx`.
3. Pulsa `Ejecutar preview`.
4. Revisa válidas, duplicados y errores.
5. Pulsa `Importar filas válidas`.

### 2. Bootstrap Google Sheets -> Postgres

La app ya soporta un bootstrap explícito para copiar el `WorkspaceData` canónico desde Google Sheets hacia PostgreSQL.

Flujo:

1. Despliega el backend con `DATA_PROVIDER=postgres`.
2. Configura también las credenciales de Google Sheets en ese mismo backend.
3. En `Configuración > Proveedor de datos`, pulsa `Bootstrap Google Sheets -> Postgres`.
4. La app importará los workspaces accesibles por el usuario autenticado y mostrará un resumen.

## Decisiones importantes

- El frontend nunca toca Google Sheets directamente.
- Todo se resuelve por `workspaceId`.
- La estructura del JSON local replica el shape que después debe mapearse a hojas de Google Sheets o tablas Postgres.
- El adaptador de Google Sheets usa una pestaña por colección del `WorkspaceData` canónico.

## Coolify

Despliegue recomendado: tres servicios en Coolify.

- 1 base de datos PostgreSQL gestionada por Coolify
- 1 servicio backend Node/NestJS
- 1 servicio frontend estático con Nginx/Vite

- Frontend:
  - Dockerfile: `src/frontend/Dockerfile`
  - Build context: raíz del repositorio
  - Variable requerida: `VITE_API_BASE_URL`
- Backend:
  - Dockerfile: `src/backend/Dockerfile`
  - Build context: raíz del repositorio
  - Variables mínimas: `HOST`, `PORT`, `DATA_PROVIDER`
  - Variables extra según proveedor:
    - Google Sheets: `GOOGLE_SHEETS_SPREADSHEET_ID`, `GOOGLE_SERVICE_ACCOUNT_EMAIL`, `GOOGLE_PRIVATE_KEY`
    - Postgres: `DATABASE_URL`

La URL pública del frontend debe apuntar a la URL pública del backend mediante `VITE_API_BASE_URL`.

## Despliegue recomendado en Coolify

### A. Crear la base de datos Postgres

1. En Coolify crea un recurso `PostgreSQL`.
2. Guarda la `DATABASE_URL` interna que te entregue Coolify.
3. No hace falta crear tablas manualmente:
   el backend crea el esquema base automáticamente al arrancar.

### B. Crear el servicio backend

1. Crea una aplicación desde este repositorio.
2. Selecciona `Dockerfile`.
3. Usa:
   - Dockerfile path: `src/backend/Dockerfile`
   - Build context: `/`
4. Variables recomendadas:

```bash
HOST=0.0.0.0
PORT=4000
DATA_PROVIDER=postgres
DATABASE_URL=postgresql://...
GOOGLE_SHEETS_SPREADSHEET_ID=...
GOOGLE_SERVICE_ACCOUNT_EMAIL=...
GOOGLE_PRIVATE_KEY=-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----
```

Notas:

- `DATA_FILE` no es necesario si el proveedor activo es `postgres`.
- Mantén las credenciales de Google Sheets en el backend si vas a ejecutar el bootstrap inicial o futuras resincronizaciones.

### C. Crear el servicio frontend

1. Crea otra aplicación desde el mismo repositorio.
2. Selecciona `Dockerfile`.
3. Usa:
   - Dockerfile path: `src/frontend/Dockerfile`
   - Build context: `/`
4. Define el build arg o variable:

```bash
VITE_API_BASE_URL=https://tu-backend-publico.tudominio.com
```

### D. Secuencia recomendada de puesta en marcha

1. Despliega Postgres.
2. Despliega backend con `DATA_PROVIDER=postgres`.
3. Comprueba que el backend arranca correctamente.
4. Despliega frontend apuntando al backend público.
5. Entra en la app y abre `Configuración > Proveedor de datos`.
6. Ejecuta `Bootstrap Google Sheets -> Postgres`.
7. Verifica que aparecen workspaces, cuentas, transacciones, presupuestos y metas.

### E. Qué hace el bootstrap

El bootstrap:

- lee los workspaces accesibles desde Google Sheets
- carga el `WorkspaceData` canónico por workspace
- lo persiste en PostgreSQL
- devuelve un resumen con cuentas de transacciones, cuentas, presupuestos y metas por workspace

### F. Validación posterior al despliegue

Después del bootstrap, comprueba:

1. `Dashboard` carga datos reales.
2. `Movimientos` muestra el histórico.
3. `Configuración > Cuentas` lista saldos.
4. `Presupuestos`, `Metas` y `Reportes` responden sobre Postgres.
5. El importador CSV/XLSX crea movimientos nuevos en la base de datos.
