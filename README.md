# TriplexSolutio

Landing personal en español. Para ver el globo de Three.js usa el servidor HTTP local. Al abrir el archivo directamente puede mostrarse la ilustración estática.

## Publicación

Con Node.js 20 o posterior, ejecuta `node build.mjs` en una copia limpia. Comprueba los enlaces internos y copia los recursos públicos en dist. Para revisar el resultado localmente ejecuta `python -m http.server 8076 --bind 127.0.0.1 --directory dist`.

En Cloudflare Pages conecta este repositorio, selecciona main, sin framework, comando `node build.mjs` y directorio de salida `dist`. La integración de Git actualiza el sitio con cada push. La función de la guía está en `functions/api/guia-gratuita-ia.js`. Las claves privadas `BREVO_API_KEY` y `TURNSTILE_SECRET_KEY` se configuran como secretos de producción de Pages. La clave pública de Turnstile y el enlace de entrega se definen en `wrangler.jsonc`.

La dirección canónica es https://triplexsolutio.pages.dev/. La versión estática no ejecuta la función de envío.

## Mantenimiento

Consulta [el procedimiento de cierre](ops/CIERRE.md) para la publicación automática del día 1 y las correcciones del día 4. La portada, Colaboraciones y el media kit se actualizan en una sola confirmación. La plantilla de impresión vive en `ops/media-kit.html`. Las marcas de datos de index.html delimitan los valores públicos. Conserva los marcadores al modificar la plantilla. Para comprobar los cálculos ejecuta python ops/test_monthly.py.

El sitio no consulta las plataformas al recibir visitas. Las estadísticas conservan sus propios periodos si alguna fuente va retrasada. Consulta DESIGN.md para las fuentes iniciales y decisiones de diseño.

## Globo interactivo

La compilación habitual usa el módulo local ya generado en `art/globo.js`. Si cambia la geometría o el mapa, ejecuta `npm ci --prefix propuestas --ignore-scripts` y `node propuestas/build.mjs` para regenerarlo desde `propuestas/globo.js`. Este paso también recompila la web y el comparador local. Actualiza la versión del módulo en `propuestas/escena.js` y las versiones de los recursos modificados en `index.html`.

## Guía de IA

La sección `#guia-gratuita-ia` registra solicitudes en la lista 10 de Brevo. El remitente 1 envía `muestras/guia-ia.pdf` una vez por dirección cada 24 horas desde la aceptación del mensaje. Una vez publicada la versión interactiva, cambia `GUIDE_PUBLIC_URL` a `https://animeveritas.com/guide-to-using-ai`.

La función usa el enlace D1 `GUIDE_DB` de producción. En una instalación nueva, ejecuta `guia/limite.sql` antes de desplegar. La tabla almacena una huella SHA-256 de la dirección normalizada, el identificador del intento, su estado y el vencimiento. Cada solicitud verificada limpia los registros caducados. Los rechazos explícitos liberan la reserva. Si se pierde la respuesta del envío, se conserva la reserva para evitar duplicados. Las pruebas locales se ejecutan con Node 24 y `node --test guia/envio.test.mjs`.
