# Paso peatonal · Reyes Católicos

Prototipo ciudadano del Hackathon 8IT en Alicante. El mapa permite explorar los tramos peatonales del plano de obra de Reyes Católicos, localizar vallas simuladas por sus dos balizas y consultar avisos.

## Abrir la demo

Abre `index.html` en el navegador. La vista pública funciona desde el disco, sin instalación ni servicios externos.

Para servirla por HTTP desde la carpeta del proyecto, ejecuta `python3 -m http.server 8000 --bind 127.0.0.1` y abre `http://localhost:8000/`.

## Archivos

- `datos/reyes-catolicos.js` contiene los contornos simplificados, las zonas de obra y los trazos peatonales calcados del plano de ocupación viaria de la fase 6.
- `web/mapa.js` proyecta esos contornos en perspectiva ortográfica. Genera los techos y las caras laterales con una altura ilustrativa común.
- `web/estilos.css` adapta la presentación al móvil y al proyector.

## Explorar el mapa

Arrastra para desplazarte. Usa la rueda para ampliar. Arrastra con Mayús o con el botón derecho para girar e inclinar. En una pantalla táctil usa dos dedos para ampliar y girar. También puedes usar los botones para ampliar, reducir, girar y recuperar el encuadre inicial. Las dos tarjetas bajo el mapa abren el detalle textual de cada tramo.

## Origen del modelo

El dibujo utiliza como referencia el PDF de Reyes Católicos de noviembre de 2026, girado para leer el eje de la calle. Las coordenadas son locales al dibujo. Para actualizar el modelo, revisa los contornos contra el plano y edita sus vértices en el archivo de datos. El visor regenera el relieve al abrir la página.

Los números 1 y 2 identifican los tramos en la interfaz. La descripción de cada tramo recoge únicamente la información del plano. La conexión peatonal entre Churruca y Pintor Aparicio y los sentidos de marcha siguen pendientes de confirmar.

## Balizas y paso peatonal

Cada valla de ejemplo guarda dos extremos simulados, A y B. El visor proyecta ambos puntos y dibuja entre ellos el segmento de la valla. Se puede seleccionar en el mapa o con los botones del detalle de cada tramo.

La banda azul amplía gráficamente el trazado documentado. El punteado se desplaza de manera ilustrativa, alternando el movimiento al llegar al final de cada ciclo. El control del mapa permite pausarlo. Si el dispositivo solicita movimiento reducido, empieza en pausa.

## Publicación en GitHub Pages

La entrada del sitio es `index.html` en la raíz. Tras subir el repositorio a GitHub, selecciona **Settings → Pages → Deploy from a branch**, con la rama `main` y la carpeta `/ (root)`. La web usa rutas relativas y se puede servir bajo el nombre del repositorio.
