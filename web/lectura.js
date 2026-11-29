const escucharMapa = document.querySelector('.audio-mapa button');
const botonesTamano = document.querySelectorAll('button[data-tamano-texto]');
const estadoTamano = document.querySelector('#estado-tamano-texto');
const estadosAudio = document.querySelectorAll('.audio-estado');
const nombresTamano = ['normal', 'grande', 'muy grande'];
const resumenGeneral = document.querySelector('#explicacion-obras').textContent;
const sintesis = window.speechSynthesis;
const vocesFallidas = new Set();
let lecturaActiva = null;

document.querySelector('#estado-general').textContent = resumenGeneral;
sintesis?.getVoices();

function actualizarLectura(tramo) {
  escucharMapa.dataset.audio = tramo?.id ?? 'mapa';
  document.querySelector('#estado-tramo').textContent = tramo ? referencias[tramo.id].estado : '';
}

function detenerAudio() {
  if (!lecturaActiva) return;
  const {boton, cancelar} = lecturaActiva;
  lecturaActiva = null;
  cancelar?.();
  boton.textContent = 'Escuchar estado';
}

function reiniciarLectura() {
  detenerAudio();
  for (const estado of estadosAudio) estado.textContent = '';
}

function vozEnEspanol() {
  if (!sintesis || typeof SpeechSynthesisUtterance !== 'function') return;
  const voces = sintesis.getVoices().filter(voz =>
    /^es($|[-_])/i.test(voz.lang) && !vocesFallidas.has(voz.voiceURI) &&
    !/espeak|speechd|festival|flite/i.test(voz.voiceURI + ' ' + voz.name)
  );
  const espana = voz => /^es[-_]es$/i.test(voz.lang);
  const mejorada = voz => /natural|neural|mejorada|enhanced|premium/i.test(voz.name);
  return voces.find(voz => espana(voz) && mejorada(voz)) ??
    voces.find(mejorada) ?? voces.find(espana) ?? voces[0];
}

function leerEstado(boton, estado) {
  const clave = boton.dataset.audio === 'avisos' ? 'mapa' : boton.dataset.audio;
  const activa = {boton};
  lecturaActiva = activa;
  boton.textContent = 'Detener audio';

  const terminar = () => {
    if (lecturaActiva === activa) detenerAudio();
  };
  const avisarError = () => {
    if (lecturaActiva !== activa) return;
    detenerAudio();
    let alternativa = 'Leer itinerario';
    if (boton.dataset.audio === 'mapa') alternativa = 'Ver obras';
    if (boton.dataset.audio === 'avisos') alternativa = 'Qué está pasando';
    estado.textContent = `El audio no se pudo reproducir. Consulta «${alternativa}».`;
  };
  const usarGrabacion = () => {
    if (lecturaActiva !== activa) return;
    activa.cancelar?.();
    const audio = new Audio('recursos/estado-' + clave + '.mp3?v=2');
    activa.cancelar = () => audio.pause();
    audio.onended = terminar;
    audio.onerror = avisarError;
    audio.play().catch(avisarError);
  };

  const voz = vozEnEspanol();
  if (!voz) {
    usarGrabacion();
    return;
  }
  const locucion = new SpeechSynthesisUtterance(referencias[clave]?.estado ?? resumenGeneral);
  locucion.voice = voz;
  locucion.lang = voz.lang;
  locucion.rate = 0.94;
  locucion.onend = terminar;
  const alFallarVoz = () => {
    if (lecturaActiva !== activa) return;
    vocesFallidas.add(voz.voiceURI);
    usarGrabacion();
  };
  const esperaVoz = setTimeout(alFallarVoz, 2500);
  locucion.onstart = () => clearTimeout(esperaVoz);
  locucion.onerror = alFallarVoz;
  activa.cancelar = () => {
    clearTimeout(esperaVoz);
    locucion.onstart = null;
    locucion.onend = null;
    locucion.onerror = null;
    sintesis.cancel();
  };
  try {
    sintesis.speak(locucion);
  } catch {
    alFallarVoz();
  }
}

for (const boton of document.querySelectorAll('[data-audio]')) {
  boton.onclick = () => {
    const eraElMismo = lecturaActiva?.boton === boton;
    detenerAudio();
    const estado = boton.closest('article, .audio-mapa').querySelector('.audio-estado');
    estado.textContent = '';
    if (!eraElMismo) leerEstado(boton, estado);
  };
}

function ajustarTamanoTexto(valor) {
  const nivel = ['1', '2', '3'].includes(valor) ? valor : '1';
  document.documentElement.dataset.tamanoTexto = nivel;
  estadoTamano.textContent = 'Tamaño de texto ' + nombresTamano[Number(nivel) - 1] + '.';
}

try {
  const preferido = localStorage.getItem('tamano-texto');
  const anterior = localStorage.getItem('texto-grande') === 'true' ? '2' : '1';
  ajustarTamanoTexto(preferido ?? anterior);
} catch {
  ajustarTamanoTexto('1');
}

for (const boton of botonesTamano) {
  boton.onclick = () => {
    const actual = Number(document.documentElement.dataset.tamanoTexto);
    const siguiente = String(actual % nombresTamano.length + 1);
    ajustarTamanoTexto(siguiente);
    try {
      localStorage.setItem('tamano-texto', siguiente);
    } catch {
      // El tamaño sigue aplicado durante esta visita.
    }
  };
}

const accesosWhatsApp = document.querySelectorAll('[data-whatsapp]');
let enlacesConfirmados = 0;
for (const enlace of accesosWhatsApp) {
  const url = enlacesWhatsApp[enlace.dataset.whatsapp];
  if (!url) continue;
  enlace.href = url;
  enlace.hidden = false;
  enlacesConfirmados++;
}
const estadoWhatsApp = document.querySelector('#estado-whatsapp');
estadoWhatsApp.hidden = enlacesConfirmados === accesosWhatsApp.length;
if (enlacesConfirmados > 0) estadoWhatsApp.textContent = 'Algunos enlaces están pendientes de confirmar.';
