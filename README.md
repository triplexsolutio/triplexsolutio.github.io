# TriplexSolutio

Landing personal en español. Se puede abrir index.html directamente.

## Publicación

Con Node.js 20 o posterior, ejecuta `node build.mjs` en una copia limpia. Comprueba los enlaces internos y copia los recursos públicos en dist. Para revisar el resultado localmente ejecuta `python -m http.server 8010 --directory dist`.

En Cloudflare Pages conecta este repositorio, selecciona main, sin framework, comando `node build.mjs` y directorio de salida `dist`. La integración de Git actualiza el sitio con cada push. No hacen falta secretos ni funciones. wrangler.jsonc sirve como alternativa para Workers Static Assets. No se necesitan los dos despliegues.

La dirección canónica actual es https://triplexsolutio.github.io/. Si Pages pasa a ser el sitio principal, sustituye ese origen en index.html, robots.txt y sitemap.xml y redirige el anterior si es posible. El subdominio de prueba puede seguir apuntando a la canónica original.

Las métricas quedan fijas en index.html. Revisar al inicio de cada mes las cifras y fechas de las redes, el porcentaje de la barra en site.css y el último mes natural cerrado de AnimeVeritas. No se incluyen credenciales ni consultas a proveedores.

Consulta DESIGN.md para la auditoría y las decisiones de diseño.


