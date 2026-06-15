# CHECKPOINTS.md

Checklist operativa para cada feature:

1. `./init.sh` pasa antes de empezar.
2. `feature_list.json` mantiene una sola feature `in_progress`.
3. Si `sdd` es `true`, existen:
   - `specs/<feature>/requirements.md`
   - `specs/<feature>/design.md`
   - `specs/<feature>/tasks.md`
4. `requirements.md` usa EARS con `R1`, `R2`, etc.
5. `design.md` documenta archivos a tocar, firmas nuevas y una alternativa descartada.
6. `tasks.md` enlaza cada tarea con uno o más `R<n>`.
7. Antes de implementar, la feature debe estar en `spec_ready` y aprobada por una persona.
8. La implementación de una feature ocurre en una rama Git separada de `main`.
9. Antes de fusionar a `main`, deben pasar `npm run typecheck`, `npm run test` y `./init.sh`.
10. Antes de cerrar, todas las tasks deben estar `[x]`.
11. Antes de cerrar, deben pasar todos los comandos configurados en `harness.config.json`.

Checklist de bootstrap del harness:

1. `AGENTS.md` existe y refleja el flujo SDD.
2. `feature_list.json` es válido.
3. `docs/` describe arquitectura, convenciones, specs y verificación reales.
4. `.codex/` contiene configuración, hooks y perfiles de subagentes.
5. `scripts/validate_harness.py` e `init.sh` validan el estado del repositorio.
