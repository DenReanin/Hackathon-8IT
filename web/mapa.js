const canvas = document.querySelector('#map');
const ctx = canvas.getContext('2d');
const inclinacionInicial = 0.48;
const camera = {x:815,y:676,angle:0,pitch:inclinacionInicial,zoom:1};
const pointers = new Map();
let width, height, scale, selected = null, pins = [], gesture, dragged = false;
let gestoDoble = null;
let cosGiro, senGiro, cosInclinacion, senInclinacion;
let fotogramaPendiente = null;
const clamp = (v,min,max) => Math.max(min,Math.min(max,v));

const heading = document.querySelector('h1');
const pagina = document.querySelector('main');
const panel = document.querySelector('#panel-mapa');
const tituloPanel = document.querySelector('#titulo-panel');
const contraste = document.querySelector('#alto-contraste');
const contrasteSistema = matchMedia('(prefers-contrast: more), (forced-colors: active)');
const mapOptions = document.querySelector('.map-options');
const panSteps = {ArrowLeft:[45,0], ArrowUp:[0,45], ArrowDown:[0,-45], ArrowRight:[-45,0]};
const viewButtons = document.querySelectorAll('nav [data-view]');
const vistas = Array.from(viewButtons, boton => boton.dataset.view);
const contenidoPanel = {
  obras: 'Obras en Reyes Católicos',
  detalle: 'Itinerario a pie',
  accesibilidad: 'Accesibilidad y leyenda'
};

function preferenciaContraste() {
  try {
    return localStorage.getItem('alto-contraste');
  } catch {
    return null;
  }
}

function aplicarContraste(alto) {
  contraste.checked = alto;
  document.documentElement.dataset.contraste = alto ? 'alto' : 'normal';
  draw();
}

aplicarContraste((preferenciaContraste() ?? String(contrasteSistema.matches)) === 'true');
contraste.onchange = () => {
  aplicarContraste(contraste.checked);
  try {
    localStorage.setItem('alto-contraste', String(contraste.checked));
  } catch {
    // La preferencia se aplica en la página aunque el navegador limite el almacenamiento.
  }
};
contrasteSistema.addEventListener('change', () => {
  if (preferenciaContraste() === null) aplicarContraste(contrasteSistema.matches);
});

document.querySelectorAll('[data-panel]').forEach(boton => {
  boton.onclick = () => {
    const destino = boton.dataset.panel;
    for (const id of Object.keys(contenidoPanel)) {
      document.getElementById(id).hidden = id !== destino;
    }
    tituloPanel.textContent = contenidoPanel[destino];
    panel.dataset.panel = destino;
    panel.showModal();
    tituloPanel.focus();
  };
});

function project([x,y], z=0) {
  const dx = x - camera.x, dy = y - camera.y;
  return [
    width/2 + (dx*cosGiro - dy*senGiro)*scale,
    height/2 + ((dx*senGiro + dy*cosGiro)*cosInclinacion - z*senInclinacion)*scale
  ];
}

function enPantalla(puntos, margen=0) {
  let izquierda = Infinity, arriba = Infinity, derecha = -Infinity, abajo = -Infinity;
  for (const [x,y] of puntos) {
    izquierda = Math.min(izquierda, x);
    derecha = Math.max(derecha, x);
    arriba = Math.min(arriba, y);
    abajo = Math.max(abajo, y);
  }
  return derecha >= -margen && izquierda <= width + margen &&
    abajo >= -margen && arriba <= height + margen;
}

function trazar(path, points, closed=true) {
  for (const [i,[x,y]] of points.entries()) {
    if (i) path.lineTo(x,y);
    else path.moveTo(x,y);
  }
  if (closed) path.closePath();
}

function shape(points, fill, stroke, weight=1, closed=true) {
  ctx.beginPath();
  trazar(ctx, points, closed);
  if(fill){ctx.fillStyle=fill;ctx.fill();}
  if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=weight;ctx.stroke();}
}
function building(base, relieve, altoContraste) {
  const roof = base.map(([x,y]) => [x, y - relieve]);
  for(let i=0;i<base.length;i++){
    const j=(i+1)%base.length;
    if(base[j][0]<base[i][0]){
      const shade=altoContraste ? '#bcbcbc' : base[j][1]<base[i][1]?'#c3cbc5':'#d0d6cf';
      shape([base[i],base[j],roof[j],roof[i]],shade,'#bac3c0',0.4);
    }
  }
  shape(roof, altoContraste ? '#f4f4f4' : '#e1e4de', altoContraste ? '#696969' : '#cbd0c8',0.75);
}

