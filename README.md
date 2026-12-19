# TriplexSolutio

Landing personal en español. Para ver el globo de Three.js usa el servidor HTTP local. Al abrir el archivo directamente puede mostrarse la ilustración estática.

## Editar los textos

Busca la frase en `content/` y edita su valor en el JSON. Mantén las claves y usa texto plano, sin etiquetas HTML. Una misma clave puede aparecer en varias páginas. Por ejemplo, `comunes.pie.descripcion` cambia el pie de la portada, Colaboraciones, la demo y el media kit. `guia.portada.titulo` y `guia.portada.destacado` se usan tanto en la portada como en las dos versiones del correo.

| Archivo de content | Contenido |
| --- | --- |
| comunes.json | Navegación, contacto, marca, pie, plataformas, audiencia y gráfico |
| home.json | Portada, proyectos, proceso, contacto y SEO |
| servicios.json | Nombres, descripciones, puntos y acciones de cada servicio |
| colaboraciones.json | Presentación, calculadora, etiquetas de tarifas y borrador del correo |
| guia.json | Sección de la guía, aviso y estados del botón |
| emails.json | Asunto, ejercicios, botones y pie del correo automático |
| automatizacion.json | Panel de ejemplo, reglas, simulación y mensajes |
| legales.json | Aviso legal, privacidad y cookies |
| kit.json | Contenido exclusivo de la versión impresa |

El apartado `interfaz` contiene las etiquetas que cambian al interactuar. Las tarifas de cálculo siguen en `estimate.js`. Las cifras y fechas que actualiza el robot proceden de `ops/current.json`. Los PDF ya exportados se conservan hasta que se genere la siguiente edición.

Ejecuta `node build.mjs` después de editar. Para ver el sitio y descargar una muestra local del correo con su PDF usa `node ops/preview.mjs` y abre http://127.0.0.1:8077/. Este modo no registra direcciones ni realiza envíos. Reinicia la vista previa tras modificar el contenido del correo.

## Publicación

Vercel publica [triplexsolutio.dev](https://triplexsolutio.dev/) desde la rama `main` de GitHub, incluidos los cambios de estadísticas. El proyecto `triplexsolutio` usa Node 24, ejecuta `npm test && node build.mjs` y publica `dist` y la función `api/guia-gratuita-ia.js`. Para probar en local ejecuta `npm ci`, `npm test` y `npm run build`. GitHub Pages conserva el espejo estático sin API. El despliegue antiguo de Cloudflare Pages queda disponible solo por ejecución manual.

En producción configura `BREVO_API_KEY` y `TURNSTILE_SECRET_KEY` como secretos. Configura `TURNSTILE_SITE_KEY`, `GUIDE_PUBLIC_URL` con el valor `https://triplexsolutio.dev/muestras/guia-ia.pdf` y vincula el almacén privado `triplexsolutio-guia` en París para obtener `BLOB_READ_WRITE_TOKEN`. Tras rotar una clave, vuelve a desplegar y comprueba la API. Turnstile valida el dominio real.

## Mantenimiento

Las plantillas usan `{{ site.data.archivo.seccion.clave | escape }}`. Para añadir otra clave de interfaz, agrégala al grupo `interfaz` de la página correspondiente. Comprueba los textos con `node --test ops/contenido.test.mjs`. La compilación falla si falta una referencia. Conserva los marcadores de estadísticas y las versiones de los scripts al editar plantillas.

Consulta [el procedimiento de cierre](ops/CIERRE.md) para la publicación automática del día 1 y las correcciones del día 4. La portada, Colaboraciones y el media kit se actualizan en una sola confirmación. La plantilla de impresión vive en `ops/media-kit.html`. Las marcas de datos de index.html delimitan los valores públicos. Conserva los marcadores al modificar la plantilla. Para comprobar los cálculos ejecuta python ops/test_monthly.py.

El sitio no consulta las plataformas al recibir visitas. Las estadísticas conservan sus propios periodos si alguna fuente va retrasada. Consulta DESIGN.md para las fuentes iniciales y decisiones de diseño.

## Globo interactivo

La compilación habitual usa el módulo local ya generado en `art/globo.js`. Si cambia la geometría o el mapa, ejecuta `npm ci --prefix propuestas --ignore-scripts` y `node propuestas/build.mjs` para regenerarlo desde `propuestas/globo.js`. Este paso también recompila la web y el comparador local. Actualiza la versión del módulo en `propuestas/escena.js` y las versiones de los recursos modificados en `index.html`.

## Guía de IA

La sección `#guia-gratuita-ia` registra solicitudes en la lista 10 de Brevo. El remitente 1 envía `muestras/guia-ia.pdf` una vez por dirección cada 24 horas desde la aceptación del mensaje. Si cambia `GUIDE_PUBLIC_URL`, revisa también la validación del destino en `guia/envio.mjs` y `.github/cloudflare/deploy.mjs`.

La reserva en Vercel Blob usa una huella SHA-256 de la dirección normalizada y escrituras condicionales por ETag. Nunca almacena la dirección en claro. La reserva inicial vence en 90 segundos. Antes de contactar con el servicio de envío se reserva un día, y se actualiza al recibir la aceptación. Los rechazos explícitos liberan la reserva. El almacenamiento borra automáticamente los objetos tras dos días. D1 se conserva únicamente para la versión antigua de Cloudflare Pages.
