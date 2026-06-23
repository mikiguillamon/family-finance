## Objetivo técnico

Rehacer el shell principal y la estructura de navegación para que la app deje de estar organizada por módulos técnicos y pase a leerse como una herramienta financiera por decisiones. Esta iteración no cambia todavía el modelo financiero ni crea tesorería real; prepara el marco UX/UI y las rutas para que las siguientes features se monten encima sin rehacer la base otra vez.

## Archivos a tocar

- `src/frontend/src/app/App.tsx`
- `src/frontend/src/styles/app.css`
- `src/frontend/src/components/Ui.tsx`
- páginas frontend que necesiten nuevo header o reasignación de label/ruta:
  - `src/frontend/src/pages/DashboardPage.tsx`
  - `src/frontend/src/pages/BudgetsPage.tsx`
  - `src/frontend/src/pages/GoalsPage.tsx`
  - `src/frontend/src/pages/ReportsPage.tsx`
  - `src/frontend/src/pages/SettingsPage.tsx`

## Firmas nuevas o modificadas

- Introducir una noción de cabecera contextual reutilizable en UI, consumible por las páginas sin repetir markup.
- Reetiquetar y rerutear superficies:
  - `/` -> `Inicio`
  - `/tesoreria`
  - `/movimientos`
  - `/planificacion`
  - `/patrimonio`
  - `/ajustes`
- Mantener rutas antiguas mediante redirecciones o equivalencias para no romper navegación existente durante la transición.

## Decisiones técnicas y tradeoffs

- La feature es principalmente frontend; no introduce endpoints nuevos.
- `Tesorería` se introduce ya como ruta visible, aunque en esta iteración usará una superficie placeholder o una reutilización mínima mientras F3 no exista.
- `Planificación`, `Patrimonio` y `Ajustes` pueden apoyarse temporalmente en páginas actuales renombradas, pero su framing UX debe reflejar la nueva arquitectura.
- Se creará una base visual más premium y emocional, con mejor jerarquía tipográfica, spacing, cards y shells, pero sin rehacer aún toda la lógica de cada módulo.
- Se evitará un rediseño aislado de una sola pantalla; el objetivo es consistencia de shell, headers y navegación.

## Dependencias o constraints del repositorio

- La app actual ya tiene rutas funcionales para dashboard, movimientos, metas, presupuestos, reportes y configuración.
- Existen cambios locales recientes en dashboard e importación; la implementación de shell debe convivir con ellos sin revertirlos.
- El repo exige una sola feature activa a la vez, verificación ejecutable verde y rama dedicada antes de merge.

## Alternativa descartada

- Rediseñar primero solo el dashboard y dejar la navegación actual.
  Motivo: obligaría a rehacer el encaje de rutas y labels en todas las features siguientes y mantendría la principal debilidad estructural del producto.