function dibujarEdificios(altoContraste) {
  const relieve = 8*senInclinacion*scale;
  const difuminado = Math.min(2*scale, 8);
  const margen = relieve + difuminado + 3*scale;
  const sombras = new Path2D();
  const edificios = [];
  for (const contorno of plano.edificios) {
    const base = contorno.map(p => project(p));
    if (!enPantalla(base, margen)) continue;
    edificios.push({base, profundidad:base.reduce((s, [,y]) => s+y, 0)/base.length});
    trazar(sombras, base);
  }

  ctx.save();
  ctx.shadowColor = 'rgba(52,66,62,.08)';
  ctx.shadowBlur = difuminado;
  ctx.shadowOffsetX = 2*scale;
  ctx.shadowOffsetY = 3*scale;
  ctx.fillStyle = '#c8ceca';
  ctx.fill(sombras);
  ctx.restore();

  edificios.sort((a,b) => a.profundidad - b.profundidad);
  for (const {base} of edificios) building(base, relieve, altoContraste);
}
function anguloInicial() {
  if (width < 600) return selected === null ? -1.17 : -1.10;
  return selected === null ? -0.24 : -0.09;
}

function escalaBase() {
  if (selected === null) return width<600 ? Math.min(width/465,height/830) : Math.min(width/1060,height/435);
  const ref = referencias[plano.tramos[selected].id];
  const [w,h] = ref.extension;
  const angulo = anguloInicial(), c = Math.abs(Math.cos(angulo)), s = Math.abs(Math.sin(angulo));
  return Math.min((width-28)/(w*c+h*s),(height-72)/((w*s+h*c)*Math.cos(inclinacionInicial)));
}

