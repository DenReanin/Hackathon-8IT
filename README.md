# Paso peatonal · Reyes Católicos

Prototipo ciudadano del Hackathon 8IT en Alicante. El mapa permite explorar los tramos peatonales del plano de obra de Reyes Católicos, reconocer cruces, señales y cerramientos y consultar avisos.

## Abrir la demo

Abre `index.html` en el navegador. La vista pública funciona desde el disco, sin instalación ni servicios externos.

Para servirla por HTTP desde la carpeta del proyecto, ejecuta `python3 -m http.server 8000 --bind 127.0.0.1` y abre `http://localhost:8000/`.

## Archivos

- `datos/reyes-catolicos.js` contiene los contornos simplificados, las zonas de obra y los trazos peatonales calcados del plano de ocupación viaria de la fase 6.
- `datos/referencias.js` sitúa los símbolos y referencias de cada intervención. `recursos/` contiene dos extractos del plano y su leyenda.
- `web/elementos.js` dibuja el cerramiento y la señalización de detalle.
- `web/mapa.js` proyecta esos contornos en perspectiva ortográfica. Genera los techos y las caras laterales con una altura ilustrativa común.
- `web/estilos.css` adapta la presentación al móvil y al proyector.

## Explorar el mapa

Arrastra para desplazarte. Usa la rueda para ampliar. Arrastra con Mayús o con el botón derecho para girar e inclinar. En una pantalla táctil usa dos dedos para ampliar y girar. También puedes usar los botones para ampliar, reducir, girar y recuperar el encuadre inicial. Las tarjetas y los puntos numerados abren la obra correspondiente. El selector Ubicación permite entrar por uno de los cuatro cruces. Cada detalle incluye sus señales, un texto y el extracto de plano. «Ver mapa general» devuelve a las dos intervenciones.

## Origen del modelo

El dibujo utiliza como referencia el PDF de Reyes Católicos de noviembre de 2026, girado para leer el eje de la calle. Las coordenadas son locales al dibujo. Para actualizar el modelo, revisa los contornos contra el plano y edita sus vértices en el archivo de datos. El visor regenera el relieve al abrir la página.

Los números 1 y 2 identifican los tramos en la interfaz. La descripción de cada tramo recoge únicamente la información del plano. La conexión peatonal entre Churruca y Pintor Aparicio y los sentidos de marcha siguen pendientes de confirmar.

## Balizas y paso peatonal

El cerramiento modular rodea el polígono de cada tajo. Cada barra amarilla representa un módulo. La vista general destaca las esquinas y el detalle dibuja los dos extremos de cada módulo con nodos azules. Las uniones contiguas comparten un punto en el dibujo. La línea de New Jersey delimita el lado indicado en el plano sin superponer vallas modulares. La ubicación individual y la altura de los módulos son simuladas.

El plano sitúa dos marcas rayadas sobre Pintor Aparicio. Se reproducen en gris con un interrogante. La identificación como pasos de peatones y su habilitación durante esta fase quedan pendientes de confirmación. La ficha C75 del catálogo municipal sitúa la parroquia de San Pascual en Reyes Católicos, 36. [Catálogo municipal](https://www.alicante.es/sites/default/files/documentos/noticias/informacion-publica-del-catalogo-protecciones/patrimonio-cultural-2-birl-integralr-c40-c97.pdf) · [Plan municipal de accesibilidad](https://iaccesibles.alicante.es/)

En el esquema se conserva la leyenda completa de la hoja. TP-17A y TL-2 figuran en esa leyenda. Sus ubicaciones individuales quedan pendientes de identificación.

Los pictogramas vectoriales propios usan una retícula de 24 unidades y trazos redondeados siguiendo la [guía de diseño de Lucide](https://lucide.dev/contribute/icons/design-principles).

La banda azul amplía gráficamente el trazado documentado. El punteado se desplaza de manera ilustrativa, alternando el movimiento al llegar al final de cada ciclo. El control del mapa permite pausarlo. Si el dispositivo solicita movimiento reducido, empieza en pausa.

## Publicación en GitHub Pages

La entrada del sitio es `index.html` en la raíz. Tras subir el repositorio a GitHub, selecciona **Settings → Pages → Deploy from a branch**, con la rama `main` y la carpeta `/ (root)`. La web usa rutas relativas y se puede servir bajo el nombre del repositorio.
