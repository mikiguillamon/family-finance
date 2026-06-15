# Tasks

- [x] Reubicar los workspaces bajo `src/` y actualizar las rutas del monorepo sin cambiar el comportamiento funcional (R2, R6)
- [x] Actualizar `package.json`, workspaces y scripts raíz para soportar `dev`, `dev:frontend`, `dev:backend`, `build` y `typecheck` desde un flujo único (R1, R2)
- [x] Añadir un mecanismo simple de ejecución paralela para frontend y backend en desarrollo local (R1)
- [x] Ajustar `tsconfig`, aliases y configuración de build para reflejar la nueva estructura física (R2, R4)
- [x] Mantener el paquete de dominio compartido tipado y revisar el código movido para reducir fricción innecesaria de TypeScript (R4, R5)
- [x] Añadir Dockerfiles separados para frontend y backend y un `.dockerignore` compatible con Coolify (R3)
- [x] Documentar variables, puertos y flujo de despliegue en Coolify para ambos servicios (R1, R3, R5)
- [x] Definir y añadir un smoke check ejecutable al repositorio y registrarlo en `harness.config.json` si queda estable dentro del entorno local (R1, R3, R6)
- [x] Verificar `npm run typecheck` y `npm run build` tras la reestructuración (R1, R2, R4, R6)
- [x] Verificar `./init.sh` al cierre y dejar trazabilidad explícita entre requisitos y verificación ejecutada (R6)
