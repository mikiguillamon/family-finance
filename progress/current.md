# Current Status

## Repository Snapshot

- Project: `family-finance-platform`
- Description: Monorepo inicial para una app SaaS de finanzas familiares.
- Git repository: `Unknown` from current working directory. `git status` returned `fatal: not a git repository`.
- Harness bootstrap status: `done`
- Last harness verification: `./init.sh` passed on 2026-06-15

## Detected Stack

- Package manager: `npm` with workspaces
- Language: TypeScript
- Frontend: React 18 + Vite 6 in `src/frontend`
- Backend: NestJS 10 in `src/backend`
- Shared package: `src/shared/domain`
- Data layer: `local-json`, `google-sheets` and `postgres` implemented behind the same repository contract

## Code Directories

- `src/frontend/src`
- `src/backend/src`
- `src/shared/domain/src`

## Test Directories

- `tests/`

## Detected Commands

- Setup: `npm install` documented in `README.md`
- Lint: `npm run lint`
- Format check: `npm run format:check`
- Typecheck: `npm run typecheck`
- Test: `npm run test`
- Build: `npm run build`
- Smoke test: `npm run smoke`
- Google Sheets verification: `npm run verify:google-sheets`
- Dev frontend: `npm run dev:frontend`
- Dev backend: `npm run dev:backend`
- Dev full stack: `npm run dev`

## Existing Conventions Inferred

- Monorepo layout under `src/` with separate frontend, backend and shared domain workspaces
- Shared path alias `@family-finance/domain`
- Strict TypeScript enabled in `tsconfig.base.json`
- Frontend code uses React function components and named exports
- Backend code uses NestJS modules, controllers and dependency injection tokens
- Source uses double quotes and semicolon-terminated statements
- Existing repo includes build outputs in `src/backend/dist` and `src/frontend/dist`
- Flujo Git objetivo: `main` estable + ramas `feature/<feature-id>` para toda nueva implementación

## Operational Capabilities

- Importación real de movimientos CSV/XLSX desde `Movimientos`
- Bootstrap Google Sheets -> Postgres desde `Configuración`
- Despliegue documentado para frontend, backend y PostgreSQL en Coolify

## Pending Features

- None. All registered features are currently `done`.

## Active Blockers

- No formatter auto-fix is enforced in hooks or CI yet, so consistency still depends on running the commands explicitly.

## Recommended Next Prompt

`Define nuevas features en feature_list.json si quieres seguir ampliando producto; el baseline actual ya está íntegramente verificado.`
