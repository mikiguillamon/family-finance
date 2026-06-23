# Current Status

## Repository Snapshot

- Project: `family-finance-platform`
- Description: Monorepo SaaS de finanzas familiares con shell operativo orientado por decisiones financieras.
- Git repository: detectado correctamente en la raíz del workspace
- Branch observed during this review: `feature/redesign_transactions_workspace`
- Working tree status: hay cambios locales acumulados que ya incluyen el rediseño de shell, tesorería, inicio ejecutivo y ahora la nueva mesa operativa de movimientos; la siguiente integración correcta es consolidarlos y fusionarlos a `main`
- Harness bootstrap status: `done`
- Last harness verification: `./init.sh` passed on 2026-06-23

## Detected Stack

- Package manager: `npm` with workspaces
- Language: TypeScript
- Frontend: React 18 + Vite 6 in `src/frontend`
- Backend: NestJS 10 in `src/backend`
- Shared package: `src/shared/domain`
- Data layer: `local-json`, `google-sheets` and `postgres` behind the same repository contract

## Code Directories

- `src/frontend/src`
- `src/backend/src`
- `src/shared/domain/src`

## Test Directories

- `tests/`

## Verified Commands

- Setup documented: `npm install`
- Format check: `npm run format:check`
- Lint: `npm run lint`
- Typecheck: `npm run typecheck`
- Test: `npm run test`
- Build: `npm run build`
- Smoke test: `npm run smoke`
- Full harness: `./init.sh`

## Operational Capabilities Verified

- `Inicio` ejecutivo con métricas, alertas y señales de tesorería/metas
- `Tesorería` con resumen global, ledger por cuenta, saldo inicial y ajustes
- `Movimientos` con alta, edición, filtros, importación CSV/XLSX y pegado tabular
- Bootstrap Google Sheets -> Postgres desde `Ajustes`
- Despliegue documentado para frontend, backend y PostgreSQL en Coolify

## SDD Queue Status

- `redesign_transactions_workspace` queda implementada y verificada en esta rama
- La siguiente feature candidata pasa a ser `unify_budgets_and_forecast_into_planning`
- En cola después siguen `build_wealth_and_goals_hub` y `simplify_reports_and_admin_surfaces`

## Active Risks

- El estado persistido del repo había quedado desalineado respecto a Git y a la navegación real; esta revisión lo corrige, pero conviene mantener `progress/current.md` actualizado en cada cierre de feature
- No se detectan hooks o CI que fuerce formato/lint automáticamente; la disciplina sigue dependiendo del harness y de ejecutar los comandos locales

## Recommended Next Prompt

`Continua con unify_budgets_and_forecast_into_planning usando SDD: crea el spec si aún no existe, para en spec_ready y espera aprobación humana antes de implementar.`
