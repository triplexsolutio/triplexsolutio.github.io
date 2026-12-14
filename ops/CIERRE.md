# Cierre mensual de TriplexSolutio

GitHub Actions recoge los datos y publica el HTML y el media kit. La web es estática. Las visitas no generan consultas a las fuentes.

## Calendario en hora de Madrid

- El 15 y el 28 se guardan cortes privados del mes en curso. Permiten recuperar los primeros días aun cuando el periodo supere el historial disponible de Instagram.
- El día 1 se completa el mes anterior a las 07:37 y las 13:37. La publicación se intenta a las 10:17, 16:17 y 22:17. GitHub puede retrasar estas ejecuciones.
- El 4 y el 6 se revisa el mismo mes a las 07:37. Se comprueba si hay correcciones a las 12:17 y a las 20:17. Una edición idéntica no genera otro despliegue.

## Qué llega a la web

La rama metrics contiene un único fichero totals.json con cifras agregadas y fechas. La publicación lee ese fichero como datos, comprueba los campos de cada fuente y conserva la última cifra válida con su fecha cuando una lectura falta o retrocede. Si el periodo es parcial se muestra su último día disponible.

El recuento de seguidores usa el último día común a los seis perfiles, sin X. La tasa de interacción de Instagram es el total de interacciones dividido por las visualizaciones del mismo intervalo. La media global de visualizaciones comunicada por el creador es independiente de esta tasa.

Los visitantes únicos de AnimeVeritas se consultan para todo el intervalo en una sola petición. Search Console aporta impresiones y clics consolidados de búsqueda web. De la publicidad solo se publican impresiones y clics.

## Publicación

El flujo monthly.yml admite una vista previa manual con publish=false. Para publicar se valida que el PDF ocupe una página, contenga texto y conserve los enlaces del proyecto y de contacto. El HTML, el PDF y ops/current.json se guardan juntos en main. Cloudflare Pages sirve el resultado de node build.mjs.
