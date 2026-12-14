# Auditoría de AnimeVeritas y diseño de TriplexSolutio

Revisión de la copia local de AnimeVeritas y de la portada pública el 14 de diciembre de 2026. El objetivo es aislar el coste de presentar el trabajo de Carlo. Sin las trazas y facturas de producción no se puede atribuir un porcentaje de CPU a cada función.

## Qué se ejecuta y cuándo

| Evidencia en AnimeVeritas | Consecuencia | Decisión para la landing |
|---|---|---|
| src/app/page.tsx fija revalidate en 3600 | La portada puede regenerarse con tráfico después de una hora | El HTML solo cambia al publicar |
| src/app/anime/[slug]/page.tsx y su equivalente en inglés devuelven una lista inicial vacía y revalidan tras 604800 segundos | La primera visita puede generar una ficha. Cada idioma tiene su propia ruta. Un rastreo amplio puede abrir muchas rutas frías | Un enlace lleva al buscador existente |
| src/components/anime/anime-detail-page.tsx obtiene catálogo y colecciones con ayudas de caché | Los fallos de caché pueden requerir trabajo de servidor. Dos llamadas en el código no demuestran dos consultas reales | Selección fija de tres proyectos |
| src/lib/home/client/social-proof.ts consulta /api/social-proof. La ruta cachea datos 900 segundos y permite reutilización en CDN | Hay una petición del navegador aunque pueda resolverse desde caché | Umbral fijo de seguidores |
| src/config/image-optimization.ts activa las categorías de optimización | Una variante nueva puede generar trabajo de transformación | Cinco WebP locales preparados antes de publicar |
| src/app/layout.tsx integra cuentas, planes, anuncios y analítica | Estas funciones requieren recursos del cliente y algunas usan servicios remotos | Solo la calculadora local usa JavaScript. Sin píxeles, iframes ni fuentes remotas |
| vercel.json programa social-stats a diario | Es trabajo independiente de las visitas | Sin cron ni conexión al panel |

El árbol local contiene 49 archivos page.tsx y 92 route.ts bajo src/app/api. Es un inventario de código. Para priorizar ahorros en AnimeVeritas, cruzar los últimos 30 días ya disponibles de CPU por ruta, invocaciones, regeneraciones, transformaciones de imagen y transferencia con las páginas vistas y los ingresos del mismo periodo. Separar rastreadores y comprobar aciertos de caché antes de cambiar la aplicación.


