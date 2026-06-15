# Design

## Objetivo técnico

Reorganizar el monorepo para que la estructura principal resulte más cercana a `src/frontend` y `src/backend`, manteniendo un dominio compartido tipado y añadiendo una ruta de ejecución y despliegue simple para desarrollo local y Coolify.

## Estado actual observado

- Layout actual:
  - `apps/web`
  - `apps/api`
  - `packages/domain`
- Scripts raíz actuales:
  - `npm run dev:web`
  - `npm run dev:api`
  - `npm run build`
  - `npm run typecheck`
- No existe script único para levantar todo el stack.
- No existe baseline de contenedorización para Coolify.
- El backend usa NestJS y el frontend usa Vite/React.
- El contrato compartido `@family-finance/domain` se consume desde ambas aplicaciones.

## Dirección propuesta

### Estructura objetivo

Se moverán las unidades desplegables y compartidas a un árbol único bajo `src/`:

- `src/frontend`
- `src/backend`
- `src/shared/domain`

La raíz seguirá siendo un monorepo npm workspaces, pero los workspaces pasarán a declararse sobre `src/frontend`, `src/backend` y `src/shared/*` o un patrón equivalente bajo `src/`.

### Scripts raíz

Se añadirán scripts raíz mínimos para el flujo diario:

- `npm run dev`
  - inicia frontend y backend en paralelo
- `npm run dev:frontend`
- `npm run dev:backend`
- `npm run build`
- `npm run typecheck`
- `npm run smoke`
  - valida que ambos servicios arrancan con la configuración mínima local

Para `npm run dev` se añadirá una dependencia de orquestación simple, previsiblemente `concurrently`.

### Despliegue en Coolify

Se añadirán artefactos de despliegue explícitos:

- `src/frontend/Dockerfile`
- `src/backend/Dockerfile`
- `.dockerignore`
- documentación de variables de entorno y puertos

La intención es que Coolify pueda desplegar frontend y backend como dos servicios separados del mismo repositorio, porque:

- el frontend Vite genera estáticos y no debe empaquetarse junto a NestJS en el mismo runtime;
- el backend necesita sus propias variables y lifecycle;
- la separación por servicio encaja mejor con escalado, logs y rollbacks.

### Decisión sobre TypeScript

La feature mantendrá TypeScript.

Motivos:

- `packages/domain` ya actúa como contrato compartido entre frontend y backend;
- NestJS está fuertemente orientado a TypeScript, decoradores y tipos de DTO;
- migrar a JavaScript aportaría familiaridad sintáctica, pero degradaría la detección temprana de incompatibilidades entre capas;
- el coste de migración afectaría imports, configuración de compilación, tipos compartidos y build pipeline sin aportar valor funcional directo al producto.

Para reducir fricción al desarrollar:

- se preferirá tipado inferido cuando sea suficiente;
- se evitarán tipos avanzados innecesarios;
- se documentará el patrón de trabajo más útil para alguien que piensa en JavaScript;
- se revisará si `strict` puede mantenerse sin introducir fricción artificial.

## Archivos a tocar

- [package.json](/Users/mikiguillamon/ZZ_Dev/Family Finance/Finance Dashboard/package.json)
- [harness.config.json](/Users/mikiguillamon/ZZ_Dev/Family Finance/Finance Dashboard/harness.config.json)
- [README.md](/Users/mikiguillamon/ZZ_Dev/Family Finance/Finance Dashboard/README.md)
- [tsconfig.base.json](/Users/mikiguillamon/ZZ_Dev/Family Finance/Finance Dashboard/tsconfig.base.json)
- `src/frontend/package.json`
- `src/frontend/tsconfig.json`
- `src/backend/package.json`
- `src/backend/tsconfig.json`
- `src/shared/domain/package.json`
- `src/shared/domain/tsconfig.json`
- `src/backend/src/config/env.ts`
- `src/backend/src/app.module.ts`
- `src/frontend/Dockerfile`
- `src/backend/Dockerfile`
- `.dockerignore`

Además del movimiento físico de los archivos hoy ubicados en:

- `apps/web/**`
- `apps/api/**`
- `packages/domain/**`

## Firmas nuevas o modificadas

No se prevén cambios funcionales en firmas de dominio o de API pública.

Sí se prevén cambios en interfaces operativas del repositorio:

- scripts npm de raíz
- paths de workspaces en `package.json`
- paths resueltos por TypeScript y build tools
- rutas de artefactos de build y arranque dentro de Docker

## Decisiones técnicas y tradeoffs

1. Mantener monorepo con unidades separadas.
   - Ventaja: mantiene el límite natural entre frontend, backend y dominio compartido.
   - Coste: sigue siendo más estructurado que un único proyecto plano.

2. Mover los workspaces bajo `src/` en vez de colapsar todo en un solo runtime.
   - Ventaja: satisface la preferencia de navegación del usuario sin romper el aislamiento de apps.
   - Coste: requiere tocar rutas, scripts y configuración.

3. Desplegar frontend y backend como servicios distintos en Coolify.
   - Ventaja: modelo más limpio para Vite estático + API NestJS.
   - Coste: dos Dockerfiles y dos configuraciones de servicio.

4. Mantener TypeScript.
   - Ventaja: preserva seguridad de contrato y menor riesgo de regresión estructural.
   - Coste: el usuario seguirá viendo sintaxis tipada en el código.

## Dependencias y constraints existentes

- `./init.sh` y `scripts/validate_harness.py` deben seguir pasando.
- Solo puede haber una feature `in_progress`.
- Las features SDD no pueden cerrarse sin verificación ejecutable.
- La app actual debe seguir compilando con `npm run build` y `npm run typecheck`.
- El proveedor activo actual es `LocalJsonFinanceRepository`.
- El repositorio no tiene tests automatizados ni smoke tests definidos hoy.

## Alternativa descartada

### Migrar todo el monorepo a JavaScript

Descartada para esta feature.

Motivo:

- el coste es transversal y alto;
- el beneficio principal es familiaridad del autor, no mejora técnica del producto;
- se perdería el valor del contrato compartido tipado entre frontend, backend y dominio;
- aumentaría el riesgo justo en una reestructuración que ya de por sí mueve archivos, scripts y despliegue.
