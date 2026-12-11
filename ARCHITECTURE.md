# Arquitectura propuesta

## Objetivo
Aplicación de fútbol inicialmente personal y preparada para publicación, con entrada de datos mixta (API + edición manual) y React/TypeScript como tecnología de interfaz.

## Estructura

- `src/pantallas`: composición de páginas y navegación.
- `src/componentes`: componentes visuales reutilizables.
- `src/types`: modelos y contratos del dominio.
- `src/utils`: funciones puras de cálculo y transformación.
- `src/repositories`: contratos de persistencia y adaptadores.
- `src/services`: casos de uso y acceso a servicios.
- `src/providers`: integraciones con proveedores deportivos externos.
- `data`: datos locales de desarrollo.

## Reglas de dependencia

1. Los componentes no llaman directamente a proveedores externos.
2. Las pantallas consumen repositorios o servicios, no `fetch` de persistencia.
3. Los repositorios no conocen React ni componentes.
4. Los proveedores externos se traducen a modelos internos antes de guardarse.
5. La edición manual y la sincronización API deben pasar por la misma validación de dominio.
6. Cada entidad sincronizable debe conservar el identificador del proveedor y su origen.
7. Los datos ya almacenados deben seguir consultándose aunque el proveedor externo no esté disponible.

## Modelo funcional

- Competición: tipo, ámbito (clubes/selecciones), región (clubes), confederación (selecciones), logo y metadatos.
- Temporada: pertenece a una competición; conserva participantes, partidos y estadísticas históricas.
- Equipo/selección: entidad permanente que puede participar en varias competiciones y temporadas.
- Jugador: identidad permanente; su pertenencia a equipos y sus estadísticas se registran por temporada.
- Partido: pertenece a una temporada; sus eventos alimentan las estadísticas calculadas.
- Recursos multimedia: URL, tipo de recurso, proveedor, atribución, estado de validación y fecha de comprobación.

## Persistencia

JSON Server se mantiene como adaptador provisional de desarrollo. La interfaz `Repositorio` permite incorporar posteriormente una base relacional sin cambiar los componentes. Para publicación se recomienda PostgreSQL; la elección e implantación concreta queda pendiente de disponer del proyecto completo y revisar despliegue, autenticación y requisitos.

## Seguridad

No guardar claves privadas en variables `VITE_*`: son visibles desde el navegador. Las llamadas autenticadas a API-Football deben pasar por backend o función segura.
