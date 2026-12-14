# TriplexSolutio

Landing personal en español. Para ver el globo de Three.js usa el servidor HTTP local. Al abrir el archivo directamente puede mostrarse la ilustración estática.

## Publicación

Con Node.js 20 o posterior, ejecuta `node build.mjs` en una copia limpia. Comprueba los enlaces internos y copia los recursos públicos en dist. Para revisar el resultado localmente ejecuta `python -m http.server 8076 --bind 127.0.0.1 --directory dist`.

En Cloudflare Pages conecta este repositorio, selecciona main, sin framework, comando `node build.mjs` y directorio de salida `dist`. La integración de Git actualiza el sitio con cada push. No hacen falta secretos ni funciones. wrangler.jsonc especifica el directorio de salida de Cloudflare Pages.

La dirección canónica es https://triplexsolutio.pages.dev/. GitHub Pages conserva una copia con la misma URL canónica.

## Mantenimiento

Consulta [el procedimiento de cierre](ops/CIERRE.md) para la publicación automática del día 1 y las correcciones del día 4. El HTML y el media kit se actualizan en una sola confirmación. Las marcas de datos de index.html delimitan los valores públicos. Conserva los marcadores al modificar la plantilla. Para comprobar los cálculos ejecuta python ops/test_monthly.py.

El sitio no consulta las plataformas al recibir visitas. Las estadísticas conservan sus propios periodos si alguna fuente va retrasada. Consulta DESIGN.md para las fuentes iniciales y decisiones de diseño.

## Globo interactivo

La compilación habitual usa el módulo local ya generado en `art/globo.js`. Si cambia la geometría o el mapa, ejecuta `npm ci --prefix propuestas --ignore-scripts` y `node propuestas/build.mjs` para regenerarlo desde `propuestas/globo.js`. Este paso también recompila la web y el comparador local. Actualiza la versión del módulo en `propuestas/escena.js` y las versiones de los recursos modificados en `index.html`.
