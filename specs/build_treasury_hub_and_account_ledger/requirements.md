R1. WHEN an operator opens `Tesorería` THEN the system SHALL return a workspace-scoped treasury summary with global KPIs, account balances and alerts built from opening balance, tracked movements and adjustments.

R2. WHEN an operator opens the detail of a treasury account THEN the system SHALL return a deterministic ledger view with opening balance, chronological ledger entries and running balance for that account.

R3. WHEN an operator updates an account opening balance from `Tesorería` THEN the system SHALL persist the new opening state and refresh the returned treasury figures without requiring configuration screens.

R4. WHEN an operator registers a manual adjustment from `Tesorería` THEN the system SHALL persist the adjustment and refresh the affected account ledger and summary balances.

R5. WHILE the treasury hub is rendered THE system SHALL expose account-level entries, exits and current calculated balance in a single operational surface.

R6. WHEN verifying this feature THEN `npm run typecheck`, `npm run test` and `./init.sh` SHALL pass.
