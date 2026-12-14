# Auditoría de AnimeVeritas y diseño de TriplexSolutio

Revisión de la copia local de AnimeVeritas y de la portada pública el 14 de diciembre de 2026. El objetivo es aislar el coste de presentar el trabajo de Carlos. Sin las trazas y facturas de producción no se puede atribuir un porcentaje de CPU a cada función.

## Qué se ejecuta y cuándo

| Evidencia en AnimeVeritas | Consecuencia | Decisión para la landing |
|---|---|---|
| src/app/page.tsx fija revalidate en 3600 | La portada puede regenerarse con tráfico después de una hora | El HTML solo cambia al publicar |
| src/app/anime/[slug]/page.tsx y su equivalente en inglés devuelven una lista inicial vacía y revalidan tras 604800 segundos | La primera visita puede generar una ficha. Cada idioma tiene su propia ruta. Un rastreo amplio puede abrir muchas rutas frías | Un enlace lleva a la web existente |
| src/components/anime/anime-detail-page.tsx obtiene catálogo y colecciones con ayudas de caché | Los fallos de caché pueden requerir trabajo de servidor. Dos llamadas en el código no demuestran dos consultas reales | Caso de estudio en texto |
| src/lib/home/client/social-proof.ts consulta /api/social-proof. La ruta cachea datos 900 segundos y permite reutilización en CDN | Hay una petición del navegador aunque pueda resolverse desde caché | Total fijo y desglose de seis perfiles |
| src/config/image-optimization.ts activa las categorías de optimización | Una variante nueva puede generar trabajo de transformación | Solo el logo en WebP |
| src/app/layout.tsx integra cuentas, planes, anuncios y analítica | Estas funciones requieren recursos del cliente y algunas usan servicios remotos | Solo la calculadora local usa JavaScript. Sin píxeles, iframes ni fuentes remotas |
| vercel.json programa social-stats a diario | Es trabajo independiente de las visitas | Sin cron ni conexión al panel |

El árbol local contiene 49 archivos page.tsx y 92 route.ts bajo src/app/api. Es un inventario de código. Para priorizar ahorros en AnimeVeritas, cruzar los últimos 30 días ya disponibles de CPU por ruta, invocaciones, regeneraciones, transformaciones de imagen y transferencia con las páginas vistas y los ingresos del mismo periodo. Separar rastreadores y comprobar aciertos de caché antes de cambiar la aplicación.



## Diseño y comprobaciones

Tema oscuro de src/app/globals.css con fondo #050816, botones de 6 px, degradado #77f7d5 a #29b3ff, Manrope y Space Grotesk locales. La biografía combina src/lib/account/hub-content.ts y las precisiones de Carlos.

El 14 de diciembre de 2026 el panel indicó 131.593 seguidores en seis cuentas. Se excluye X. Pinterest informó de 4,3 millones de visualizaciones mensuales. Instagram registró 790.531 vistas y 59.739 interacciones entre el 14 de noviembre y el 13 de diciembre en Windsor. El total estimado redondeado suma ambas referencias. Son periodos móviles y puede haber personas repetidas. La tasa divide interacciones por vistas.

Noviembre completo para animeveritas.com. Google Search Console suma los 30 días de búsqueda web, Vercel Analytics usa producción y Adsterra filtra por dominio en UTC. Solo publicar impresiones y clics de Adsterra. No se incluyen exportaciones privadas.
Pruebas en Edge a 320, 390, 768, 1024 y 1440 px. Imágenes cargadas al llegar a cada sección, sin desbordamiento horizontal. El primer Tab enfoca Contacto.

Las tarifas replican creator-collaboration-calculator.tsx de AnimeVeritas. Un reel o carrusel cuesta 300 €, una historia 60 €, cada día destacado 20 € y cada día de enlace 30 €. Se verificaron 336 € para el pack, 420 € para la misma selección a medida y 480 € con dos días de enlace. El navegador abre un borrador de correo. Sin JavaScript permanece la oferta del pack y el enlace a AnimeVeritas.

