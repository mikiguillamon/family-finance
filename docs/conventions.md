# Conventions

## Source Of Truth

Estas convenciones se derivan del código existente. Si en el futuro aparecen reglas en conflicto, este documento debe actualizarse y anotar la discrepancia explícitamente.

## Language And Layout

- TypeScript en todo el monorepo
- `src/frontend` para la aplicación web desplegable
- `src/backend` para la API desplegable
- `src/shared/*` para contratos y lógica compartida
- Path alias compartido: `@family-finance/domain`

## Git Conventions

- Rama estable: `main`
- Toda nueva feature se implementa en una rama dedicada `feature/<feature-id>`
- No se fusiona una feature a `main` hasta pasar `npm run typecheck`, `npm run test` y `./init.sh`
- La rama `main` debe mantenerse en estado desplegable o, como mínimo, verificable

## Frontend Conventions

- React con function components
- Named exports para componentes y páginas
- Routing con `react-router-dom`
- Estilos centralizados en `src/frontend/src/styles/app.css`
- Texto de UI en español, identificadores técnicos en inglés

## Backend Conventions

- NestJS con módulos, controllers y servicios
- Inyección de dependencias mediante tokens string y clases proveedoras
- Repositorios bajo `src/backend/src/infrastructure/repositories`
- Lógica transversal bajo `src/backend/src/common`

## Style Conventions Observed

- Comillas dobles
- Punto y coma
- Objetos y arrays con trailing commas no observados de forma consistente
- Imports agrupados arriba del archivo
- Tipado explícito frecuente en contratos y servicios

## Verification Conventions

- La verificación real detectada hoy es `npm run format:check`, `npm run lint`, `npm run typecheck`, `npm run test`, `npm run build` y `npm run smoke`
- No marques features de producto como `done` hasta que exista cobertura ejecutable suficiente

## SDD Conventions

- Toda feature con `sdd: true` debe tener exactamente tres documentos en `specs/<feature>/`
- `requirements.md` debe usar EARS con IDs `R1`, `R2`, etc.
- `tasks.md` debe contener checkboxes y trazar cada tarea con `R<n>`
- La implementación no empieza antes de aprobación humana

## Known Conflicts Or Unknowns

- `node_modules/` y carpetas `dist/` están presentes localmente; no se infiere todavía si deben versionarse o ignorarse en Git.
