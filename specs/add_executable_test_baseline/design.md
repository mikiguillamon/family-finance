# Design

## Objetivo técnico

Eliminar el estado `test: Unknown` del harness añadiendo una base mínima de tests ejecutables sin incorporar dependencias nuevas ni requerir red.

## Archivos a tocar

- `package.json`
- `harness.config.json`
- `docs/verification.md`
- `progress/current.md`
- `scripts/test.mjs`
- `tests/api.integration.test.mjs`

## Dirección propuesta

- Añadir script raíz `npm run test`.
- Implementar un runner en Node que compile workspaces y ejecute `node --test`.
- Añadir un test de integración backend que:
  - copie `src/backend/data/sheets-db.json` a un archivo temporal
  - levante el backend compilado apuntando a esa copia
  - valide lectura de sesión/dashboard/backup y mutaciones controladas de transacciones/cuentas
- Conectar `npm run test` en `harness.config.json`.

## Alternativa descartada

- Introducir Vitest/Jest en esta iteración.
  Aporta más superficie de configuración y depende de instalar nuevas herramientas cuando Node 22 ya permite un baseline útil con `node:test`.
