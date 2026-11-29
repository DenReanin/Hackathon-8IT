"""Panel local de carteles. El sitio de GitHub Pages usa únicamente la vista pública."""

from ctypes import CDLL, POINTER, Structure, c_char_p, c_int, c_ubyte
from ctypes.util import find_library
from functools import lru_cache
from io import BytesIO
from struct import unpack
from threading import Lock
from textwrap import wrap
from urllib.parse import urlsplit


class CodigoQR(Structure):
    _fields_ = [("version", c_int), ("width", c_int), ("data", POINTER(c_ubyte))]


NIVEL_MEDIO = 1
MARGEN_QR = 4
bloqueo_qr = Lock()


@lru_cache(maxsize=1)
def biblioteca_qr():
    try:
        qr = CDLL(find_library("qrencode") or "libqrencode.so.4")
    except OSError as error:
        raise RuntimeError("Instala libqrencode para generar el QR en tu equipo.") from error
    qr.QRcode_encodeData.argtypes = (c_int, c_char_p, c_int, c_int)
    qr.QRcode_encodeData.restype = POINTER(CodigoQR)
    qr.QRcode_free.argtypes = (POINTER(CodigoQR),)
    qr.QRcode_free.restype = None
    return qr


def comprobar_url(url):
    if len(url.encode("utf-8")) > 512 or any(letra.isspace() or ord(letra) < 32 for letra in url):
        raise ValueError("El enlace es demasiado largo o contiene espacios.")
    direccion = urlsplit(url)
    if direccion.scheme not in {"http", "https"} or not direccion.hostname or direccion.username is not None:
        raise ValueError("Introduce una dirección web HTTP o HTTPS.")


def codificar_qr(url):
    comprobar_url(url)
    datos = url.encode("utf-8")
    qr = biblioteca_qr()
    with bloqueo_qr:
        codigo = qr.QRcode_encodeData(len(datos), datos, 0, NIVEL_MEDIO)
        if not codigo:
            raise RuntimeError("No se pudo generar el QR para ese enlace.")
        try:
            ancho = codigo.contents.width
            modulos = bytes(codigo.contents.data[:ancho * ancho])
        finally:
            qr.QRcode_free(codigo)

    return ancho, modulos


def puntos_qr(ancho, modulos):
    for i, modulo in enumerate(modulos):
        if modulo & 1:
            yield i % ancho + MARGEN_QR, i // ancho + MARGEN_QR


def generar_qr(url):
    ancho, modulos = codificar_qr(url)
    lado = ancho + 2 * MARGEN_QR
    trazos = "".join(f"M{x},{y}h1v1h-1z" for x, y in puntos_qr(ancho, modulos))
    return (
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {lado} {lado}" '
        f'width="{lado}" height="{lado}" shape-rendering="crispEdges">'
        f'<rect width="{lado}" height="{lado}" fill="white"/><path d="{trazos}"/></svg>'
    ).encode("utf-8")


ANCHO_A4 = 595.28
ALTO_A4 = 841.89
LADO_CODIGO = 228
TOPE_IMAGEN = 1200


def cargar_imagen(cairo, datos):
    if len(datos) < 24 or datos[:16] != b"\x89PNG\r\n\x1a\n\x00\x00\x00\rIHDR":
        raise ValueError("La imagen AQR no es un PNG válido.")
    ancho, alto = unpack(">II", datos[16:24])
    if not (1 <= ancho <= TOPE_IMAGEN and 1 <= alto <= TOPE_IMAGEN):
        raise ValueError("La imagen AQR supera el tamaño permitido.")
    try:
        return cairo.ImageSurface.create_from_png(BytesIO(datos))
    except cairo.Error as error:
        raise ValueError("No se pudo abrir la imagen AQR.") from error


def dibujar_codigo(ctx, cairo, url, imagen_aqr):
    izquierda = (ANCHO_A4 - LADO_CODIGO) / 2
    arriba = 236
    if imagen_aqr is None:
        ancho, modulos = codificar_qr(url)
        escala = LADO_CODIGO / (ancho + 2 * MARGEN_QR)
        for x, y in puntos_qr(ancho, modulos):
            ctx.rectangle(izquierda + x * escala, arriba + y * escala, escala, escala)
        ctx.fill()
        return

    imagen = cargar_imagen(cairo, imagen_aqr)
    ancho, alto = imagen.get_width(), imagen.get_height()
    escala = LADO_CODIGO / max(ancho, alto)
    ctx.save()
    ctx.translate(
        izquierda + (LADO_CODIGO - ancho * escala) / 2,
        arriba + (LADO_CODIGO - alto * escala) / 2,
    )
    ctx.scale(escala, escala)
    ctx.set_source_surface(imagen)
    ctx.get_source().set_filter(cairo.FILTER_NEAREST)
    ctx.paint()
    ctx.restore()


