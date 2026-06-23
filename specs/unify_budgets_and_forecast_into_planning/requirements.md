R1. WHEN an operator opens `Planificación` THEN the system SHALL present a single workspace-scoped planning surface that combines monthly budget setup, plan-vs-real tracking and forward-looking forecast context.

R2. WHEN an operator changes the active planning month THEN the system SHALL refresh budgets, actual spending signals and forecast metrics from the same month context without sending the operator to `Reportes`.

R3. WHEN the planning surface is rendered for a month with category budgets THEN the system SHALL expose at least one consolidated per-category view with planned amount, actual amount, variance and variance direction.

R4. IF the selected planning month has current cashflow and budget data available THEN the system SHALL expose a forecast-style summary that helps estimate expected month close from the same planning workspace.

R5. WHILE the operator is working in `Planificación` THE system SHALL keep budget editing and monthly control actions inside that surface as the primary workflow, leaving `Reportes` as secondary analytical support.

R6. WHEN verifying the unified planning surface THEN `npm run typecheck`, `npm run test` and `./init.sh` SHALL pass.
