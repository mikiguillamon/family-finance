# Requirements

R1. WHEN an operator submits import preview data from the transactions page THEN the system SHALL call the existing preview endpoint and display the returned summary.

Verification target:

- `npm run typecheck`
- `npm run build`

R2. WHEN the preview response is shown THEN the system SHALL expose at least filename, row count, status and duplicate count without creating transactions.

Verification target:

- `npm run typecheck`
- `npm run build`
- `./init.sh`
