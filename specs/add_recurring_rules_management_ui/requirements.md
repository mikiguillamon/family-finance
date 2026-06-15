# Requirements

R1. WHEN an operator opens recurring rules management for the active workspace THEN the system SHALL display the existing recurring rules for that workspace.

Verification target:

- `npm run typecheck`
- `npm run test`

R2. WHEN an operator creates a recurring rule from the UI THEN the system SHALL persist it through the shared repository boundary and refresh the visible list.

Verification target:

- `npm run typecheck`
- `npm run test`
- `./init.sh`
