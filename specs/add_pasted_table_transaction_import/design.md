## Objetivo técnico

Ampliar el flujo actual de importación de movimientos para aceptar datos pegados directamente desde portapapeles, especialmente desde Google Sheets, Excel o tablas copiadas desde una página web, sin romper la importación existente por `CSV` y `XLSX`.

## Archivos a tocar

- `src/frontend/src/pages/TransactionsPage.tsx`
- `src/frontend/src/app/api.ts`
- `src/backend/src/modules/transactions/transactions.controller.ts`
- `src/backend/src/common/finance.service.ts`
- `src/shared/domain/src/index.ts` o el archivo del contrato compartido donde vivan los tipos de preview/execute de importación
- `tests/` en la suite ejecutable que ya cubre preview e import real

## Firmas nuevas o modificadas

- Añadir una variante de payload para importación basada en texto pegado:
  - `workspaceId: string`
  - `source: "file" | "pasted"`
  - `filename?: string`
  - `contentBase64?: string`
  - `pastedText?: string`
- Mantener los endpoints actuales:
  - `POST /transactions/import`
  - `POST /transactions/import/execute`
- La capa de servicio unificará ambos caminos en un parser compartido que reciba una abstracción de contenido bruto y metadatos de origen.

## Decisiones técnicas y tradeoffs

- Se reutilizará el pipeline actual de preview e importación real para no duplicar reglas de validación, deduplicación y persistencia.
- La UX mínima en frontend añadirá un `textarea` para pegar contenido tabular y botones paralelos de preview/importación sobre ese contenido.
- La autodetección de delimitador cubrirá al menos tabulador y coma. Esto cubre el caso principal de pegar desde Sheets o Excel sin forzar exportación previa.
- La detección de cabeceras reutilizará el mapeo actual de aliases de columnas si existe; si no existe una utilidad compartida, se extraerá para servir tanto a fichero como a pegado.
- No se intentará en esta iteración soportar pegado de imágenes, PDFs o OCR. El alcance es texto tabular copiado al portapapeles.

## Dependencias y constraints del repositorio

- Ya existe un flujo funcional de preview e import real de `CSV/XLSX` en `TransactionsPage`, `TransactionsController` y `FinanceService`.
- La feature debe mantener la trazabilidad SDD y añadir cobertura ejecutable, porque el repo exige `./init.sh` verde para cerrar features.
- El dominio compartido ya expone tipos de preview y ejecución de importación; cualquier cambio debe mantenerse alineado entre frontend y backend.

## Alternativa descartada

- Añadir un endpoint separado exclusivo para pegado, por ejemplo `POST /transactions/import/pasted`.
  Motivo: duplicaría el contrato público y aumentaría el riesgo de divergencia entre preview/importación por fichero y por texto pegado. Es preferible unificar el flujo bajo los endpoints ya existentes con una variante de payload.