function draw() {
  if (fotogramaPendiente !== null) {
    cancelAnimationFrame(fotogramaPendiente);
    fotogramaPendiente = null;
  }
  if (!width || !height) return;
  actualizarGestoDoble();
  const narrow = width < 600;
  const altoContraste = contraste.checked;
  scale = escalaBase()*camera.zoom;
  cosGiro = Math.cos(camera.angle);
  senGiro = Math.sin(camera.angle);
  cosInclinacion = Math.cos(camera.pitch);
  senInclinacion = Math.sin(camera.pitch);
  ctx.clearRect(0,0,width,height);
  ctx.lineJoin='round';ctx.lineCap='round';
  plano.isletas.forEach(p=>shape(p.map(v=>project(v)),'#e7e9e3','#c4cbc5'));
  plano.manzanas.forEach(p=>shape(p.map(v=>project(v)),'#f1f1eb','#d9ddd5'));
  dibujarEdificios(altoContraste);
  pins=[];
  const used=[];
  plano.tramos.forEach((t,i)=>{
    if (selected !== null && selected !== i) return;
    const area=t.zona.map(p=>project(p));
    shape(area,altoContraste?'#fff5cb':'#f6dfd2',altoContraste?'#602600':'#8c573c',1.1);
    ctx.save();ctx.clip();
    const x=area.map(p=>p[0]),y=area.map(p=>p[1]),top=Math.max(0,Math.min(...y)),bottom=Math.min(height,Math.max(...y));
    const paso=clamp(scale*3,7,40);
    const left=Math.max(0,Math.min(...x))-(bottom-top);
    const right=Math.min(width,Math.max(...x));
    const offset=(area[0][0]+area[0][1]-bottom)%paso;
    for(let a=Math.floor(left/paso)*paso+offset;a<right+paso;a+=paso){
      shape([[a,bottom],[a+bottom-top,top]],null,altoContraste?'#602600':'#a66b4d',0.85,false);
    }
    ctx.restore();

    const band = clamp(1.35 * scale, altoContraste ? 3.2 : 2.15, 9);
    const paths = t.lineas.map(line => line.map(p => project(p)));
    // Paint all outlines first so junctions read as one pedestrian corridor.
    paths.forEach(path => shape(path, null, '#fff', band + 1.4, false));
    paths.forEach(path => shape(path, null, altoContraste ? '#002845' : '#176394', band, false));
    const ref=referencias[t.id];
    dibujarCerramiento(vallas[i],selected !== null);
    ref.barreras.forEach(dibujarBarrera);
    if(selected !== null){
      dibujarReferencias(ref,used);
      return;
    }
    const [px,py]=project(t.centro), cy=py-23;
    shape([[px,py],[px,cy]],null,'#206b96',2,false);
    ctx.beginPath();ctx.arc(px,cy,12,0,Math.PI*2);ctx.fillStyle='#206b96';ctx.fill();
    ctx.strokeStyle='white';ctx.lineWidth=2;ctx.stroke();ctx.textAlign='center';ctx.fillStyle='white';
    ctx.font='bold 13px system-ui';ctx.fillText(String(i+1),px,cy+4);
    pins.push([px,cy]);
    if(!narrow && px>80 && px<width-80){
      ctx.font='600 14px system-ui';const w=ctx.measureText(t.red).width+18;
      const left=px-w/2, y=cy-39;
      ctx.shadowColor='#24393622';ctx.shadowBlur=6;
      ctx.fillStyle='#fff';ctx.beginPath();ctx.roundRect(left,y,w,23,7);ctx.fill();ctx.shadowBlur=0;
      ctx.fillStyle='#253637';ctx.fillText(t.red,px,y+16);
      used.push([px,y+13,w/2]);
    }
  });
  // Give the main street first choice of label position.
  const streets=[plano.calles[4],...plano.calles.slice(0,4),...plano.calles.slice(5)];
  streets.forEach(([name,x,y],i)=>{
    if(narrow && i>4) return;
    let [px,py]=project([x,y]);
    if (name === 'Pintor Aparicio') py -= 10;
    ctx.font=(i===0?'600 ':'')+(i===0?17:14)+'px system-ui';
    const half=ctx.measureText(name).width/2+3;
    if(px<8 || px>width-8 || py<12 || py>height-6) return;
    px=clamp(px,half+3,width-half-3);
    const labelY=[py,py-20,py+20].find(y=>y>=14 && y<=height-8 &&
      !used.some(([cx,cy,h])=>Math.abs(cx-px)<half+h && Math.abs(cy-y)<17) &&
      !pins.some(([cx,cy])=>Math.abs(cx-px)<half+10 && Math.abs(cy-y)<18));
    if(labelY===undefined) return;
    py=labelY;
    used.push([px,py,half]);ctx.textAlign='center';ctx.strokeStyle='#f5f7f8';ctx.lineWidth=4;
    ctx.strokeText(name,px,py);ctx.fillStyle=i===0?'#263638':'#52606a';ctx.fillText(name,px,py);
  });
}

function programarDibujo() {
  if (fotogramaPendiente !== null) return;
  fotogramaPendiente = requestAnimationFrame(() => {
    fotogramaPendiente = null;
    draw();
  });
}

function resize() {
  const box=canvas.getBoundingClientRect();
  if(!box.width||!box.height) return;
  const vistaInicial = !width || (camera.zoom === 1 && camera.angle === anguloInicial());
  width=box.width;height=box.height;
  if (vistaInicial) camera.angle = anguloInicial();
  const esMovil = width < 600 || matchMedia('(pointer: coarse)').matches;
  const ratio = Math.min(window.devicePixelRatio || 1, esMovil ? 2 : 4);
  canvas.width=Math.round(width*ratio);canvas.height=Math.round(height*ratio);
  ctx.setTransform(ratio,0,0,ratio,0,0); draw();
}
const segments=document.querySelector('.segments');
plano.tramos.forEach((t,i)=>{
  const link=document.createElement('a');
  link.href='#obra/'+t.id;
  const numero = document.createElement('b');
  numero.textContent = i + 1;
  numero.setAttribute('aria-hidden', 'true');
  const texto = document.createElement('span');
  texto.textContent = t.nombre;
  const red = document.createElement('small');
  red.textContent = t.red;
  texto.append(red);
  const flecha = document.createElement('i');
  flecha.textContent = '→';
  flecha.setAttribute('aria-hidden', 'true');
  link.append(numero, texto, flecha);
  link.onclick = () => { if (panel.open) panel.close(); };
  segments.append(link);
});

