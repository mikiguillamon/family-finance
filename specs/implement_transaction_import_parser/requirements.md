# Requirements

R1. WHEN an operator uploads a CSV or XLSX file to the import preview flow THEN the system SHALL parse the file contents and return a structured preview of candidate transactions.

Verification target:

- `npm run typecheck`
- `npm run test`

R2. WHEN parsed rows are missing required fields or contain invalid numeric/date values THEN the system SHALL report those rows as validation errors instead of treating them as importable transactions.

Verification target:

- `npm run typecheck`
- `npm run test`

R3. WHEN parsed rows match existing workspace transactions by a deterministic deduplication key THEN the system SHALL report them as duplicates in the preview response.

Verification target:

- `npm run typecheck`
- `npm run test`
- `./init.sh`
