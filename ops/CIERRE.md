# Cierre de TriplexSolutio

La tarea de Codex en el equipo de Carlos recopila y prepara las fuentes a las 08:15 de Madrid los días 15, 28, 1 y 4. Los días 15 y 28 prepara el mes en curso. El 1 y el 4 completa el anterior. El día 1 se publica lo disponible y el 4 se revisa. GitHub Actions lo intenta a las 08:17, 14:17 y 20:17 UTC en ambas fechas, sin duplicar la misma edición. Los horarios de GitHub pueden sufrir demoras. El PDF se valida antes de confirmar el cambio.

## Recogida privada

En la carpeta monthly-private junto a landing guarda dos archivos por fecha de ejecución. No los añadas al repositorio.

- ig-AAAA-MM-DD.json contiene un array de filas diarias de Windsor.ai para Instagram de @triplexsolutio. Usa los últimos 30 días sin hoy con date, views, total_interactions, likes, saves, shares y comments. No sumes dos veces los mismos días ni sustituyas lecturas ausentes por cero. stage.py une las lecturas, conserva la más reciente por día y termina en el primer hueco.
- summary-AAAA-MM-DD.json contiene solamente las fuentes que hayan respondido con datos comprobables. Usa las claves y tipos de ops/current.json, omitiendo instagram, que calcula el script. Las fechas end son inclusivas. No guardes ninguna clave extra.

Obtén followers de la pestaña Estadísticas de seguidores de https://animeveritas.com/admin-panel sin ejecutar actualizaciones de pago. Usa ig para Instagram TriplexSolutio, av para Instagram animeveritas.official, tt para TikTok, pin para Pinterest, fb para Facebook y threads para Threads. Excluye X. Comprueba el total de los seis. La media global de visualizaciones comunicada por Carlos queda fija hasta disponer de una serie comparable de todas las redes.

Para las fuentes de tráfico usa desde el primer día del mes objetivo hasta el último día completo disponible dentro de ese mes. Nunca sumes visitantes únicos de periodos menores. No mezcles datos provisionales en un mes completo.

- vercel se obtiene de Vercel Analytics del proyecto anime-veritas, producción, intervalo completo. Guarda pageviews y visitors.
- google usa Search Console de sc-domain:animeveritas.com, búsqueda web sin filtros, suma impresiones y clics de las filas por día disponibles y consolidadas. Guarda searchViews y searchClicks.
- ads usa el panel de Adsterra con dominio animeveritas.com en UTC. Guarda adViews y adClicks. Nunca publiques ingresos, CPM ni saldo.

Ejecuta python ops/stage.py desde landing para validar, y python ops/stage.py --send para guardar solo agregados públicos en la variable TRIPLEX_NEXT. Si la copia local está desactualizada, usa git pull --ff-only origin main cuando esté limpia. Con cambios locales, no los sobrescribas. El script de publicación no admite regresiones de fecha. Si hay una fuente ausente conserva los valores anteriores con su periodo original. Si faltan sesiones avisa de las fuentes pendientes y continúa con las disponibles.

## Verificación

Comprueba la ejecución con gh run list -R triplexsolutio/triplexsolutio.github.io -w monthly.yml --limit 3. El 1 y el 4, si ya están listos los agregados, se puede adelantar el despliegue con gh workflow run monthly.yml -R triplexsolutio/triplexsolutio.github.io -f publish=true. Sin publicar usa publish=false. Verifica el resultado en https://triplexsolutio.pages.dev/ y comprueba el PDF. Si el primer día se interrumpe el proceso, los reintentos permiten publicar los cortes disponibles. Si no hay datos recientes, conserva los periodos reales y notifica el fallo. No cambies fechas para aparentar una actualización.

La tarea local necesita el ordenador encendido y sesiones válidas. Las ejecuciones programadas de GitHub son independientes del equipo. No guardes secretos en el repositorio público, en el HTML ni en la variable de datos.
