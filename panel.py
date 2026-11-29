"""Panel local de carteles. El sitio de GitHub Pages usa únicamente la vista pública."""

from ctypes import CDLL, POINTER, Structure, c_char_p, c_int, c_ubyte
from ctypes.util import find_library
from functools import lru_cache
from threading import Lock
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


def generar_qr(url):
    datos = url.encode("utf-8")
    if len(datos) > 512 or any(letra.isspace() or ord(letra) < 32 for letra in url):
        raise ValueError("El enlace es demasiado largo o contiene espacios.")
    direccion = urlsplit(url)
    if direccion.scheme not in {"http", "https"} or not direccion.hostname or direccion.username is not None:
        raise ValueError("Introduce una dirección web HTTP o HTTPS.")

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

    lado = ancho + 2 * MARGEN_QR
    trazos = "".join(
        f"M{x + MARGEN_QR},{y + MARGEN_QR}h1v1h-1z"
        for y in range(ancho)
        for x in range(ancho)
        if modulos[y * ancho + x] & 1
    )
    return (
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {lado} {lado}" '
        f'width="{lado}" height="{lado}" shape-rendering="crispEdges">'
        f'<rect width="{lado}" height="{lado}" fill="white"/><path d="{trazos}"/></svg>'
    ).encode("utf-8")


PAGINA_PANEL = """<!doctype html>
<html lang="es">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Carteles · Paso peatonal</title>
  <link rel="icon" href="/recursos/icono.svg" type="image/svg+xml">
  <script defer src="/datos/reyes-catolicos.js"></script>
  <script defer src="/admin/carteles.js"></script>
  <style>
    * { box-sizing: border-box; }
    body { margin: 0; background: #f5f7f9; color: #182125; font: 1rem/1.5 system-ui, sans-serif; }
    main { max-width: 58rem; margin: auto; padding: 24px 16px; }
    h1, h2 { margin: 0 0 12px; line-height: 1.2; }
    a { color: #1742a6; }
    .zona { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 22rem), 1fr)); gap: 16px; }
    form, #cartel { padding: 20px; background: #fff; border: 1px solid #7c8a91; border-radius: 12px; }
    label { display: block; font-weight: 650; }
    input, select, button { font: inherit; min-height: 44px; color: inherit; }
    input, select { width: 100%; margin: 4px 0 12px; padding: 6px 8px; border: 1px solid #7c8a91; border-radius: 6px; }
    button { padding: 6px 12px; border: 1px solid #1742a6; border-radius: 7px; background: #fff; color: #1742a6; cursor: pointer; }
    button:disabled { opacity: .55; cursor: default; }
    :focus-visible { outline: 3px solid #1742a6; outline-offset: 2px; }
    .acciones { display: flex; flex-wrap: wrap; gap: 8px; margin: 12px 0; }
    .opciones-aqr { margin-top: 16px; padding-top: 12px; border-top: 1px solid #7c8a91; }
    .opciones-aqr summary { width: fit-content; padding-block: 10px; color: #1742a6; cursor: pointer; font-weight: 650; }
    #cartel { text-align: center; margin: 0; }
    .codigo-cartel { display: block; width: min(100%, 220px); height: auto; margin: 8px auto; }
    #direccion { overflow-wrap: anywhere; }
    #destino { margin-bottom: 4px; font-weight: 600; }
    [hidden] { display: none !important; }
    @page { size: A4; margin: 18mm; }
    @media print {
      body { background: white; color: black; }
      .interfaz, form { display: none; }
      main { max-width: none; padding: 0; }
      .zona { display: block; }
      #cartel { border: 0; border-radius: 0; padding: 12mm 0; break-inside: avoid; }
      h2 { font-size: 28pt; }
      .codigo-cartel { width: 70mm; print-color-adjust: exact; }
      #direccion { color: black; font-size: 12pt; }
    }
  </style>
</head>
<body>
  <main>
    <header class="interfaz">
      <p><a href="/">Volver a la demo</a></p>
      <h1>Carteles de obra</h1>
      <p>Genera un QR para la ficha peatonal de cada tramo.</p>
    </header>
    <div class="zona">
      <form id="opciones">
        <label for="obra">Obra</label>
        <select id="obra" required></select>
        <label for="base">Dirección pública de la web</label>
        <input id="base" type="url" value="https://denreanin.github.io/Hackathon-8IT/" maxlength="430" required>
        <button type="submit">Generar cartel</button>
        <div class="acciones">
          <button type="button" id="copiar" disabled>Copiar enlace</button>
          <button type="button" id="imprimir" disabled>Imprimir o guardar PDF</button>
        </div>
        <p id="estado" role="status"></p>
        <details class="opciones-aqr">
          <summary>QR accesible NaviLens</summary>
          <p>Copia el enlace de esta obra, pégalo en el generador oficial y descarga el código como imagen.</p>
          <p><a href="https://accessibleqrcode.navilens.com/" target="_blank" rel="noopener noreferrer">Abrir el generador NaviLens (nueva pestaña)</a></p>
          <label for="archivo-aqr">Importar imagen AQR de esta obra</label>
          <input type="file" id="archivo-aqr" accept=".png,.jpg,.jpeg,.webp,.svg" aria-describedby="ayuda-aqr" disabled>
          <small id="ayuda-aqr">PNG, JPG, WebP o SVG. Escanea el código y comprueba que abre este tramo antes de imprimir.</small>
          <div class="acciones">
            <button type="button" id="quitar-aqr" hidden>Volver al QR estándar</button>
          </div>
          <p id="estado-aqr" role="status"></p>
        </details>
        <p>Para probar NFC, graba el enlace copiado como URL en una etiqueta y acércala a un móvil compatible.</p>
      </form>
      <section id="cartel" aria-labelledby="nombre" hidden>
        <p>Reyes Católicos · Alicante</p>
        <h2 id="nombre"></h2>
        <img id="qr" class="codigo-cartel" width="220" height="220" alt="Código QR para abrir la ficha peatonal">
        <img id="aqr" class="codigo-cartel" width="220" height="220" alt="Código QR accesible NaviLens para abrir la ficha peatonal" hidden>
        <p id="destino">Consulta el itinerario peatonal</p>
        <a id="direccion"></a>
      </section>
    </div>
  </main>
</body>
</html>
""".encode("utf-8")


