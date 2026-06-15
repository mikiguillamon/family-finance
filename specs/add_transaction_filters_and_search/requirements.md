# Requirements

R1. WHEN a user opens the transactions page THEN the system SHALL allow filtering movements by year, month and transaction type from the UI.

Verification target:

- `npm run typecheck`
- `npm run build`

R2. WHEN a user writes text in the transaction search control THEN the system SHALL filter the visible transaction list by description text without requiring a page reload.

Verification target:

- `npm run typecheck`
- `npm run build`

R3. WHEN filters change THEN the frontend SHALL request backend data using the matching filter parameters already supported by the API where applicable.

Verification target:

- `npm run typecheck`
- `npm run build`

R4. WHILE no filters are applied THE system SHALL preserve the current default transaction listing behavior.

Verification target:

- `./init.sh`
