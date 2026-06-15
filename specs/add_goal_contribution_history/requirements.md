# Requirements

R1. WHEN an operator inspects goals for the active workspace THEN the system SHALL display the contribution history grouped by goal.

Verification target:

- `npm run typecheck`
- `npm run test`

R2. WHEN a new contribution is added or monthly distribution is applied THEN the system SHALL refresh both the goal cards and the visible contribution history.

Verification target:

- `npm run typecheck`
- `npm run test`
- `./init.sh`
