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
| src/app/layout.tsx integra cuentas, planes, anuncios y analítica | Estas funciones requieren recursos del cliente y algunas usan servicios remotos | Ningún script ejecutable, píxel, iframe ni fuente remota |
| vercel.json programa social-stats a diario | Es trabajo independiente de las visitas | Sin cron ni conexión al panel |

El árbol local contiene 49 archivos page.tsx y 92 route.ts bajo src/app/api. Es un inventario de código. Para priorizar ahorros en AnimeVeritas, cruzar los últimos 30 días ya disponibles de CPU por ruta, invocaciones, regeneraciones, transformaciones de imagen y transferencia con las páginas vistas y los ingresos del mismo periodo. Separar rastreadores y comprobar aciertos de caché antes de cambiar la aplicación.

## Diseño

El fondo #050816, texto #cbd5e1, bordes translúcidos y radios de 10 y 6 px proceden de src/app/globals.css. El cian #67e8f9 destaca el nombre y la acción principal. La tipografía local del sistema evita descargar Space Grotesk y Manrope. El foco de teclado usa un contorno cian. No hay animaciones ni navegación desplegable.

La ilustración de media-quality-repair ocupa el lateral derecho en escritorio y queda sobre el texto en móvil. El logo procede de la web anterior. Los tres ejemplos proceden de goku_home_cover, compress-img-to-webp y pack/modulos-oscuro de AnimeVeritas. El enlace del pack usa el ancla pack-incluido de creator-catalog.tsx.

## Comprobaciones y límites

Pruebas locales en Edge con JavaScript desactivado a 320, 390, 768, 1024 y 1440 px. Verificar que todas las imágenes cargan, el ancho del documento coincide con la ventana y el primer Tab enfoca Contacto. El JSON-LD describe un perfil. El navegador recibe un HTML, una hoja de estilos y cinco imágenes contando el icono reutilizado. El alojamiento sigue atendiendo solicitudes y transfiriendo bytes. La compilación solo copia archivos durante el despliegue.

Para una prueba de coste, comprobar en la red del navegador que no hay peticiones a AnimeVeritas antes de seguir enlaces. En Cloudflare revisar solicitudes de archivos, errores 404 y que no existan invocaciones de funciones. No extrapolar el coste de esta portada a un catálogo con miles de imágenes sin medir antes el número de archivos y su peso.
