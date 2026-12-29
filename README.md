# TriplexSolutio

Web personal en español e inglés. Para ver el globo de Three.js usa el servidor HTTP local. Al abrir el archivo directamente puede mostrarse la ilustración estática.

## Idiomas de la web

El español utiliza las rutas actuales y el inglés se sirve en `/en/`. El selector conserva el ancla de la página y el idioma se mantiene en los enlaces internos. Para probarlo en local ejecuta `node ops/preview.mjs --port=8087` y abre [español](http://127.0.0.1:8087/) o [inglés](http://127.0.0.1:8087/en/). Usa el servidor del proyecto para resolver las rutas sin extensión. Reinícialo al modificar los catálogos.

Edita las traducciones web en `content/en/` con las mismas claves que en español. Los textos de navegación, ejercicios y compra de la guía web están en `clase.json`. En `en/aula.json` conserva el orden de los pasos y opciones, las claves de cada skill y los títulos originales que identifican los ejemplos. Los vídeos destacados comparten el título y el subtítulo originales. Los PDF, ZIP y correos automáticos mantienen sus fuentes originales. Ejecuta `npm test` y `npm run build` para comprobar los dos idiomas. La compilación de Node genera ambas versiones en `dist/`. El espejo Jekyll sigue usando las plantillas en español.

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

Revisa el [correo de la guía](http://localhost:8077/correo-guia.html) y el [correo de compra](http://localhost:8077/correo-compra.html) con las plantillas actuales. El segundo usa una compra simulada y necesita el ZIP privado local. El correo enlaza a las condiciones de la web. El PDF adjunto conserva el justificante y las condiciones de la compra. En Preview y en la simulación local también se adjunta el ZIP.

## Publicación

Vercel publica [triplexsolutio.dev](https://triplexsolutio.dev/) desde la rama `main` de GitHub, incluidos los cambios de estadísticas. El proyecto `triplexsolutio` usa Node 24, ejecuta `npm test && node build.mjs` y publica `dist` y las funciones de `api/`. Para probar en local ejecuta `npm ci`, `npm test` y `npm run build`. GitHub Pages conserva el espejo estático sin API. El despliegue antiguo de Cloudflare Pages queda disponible solo por ejecución manual.

En producción configura `BREVO_API_KEY` y `TURNSTILE_SECRET_KEY` como secretos. Configura `TURNSTILE_SITE_KEY`, `GUIDE_PUBLIC_URL` con el valor `https://triplexsolutio.dev/guia-gratuita-de-ia` y vincula el almacén privado `triplexsolutio-guia` en París para obtener `BLOB_READ_WRITE_TOKEN`. Tras rotar una clave, vuelve a desplegar y comprueba la API. Turnstile valida el dominio real.

## Mantenimiento

Las plantillas usan `{{ site.data.archivo.seccion.clave | escape }}`. Para añadir otra clave de interfaz, agrégala al grupo `interfaz` de la página correspondiente. Comprueba los textos con `node --test ops/contenido.test.mjs`. La compilación falla si falta una referencia. Conserva los marcadores de estadísticas y las versiones de los scripts al editar plantillas.

Consulta [el procedimiento de cierre](ops/CIERRE.md) para la publicación automática del día 1 y las correcciones del día 4. La portada, Colaboraciones y el media kit se actualizan en una sola confirmación. La plantilla de impresión vive en `ops/media-kit.html`. Las marcas de datos de index.html delimitan los valores públicos. Conserva los marcadores al modificar la plantilla. Para comprobar los cálculos ejecuta python ops/test_monthly.py.

El sitio no consulta las plataformas al recibir visitas. Las estadísticas conservan sus propios periodos si alguna fuente va retrasada. Consulta DESIGN.md para las fuentes iniciales y decisiones de diseño.

## Globo interactivo

La compilación habitual usa el módulo local ya generado en `art/globo.js`. Si cambia la geometría o el mapa, ejecuta `npm ci --prefix propuestas --ignore-scripts` y `node propuestas/build.mjs` para regenerarlo desde `propuestas/globo.js`. Este paso también recompila la web y el comparador local. Actualiza la versión del módulo en `propuestas/escena.js` y las versiones de los recursos modificados en `index.html`.

## Guía de IA

La sección `#guia-gratuita-ia` registra solicitudes en la lista 10 de Brevo. El remitente 1 envía `muestras/guia-ia.pdf` una vez por dirección cada 24 horas desde la aceptación del mensaje. Si cambia `GUIDE_PUBLIC_URL`, revisa también la validación del destino en `guia/envio.mjs` y `.github/cloudflare/deploy.mjs`.

La reserva en Vercel Blob usa una huella SHA-256 de la dirección normalizada y escrituras condicionales por ETag. Nunca almacena la dirección en claro. La reserva inicial vence en 90 segundos. Antes de contactar con el servicio de envío se reserva un día, y se actualiza al recibir la aceptación. Los rechazos explícitos liberan la reserva. El almacenamiento borra automáticamente los objetos tras dos días. D1 se conserva únicamente para la versión antigua de Cloudflare Pages.


El adjunto se genera con `python ops/guia-pdf.py` y contiene enlaces públicos. `--local-links` genera la copia `outputs/qa/guia-ia-local.pdf`. Comprueba con `pdfinfo -url muestras/guia-ia.pdf` que ningún enlace apunte a localhost.

## Creator Pack

La edición 1.0 reúne 16 skills. La única página de compra es `/guia-gratuita-de-ia#pack`. Los archivos comerciales, los generadores privados y las pruebas manuales de correo quedan fuera del repositorio y de la compilación.

### Pruebas

1. Ejecuta `npm ci`, `npm test` y `npm run build` con Node 24. Ejecuta `python -m unittest discover -s ops -p test_monthly.py` para comprobar los cierres mensuales.
2. En la estación del autor, verifica la edición con `python ops/pack-local.py --test` en un entorno con Pillow 11.3–12, FFmpeg y FFprobe. El archivo esperado es `outputs/privado/TriplexSolutio-Creator-Pack.zip`. Revisa la licencia y las instrucciones antes de distribuirlo.
3. Ejecuta `node ops/preview.mjs` para la prueba sin red en el puerto 8077. La simulación firma eventos de prueba y usa almacenamiento temporal en memoria. Al reiniciar caducan las descargas simuladas. El correo local incluye el ZIP para inspeccionar el adjunto.
4. Para probar el Checkout de Stripe, utiliza el perfil de CLI `triplexsolutio` autorizado solo en el [entorno de pruebas](https://dashboard.stripe.com/acct_1UreSMGxy2j2iZOj/test/products/prod_VtRMuRpeoX5wbw). Usa `stripe login --project-name triplexsolutio` y verifica la selección con `stripe whoami --format json --project-name triplexsolutio`. El ejecutable puede estar en PATH o en `outputs/qa/stripe-cli/stripe.exe`. Ejecuta `node ops/preview.mjs --stripe-sandbox` y abre [el pack de prueba](http://127.0.0.1:8079/guia-gratuita-de-ia#pack). La CLI recibe las notificaciones de Stripe y las reenvía al servidor local. Los pedidos de este modo se guardan en memoria y no se envían correos. Usa únicamente medios de prueba de Stripe.

### Compra en Preview protegida

Abre la URL propia del despliegue de Preview y entra en `/guia-gratuita-de-ia#pack`. Inicia sesión en Vercel y comprueba que el botón dice «Probar pago con Stripe». Completa el pago de prueba y espera el regreso al mismo despliegue. Si el aviso se retrasa, el servidor comprueba la sesión, el precio, el pago y el cargo con Stripe. Esta consulta exige la cookie del navegador original. En producción el webhook también entrega el pedido aunque el comprador cierre la página.

En Preview, el formulario de la guía genera un correo descargable con una dirección ficticia cuando faltan las credenciales de registro y envío. Abre el archivo EML y comprueba el PDF. La prueba de la guía deja intactos los contactos de Brevo.

El correo de prueba va únicamente a `PACK_TEST_RECIPIENT`. Incluye el enlace firmado de 72 horas y una copia del ZIP para poder abrirlo en otro dispositivo. El enlace requiere acceso a la Preview. Si se cierra Checkout antes de volver y no hay un receptor de eventos activo, la entrega de prueba puede quedar pendiente.

Para comprobar también el webhook, inicia `node ops/relay-preview.mjs <origen-de-preview> 900` antes de pagar. Requiere el perfil de Stripe del paso 4, la CLI de Vercel y un acceso de automatización temporal del proyecto. Indica en `TRIPLEX_AUTOMATION_CREATED_AT` su fecha de creación en milisegundos y en `VERCEL_CLI` la ruta al ejecutable si hace falta. Configura en Preview la firma del listener de Stripe CLI de ese perfil. El proceso termina tras reenviar el primer pago confirmado del despliegue. Comprueba el resultado 200 y el evento de entrega de Brevo. Con el mismo acceso, `node ops/check-preview-download.mjs <origen-de-preview>` permite pegar el enlace del correo sin mostrarlo y comparar el ZIP con el original. Retira el acceso temporal al terminar.

### Configuración del servidor

| Variable | Uso |
| --- | --- |
| PACK_MODE | Desactivado por defecto. `test` para Preview o `live` únicamente en producción. |
| PACK_SITE_URL | En Preview se obtiene de `VERCEL_URL`. En producción, `https://triplexsolutio.dev`. |
| PACK_SELLER_NAME y PACK_SELLER_NIF | Nombre completo o razón social y NIF aprobados para publicar. Solo en el entorno de producción con venta real. |
| PACK_SELLER_ADDRESS y PACK_SELLER_PHONE | Domicilio profesional completo y teléfono público de atención al comprador. |
| PACK_SELLER_REGISTRATION | Datos registrales cuando corresponda. |
| STRIPE_PRICE_ID | Precio de pago único en euros, 2999 céntimos. Configurar un identificador distinto por entorno. |
| STRIPE_SECRET_KEY | Clave restringida de la cuenta correspondiente. Checkout Sessions lectura y escritura, PaymentIntents y Charges lectura. |
| STRIPE_WEBHOOK_SECRET | Secreto del destino de eventos de ese entorno. |
| PACK_SIGNING_SECRET | Secreto aleatorio independiente por entorno, al menos 32 caracteres. |
| PACK_ZIP_PATH y PACK_SHA256 | Ruta privada `packs/creator-pack-1.0.zip` y huella SHA-256 hexadecimal del archivo revisado. |
| BLOB_READ_WRITE_TOKEN | Almacén privado del entorno, separado entre pruebas y producción. |
| BREVO_API_KEY | Envío mediante la API transaccional con el remitente 1. En producción es obligatoria. |
| PACK_SMTP_USER y PACK_SMTP_KEY | Alternativa exclusiva de Preview para enviar por Brevo SMTP con STARTTLS. No da acceso a contactos ni a la API de Brevo. |
| PACK_TEST_RECIPIENT | En pruebas sustituye al destinatario de Checkout. Si falta se omite el correo. |

El aviso legal y la confirmación de compra muestran los datos del vendedor. El correo público sale de `content/comunes.json`. Mantén los datos fiscales fuera de Git y de los entornos de prueba. En modo real, la compilación comprueba que están los cuatro campos obligatorios y que el justificante cabe en una página. El PDF confirma el pedido y los consentimientos. La emisión de facturas debe resolverse por separado según el régimen fiscal aplicable.

Guarda las claves en variables sensibles del servidor. Para preparar el ZIP de pruebas usa `vercel env run -e preview -- node ops/pack-preview.mjs`. Para depositar la edición revisada en el almacén privado de producción usa `vercel env run -e production -- node ops/pack-preview.mjs --stage-production`. El script rechaza sobrescrituras, compara el archivo almacenado byte a byte y verifica que el acceso anónimo está bloqueado. Ninguna de las dos operaciones activa la venta.

### Lanzamiento

1. Revisa los datos públicos del vendedor y verifica que el titular, el precio y la cuenta de cobro son los de TriplexSolutio. La asesoría gestiona impuestos y facturas fuera de Stripe. El PDF adjunto es la confirmación del pedido.
2. Con autorización para publicar, coordina la activación del webhook y el despliegue de producción con `PACK_MODE=live`. Confirma la URL definitiva, el importe y el modo de pago único. La compilación comprueba el PDF con los datos del titular y lee el ZIP privado para contrastarlo con `ops/pack-release.mjs`. Nunca promociones la compilación de pruebas con sus variables de sandbox.
3. En el primer pedido supervisa el evento de Stripe, la entrega de Brevo y la descarga en la web. Ante una incidencia, evita repetir el cobro. Localiza el pedido por referencia y comprueba los eventos pendientes antes de reenviar una notificación.
4. Conserva la edición, su precio, su clave de firma y los registros de compra mientras existan sesiones, pagos, reintentos o enlaces vigentes. Antes de cambiar la edición, prepara la compatibilidad con los pedidos anteriores o espera al cierre de esas operaciones. Desactivar todo el servicio también impediría completar descargas pendientes.

Registra en Stripe la ruta HTTPS `/api/stripe-webhook` para `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `charge.refunded` y `charge.dispute.created`. Comprueba la firma, respuesta 200 y entrega única al repetir una notificación. El regreso del navegador por sí solo no concede acceso. Los recibos enlazan a una descarga privada válida durante 72 horas. El número de pedido del correo permite localizar la sesión en Stripe y contrastar el pago. Los pedidos y revocaciones quedan en `creator-pack/<modo>/`. El indicador `sent` confirma la aceptación del proveedor o la omisión explícita en pruebas. Verifica los eventos de entrega en Brevo. Una disputa o devolución invalida el enlace. Una disputa ganada o una solicitud tras caducar exige revisión manual. Revisa las entregas inciertas en Brevo antes de reintentar un evento fuera de su ventana de deduplicación.

Antes de habilitar ventas, completa los datos fiscales y de contacto del vendedor, revisa la licencia y valida impuestos, facturación, condiciones y derechos sobre los ejemplos. Comprueba en Stripe la marca y el precio final. El código no activa Stripe Tax automáticamente. Ninguna clave de pruebas sirve para operaciones reales. Para medir ventas cuenta pedidos confirmados en Stripe. En Vercel Analytics se registran aperturas de la guía, solicitudes aceptadas, clics a proveedores, detalle del pack, apertura de compra, inicio de Checkout, cancelación y retorno con pago validado. Este último evento depende de que el visitante vuelva a la web.
