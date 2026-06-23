R1. WHEN the system stores an account THEN the domain SHALL support `openingBalance` and `openingBalanceDate` without breaking existing account reads or writes.

R2. WHEN an operator registers a manual account adjustment THEN the system SHALL persist a workspace-scoped adjustment record with account, amount, date and reason.

R3. WHEN an operator updates the opening balance for an account THEN the system SHALL persist the new opening balance state independently from ordinary transaction creation.

R4. WHEN the treasury adjustment endpoints are called THEN the system SHALL return deterministic data that allows a client to reconstruct account balance from opening balance, tracked movements and adjustments.

R5. WHERE the active repository is `local-json`, `google-sheets` or `postgres` THE system SHALL persist and read opening balances and account adjustments through the same repository contract.

R6. WHEN verifying this feature THEN `npm run typecheck`, `npm run test` and `./init.sh` SHALL pass.
