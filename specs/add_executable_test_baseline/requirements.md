# Requirements

R1. WHEN the repository verification runs THEN the system SHALL expose a real `npm run test` command wired into the harness.

Verification target:

- `npm run test`
- `./init.sh`

R2. WHEN the test command runs THEN the system SHALL execute deterministic backend integration checks against temporary workspace data without mutating the canonical local dataset.

Verification target:

- `npm run test`
- `./init.sh`
