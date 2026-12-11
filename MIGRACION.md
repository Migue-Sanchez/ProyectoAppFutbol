# Primera etapa de reestructuración

Esta entrega reorganiza los archivos fuente en carpetas coherentes con las rutas relativas que ya aparecen en los imports. Conserva los componentes y pantallas actuales.

## Qué cambia

- Se agrupan componentes, tipos, utilidades y servicios.
- Se añade el contrato genérico de repositorio y un adaptador JSON Server.
- Se amplía el modelo de competición con `region`, `proveedorId` y `origen`, todos opcionales para mantener compatibilidad con los registros actuales.
- Se introduce el modelo inicial `Temporada`.
- Se añade el contrato de proveedor deportivo para desacoplar API-Football de la interfaz.
- `api.ts` pasa a usar `VITE_API_URL` y añade lectura por ID y actualización parcial mediante PATCH.

## Qué NO se ha migrado todavía

- `App.tsx` todavía contiene llamadas HTTP directas para no cambiar a ciegas el comportamiento de formularios y sincronización. La siguiente tarea será sustituirlas por `competicionesRepository` y `equiposRepository`.
- `apiSportService.ts` todavía realiza llamadas desde el navegador y lee la clave `VITE_APISPORTS_KEY`. No publicar así: la clave debe moverse a un backend.
- No se ha migrado la persistencia a PostgreSQL.
- No se han rediseñado todavía las pantallas ni los cálculos estadísticos.

## Información necesaria para validar el proyecto completo

El ZIP recibido no incluye `package.json`, `tsconfig.json`, configuración de Vite, `index.html`, `db.json`, archivos de entorno ni configuración de despliegue. Por eso esta entrega no se puede compilar ni ejecutar de forma aislada y no se puede confirmar compatibilidad con las versiones instaladas.
