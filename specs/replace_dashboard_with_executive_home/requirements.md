R1. WHEN an operator opens `Inicio` THEN the system SHALL return a workspace-scoped executive home summary with patrimonio líquido actual, variación del mes, flujo neto del mes y composición de liquidez.

R2. WHEN the executive home summary is rendered THEN the system SHALL show a readable monthly net cash trend and a highlighted set of active goals with progress context.

R3. WHEN the executive home summary is calculated THEN the system SHALL expose at least one actionable alert or a stable no-alert state derived from treasury and planning signals.

R4. WHEN an operator changes year or month context on `Inicio` THEN the system SHALL refresh the executive summary without losing access to the main treasury and goal signals.

R5. WHILE the `Inicio` screen is displayed THE system SHALL present the information as an executive hub with clear primary KPIs, supporting insights and action paths into Tesorería, Planificación and Patrimonio.

R6. WHEN verifying this feature THEN `npm run typecheck`, `npm run test` and `./init.sh` SHALL pass.