function reset(){
  const t=plano.tramos[selected];
  [camera.x,camera.y]=t ? referencias[t.id].centro : [815,676];
  camera.pitch=inclinacionInicial;
  camera.angle=anguloInicial();
  camera.zoom=1;
  draw();
}

function updateWork(t) {
  document.querySelector('[data-panel="detalle"]').hidden = !t;
  for (const enlace of segments.querySelectorAll('a')) {
    if (enlace.hash === '#obra/' + t?.id) enlace.setAttribute('aria-current', 'true');
    else enlace.removeAttribute('aria-current');
  }
  mapOptions.open = false;
  document.querySelector('#documentacion').open = false;

  if (t) {
    const ref = referencias[t.id];
    const pasos = ref.recorrido.map(texto => {
      const paso = document.createElement('li');
      paso.textContent = texto;
      return paso;
    });
    document.querySelector('#resumen-tramo').replaceChildren(...pasos);
    document.querySelector('#nota-cruce').hidden = !ref.marcas;
    document.querySelector('#referencias-tramo').textContent = ref.texto;
    document.querySelector('#abrir-recorte').href = 'recursos/plano-' + t.id + '.webp';
  }

  canvas.setAttribute('aria-label', t ? 'Plano de ' + t.nombre : 'Plano general de Reyes Católicos');
  actualizarLectura(t);
}
function openAddress() {
  reiniciarLectura();
  pointers.clear();
  gestoDoble = null;
  const ruta = location.hash.match(/^#(obra|avisos|comunicaciones)(?:\/([a-z-]+))?$/);
  const vista = vistas.includes(ruta?.[1]) ? ruta[1] : 'mapa';
  const indice = plano.tramos.findIndex(tramo => tramo.id === ruta?.[2]);
  const actual = indice < 0 ? null : indice;
  const encuadrar = !width || selected !== actual;
  selected = actual;
  if (encuadrar) updateWork(plano.tramos[selected]);
  showView(vista);
  if (encuadrar) reset();
}
function moverCentro(x, y) {
  camera.x = clamp(x, 230, 1470);
  camera.y = clamp(y, 320, 1065);
}
function pan(dx,dy){
  const x=dx/scale,y=dy/(scale*Math.cos(camera.pitch)),c=Math.cos(camera.angle),s=Math.sin(camera.angle);
  moverCentro(camera.x - x*c - y*s, camera.y + x*s - y*c);
}
function desplazamientoPlano([x,y]){
  const dx=(x-width/2)/scale, dy=(y-height/2)/(scale*Math.cos(camera.pitch));
  const c=Math.cos(camera.angle), s=Math.sin(camera.angle);
  return [dx*c+dy*s,-dx*s+dy*c];
}
function transformarVista(factor, desde, hasta, giro) {
  const antes=desplazamientoPlano(desde);
  camera.zoom=clamp(camera.zoom*factor,0.65,24);
  camera.angle+=giro;
  scale=escalaBase()*camera.zoom;
  const despues=desplazamientoPlano(hasta);
  moverCentro(camera.x + antes[0] - despues[0], camera.y + antes[1] - despues[1]);
}
function zoom(factor, desde=[width/2,height/2]) {
  transformarVista(factor, desde, desde, 0);
  programarDibujo();
}
function turn(angle,pitch=0){camera.angle+=angle;camera.pitch=clamp(camera.pitch+pitch,0,1.02);programarDibujo();}
document.querySelector('#zoomIn').onclick=()=>zoom(1.3);
document.querySelector('#zoomOut').onclick=()=>zoom(1/1.3);
document.querySelector('#rotate').onclick=()=>turn(Math.PI/12);
document.querySelector('#reset').onclick=reset;
document.querySelector('#inclinar').onclick = () => {
  const siguiente = camera.pitch < 0.2 ? inclinacionInicial : camera.pitch < 0.75 ? 0.95 : 0;
  turn(0, siguiente - camera.pitch);
};
function panStep(key) {
  pan(...panSteps[key]);
  draw();
}
document.querySelectorAll('[data-pan]').forEach(boton => {
  boton.onclick = () => panStep(boton.dataset.pan);
});
canvas.onwheel = e => {
  if (e.ctrlKey || e.metaKey) return;
  e.preventDefault();
  zoom(Math.exp(-e.deltaY * 0.0015), point(e));
};
canvas.oncontextmenu=e=>e.preventDefault();
const point=e=>{const r=canvas.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top];};
function medirDedos() {
  const [a,b] = pointers.values();
  const dx = b[0] - a[0], dy = b[1] - a[1];
  return {
    dedos: [a,b],
    centro: [(a[0]+b[0])/2, (a[1]+b[1])/2],
    angulo: Math.atan2(dy,dx),
    distancia: Math.max(1, Math.hypot(dx,dy))
  };
}

