# Requirements

R1. WHEN an operator confirms a transaction import preview for a workspace THEN the system SHALL persist the valid non-duplicate rows as transactions and return an execution summary.

R2. IF an imported row is invalid or already duplicated in the target workspace THEN the system SHALL skip it and include the reason in the import result without creating a transaction for that row.

R3. WHEN an operator launches a Google-Sheets-to-Postgres bootstrap with valid credentials and database configuration THEN the system SHALL copy the canonical workspace data from Google Sheets into Postgres and return a migration summary.

R4. IF the active environment is not configured for both Google Sheets source access and Postgres target access THEN the system SHALL reject the bootstrap with an observable configuration error.

R5. WHEN preparing production deployment for Coolify THEN the system SHALL document a deterministic procedure for frontend, backend and PostgreSQL provisioning, including the migration/import steps and required variables.

## Verification Mapping

- R1: `npm run test` extended with successful transaction import persistence coverage and `./init.sh`.
- R2: `npm run test` extended with duplicate/invalid row handling coverage and `./init.sh`.
- R3: `npm run test` extended with in-memory Sheets-to-Postgres bootstrap coverage and `./init.sh`.
- R4: `npm run test` extended with bootstrap configuration error coverage and `./init.sh`.
- R5: `./init.sh` plus documentation review in `README.md`.
