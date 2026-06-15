# Requirements

R1. WHEN an operator requests a backup for the active workspace THEN the system SHALL export the current `WorkspaceData` payload for that workspace.

Verification target:

- `npm run typecheck`
- `npm run build`

R2. WHEN a backup is exported from the UI THEN the system SHALL generate a downloadable JSON file without changing backend state.

Verification target:

- `npm run typecheck`
- `npm run build`
- `./init.sh`
