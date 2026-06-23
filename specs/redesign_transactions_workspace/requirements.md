R1. WHEN an operator opens `Movimientos` THEN the system SHALL present a workspace-scoped operating surface that combines review KPIs, import controls, filters and the transaction ledger in a single coherent flow.

R2. WHEN an operator applies review filters in `Movimientos` THEN the system SHALL refresh the visible transaction set and the on-screen counters from the same filter context without forcing the operator to re-enter the current review state.

R3. WHEN an operator selects a transaction for review or correction THEN the system SHALL present the full editable transaction context, including date, description, amount, type, category, source account, destination account, owner and notes.

R4. WHEN an operator saves a transaction correction from `Movimientos` THEN the system SHALL persist the change and SHALL refresh both the ledger and the review summary using the active filter context.

R5. WHEN an operator runs an import preview or executes an import in `Movimientos` THEN the system SHALL expose operational counts for detected rows, valid rows, duplicates, validation errors and created movements without hiding the main review workflow.

R6. WHILE the `Movimientos` surface is rendered THE system SHALL show each movement with enough operational context to review it quickly, including transaction direction, account/category information and a denser table layout than the current basic list.

R7. WHEN verifying the redesigned transactions workspace THEN `npm run typecheck`, `npm run test` and `./init.sh` SHALL pass.
