# Requirements

R1. WHEN repository verification runs THEN the system SHALL expose executable lint and format-check commands from the root package.

Verification target:

- `npm run lint`
- `npm run format:check`
- `./init.sh`

R2. WHEN lint and format-check are configured THEN the harness SHALL stop reporting `lint` and `format_check` as `Unknown`.

Verification target:

- `python3 scripts/validate_harness.py`
- `./init.sh`

R3. WHILE the monorepo contains frontend, backend, shared domain, scripts and tests THE system SHALL apply the same baseline ruleset across those areas without requiring network access at verification time.

Verification target:

- `npm run lint`
- `npm run format:check`
- `./init.sh`
