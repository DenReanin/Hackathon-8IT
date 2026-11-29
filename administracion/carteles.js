const form = document.querySelector('#opciones');
const campoObra = document.querySelector('#obra');
const base = document.querySelector('#base');
const cartel = document.querySelector('#cartel');
const nombre = document.querySelector('#nombre');
const direccion = document.querySelector('#direccion');
const imagenQr = document.querySelector('#qr');
const imagenAqr = document.querySelector('#aqr');
const archivoAqr = document.querySelector('#archivo-aqr');
const quitarAqr = document.querySelector('#quitar-aqr');
const copiar = document.querySelector('#copiar');
const descargar = document.querySelector('#descargar');
const estado = document.querySelector('#estado');

let vista = null;
let revision = 0;
let temporizador;
let origenAqr;
let cargandoAqr = false;
let descargando = false;

for (const {nombre, id} of plano.tramos) campoObra.add(new Option(nombre, id));

function actualizarBotones() {
  copiar.disabled = !vista;
  archivoAqr.disabled = !vista;
  descargar.disabled = !vista || cargandoAqr || descargando;
}

function mostrarQrEstandar() {
  if (origenAqr) URL.revokeObjectURL(origenAqr);
  origenAqr = undefined;
  cargandoAqr = false;
  imagenAqr.removeAttribute('src');
  imagenAqr.hidden = true;
  imagenQr.hidden = false;
  quitarAqr.hidden = true;
}

function invalidarVista() {
  revision++;
  vista = null;
  cartel.hidden = true;
  estado.textContent = '';
  archivoAqr.value = '';
  mostrarQrEstandar();
  actualizarBotones();
}

async function mensajeRespuesta(respuesta, alternativa) {
  if (!respuesta.headers.get('content-type')?.startsWith('text/plain')) return alternativa;
  return (await respuesta.text()).trim() || alternativa;
}

async function mostrarVista() {
  clearTimeout(temporizador);
  invalidarVista();
  const actual = revision;
  try {
    const url = new URL(base.value);
    if (!['https:', 'http:'].includes(url.protocol) || url.username || url.password) {
      throw new Error('Introduce una dirección web HTTP o HTTPS.');
    }
    const tramo = plano.tramos.find(t => t.id === campoObra.value);
    url.hash = 'obra/' + tramo.id;

    const respuesta = await fetch('/admin/qr.svg?' + new URLSearchParams({url: url.href}));
    if (!respuesta.ok) throw new Error(await mensajeRespuesta(respuesta, 'No se pudo generar el QR.'));
    const svg = await respuesta.text();
    if (actual !== revision) return;
    imagenQr.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    await imagenQr.decode();
    if (actual !== revision) return;

    vista = {id: tramo.id, nombre: tramo.nombre, url: url.href};
    nombre.textContent = vista.nombre;
    direccion.href = vista.url;
    direccion.textContent = vista.url;
    cartel.hidden = false;
    actualizarBotones();
  } catch (error) {
    if (actual === revision) {
      estado.textContent = error instanceof TypeError
        ? 'Comprueba la dirección pública y el servidor local.'
        : error.message || 'No se pudo cargar el cartel.';
    }
  }
}

base.oninput = () => {
  clearTimeout(temporizador);
  invalidarVista();
  temporizador = setTimeout(mostrarVista, 220);
};
campoObra.onchange = mostrarVista;

archivoAqr.onchange = async () => {
  const archivo = archivoAqr.files[0];
  if (!archivo || !vista) return;
  if (!/\.(png|jpe?g|webp|svg)$/i.test(archivo.name)) {
    archivoAqr.value = '';
    estado.textContent = 'Selecciona una imagen PNG, JPG, WebP o SVG.';
    return;
  }

  mostrarQrEstandar();
  const origen = URL.createObjectURL(archivo);
  origenAqr = origen;
  cargandoAqr = true;
  imagenAqr.src = origen;
  estado.textContent = '';
  actualizarBotones();
  try {
    await imagenAqr.decode();
    if (origen !== origenAqr) return;
    imagenAqr.hidden = false;
    imagenQr.hidden = true;
    quitarAqr.hidden = false;
  } catch {
    if (origen !== origenAqr) return;
    mostrarQrEstandar();
    archivoAqr.value = '';
    estado.textContent = 'No se pudo abrir la imagen.';
  }
  cargandoAqr = false;
  actualizarBotones();
};

quitarAqr.onclick = () => {
  mostrarQrEstandar();
  actualizarBotones();
  archivoAqr.value = '';
  estado.textContent = '';
  archivoAqr.focus();
};

copiar.onclick = async () => {
  if (!vista) return;
  try {
    await navigator.clipboard.writeText(vista.url);
    estado.textContent = 'Enlace copiado.';
  } catch {
    estado.textContent = 'Copia el enlace desde el cartel.';
    direccion.focus();
  }
};

function prepararPng(imagen) {
  const lienzo = document.createElement('canvas');
  const escala = 1200 / Math.max(imagen.naturalWidth, imagen.naturalHeight);
  lienzo.width = Math.max(1, Math.round(imagen.naturalWidth * escala));
  lienzo.height = Math.max(1, Math.round(imagen.naturalHeight * escala));
  const ctx = lienzo.getContext('2d');
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, lienzo.width, lienzo.height);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(imagen, 0, 0, lienzo.width, lienzo.height);
  return new Promise((resolve, reject) => {
    lienzo.toBlob(png => {
      if (png) resolve(png);
      else reject(new Error('No se pudo preparar la imagen.'));
    }, 'image/png');
  });
}

form.onsubmit = async evento => {
  evento.preventDefault();
  if (!vista || cargandoAqr || descargando) return;
  const actual = vista;
  descargando = true;
  estado.textContent = 'Preparando PDF…';
  actualizarBotones();
  try {
    const ruta = '/admin/cartel.pdf?' + new URLSearchParams({titulo: actual.nombre, url: actual.url});
    const opciones = imagenAqr.hidden ? undefined : {method:'POST', body:await prepararPng(imagenAqr)};
    if (vista !== actual) return;
    const respuesta = await fetch(ruta, opciones);
    if (!respuesta.ok) throw new Error(await mensajeRespuesta(respuesta, 'No se pudo descargar el PDF.'));
    const pdf = await respuesta.blob();
    if (vista !== actual) return;

    const origen = URL.createObjectURL(pdf);
    const enlace = document.createElement('a');
    enlace.href = origen;
    enlace.download = 'cartel-' + actual.id + '.pdf';
    enlace.hidden = true;
    document.body.append(enlace);
    enlace.click();
    enlace.remove();
    setTimeout(() => URL.revokeObjectURL(origen), 30_000);
    estado.textContent = 'Descarga iniciada.';
  } catch (error) {
    if (vista === actual) estado.textContent = error.message || 'No se pudo descargar el PDF.';
  } finally {
    descargando = false;
    actualizarBotones();
  }
};

mostrarVista();
