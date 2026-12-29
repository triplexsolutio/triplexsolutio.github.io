# Actualizaciones de TriplexSolutio

## Pausa temporal desde el 28 de diciembre de 2026

Se ha desactivado [TriplexSolutio portfolio updates](https://github.com/triplexsolutio/triplexsolutio.github.io/actions/workflows/monthly.yml) en GitHub Actions mientras se recupera AnimeVeritas. Queda en pausa la publicación automática tanto de tráfico como de redes. El último corte publicado de Vercel termina el 20 de diciembre de 2026. Search Console y Adsterra conservan noviembre de 2026.

Para actualizar solo seguidores durante la pausa, usa el último día común a los seis perfiles y entrega únicamente el bloque `followers` a `ops/monthly.py --preview`. Comprueba que se mantienen los bloques `vercel`, `google` y `ads` de `ops/current.json` y regenera el media kit. Antes de reactivar el flujo, revisa los periodos recopilados durante la incidencia en las ramas `traffic` y `metrics`.

## Funcionamiento habitual

GitHub Actions recoge los datos y publica el HTML y el media kit. La web es estática. Las visitas no generan consultas a las fuentes.

## Calendario en hora de Madrid

- Los lunes a las 08:43 se consultan los 30 días completos hasta el domingo, en UTC. Se intenta publicar a las 11:17 y 18:17. Solo se actualiza Vercel. El gráfico y las cifras de la fila usan el mismo periodo.
- El 15 y el 28 se guardan cortes privados del mes en curso. Permiten recuperar los primeros días aun cuando el periodo supere el historial disponible de Instagram.
- El día 1 se completa el mes anterior a las 07:37 y las 13:37. La publicación se intenta a las 10:17, 16:17 y 22:17. GitHub puede retrasar estas ejecuciones.
- El 4 y el 6 se revisa el mismo mes a las 07:37. Se comprueba si hay correcciones a las 12:17 y a las 20:17. Una edición idéntica no genera otro despliegue.

## Qué llega a la web

La rama traffic contiene el corte semanal y la rama metrics el cierre mensual. Cada una tiene un fichero totals.json. El flujo valida cada entrega y mantiene los datos de las demás plataformas. Rechaza series de tráfico incompletas o con páginas vistas que no coincidan con el total. Un periodo mensual parcial muestra su último día disponible.

El recuento de seguidores usa el último día común a los seis perfiles, sin X. La tasa de interacción de Instagram es el total de interacciones dividido por las visualizaciones del mismo intervalo. La media global de visualizaciones comunicada por el creador es independiente de esta tasa.

Los visitantes únicos de AnimeVeritas se consultan para todo el intervalo en una sola petición. Search Console aporta impresiones y clics consolidados de búsqueda web. La web añade los ingresos de Adsterra en USD a las impresiones y los clics solo cuando llega un mes completo. El media kit y la impresión del navegador excluyen el importe.

## Publicación

El flujo monthly.yml admite una vista previa manual con publish=false. Selecciona weekly para el corte de Vercel. Para publicar se valida que el PDF ocupe una página, contenga texto y conserve los enlaces del proyecto y de contacto. El HTML, el PDF y ops/current.json se guardan juntos en main. Cloudflare Pages sirve el resultado de node build.mjs.

## Ingresos de Adsterra

El colector de AnimeVeritas en `.github/scripts/portfolio.py` suma las lecturas diarias de los dominios seleccionados en el mismo intervalo UTC que las impresiones y los clics. Redondea una vez a centavos de dólar y envía el entero opcional `ads.adRevenueUsdCents` por la rama metrics. El cierre del día 1 y las correcciones del 4 y el 6 usan la misma fila. No se envían a la web los importes diarios ni las credenciales.

Un cero verificado se muestra como 0,00 USD. Si el siguiente periodo llega sin importe, se oculta la fila de ingresos. Una entrega antigua sin ingresos no sobrescribe un cierre completo del mismo mes. El importe mensual forma parte del HTML público y de los datos de publicación. La generación del PDF retira la fila antes de imprimir y la hoja de impresión también la oculta.

Al desplegar, actualizar primero el receptor TriplexSolutio y después el colector AnimeVeritas. Las versiones anteriores del receptor rechazan campos desconocidos.
