# Requirements

R1. WHEN an operator executes recurring rules for a workspace and month THEN the system SHALL create one transaction per eligible rule for that workspace and return an execution summary.

R2. IF a recurring rule was already executed for the requested month THEN the system SHALL skip creating a duplicate transaction for that rule and report it as skipped.

R3. WHEN the execution engine creates a transaction from a recurring rule THEN the system SHALL derive a deterministic transaction payload including workspace, date, description, amount, currency, type and category from the rule.

R4. WHERE recurring rules belong to different workspaces THE system SHALL execute and mark only the rules scoped to the requested workspace.

## Verification Mapping

- R1: `npm run test` extended with successful monthly execution coverage and `./init.sh`.
- R2: `npm run test` extended with idempotent re-execution coverage and `./init.sh`.
- R3: `npm run test` extended with transaction payload assertions and `./init.sh`.
- R4: `npm run test` extended with workspace scoping assertions and `./init.sh`.
