# Prompt de inicialización SDD para Codex

Actua como arquitecto de harness para Codex. Inicializa este repositorio con un harness de trabajo inspirado en `betta-tech/harness-sdd`, adaptado a Codex y al proyecto real que tienes delante.

Tu objetivo no es copiar plantillas sin pensar. Tu objetivo es dejar el proyecto preparado para trabajar con Spec Driven Development, estado persistente en disco, verificacion ejecutable, una sola feature a la vez, ramas Git por feature y subagentes especializados.

## Principio rector

Primero inspecciona. Luego adapta. Solo despues escribe archivos.

No inventes arquitectura, comandos, dependencias, convenciones, workflow Git ni features. Si algo no puede inferirse del repositorio, dejalo como `Unknown` o como `TODO` explicito en el archivo correcto.

## Paso 1: inspeccion obligatoria

Lee, si existen:

- `README.md`
- `AGENTS.md`, `CLAUDE.md`, `.cursorrules`, `.cursor/rules`, `.github/copilot-instructions.md`
- `package.json`, `pnpm-lock.yaml`, `yarn.lock`, `package-lock.json`
- `pyproject.toml`, `requirements.txt`, `setup.py`, `poetry.lock`
- `Cargo.toml`, `go.mod`, `Makefile`, `justfile`, `Taskfile.yml`
- `.github/workflows/*`
- `src/`, `app/`, `lib/`, `packages/`, `services/`
- `tests/`, `test/`, `__tests__/`, `spec/`
- `docs/`, `specs/`, `progress/`
- cualquier archivo de roadmap, TODO, backlog, issues exportadas o notas de producto.

Despues resume en `progress/current.md` lo que has detectado:

- stack principal
- carpetas de codigo
- carpetas de tests
- comandos de setup, lint, typecheck, test, build y smoke test
- convenciones existentes
- workflow Git existente o `Unknown`
- features o tareas pendientes inferidas

## Paso 2: crea o actualiza la estructura SDD

Crea o actualiza estos archivos sin destruir trabajo existente:

```text
AGENTS.md
CHECKPOINTS.md
feature_list.json
harness.config.json
init.sh
scripts/validate_harness.py
progress/current.md
progress/history.md
docs/architecture.md
docs/conventions.md
docs/specs.md
docs/verification.md
docs/prompts/init_harness_sdd_prompt.md
specs/.gitkeep
.codex/config.toml
.codex/hooks.json
.codex/agents/leader.toml
.codex/agents/spec_author.toml
.codex/agents/implementer.toml
.codex/agents/reviewer.toml
.codex/agents/explorer.toml
```

Si algun archivo ya existe, fusiona. No lo reemplaces a ciegas.

Reglas de fusion:

1. `AGENTS.md`: conserva instrucciones existentes y añade anchors operativos, mapa de navegacion progresiva para Codex y reglas Git.
2. `feature_list.json`: conserva features existentes. Normaliza estados a `pending`, `spec_ready`, `in_progress`, `done`, `blocked`.
3. `harness.config.json`: rellena comandos reales detectados. Si no estas seguro, deja arrays vacios y anota el motivo.
4. `docs/architecture.md`: describe la arquitectura real. Si el proyecto esta vacio, deja una arquitectura minima provisional y marcala como revisable.
5. `docs/conventions.md`: deriva estilo real del repo. Si hay conflictos, documentalos.
6. `docs/specs.md`: debe imponer SDD con `requirements.md`, `design.md`, `tasks.md`, EARS, ramas Git por feature y aprobacion humana antes de codigo.
7. `.codex/agents/*.toml`: define agentes estrechos: `leader`, `spec_author`, `implementer`, `reviewer`, `explorer`.
8. `.codex/hooks.json`: añade hooks deterministas que ejecuten validaciones del harness. Usa rutas desde el git root.

## Paso 3: feature_list.json

Construye `feature_list.json` asi:

```json
{
  "project": "<nombre real del proyecto>",
  "description": "<descripcion real o Unknown>",
  "rules": {
    "one_feature_at_a_time": true,
    "require_tests_to_close": true,
    "require_approved_spec_to_implement": true,
    "valid_status": ["pending", "spec_ready", "in_progress", "done", "blocked"],
    "sdd_required_when": "feature has \"sdd\": true"
  },
  "features": []
}
```

Despues pobla `features` siguiendo estas reglas:

- Si el proyecto ya tiene backlog o TODOs claros, conviertelos en features `pending` con `"sdd": true`.
- Si hay una feature parcialmente en curso, usa `in_progress` solo si hay evidencia real. Debe haber como maximo una.
- Si el repo ya contiene funcionalidad existente pero no hay backlog, crea una feature `baseline_existing_project` con `"sdd": false`. Marcala `done` solo si `./init.sh` pasa. Si no pasa, marcala `blocked`.
- Si el proyecto esta vacio o casi vacio, crea una feature `define_first_product_feature` con `"sdd": true` y status `pending`.
- No marques features de producto como `done` sin tests ejecutables verdes.
- Toda feature nueva de producto debe usar `"sdd": true`.

