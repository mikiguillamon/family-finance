# Requirements

R1. WHEN an operator selects a dashboard year THEN the system SHALL reload the dashboard summary for that year and the active currency.

Verification target:

- `npm run typecheck`
- `npm run build`

R2. WHEN the dashboard year changes THEN the currency selector SHALL remain available and continue filtering the same yearly dataset.

Verification target:

- `npm run typecheck`
- `npm run build`
- `./init.sh`
