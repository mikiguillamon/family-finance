R1. WHEN the application shell loads THEN the system SHALL present the primary navigation organized as `Inicio`, `Tesorería`, `Movimientos`, `Planificación`, `Patrimonio` and `Ajustes`.

R2. WHEN a user navigates across the primary areas THEN the system SHALL preserve access to the existing operational capabilities already available in dashboard, transactions, budgets, goals, reports and settings.

R3. WHERE the user lands on a primary route THEN the system SHALL display a contextual page header with a title, short explanatory copy and at least one meaningful action or context control.

R4. WHEN the shell is rendered on desktop or mobile widths THEN the system SHALL keep the navigation, content hierarchy and workspace selector usable without overlapping or clipped content.

R5. WHEN the UX shell redesign is implemented THEN the system SHALL introduce a more expressive visual hierarchy and reusable base components without breaking existing forms, tables or cards.

R6. WHEN verifying this feature THEN `npm run typecheck`, `npm run test` and `./init.sh` SHALL pass.
