# Tasks

- [x] Ampliar la selección del token `"FinanceRepository"` para soportar `DATA_PROVIDER=postgres` sin romper `local-json` ni `google-sheets` (R1, R5)
- [x] Implementar `PostgresFinanceRepository` conforme al contrato `FinanceRepository` (R3, R4, R6)
- [x] Añadir un gateway o cliente interno para acceso SQL y persistencia transaccional (R3, R4)
- [x] Definir y validar la configuración mínima de conexión en bootstrap (R2)
- [x] Modelar el mapping entre tablas SQL y el `WorkspaceData` canónico (R3, R4)
- [x] Añadir verificación ejecutable específica del adaptador Postgres con lectura, escritura y fallo de configuración (R2, R3, R4, R6)
- [x] Verificar `npm run typecheck` y `npm run build` tras introducir el adaptador (R1, R3, R5)
- [x] Verificar `npm run smoke`, `npm run verify:google-sheets` y `./init.sh` para asegurar no regresión en los otros proveedores (R5)