SCRIPT_PANEL = r"""const form = document.querySelector('#opciones');
const obras = document.querySelector('#obra');
const base = document.querySelector('#base');
const tarjeta = document.querySelector('#cartel');
const imagen = document.querySelector('#qr');
const direccion = document.querySelector('#direccion');
const copiar = document.querySelector('#copiar');
const imprimir = document.querySelector('#imprimir');
const estado = document.querySelector('#estado');
const archivoAqr = document.querySelector('#archivo-aqr');
const imagenAqr = document.querySelector('#aqr');
const quitarAqr = document.querySelector('#quitar-aqr');
const estadoAqr = document.querySelector('#estado-aqr');
let revision = 0;
let imagenTemporal;
let aqrTemporal;

for (const obra of plano.tramos) {
  obras.add(new Option(obra.nombre, obra.id));
}

function restablecerCodigo() {
  if (aqrTemporal) URL.revokeObjectURL(aqrTemporal);
  aqrTemporal = undefined;
  imagenAqr.removeAttribute('src');
  imagenAqr.hidden = true;
  imagen.hidden = false;
  quitarAqr.hidden = true;
}

function limpiar() {
  revision++;
  restablecerCodigo();
  archivoAqr.value = '';
  archivoAqr.disabled = true;
  estadoAqr.textContent = '';
  if (imagenTemporal) URL.revokeObjectURL(imagenTemporal);
  imagenTemporal = undefined;
  tarjeta.hidden = true;
  copiar.disabled = true;
  imprimir.disabled = true;
  estado.textContent = '';
}

async function generar() {
  limpiar();
  const actual = revision;
  let url;
  try {
    url = new URL(base.value);
  } catch {
    estado.textContent = 'Introduce un enlace web válido.';
    return;
  }
  if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password) {
    estado.textContent = 'Introduce un enlace público HTTP o HTTPS.';
    return;
  }
  const obra = plano.tramos.find(tramo => tramo.id === obras.value);
  url.hash = 'obra/' + obra.id;
  const parametros = new URLSearchParams({url: url.href});
  try {
    const respuesta = await fetch('/admin/qr.svg?' + parametros);
    if (!respuesta.ok) throw new Error(await respuesta.text());
    const blob = await respuesta.blob();
    if (actual !== revision) return;
    imagenTemporal = URL.createObjectURL(blob);
    imagen.src = imagenTemporal;
    await imagen.decode();
    if (actual !== revision) return;
    document.querySelector('#nombre').textContent = obra.nombre;
    document.title = 'Cartel · ' + obra.nombre;
    direccion.href = url.href;
    direccion.textContent = url.href;
    tarjeta.hidden = false;
    copiar.disabled = false;
    imprimir.disabled = false;
    archivoAqr.disabled = false;
    estado.textContent = 'Cartel listo.';
  } catch (error) {
    if (actual === revision) estado.textContent = error.message || 'No se pudo generar el cartel.';
  }
}

archivoAqr.onchange = async () => {
  const archivo = archivoAqr.files[0];
  if (!archivo || tarjeta.hidden) return;
  if (!/\.(png|jpe?g|webp|svg)$/i.test(archivo.name)) {
    archivoAqr.value = '';
    estadoAqr.textContent = 'Selecciona una imagen PNG, JPG, WebP o SVG.';
    return;
  }

  restablecerCodigo();
  const origen = URL.createObjectURL(archivo);
  aqrTemporal = origen;
  imagenAqr.src = origen;
  imprimir.disabled = true;
  estadoAqr.textContent = '';
  try {
    await imagenAqr.decode();
  } catch {
    if (aqrTemporal !== origen) return;
    restablecerCodigo();
    archivoAqr.value = '';
    estadoAqr.textContent = 'No se pudo abrir la imagen. El cartel conserva el QR estándar.';
    imprimir.disabled = false;
    return;
  }
  if (aqrTemporal !== origen) return;

  imagenAqr.hidden = false;
  imagen.hidden = true;
  quitarAqr.hidden = false;
  imprimir.disabled = false;
  estadoAqr.textContent = 'Imagen AQR incluida en el cartel.';
};

quitarAqr.onclick = () => {
  restablecerCodigo();
  archivoAqr.value = '';
  estadoAqr.textContent = 'El cartel muestra el QR estándar.';
  archivoAqr.focus();
};

form.onsubmit = evento => { evento.preventDefault(); generar(); };
base.oninput = limpiar;
obras.onchange = () => { if (form.reportValidity()) generar(); else limpiar(); };
copiar.onclick = async () => {
  try {
    await navigator.clipboard.writeText(direccion.href);
    estado.textContent = 'Enlace copiado.';
  } catch {
    estado.textContent = 'Puedes copiar el enlace desde el cartel.';
    direccion.focus();
  }
};
imprimir.onclick = () => window.print();
generar();
""".encode("utf-8")
