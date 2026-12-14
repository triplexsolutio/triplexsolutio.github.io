# TriplexSolutio

Landing personal en español. Se puede abrir index.html directamente.

## Publicación

Con Node.js 20 o posterior, ejecuta `node build.mjs` en una copia limpia. Comprueba los enlaces internos y copia los recursos públicos en dist. Para revisar el resultado localmente ejecuta `python -m http.server 8010 --directory dist`.

En Cloudflare Pages conecta este repositorio, selecciona main, sin framework, comando `node build.mjs` y directorio de salida `dist`. La integración de Git actualiza el sitio con cada push. No hacen falta secretos ni funciones. wrangler.jsonc sirve como alternativa para Workers Static Assets. No se necesitan los dos despliegues.

La dirección canónica actual es https://triplexsolutio.github.io/. Si Pages pasa a ser el sitio principal, sustituye ese origen en index.html, robots.txt y sitemap.xml y redirige el anterior si es posible. El subdominio de prueba puede seguir apuntando a la canónica original.

## Mantenimiento

Al inicio del mes actualiza los datos y periodos en index.html. Mantén el último mes completo en Resultados del mes hasta que hayan cerrado las tres fuentes. La media global de visualizaciones la facilita Carlos. El detalle de Instagram cubre su propio periodo móvil. Consulta DESIGN.md para las fuentes y decisiones de diseño.

Para regenerar TriplexSolutio-Media-Kit.pdf abre la página en Chromium y usa Imprimir, Guardar como PDF, A4, sin márgenes, sin encabezados ni pies, con fondos y escala 100 %. La hoja de impresión incorpora el pack estándar. Comprueba que cabe en una página, actualiza el archivo en la raíz y vuelve a ejecutar `node build.mjs`. Si cambias la hoja de estilo, el script o el PDF, incrementa su parámetro v en index.html para renovar la caché.
