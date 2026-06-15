# Tasks

- [x] Implementar la selección real del token `"FinanceRepository"` por `env.dataProvider` sin alterar el comportamiento de `local-json` (R1, R5)
- [x] Completar `GoogleSheetsFinanceRepository` para que implemente el contrato `FinanceRepository` completo (R3, R4, R6)
- [x] Añadir helpers internos para cargar y persistir pestañas de Google Sheets como `WorkspaceData` canónico (R3, R4)
- [x] Validar `GOOGLE_SHEETS_SPREADSHEET_ID`, `GOOGLE_SERVICE_ACCOUNT_EMAIL` y `GOOGLE_PRIVATE_KEY` al inicializar el proveedor (R2)
- [x] Definir el mapping estable entre tabs, cabeceras y campos del dominio documentado por el JSON local (R3, R4)
- [x] Añadir verificación ejecutable específica del adaptador de Sheets con casos de lectura, escritura y fallo de configuración (R2, R3, R4, R6)
- [x] Verificar que `npm run typecheck` y `npm run build` siguen verdes (R1, R3, R5)
- [x] Verificar que `npm run smoke` y `./init.sh` siguen verdes con `DATA_PROVIDER=local-json` (R5)
