# Auditoría de AnimeVeritas y diseño de TriplexSolutio

Revisión de la copia local de AnimeVeritas y de la portada pública el 14 de diciembre de 2026. El objetivo es aislar el coste de presentar el trabajo de Carlos. Sin las trazas y facturas de producción no se puede atribuir un porcentaje de CPU a cada función.

## Qué se ejecuta y cuándo

| Evidencia en AnimeVeritas | Consecuencia | Decisión para la landing |
|---|---|---|
| src/app/page.tsx fija revalidate en 3600 | La portada puede regenerarse con tráfico después de una hora | El HTML solo cambia al publicar |
| src/app/anime/[slug]/page.tsx y su equivalente en inglés devuelven una lista inicial vacía y revalidan tras 604800 segundos | La primera visita puede generar una ficha. Cada idioma tiene su propia ruta. Un rastreo amplio puede abrir muchas rutas frías | Un enlace lleva a la web existente |
| src/components/anime/anime-detail-page.tsx obtiene catálogo y colecciones con ayudas de caché | Los fallos de caché pueden requerir trabajo de servidor. Dos llamadas en el código no demuestran dos consultas reales | Caso de estudio en texto |
| src/lib/home/client/social-proof.ts consulta /api/social-proof. La ruta cachea datos 900 segundos y permite reutilización en CDN | Hay una petición del navegador aunque pueda resolverse desde caché | Total fijo y desglose de seis perfiles |
| src/config/image-optimization.ts activa las categorías de optimización | Una variante nueva puede generar trabajo de transformación | Símbolo SVG y globo WebP preparados de antemano |
| src/app/layout.tsx integra cuentas, planes, anuncios y analítica | Estas funciones requieren recursos del cliente y algunas usan servicios remotos | JavaScript local para el globo, las métricas, el gráfico y la calculadora. Sin píxeles, iframes ni fuentes remotas |
| vercel.json programa social-stats a diario | Es trabajo independiente de las visitas | Sin cron ni conexión al panel |

El árbol local contiene 49 archivos page.tsx y 92 route.ts bajo src/app/api. Es un inventario de código. Para priorizar ahorros en AnimeVeritas, cruzar los últimos 30 días ya disponibles de CPU por ruta, invocaciones, regeneraciones, transformaciones de imagen y transferencia con las páginas vistas y los ingresos del mismo periodo. Separar rastreadores y comprobar aciertos de caché antes de cambiar la aplicación.



## Diseño y comprobaciones

La portada presenta a Carlos como creador de contenido con IA y explica que enseña su proceso. La cabecera enlaza a la sección de la guía y al contacto. Los dos botones del titular abren directamente la guía gratuita y el pack de skills. La audiencia ocupa la derecha de la portada y en móvil aparece debajo de la propuesta.

La guía precede a los trabajos. La primera pestaña muestra Redes sociales. Le siguen Vídeo con IA, Web y SEO y Automatización. La tarjeta del corto Encore abre su reproductor en la segunda pestaña. El vídeo se carga al reproducirlo. En servicios, la formación enlaza a la guía. Cada botón Contactar selecciona el servicio correspondiente y cambia los ejemplos de los dos campos del formulario. También se puede elegir otro servicio sin perder el mensaje escrito.

La referencia de color es src/app/globals.css de AnimeVeritas. Fondo #050816, titulares blancos y cian #22d3ee, botones de 6 px con degradado de #77f7d5 a #29b3ff, paneles con borde gris azulado, Manrope y Space Grotesk locales. La cabecera y el pie usan una copia optimizada del logo original img/logo_.webp de la revisión 3ae1af3. El favicon conserva la versión img/logo.webp de esa web. El globo es una ilustración de la red de perfiles. Los arcos son decorativos y no indican ubicaciones de visitantes. La proyección de continentes usa [Natural Earth](https://www.naturalearthdata.com/about/terms-of-use/), datos de dominio público.

## Plataformas de IA

