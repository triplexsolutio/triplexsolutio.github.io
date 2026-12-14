# TriplexSolutio · Comparación local de portadas

En [el comparador](http://127.0.0.1:8075/comparar.html) alterna entre la copia local actual, Órbitas y Three.js. El botón Móvil limita el ancho a 390 px. Abrir muestra la página elegida en otra pestaña. La referencia muestra el contenido de la página principal sin la capa interactiva de la portada.

## Decisión de diseño

Recomiendo Three.js para destacar el trabajo de desarrollo de Carlos. El visitante puede arrastrar la esfera y explorar los cuatro perfiles. El número central se mantiene fijo durante el giro. Al pasar el ratón o llegar con Tab a un icono aparece el número de seguidores de esa cuenta. Escape recupera la cifra general. En una pantalla táctil, un toque en cada icono sigue abriendo su enlace.

Órbitas conserva el WebP y recorre sus arcos con luz mediante SVG y CSS. Es la opción más ligera. Los dos diseños usan el degradado del botón principal en la segunda línea del titular y mantienen las fuentes, la distribución y los textos existentes. En el caso de AnimeVeritas, un gráfico pequeño destaca el máximo diario a partir de la serie incluida en la página. Se puede pulsar para abrir el informe.

El mapa procede de Natural Earth a través de world-atlas. Las rutas iluminadas son decorativas. Los seguidores proceden de los enlaces coincidentes de Mi comunidad. La animación se detiene al salir de la portada o cambiar de pestaña. En Three.js se pausa y reanuda pulsando el centro del globo. Con movimiento reducido se conserva la imagen. Si WebGL 2 falla, se mantienen el WebP y las órbitas SVG.

### Audiencia en Three.js

Las tres métricas muestran la cifra y su descripción. Se puede consultar el periodo pasando el ratón, enfocando con Tab o tocando cualquier parte de la métrica. Escape y un toque fuera cierran la fecha. La presentación original queda disponible sin JavaScript. Cada perfil conserva el logotipo, la cifra y su usuario para distinguir las dos cuentas de Instagram. El nombre de la plataforma aparece al pasar el ratón o usar el teclado y forma parte del nombre accesible de cada enlace.

## Ejecución desde la raíz del proyecto

Con la vista ya generada basta con el último comando. Para reconstruirla desde cero se necesitan Node 20 o posterior, npm y Python.

```powershell
npm ci --prefix propuestas --ignore-scripts
node propuestas/build.mjs
python -m http.server 8075 --bind 127.0.0.1 --directory propuestas/preview
```

La compilación regenera el módulo del globo, ejecuta el build normal y genera el comparador en `propuestas/preview/`. Solo la variante Three.js se incluye en la web principal. Abre `actual.html`, `orbita.html` o `index.html` en ese servidor para probar cada versión por separado.

## Revisión

- En Edge se revisaron las capturas de escritorio, tableta y móvil y se midieron 22 anchos entre 320 y 2048 px. Se probó el arrastre táctil emulado y que la página siguiera desplazándose verticalmente. Queda por medir el rendimiento en teléfonos físicos.
- Se comprobaron los perfiles con ratón y teclado, la pausa y reanudación, el detalle de Instagram, la gráfica de tráfico y la calculadora con 336 €, 420 € y 480 €. También se probaron los modos sin JavaScript, sin WebGL y con movimiento reducido.
- La revisión de la sección de audiencia cubrió 27 anchos de 320 a 2048 px. Se comprobó el toque sobre las tres cifras a 320, 390 y 760 px y la apertura de los periodos sin cambios de posición en los perfiles.
- La variante 3D incorpora un módulo de unos 546 kB cuando la escena es visible, unos 139 kB con gzip local. La compresión de producción dependerá del servidor.