## Paso 4: flujo SDD y Git que debe quedar documentado

Flujo SDD obligatorio:

```text
pending -> spec_author -> spec_ready -> aprobacion humana -> in_progress -> implementer -> reviewer -> done
```

Flujo Git obligatorio:

```text
main -> feature/<feature-id> -> verificacion completa -> merge a main
```

Reglas duras:

- El `leader` no implementa codigo.
- El `spec_author` no toca `src/`, `app/`, `lib/` ni tests.
- El `spec_author` crea exactamente:
  - `specs/<feature>/requirements.md`
  - `specs/<feature>/design.md`
  - `specs/<feature>/tasks.md`
- `requirements.md` usa EARS estricto con ids `R1`, `R2`, etc.
- Cada `R<n>` debe ser verificable por al menos un test concreto.
- `design.md` define archivos a tocar, firmas nuevas, decisiones tecnicas y al menos una alternativa descartada.
- `tasks.md` contiene tasks discretas con checkboxes y referencia a los `R<n>` que cubre cada task.
- El `leader` debe parar en `spec_ready` y pedir aprobacion humana.
- El `implementer` solo trabaja despues de aprobacion humana y solo contra el spec aprobado.
- Toda implementacion de feature va en una rama dedicada, no en `main`.
- Antes de fusionar a `main` deben pasar al menos `npm run typecheck`, `npm run test` y `./init.sh`.
- El `reviewer` rechaza si falta trazabilidad `R<n>` a test, si hay tasks sin marcar o si `./init.sh` falla.
- Los subagentes escriben resultados en disco y devuelven solo referencias, por ejemplo `spec_ready -> specs/<feature>/` o `APPROVED -> progress/review_<feature>.md`.

## Paso 5: init.sh

`init.sh` debe:

1. verificar que existe Python 3 para ejecutar `scripts/validate_harness.py`;
2. verificar archivos base del harness;
3. validar `feature_list.json`;
4. validar que toda feature `"sdd": true` con estado `spec_ready`, `in_progress` o `done` tiene sus tres archivos de spec;
5. validar que no hay mas de una feature `in_progress`;
6. validar que toda feature SDD `done` tiene todas sus tasks marcadas `[x]`;
7. ejecutar los comandos reales definidos en `harness.config.json`:
   - `setup`
   - `format_check`
   - `lint`
   - `typecheck`
   - `test`
   - `build`
   - `smoke`
8. terminar con exit code 0 solo si todo lo obligatorio esta verde.

Si no hay comandos detectados, no inventes. Deja warning y documentalo en `harness.config.json`.

## Paso 6: Codex

Configura Codex asi:

- `AGENTS.md` como punto de entrada principal.
- `.codex/config.toml` con limites razonables de subagentes.
- `.codex/agents/leader.toml`
- `.codex/agents/spec_author.toml`
- `.codex/agents/implementer.toml`
- `.codex/agents/reviewer.toml`
- `.codex/agents/explorer.toml`
- `.codex/hooks.json` con:
  - `PostToolUse` para validacion estatica ligera del harness.
  - `Stop` para ejecutar `./init.sh`.

## Paso 7: Git y GitHub

Si el repositorio todavia no esta inicializado:

1. crea `.gitignore` adaptado al stack real;
2. ejecuta `git init`;
3. crea o renombra la rama principal a `main`;
4. realiza un commit inicial coherente;
5. crea el remoto publico en GitHub si el usuario lo ha pedido;
6. conecta `origin` y verifica `push` y `pull`.

Regla persistente:

- toda nueva feature debe implementarse en una rama separada y validarse por completo antes de fusionar con `main`.

## Paso 8: verificacion final

Ejecuta:

```bash
chmod +x init.sh
./init.sh
```

Si falla:

- no escondas el fallo;
- marca la feature de bootstrap como `blocked` si aplica;
- escribe el bloqueo concreto en `progress/current.md`;
- deja el repo en un estado coherente.

Si pasa:

- registra el bootstrap en `progress/history.md`;
- deja `progress/current.md` con la plantilla limpia;
- indica que el siguiente prompt recomendado es:

```text
Implementa la siguiente feature pendiente siguiendo AGENTS.md. Si esta en pending y tiene sdd true, empieza solo por la fase de spec y para en spec_ready para que yo apruebe. Si requiere codigo, crea antes una rama feature/<feature-id> y no fusiones a main hasta validar toda la app.
```

## Entrega esperada

Al terminar, responde con:

1. lista de archivos creados o actualizados;
2. resumen de comandos detectados;
3. resultado de `./init.sh`;
4. primera feature pendiente y su estado;
5. siguiente prompt exacto que debo dar a Codex.
