# Requirements

R1. WHEN an operator opens workspace settings THEN the system SHALL display the accounts of the active workspace with their current balances and metadata.

Verification target:

- `npm run typecheck`
- `npm run build`

R2. WHEN an operator updates an account balance from the UI THEN the system SHALL persist the new balance through the existing accounts API and refresh the visible state.

Verification target:

- `npm run typecheck`
- `npm run build`
- `./init.sh`
