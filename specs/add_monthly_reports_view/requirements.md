# Requirements

R1. WHEN an operator selects a report month THEN the system SHALL load and display the monthly report for that workspace and month.

Verification target:

- `npm run typecheck`
- `npm run build`

R2. WHEN an operator changes the annual report year THEN the system SHALL refresh the annual report using the selected year without affecting the monthly report selector.

Verification target:

- `npm run typecheck`
- `npm run build`
- `./init.sh`
