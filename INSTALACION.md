# Actualización acumulativa (fase 4 + avances de 5 y 6)

1. Haz una copia de tu proyecto. Copia `src`, `servidor`, `migracion` y `vite.config.ts` sobre la raíz. No reemplaces tu JSON ni tu `.env`.
2. Con JSON Server detenido, ejecuta `node migracion/preparar-datos.mjs`. Conserva las colecciones existentes y crea una copia de seguridad.
3. En `.env`, cambia el nombre de la clave de API-Sports de `VITE_APISPORTS_KEY` a `APISPORTS_KEY` (o copia el valor de `VITE_SEASON_STATS_API_KEY` si era la clave usada). Elimina las antiguas variables VITE que contengan secretos. Si una clave estuvo publicada, rótala. Para logos de pago, si se usan, configura `VITE_SPORTS_API_URL=/api/football`. El endpoint opcional de estadísticas personalizado requiere su propio proxy si necesita autenticación; déjalo sin configurar hasta entonces.
4. Abre tres terminales: inicia JSON Server como siempre; en otra `node --env-file=.env servidor/proxy.mjs` (Node 20.6+); en otra `npm run dev`. El proxy escucha solo en localhost. Sin clave, la gestión manual sigue disponible.
5. Ejecuta `npm run build` en tu PC.

## Pruebas
- Crear dos temporadas, copiar participantes, añadir/quitar equipos, recargar.
- Abrir centro de competición, seleccionar temporada, introducir resultados y guardar; cambiar de temporada y verificar aislamiento. Los datos originales se conservan en su opción propia.
- Copiar estadísticas de jugadores: solo se copian las que tengan etiqueta de temporada exactamente igual al nombre elegido. No se asignan automáticamente datos antiguos de fecha desconocida. Las copias quedan dentro de la temporada.
- Consultar API-Sports y repetir consulta; comprobar errores sin clave y con cuota agotada. El caché de navegador y servidor caduca en seis horas; el contador del proxy es local y se reinicia al reiniciar el proceso, no sustituye la cuota real del proveedor.

## Pendiente antes de publicar
No es una versión pública lista: JSON Server sigue siendo el almacenamiento, no hay autenticación, permisos, ni transacciones; el proxy local necesita autenticación y límites persistentes antes de exponerse. No se ha migrado a PostgreSQL/Supabase ni configurado alojamiento. Las estadísticas globales y la edición individual de jugadores todavía usan el modelo original; las copias de temporada se consultan en el centro de competición. Los calendarios guardados no se regeneran automáticamente al cambiar participantes, para no perder resultados. No se ha ejecutado una prueba real de navegador ni API. TypeScript 5.8.3 disponible en el entorno verifica el código de src, no equivale a compilar con las dependencias de tu PC.
