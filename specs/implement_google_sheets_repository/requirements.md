# Requirements

R1. WHEN `DATA_PROVIDER=google-sheets` THEN the backend SHALL resolve `FinanceRepository` to a Google Sheets implementation instead of the local JSON repository.

Verification target:

- `npm run typecheck`
- `npm run build`

R2. IF the Google Sheets provider is selected without the required credentials or spreadsheet identifier THEN the backend SHALL fail fast with an actionable configuration error during bootstrap.

Verification target:

- dedicated provider bootstrap check executed by a new repository verification script

R3. WHEN the Google Sheets repository loads finance data THEN the system SHALL map the spreadsheet contents into the existing `WorkspaceData` and `FinanceRepository` contract without changing public API payloads.

Verification target:

- dedicated repository verification script against a fixture spreadsheet shape
- `npm run typecheck`

R4. WHEN repository write operations mutate workspaces, invitations, accounts, transactions, goals, goal contributions or budgets THEN the system SHALL persist those changes back to the corresponding spreadsheet tabs while preserving stable record identifiers.

Verification target:

- dedicated repository verification script against a fixture spreadsheet shape

R5. WHILE `DATA_PROVIDER=local-json` THE system SHALL preserve the current application behavior and continue using the JSON-backed repository unchanged.

Verification target:

- `npm run smoke`
- `./init.sh`

R6. IF the Google Sheets adapter cannot safely support a repository method in this iteration THEN the system SHALL reject the operation explicitly rather than returning partial or silent data corruption.

Verification target:

- dedicated repository verification script covering failure paths
