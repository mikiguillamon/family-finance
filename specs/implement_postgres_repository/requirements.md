# Requirements

R1. WHEN `DATA_PROVIDER=postgres` THEN the backend SHALL resolve `FinanceRepository` to a Postgres implementation instead of the JSON or Google Sheets providers.

Verification target:

- `npm run typecheck`
- `npm run build`

R2. IF the Postgres provider is selected without the required connection configuration THEN the backend SHALL fail fast with an actionable bootstrap error.

Verification target:

- dedicated repository verification script covering bootstrap failure

R3. WHEN the Postgres repository loads finance data THEN the system SHALL reconstruct the existing `WorkspaceData` and `FinanceRepository` contract without changing public API payloads.

Verification target:

- dedicated repository verification script against a deterministic Postgres-like gateway or fixture

R4. WHEN repository write operations mutate financial entities THEN the system SHALL persist those changes transactionally while preserving stable record identifiers.

Verification target:

- dedicated repository verification script against a deterministic Postgres-like gateway or fixture

R5. WHILE `DATA_PROVIDER=local-json` OR `DATA_PROVIDER=google-sheets` THE system SHALL preserve the current behavior of those providers unchanged.

Verification target:

- `npm run smoke`
- `npm run verify:google-sheets`
- `./init.sh`

R6. IF the Postgres adapter cannot safely support a repository method in this iteration THEN the system SHALL reject the operation explicitly rather than returning partial or corrupt data.

Verification target:

- dedicated repository verification script covering unsupported or invalid mutation paths
