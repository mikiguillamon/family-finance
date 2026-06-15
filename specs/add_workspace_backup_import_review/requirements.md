# Requirements

R1. WHEN an operator selects a workspace backup file THEN the system SHALL validate and preview the imported payload before allowing persistence.

Verification target:

- `npm run typecheck`
- `npm run test`

R2. WHEN an operator explicitly confirms the reviewed backup import THEN the system SHALL replace the workspace-scoped data for that workspace and keep other workspaces untouched.

Verification target:

- `npm run typecheck`
- `npm run test`
- `./init.sh`
