# Requirements

R1. WHEN an operator selects a transaction from the table THEN the system SHALL load its current values into an edit form without removing it from the visible list.

Verification target:

- `npm run typecheck`
- `npm run test`

R2. WHEN an operator saves transaction changes THEN the system SHALL persist them through the existing update endpoint and refresh the transaction list.

Verification target:

- `npm run typecheck`
- `npm run test`
- `./init.sh`