La franja de colaboraciones entre el caso de AnimeVeritas y «Trabajemos juntos» identifica las ocho marcas con las que Carlos ha colaborado. Los símbolos de `art/plataformas.svg` comparten el gris claro del texto, con fondos transparentes y tamaños ajustados visualmente. Se distribuyen en una fila, en dos desde 960 px hacia abajo y en cuatro por debajo de 400 px. La franja se omite en impresión para conservar el formato del media kit.

Los primeros cuatro enlaces proceden de `src/lib/affiliates/platforms.ts` de AnimeVeritas. Carlos facilitó el de DomoAI. Syntx admite HTTPS y su campaña de descuento está comentada en origen. Los cinco enlaces llevan flecha y rel="sponsored". Picsart, AIReel y TuttiFrutti son informativos.

Los trazados proceden de las cabeceras de [Higgsfield](https://higgsfield.ai/), [Hailuo AI](https://hailuoai.video/) y [AIReel](https://www.aireel.net/), del [símbolo de ImagineArt](https://cdn-imagine.vyro.ai/imagine-static-pages/landing-pages-assets/shared/imagine-art-icon-logo.svg), del icono de [Syntx](https://syntx.ai/) y de [Picsart en Simple Icons](https://cdn.simpleicons.org/picsart). El robot de [DomoAI](https://www.domoai.app/) es una adaptación vectorial simplificada del [icono de la marca](https://www.domoai.app/apple-touch-icon.png). El símbolo de TuttiFrutti adapta el [icono de su cabecera](https://tuttifrutti.app/tuttifrutti-icon-192.png) a un solo color. La página sirve todos los símbolos desde el propio sitio.

## Procedencia y periodos

- Carlos aportó la media mensual de más de seis millones de visualizaciones en el conjunto de sus redes. No se ha verificado esa media con una serie completa de datos de todas las plataformas.
- El panel de AnimeVeritas mostró 131.593 seguidores el 14 de diciembre de 2026 en seis cuentas. Se excluye X. Son seguidores agregados y una misma persona puede seguir varios perfiles.
- Windsor.ai para Instagram de @triplexsolutio del 14 de noviembre al 13 de diciembre de 2026. La tasa divide 59.739 interacciones por el total de visualizaciones de esa cuenta. La lista de tipos de interacción es parcial.
- Los resultados de la web cubren noviembre de 2026. Vercel Web Analytics con producción, Google Search Console con búsqueda web y Adsterra con el dominio animeveritas.com en UTC. La web muestra también los ingresos mensuales de Adsterra cuando llega un cierre completo. El PDF conserva solo las impresiones y los clics. El enlace de afiliado se identifica como tal.
- Tarifas de creator-collaboration-calculator.tsx de AnimeVeritas. Un reel o carrusel cuesta 300 €, una historia 60 €, cada día destacado 20 € y cada día de enlace 30 €. El pack fijo aplica el 20 % de descuento.

## Validación local

En Edge se probaron 23 anchos entre 320 y 2048 px. El control de detalle se expande y se contrae. Se verificaron 336 € para el pack, 420 € para la misma selección a medida y 480 € con dos días de enlace. El navegador prepara un correo sin enviarlo. Sin JavaScript permanecen la oferta, el detalle de las redes y las vías de contacto. La descarga del PDF es opcional, con enlaces a los perfiles y al correo.

## Portada Three.js

La portada integra la variante Three.js del [comparador](propuestas/DESIGN.md). Mantiene el texto y enlaces en HTML y carga el módulo al entrar en pantalla. El globo se gira arrastrando y se pausa pulsando su centro. Los periodos se consultan con ratón, teclado o toque. El PDF conserva la imagen y muestra los periodos en la cabecera de la comunidad. El gráfico de visitantes se calcula a partir de la serie incluida en la página.

## Guía de creación y Creator Pack

En el título del pack, la palabra «skills» lleva una interrogación en un círculo azul. Tanto ese botón como «Prompts reutilizables» abren la misma explicación con un ejemplo que se puede copiar y los pasos para usarlo en Codex o ChatGPT Work. Al cerrar el diálogo se vuelve al botón de origen. Los nombres de las skills en los siete pasos siguen enlazando a la compra.

La guía está en `/guia-gratuita-de-ia`. El pack se abre en esa misma página, en `#pack`. Los accesos anteriores redirigen a la nueva ubicación. La sección de la home presenta los siete pasos y permite abrir la guía o recibir el PDF por email. El acceso móvil Guía baja a esa sección en la home y al selector de proyectos dentro de la guía.

Los accesos Imágenes, Vídeo y Publicación y análisis abren los pasos 1, 4 y 7. Cada paso muestra un solo prompt para el asistente. En el paso 2 se puede crear la ficha con o sin imágenes adjuntas. El paso 3 cambia el ejemplo y el prompt según se quiera crear un carrusel, una imagen para vídeo o un fondo de pantalla. Los nombres con `$` enlazan directamente a `#pack`, donde se muestran el precio, la compra y las 16 skills del ZIP. El paso 6 incluye un fragmento del prompt original de Kling separado de la petición al asistente. El paso 7 usa Top Scenes Covers para crear la portada y Windsor.ai para comparar publicaciones. La adaptación vertical es opcional.

La guía reutiliza la cabecera y el pie de la home. `ops/aula.mjs` resuelve los enlaces a sus secciones y `build.mjs` separa los estilos de navegación y del contenido de la guía.

### Vídeos y ejemplos

En `content/aula.json`, la lista `featured` controla los destacados. El orden de la lista decide cuál se ve primero. Cada entrada de YouTube necesita un `title` y una URL `youtube` del vídeo. Se pueden indicar una portada local `poster`, una duración `duration` y una descripción `caption`. Al pulsar reproducir se carga el reproductor de YouTube en la propia página. El enlace externo abre otra pestaña. Sin URL de YouTube se usa la combinación local `video` y `poster`. Los vídeos de `examples` enlazan a Instagram y muestran el total de cada reel en Instagram y Facebook según Meta Business Suite.

### Revisión local

El método de la web y el PDF comparten `content/aula.json`. Ejecuta `python ops/guia-pdf.py` para regenerar el adjunto con enlaces públicos. La opción `--local-links` escribe una copia aparte para control de calidad. La vista previa se inicia con `node ops/preview.mjs`. En el puerto 8077 se puede probar la compra con los dos consentimientos, la descarga y el correo sin dinero ni envíos externos. El ZIP de entrega se prepara fuera del sitio. El constructor privado `python ops/pack-local.py --test` depende de las fuentes locales del autor y queda fuera de Git y del despliegue.

### Compra y navegación

Los accesos de la portada se llaman «Guía de IA gratis» y «Ver skills». El botón de la guía lleva un regalo a la izquierda en las cabeceras de escritorio y móvil. Cada mención de una skill en un prompt enlaza a `#pack`.

El botón flotante de compra se mantiene centrado abajo desde que «¿Qué quieres crear?» llega a la mitad de la pantalla hasta que entra en pantalla el botón de compra del pack. Al desplazarse en sentido contrario se aplican los mismos límites. El menú móvil y los diálogos lo ocultan mientras están abiertos. El precio, el pago único y el enlace a los detalles ocupan la segunda fila o se colocan junto al botón en pantallas horizontales de poca altura. La ficha de compra pide los dos consentimientos antes de abrir Stripe Checkout. Se usa una sola ventana de confirmación, sin suscripciones ni registro de usuario.

Los enlaces de descarga caducan a las 72 horas. La guía y el pack se entregan por separado. La guía gratuita se adjunta al correo y el pedido recibe el enlace privado. Consulta [el procedimiento de prueba y configuración](README.md#creator-pack).

## Selector de idioma

En la portada y en la guía, el control ES / EN aparece entre los enlaces de navegación y el botón de contacto. Hasta 970 px de ancho, el menú desplegable termina con una fila «Idioma» y los nombres completos «Español» y «English». Los accesos a la guía y al contacto mantienen su espacio en la cabecera. La opción actual se distingue con fondo azul y el otro idioma es un enlace que funciona con teclado.

En Colaboraciones y en la demo, el selector comparte la fila de acciones. Hasta 430 px queda visible el código del idioma al que se puede cambiar. En los textos legales está junto al enlace de vuelta. Las páginas inglesas indican que el PDF de la guía y las instrucciones de instalación del ZIP están en español.
