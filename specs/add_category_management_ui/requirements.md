# Requirements

R1. WHEN the user opens settings for a workspace THEN the system SHALL show the current categories for that workspace grouped with enough metadata to identify name, kind and id.

R2. WHEN the user submits a new category with a valid name and kind THEN the system SHALL persist it in the active workspace and return it in the refreshed category list.

R3. IF the user submits a category without required data THEN the system SHALL reject the creation and expose an observable validation error without mutating stored categories.

R4. WHERE a category belongs to one workspace THE system SHALL NOT expose or create it in a different workspace.

## Verification Mapping

- R1: `npm run test` extended with category listing/creation coverage and manual UI validation through `./init.sh`.
- R2: `npm run test` extended with successful category creation coverage and `./init.sh`.
- R3: `npm run test` extended with invalid category rejection coverage and `./init.sh`.
- R4: `npm run test` extended with workspace scoping assertions and `./init.sh`.