def generar_cartel_pdf(titulo, url, imagen_aqr=None):
    comprobar_url(url)
    if not titulo.strip() or len(titulo) > 100 or not titulo.isprintable():
        raise ValueError("Introduce un nombre de tramo válido.")
    try:
        import cairo
    except ImportError as error:
        raise RuntimeError("Instala python3-cairo para descargar el PDF.") from error

    salida = BytesIO()
    superficie = cairo.PDFSurface(salida, ANCHO_A4, ALTO_A4)
    superficie.set_metadata(cairo.PDF_METADATA_TITLE, titulo)
    ctx = cairo.Context(superficie)
    ctx.set_source_rgb(1, 1, 1)
    ctx.paint()
    ctx.set_source_rgb(0.08, 0.13, 0.17)

    def centrar(texto, y):
        ancho = ctx.text_extents(texto).x_advance
        ctx.move_to((ANCHO_A4 - ancho) / 2, y)
        ctx.show_text(texto)

    ctx.select_font_face("Sans")
    ctx.set_font_size(17)
    centrar("Itinerario peatonal", 143)
    ctx.select_font_face("Sans", cairo.FONT_SLANT_NORMAL, cairo.FONT_WEIGHT_BOLD)
    ctx.set_font_size(32)
    ancho_titulo = ctx.text_extents(titulo).x_advance
    if ancho_titulo > ANCHO_A4 - 100:
        ctx.set_font_size(32 * (ANCHO_A4 - 100) / ancho_titulo)
    centrar(titulo, 194)

    ctx.set_source_rgb(0, 0, 0)
    dibujar_codigo(ctx, cairo, url, imagen_aqr)

    ctx.select_font_face("Monospace")
    ctx.set_font_size(11)
    for i, linea in enumerate(wrap(url, width=68, break_on_hyphens=False)):
        centrar(linea, 501 + i * 16)

    superficie.finish()
    return salida.getvalue()


PAGINA_PANEL = """<!doctype html>
<html lang="es">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Carteles de obra · Paso peatonal</title>
  <link rel="icon" href="/recursos/icono.svg" type="image/svg+xml">
  <link rel="stylesheet" href="/admin/carteles.css">
  <script defer src="/datos/reyes-catolicos.js"></script>
  <script defer src="/admin/carteles.js"></script>
</head>
<body>
  <header class="cabecera">
    <span><img src="/recursos/icono.svg" width="28" height="28" alt=""> Paso peatonal</span>
    <a href="/">Ver el mapa</a>
  </header>
  <main>
    <h1>Carteles de obra</h1>
    <div class="zona">
      <form id="opciones">
        <label for="obra">Tramo</label>
        <select id="obra" required></select>
        <button class="principal" type="submit" id="descargar" disabled>Descargar cartel en PDF</button>
        <button class="secundario" type="button" id="copiar" disabled>Copiar enlace</button>
        <p id="estado" role="status"></p>

        <details>
          <summary>Enlace público</summary>
          <label for="base" class="solo-lector">Dirección pública de la web</label>
          <input id="base" type="url" value="https://denreanin.github.io/Hackathon-8IT/" maxlength="430" required>
        </details>
        <details>
          <summary>NaviLens</summary>
          <a href="https://accessibleqrcode.navilens.com/" target="_blank" rel="noopener noreferrer">Generar AQR <span class="solo-lector">(nueva pestaña)</span><span aria-hidden="true">↗</span></a>
          <label for="archivo-aqr">Imagen AQR</label>
          <input type="file" id="archivo-aqr" accept=".png,.jpg,.jpeg,.webp,.svg" disabled>
          <button type="button" id="quitar-aqr" hidden>Quitar imagen</button>
        </details>
      </form>

      <section class="vista-previa" aria-label="Vista previa del cartel">
        <div id="cartel" hidden>
          <p>Itinerario peatonal</p>
          <h2 id="nombre"></h2>
          <img id="qr" width="220" height="220" alt="Código QR del tramo">
          <img id="aqr" width="220" height="220" alt="Imagen del código NaviLens" hidden>
          <a id="direccion"></a>
        </div>
      </section>
    </div>
  </main>
</body>
</html>
""".encode("utf-8")