function actualizarGestoDoble() {
  if (!gestoDoble) return;
  const antes = gestoDoble.anterior, ahora = medirDedos();
  const cambioAngulo = ahora.angulo - antes.angulo;
  const giro = Math.atan2(Math.sin(cambioAngulo), Math.cos(cambioAngulo));
  const factor = ahora.distancia / antes.distancia;
  const dx = ahora.centro[0] - antes.centro[0], dy = ahora.centro[1] - antes.centro[1];

  if (!gestoDoble.tipo) {
    const movimientos = ahora.dedos.map(([x,y],i) => [x-antes.dedos[i][0], y-antes.dedos[i][1]]);
    const distancias = movimientos.map(([x,y]) => Math.hypot(x,y));
    const cambiaEscala = Math.abs(Math.log(factor));
    const vertical = movimientos.every(([x,y]) => Math.sign(y) === Math.sign(dy) && Math.abs(y) > Math.max(4, Math.abs(x)*1.2));
    if (vertical && Math.abs(dy) >= 8 && Math.abs(giro) < 0.12 && cambiaEscala < 0.09) {
      gestoDoble.tipo = 'inclinacion';
    } else {
      // Los dos eventos de un mismo movimiento pueden llegar en momentos distintos.
      if (Math.min(...distancias) < 3 && Math.max(...distancias) < 28 &&
        performance.now() - gestoDoble.inicio < 45) return;
      if (Math.hypot(dx,dy) < 9 && Math.abs(giro) < 0.065 && cambiaEscala < 0.045) return;
      gestoDoble.tipo = 'transformacion';
    }
  }

  if (gestoDoble.tipo === 'inclinacion') {
    camera.pitch = clamp(camera.pitch + dy*0.006, 0, 1.02);
  } else {
    transformarVista(factor, antes.centro, ahora.centro, giro);
  }
  gestoDoble.anterior = ahora;
}

