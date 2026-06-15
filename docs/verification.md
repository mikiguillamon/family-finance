# Verification

## Executable Entry Point

- Comando principal del harness: `./init.sh`
- Validador estructural: `python3 scripts/validate_harness.py`

## What `./init.sh` Enforces

1. `python3` disponible
2. archivos base del harness presentes
3. `feature_list.json` válido
4. toda feature SDD en `spec_ready`, `in_progress` o `done` tiene sus tres archivos de spec
5. no hay más de una feature `in_progress`
6. toda feature SDD `done` tiene todas las tasks marcadas `[x]`
7. ejecuta los comandos reales configurados en `harness.config.json`

## Detected Commands

- Setup: no ejecutado por el harness
  - `README.md` documenta `npm install`, pero se deja fuera del bootstrap automático por ser dependiente de red/estado local.
- Format check: `npm run format:check`
- Lint: `npm run lint`
- Typecheck: `npm run typecheck`
- Test: `npm run test`
- Build: `npm run build`
- Smoke: `npm run smoke`

El smoke actual valida:

- artefacto de frontend compilado presente
- bootstrap del backend compilado en modo `SKIP_LISTEN=1`
- resolución correcta del entrypoint de producción

## Closure Policy

- Las features SDD de producto requieren tests o verificación ejecutable concreta para cerrarse.
- El baseline actual ya dispone de `npm run test` como verificación ejecutable mínima.
- El baseline actual dispone además de `npm run lint` y `npm run format:check`.
- El baseline del proyecto existente solo puede quedar `done` si el harness y los comandos detectados pasan.
- Antes de fusionar una rama de feature a `main`, como mínimo deben pasar `npm run typecheck`, `npm run test` y `./init.sh`.
