# Paso peatonal · Reyes Católicos

Prototipo ciudadano del Hackathon 8IT en Alicante. El mapa permite explorar los tramos peatonales del plano de obra de Reyes Católicos, reconocer cruces, señales y cerramientos y consultar avisos.

## Ejecutar en local

Desde la carpeta del proyecto, arranca el servidor con Python 3.

```sh
python3 servir.py
```

Abre `http://127.0.0.1:8000/` y pulsa Ctrl+C en la terminal para detener el servidor. Puedes elegir otro puerto con `python3 servir.py --port 8080`. Para abrir la demo desde el disco, usa `index.html`.

Para probarla en un móvil conectado a la misma red, ejecuta `python3 servir.py --lan` y abre `http://IP-DEL-ORDENADOR:8000/` en el teléfono. El acceso desde la red se habilita con `--lan`.

[Vista móvil](docs/vista-movil.webp) · [Detalle del vallado en Churruca](docs/detalle-vallado.webp)

## Archivos

- `datos/reyes-catolicos.js` contiene los contornos simplificados, las zonas de obra y los trazos peatonales calcados del plano de ocupación viaria de la fase 6.
- `datos/referencias.js` sitúa los símbolos y referencias de cada intervención. `recursos/` contiene dos extractos del plano y su leyenda.
- `web/elementos.js` dibuja el cerramiento y la señalización de detalle.
- `web/mapa.js` proyecta esos contornos en perspectiva ortográfica. Genera los techos y las caras laterales con una altura ilustrativa común.
- `web/estilos.css` adapta la presentación al móvil y al proyector.

## Explorar el mapa

Arrastra para desplazarte. Usa la rueda para ampliar. Arrastra con Mayús o con el botón derecho para girar e inclinar. En una pantalla táctil usa dos dedos para ampliar y girar. También puedes usar los botones para ampliar, reducir, girar y recuperar el encuadre inicial. La rueda amplía sobre el cursor y el gesto de pinza mantiene el detalle entre los dedos. El botón de encuadre recupera la obra que estás viendo. En «Mapa general», las tarjetas y los puntos numerados abren el tramo elegido.

### Enlaces para los carteles QR y NFC

Añade el fragmento correspondiente a la dirección pública del sitio. Cada etiqueta puede guardar la misma URL que su QR. Se abre directamente el tramo, incluso al recargar o compartir el enlace.

| Destino | Fragmento |
| --- | --- |
| Óscar Esplá – Churruca | `#obra/saneamiento` |
| Pintor Aparicio – Portugal | `#obra/abastecimiento` |
| Mapa general | `#mapa` |
| Avisos | `#avisos` |

La portada sin fragmento abre el mapa general con las dos obras. Si abres Avisos desde una obra, la dirección conserva el tramo para poder volver a su ficha. El visor funciona sin solicitar ubicación al teléfono.

## Origen del modelo

El dibujo utiliza como referencia el PDF de Reyes Católicos de noviembre de 2026, girado para leer el eje de la calle. Las coordenadas son locales al dibujo. Para actualizar el modelo, revisa los contornos contra el plano y edita sus vértices en el archivo de datos. El visor regenera el relieve al abrir la página.

Los ejes peatonales se han extraído de los trazos verdes vectoriales del PDF, incluidas ambas conexiones transversales en saneamiento. Las piezas rojas de barrera de hormigón y las marcas de los paneles proceden de polígonos del mismo PDF. El zoom conserva esa geometría. El plano carece de escala y de cotas con las que verificar dimensiones físicas.

Los números 1 y 2 identifican los tramos en la interfaz. La descripción de cada tramo recoge únicamente la información del plano. La conexión peatonal entre Churruca y Pintor Aparicio y los sentidos de marcha siguen pendientes de confirmar.

## Balizas y paso peatonal

El cerramiento modular rodea el polígono de cada tajo. Cada barra amarilla representa un módulo. La vista general destaca las esquinas y el detalle dibuja los dos extremos de cada módulo con nodos azules. Las uniones contiguas comparten un punto en el dibujo. La barrera de hormigón delimita el lado indicado en el plano sin superponer vallas modulares. Los bastidores, barrotes, pies y zócalos son ilustrativos. Las dimensiones del dibujo se ajustan en `perfilValla` dentro de `datos/referencias.js` cuando se disponga de las cotas. [Referencia visual de valla peatonal](https://www.b2sport.es/mobiliario-urbano/valla-patonal-n2706/)

El plano sitúa dos marcas rayadas sobre Pintor Aparicio. Se reproducen en gris con un interrogante. La identificación como pasos de peatones y su habilitación durante esta fase quedan pendientes de confirmación. La ficha C75 del catálogo municipal sitúa la parroquia de San Pascual en Reyes Católicos, 36. [Catálogo municipal](https://www.alicante.es/sites/default/files/documentos/noticias/informacion-publica-del-catalogo-protecciones/patrimonio-cultural-2-birl-integralr-c40-c97.pdf) · [Plan municipal de accesibilidad](https://iaccesibles.alicante.es/)

El detalle de cada obra incluye el itinerario en texto, un resumen de las señales y un enlace al recorte del plano. TP-17A y TL-2 figuran en la leyenda de la hoja. Sus ubicaciones individuales quedan pendientes de identificación.

Los pictogramas vectoriales propios usan una retícula de 24 unidades y trazos redondeados siguiendo la [guía de diseño de Lucide](https://lucide.dev/contribute/icons/design-principles).

La línea azul representa el eje del trazado documentado. El botón «Mover el mapa» permite desplazarlo e inclinarlo con un toque. Las flechas del teclado también lo desplazan cuando el plano tiene el foco. Los botones de zoom y giro admiten teclado y toque. En móvil se puede deslizar hacia la izquierda fuera del plano para abrir Avisos y hacia la derecha para volver al mapa.

## Accesibilidad

WCAG 2.2 AA es el objetivo de diseño. El visor ofrece una lista de obras y una descripción textual de cada itinerario, controles de teclado y de toque, foco visible y leyenda con formas además de color. La evaluación completa con lectores de pantalla y personas usuarias queda pendiente. [Referencia rápida del W3C](https://www.w3.org/WAI/WCAG22/quickref/) · [Alternativas textuales para mapas](https://www.w3.org/WAI/tutorials/images/complex/)

## Publicación en GitHub Pages

La aplicación es HTML, CSS y JavaScript estáticos. El servidor Python se usa durante las pruebas locales. GitHub Pages sirve los mismos archivos directamente desde el repositorio con `.nojekyll` en la raíz.

1. Sube el proyecto a un repositorio público de GitHub.
2. En **Settings → Pages**, elige **Deploy from a branch** y selecciona **`main`**, **`/ (root)`** y **Save**.
3. Abre la dirección que indica Pages. Para un repositorio de proyecto suele ser `https://USUARIO.github.io/Hackathon-8IT/`. Añade el fragmento de cada obra a esa dirección para preparar sus carteles QR y NFC.

[Configurar la fuente de publicación de GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site) · [Crear un sitio de GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/creating-a-github-pages-site)
