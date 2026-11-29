const escucharMapa = document.querySelector('.audio-mapa button');
const textoGrande = document.querySelectorAll('[data-texto-grande]');
let lecturaActiva = null;

document.querySelector('#estado-general').textContent =
  document.querySelector('#explicacion-obras').textContent;

function actualizarLectura(tramo) {
  escucharMapa.dataset.audio = tramo?.id ?? 'mapa';
  document.querySelector('#estado-tramo').textContent = tramo ? referencias[tramo.id].estado : '';
}

function detenerAudio() {
  if (!lecturaActiva) return;
  const {audio, boton} = lecturaActiva;
  lecturaActiva = null;
  audio.pause();
  boton.textContent = 'Escuchar estado';
}

for (const boton of document.querySelectorAll('[data-audio]')) {
  boton.onclick = () => {
    const eraElMismo = lecturaActiva?.boton === boton;
    detenerAudio();
    const estado = boton.closest('article, .audio-mapa').querySelector('.audio-estado');
    estado.textContent = '';
    if (eraElMismo) return;

    // Los MP3 narran el texto de #explicacion-obras o el estado del tramo.
    const clave = boton.dataset.audio === 'avisos' ? 'mapa' : boton.dataset.audio;
    const audio = new Audio('recursos/estado-' + clave + '.mp3');
    lecturaActiva = {audio, boton};
    boton.textContent = 'Detener audio';
    audio.onended = () => {
      if (lecturaActiva?.audio === audio) detenerAudio();
    };
    const mostrarError = () => {
      if (lecturaActiva?.audio !== audio) return;
      detenerAudio();
      estado.textContent = boton === escucharMapa
        ? 'El audio no se pudo reproducir. Consulta el estado en «Ver obras» o «Leer itinerario».'
        : 'El audio no se pudo reproducir. Consulta «Qué está pasando».';
    };
    audio.onerror = mostrarError;
    audio.play().catch(mostrarError);
  };
}

function ajustarTextoGrande(grande) {
  document.documentElement.dataset.lecturaGrande = String(grande);
  for (const boton of textoGrande) boton.setAttribute('aria-pressed', String(grande));
}

try {
  ajustarTextoGrande(localStorage.getItem('texto-grande') === 'true');
} catch {
  ajustarTextoGrande(false);
}

for (const boton of textoGrande) {
  boton.onclick = () => {
    const grande = boton.getAttribute('aria-pressed') !== 'true';
    ajustarTextoGrande(grande);
    try {
      localStorage.setItem('texto-grande', String(grande));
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
