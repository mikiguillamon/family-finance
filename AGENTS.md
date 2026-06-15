# AGENTS.md

Este repositorio usa Spec Driven Development (SDD) con estado persistente en disco, una sola feature activa a la vez y un flujo Git obligatorio basado en ramas por feature.

## Punto de entrada

Lee en este orden antes de trabajar:

1. `progress/current.md`
2. `feature_list.json`
3. `docs/specs.md`
4. `docs/verification.md`
5. `docs/architecture.md`
6. `docs/conventions.md`
7. `CHECKPOINTS.md`
8. `specs/<feature>/` si ya existe una feature asignada

## Mapa de navegación progresiva para Codex

- Estado actual: `progress/current.md`
- Historial de bootstrap y verificaciones: `progress/history.md`
- Cola de trabajo y estados: `feature_list.json`
- Reglas del flujo SDD: `docs/specs.md`
- Arquitectura real del proyecto: `docs/architecture.md`
- Convenciones observadas del repo: `docs/conventions.md`
- Comandos y criterio de cierre: `docs/verification.md`
- Specs por feature: `specs/<feature>/requirements.md`, `specs/<feature>/design.md`, `specs/<feature>/tasks.md`
- Prompt de bootstrap del sistema SDD: `docs/prompts/init_harness_sdd_prompt.md`

## Anchors operativos

- Rama estable: `main`
- Una feature implementable a la vez: `feature_list.json`
- Regla de ramas: una rama Git separada por feature antes de tocar código
- Regla de merge: no fusionar a `main` hasta que `./init.sh` pase y no haya regresiones observables
- Remoto canónico: `origin`

## Flujo obligatorio

`pending -> spec_author -> spec_ready -> aprobacion humana -> in_progress -> implementer -> reviewer -> done`

## Flujo Git obligatorio

`main -> feature/<feature-id> -> verificacion completa -> merge a main`

Reglas duras:

- `main` solo contiene estado verificado.
- Toda feature nueva se implementa en una rama separada `feature/<feature-id>` o equivalente inequívoco.
- Antes de fusionar con `main` deben pasar como mínimo `npm run typecheck`, `npm run test` y `./init.sh`.
- Si una feature toca despliegue, importación de datos o persistencia, también debe revisarse manualmente el flujo afectado antes del merge.
- No se trabaja directamente sobre `main` salvo tareas administrativas explícitas como bootstrap Git inicial o documentación transversal del harness.

Reglas duras:

- El `leader` no implementa código.
- El `spec_author` no toca `apps/`, `packages/`, `src/`, `app/`, `lib/` ni tests.
- El `spec_author` crea exactamente:
  - `specs/<feature>/requirements.md`
  - `specs/<feature>/design.md`
  - `specs/<feature>/tasks.md`
- `requirements.md` usa EARS estricto con IDs `R1`, `R2`, etc.
- Cada `R<n>` debe mapear a al menos una verificación concreta.
- `design.md` debe nombrar archivos a tocar, firmas nuevas, decisiones técnicas y al menos una alternativa descartada.
- `tasks.md` debe contener tareas discretas con checkboxes y referencia a los `R<n>` que cubre cada tarea.
- El `leader` debe parar en `spec_ready` y pedir aprobación humana antes de cualquier cambio en código.
- El `implementer` solo trabaja tras aprobación humana y contra el spec aprobado.
- El `reviewer` rechaza si falta trazabilidad `R<n> -> test`, si quedan tasks sin marcar o si `./init.sh` falla.
- Los subagentes escriben resultados en disco y devuelven solo referencias, por ejemplo:
  - `spec_ready -> specs/<feature>/`
  - `APPROVED -> progress/review_<feature>.md`

## Reglas de operación

- Mantén como máximo una feature en `in_progress`.
- Toda feature nueva de producto debe usar `"sdd": true`.
- No cierres una feature de producto como `done` sin verificación ejecutable verde.
- No abras una nueva implementación de feature sobre `main`; crea antes su rama Git dedicada.
- Si falta contexto del repositorio, documenta `Unknown` o un `TODO` explícito en el archivo correcto.
- No inventes comandos. Usa `harness.config.json` como fuente de verdad para verificación.

## Cómo arrancar una nueva iteración

1. Ejecuta `./init.sh`.
2. Revisa la primera feature no cerrada en `feature_list.json`.
3. Crea o cambia a la rama `feature/<feature-id>` antes de implementar código si la iteración va más allá de spec.
4. Si está en `pending` y `sdd` es `true`, genera solo los tres documentos de spec y para en `spec_ready`.
5. Espera aprobación humana.
6. Solo entonces implementa y verifica.