function soltarPuntero(id) {
  if (!pointers.delete(id)) return false;
  if (gestoDoble) {
    gestoDoble = null;
    gesture = pointers.values().next().value;
  }
  return true;
}
canvas.onpointerdown = e => {
  if (pointers.size >= 2 || (e.button !== 0 && e.button !== 2)) return;
  const posicion = point(e);
  canvas.setPointerCapture(e.pointerId);
  pointers.set(e.pointerId, posicion);
  if (pointers.size === 1) {
    dragged = e.button === 2;
    gesture = posicion;
  } else {
    dragged = true;
    gestoDoble = {anterior:medirDedos(), inicio:performance.now(), tipo:null};
  }
};
canvas.onpointermove=e=>{
  if(!pointers.has(e.pointerId))return;
  const old = pointers.get(e.pointerId), posicion = point(e);
  pointers.set(e.pointerId, posicion);
  if (!gestoDoble) {
    const [x,y]=posicion, dx=x-old[0],dy=y-old[1];
    if (Math.hypot(x-gesture[0],y-gesture[1]) > 4) dragged=true;
    if (!dragged) return;
    if (e.shiftKey || e.buttons === 2) {
      turn(dx*0.008,dy*0.005);
      return;
    }
    pan(dx,dy);
  }
  programarDibujo();
};
canvas.onpointerup = e => {
  if (!pointers.has(e.pointerId)) return;
  actualizarGestoDoble();
  if (!soltarPuntero(e.pointerId) || dragged) return;
  const [px, py] = point(e);
  const indice = pins.findIndex(([x,y]) => Math.hypot(px - x, py - y) < 22);
  if (indice >= 0) location.hash = 'obra/' + plano.tramos[indice].id;
};
function cancelarPuntero(e) {
  if (soltarPuntero(e.pointerId)) {
    dragged = true;
  }
}
canvas.onpointercancel = cancelarPuntero;
canvas.onlostpointercapture = cancelarPuntero;
canvas.onkeydown=e=>{
  if (Object.hasOwn(panSteps, e.key)) { e.preventDefault(); panStep(e.key); }
  if(e.key==='+'||e.key==='=')zoom(1.2);
  if(e.key==='-')zoom(1/1.2);
  if(e.key==='Home'){e.preventDefault();reset();}
};
function showView(id){
  if (panel.open) panel.close();
  pagina.dataset.view = id;
  for (const vista of vistas) {
    document.getElementById('vista-' + vista).hidden = vista !== id;
  }
  document.querySelector('#general').hidden=id!=='mapa'||selected===null;
  viewButtons.forEach(btn=>{
    if(btn.dataset.view===id)btn.setAttribute('aria-current','page');
    else btn.removeAttribute('aria-current');
  });
  const t=plano.tramos[selected];
  const titulos = {mapa:t?.nombre || 'Mapa general', avisos:'Avisos de obra', comunicaciones:'Comunicaciones'};
  const titulo = titulos[id];
  heading.textContent=titulo;
  document.title=titulo+' · Paso peatonal';
  if(id==='mapa')resize();
}
function focusHeading() {
  heading.focus({preventScroll:true});
  pagina.scrollTop = 0;
  window.scrollTo(0, 0);
}
function activateView(id) {
  if (document.querySelector('[data-view][aria-current]').dataset.view === id) return;
  const tramo = plano.tramos[selected]?.id;
  const destino = id === 'mapa' && tramo ? 'obra' : id;
  location.hash = tramo ? destino + '/' + tramo : destino;
}
viewButtons.forEach(boton => {
  boton.onclick = () => activateView(boton.dataset.view);
});
document.querySelector('#volver').onclick = () => activateView('mapa');

// El lienzo conserva sus gestos para explorar el plano. Fuera de él, un gesto
// horizontal puede cambiar de vista. Los botones ofrecen la misma navegación.
let inicioDeslizamiento = null;
for (const zona of document.querySelectorAll('main, .mast')) {
  zona.addEventListener('touchstart', evento => {
    inicioDeslizamiento = null;
    if (panel.open || evento.touches.length !== 1 || evento.target.closest('.stage, a, button, summary')) return;
    const toque = evento.touches[0];
    if (toque.clientX < 24 || toque.clientX > window.innerWidth - 24) return;
    inicioDeslizamiento = toque;
  }, {passive:true});
  zona.addEventListener('touchcancel', () => { inicioDeslizamiento = null; }, {passive:true});
  zona.addEventListener('touchend', evento => {
    const inicio = inicioDeslizamiento;
    inicioDeslizamiento = null;
    const fin = evento.changedTouches[0];
    if (!inicio || !fin || evento.touches.length || fin.identifier !== inicio.identifier) return;
    const dx = fin.clientX - inicio.clientX;
    const dy = fin.clientY - inicio.clientY;
    if (Math.abs(dx) < 60 || Math.abs(dx) < 1.6 * Math.abs(dy)) return;
    const actual = document.querySelector('[data-view][aria-current]').dataset.view;
    const siguiente = vistas[vistas.indexOf(actual) + (dx < 0 ? 1 : -1)];
    if (siguiente) activateView(siguiente);
  }, {passive:true});
}

window.addEventListener('hashchange', () => { openAddress(); focusHeading(); });
openAddress();
new ResizeObserver(resize).observe(canvas);
