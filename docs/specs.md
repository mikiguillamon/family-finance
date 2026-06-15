# Specs

## Mandatory SDD Flow

`pending -> spec_author -> spec_ready -> aprobacion humana -> in_progress -> implementer -> reviewer -> done`

## Mandatory Git Flow

`main -> feature/<feature-id> -> verify -> merge main`

## Roles

- `leader`
  - Coordina el flujo
  - Selecciona la siguiente feature
  - No implementa código
  - Debe parar en `spec_ready` y pedir aprobación humana
- `spec_author`
  - Solo trabaja en documentación de spec
  - No toca `apps/`, `packages/`, `src/`, `app/`, `lib/` ni tests
  - Crea exactamente:
    - `specs/<feature>/requirements.md`
    - `specs/<feature>/design.md`
    - `specs/<feature>/tasks.md`
- `implementer`
  - Solo trabaja después de aprobación humana
  - Solo implementa contra el spec aprobado
  - Implementa en rama separada de `main`
- `reviewer`
  - Rechaza si falta trazabilidad `R<n> -> test`
  - Rechaza si hay tasks sin marcar
  - Rechaza si `./init.sh` falla
  - Rechaza si la feature no demuestra verificación suficiente antes de merge a `main`
- `explorer`
  - Reúne contexto del repo sin mutar código

## Requirements Format

`requirements.md` usa EARS estricto:

- `R1. WHEN <trigger> THEN the system SHALL <observable behavior>.`
- `R2. IF <condition> THEN the system SHALL <observable behavior>.`
- `R3. WHILE <state> THE system SHALL <observable behavior>.`
- `R4. WHERE <feature variant> THE system SHALL <observable behavior>.`

Reglas:

- Usa IDs secuenciales `R1`, `R2`, `R3`, etc.
- Cada requisito debe ser verificable.
- Cada requisito debe mapear a al menos un test concreto o verificación ejecutable definida.

## Design Format

`design.md` debe incluir como mínimo:

- objetivo técnico
- archivos a tocar
- firmas nuevas o modificadas
- decisiones técnicas y tradeoffs
- dependencias o constraints existentes del repositorio
- al menos una alternativa descartada y el motivo

## Tasks Format

`tasks.md` debe incluir:

- tareas discretas con checkboxes Markdown
- referencia a los `R<n>` que cubre cada tarea
- tareas de implementación y de verificación separadas cuando aplique

Ejemplo de línea válida:

- `[ ] Implement API endpoint X (R1, R3)`

## Approval Gate

- Una feature `sdd: true` puede pasar de `pending` a `spec_ready` sin tocar código.
- Una feature `sdd: true` no puede pasar a `in_progress` sin aprobación humana explícita.
- Una feature `sdd: true` debe implementarse en una rama Git dedicada antes de tocar `src/`, `app/`, `lib/` o tests.
- Una feature no puede pasar a `done` sin:
  - trazabilidad de requisitos a verificación
  - tasks completas `[x]`
  - `./init.sh` verde
  - evidencia de que la rama de feature puede fusionarse en `main` sin regresión observable

## Subagent Output Contract

Los subagentes deben escribir resultados en disco y devolver solo referencias:

- `spec_ready -> specs/<feature>/`
- `context_ready -> progress/current.md`
- `review_complete -> progress/review_<feature>.md`
