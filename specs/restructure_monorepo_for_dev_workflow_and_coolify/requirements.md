# Requirements

R1. WHEN a developer clones the repository THEN the system SHALL expose a root-level workflow that installs dependencies, starts frontend and backend together, and builds the whole stack from a small documented command set.

Verification target:

- `npm run dev`
- `npm run build`

R2. WHEN the repository is inspected THEN the system SHALL organize deployable application code under a single top-level `src/` tree with clearly separated frontend, backend, and shared domain areas.

Verification target:

- `python3 scripts/validate_harness.py`
- `npm run build`

R3. WHEN the project is deployed to Coolify THEN the system SHALL provide a deterministic containerization path for the frontend and backend services, including the required runtime entrypoints and environment contract.

Verification target:

- `docker build` for the frontend image
- `docker build` for the backend image

R4. IF frontend and backend share business contracts THEN the system SHALL keep a typed shared domain boundary so cross-layer API changes fail fast during development and build verification.

Verification target:

- `npm run typecheck`
- `npm run build`

R5. IF the user prefers writing JavaScript over TypeScript THEN the system SHALL minimize TypeScript friction without migrating the codebase away from TypeScript in this feature.

Verification target:

- `npm run typecheck`
- manual review of the updated contributor documentation

R6. WHILE this restructuring feature is in place THE system SHALL preserve the current functional scope and API/UI behavior of the existing v1 application.

Verification target:

- `./init.sh`
- `npm run build`
