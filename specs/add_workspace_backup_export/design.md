# Design

## Objetivo técnico

Habilitar export de `WorkspaceData` para el workspace activo desde backend y frontend sin introducir mutaciones nuevas en los repositorios.

## Dirección propuesta

- Añadir un endpoint backend para devolver `WorkspaceData` por workspace.
- Añadir un botón en configuración que descargue ese payload como JSON.
- No se implementará importación en esta iteración para evitar operaciones destructivas sin una UX de validación más fuerte.
