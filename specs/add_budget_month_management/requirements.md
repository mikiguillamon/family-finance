# Requirements

R1. WHEN an operator changes the selected budget month THEN the system SHALL load and display budgets for that month.

Verification target:

- `npm run typecheck`
- `npm run build`

R2. WHEN an operator creates a budget from the budgets page THEN the system SHALL persist it with the month currently selected in the UI.

Verification target:

- `npm run typecheck`
- `npm run build`
- `./init.sh`
