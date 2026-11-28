const canvas = document.querySelector('#map');
const ctx = canvas.getContext('2d');
const inclinacionInicial = 0.48;
const camera = {x:815,y:676,angle:0,pitch:inclinacionInicial,zoom:1};
const pointers = new Map();
let width, height, scale, selected = null, pins = [], gesture, dragged = false;
const clamp = (v,min,max) => Math.max(min,Math.min(max,v));

const flow = document.querySelector('.flow');
const motion = document.querySelector('#motion');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
function setMotion(playing) {
  flow.classList.toggle('paused', !playing);
  motion.textContent = playing ? 'Pausar trazado' : 'Animar trazado';
}
setMotion(!reducedMotion.matches);
motion.onclick = () => setMotion(flow.classList.contains('paused'));
reducedMotion.addEventListener('change', e => setMotion(!e.matches));

const flowLines = plano.tramos.map(tramo => tramo.lineas.map(() => {
  const line = document.createElementNS('http://www.w3.org/2000/svg', 'polyline');
  flow.append(line);
  return line;
}));

function project([x,y], z=0) {
  const dx=x-camera.x, dy=y-camera.y, c=Math.cos(camera.angle), s=Math.sin(camera.angle);
  return [width/2+(dx*c-dy*s)*scale,height/2+((dx*s+dy*c)*Math.cos(camera.pitch)-z*Math.sin(camera.pitch))*scale];
}
function shape(points, fill, stroke, weight=1, closed=true) {
  ctx.beginPath();
  points.forEach(([x,y],i)=>i ? ctx.lineTo(x,y) : ctx.moveTo(x,y));
  if(closed) ctx.closePath();
  if(fill){ctx.fillStyle=fill;ctx.fill();}
  if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=weight;ctx.stroke();}
}
function building(footprint) {
  const base=footprint.map(p=>project(p)),roof=footprint.map(p=>project(p,8));
  for(let i=0;i<base.length;i++){
    const j=(i+1)%base.length;
    if(base[j][0]<base[i][0]){
      const shade=base[j][1]<base[i][1]?'#c3cbc5':'#d0d6cf';
      shape([base[i],base[j],roof[j],roof[i]],shade,'#bac3c0',0.4);
    }
  }
  shape(roof,'#e1e4de','#cbd0c8',0.55);
}
function anguloInicial() {
  if (width < 600) return selected === null ? -1.17 : -1.10;
  return selected === null ? -0.24 : -0.09;
}

function escalaBase() {
  if (selected === null) return width<600 ? Math.min(width/550,height/940) : Math.min(width/1060,height/435);
  const ref = referencias[plano.tramos[selected].id];
  const [w,h] = ref.extension;
  const angulo = anguloInicial(), c = Math.abs(Math.cos(angulo)), s = Math.abs(Math.sin(angulo));
  return Math.min((width-28)/(w*c+h*s),(height-72)/((w*s+h*c)*Math.cos(inclinacionInicial)));
}

function draw() {
  if (!width || !height) return;
  const narrow = width < 600;
  scale = escalaBase()*camera.zoom;
  ctx.clearRect(0,0,width,height);
  ctx.lineJoin='round';ctx.lineCap='round';
  plano.isletas.forEach(p=>shape(p.map(v=>project(v)),'#e7e9e3','#c4cbc5'));
  plano.manzanas.forEach(p=>shape(p.map(v=>project(v)),'#f1f1eb','#d9ddd5'));
  ctx.save();
  ctx.shadowColor='rgba(52,66,62,.08)';ctx.shadowBlur=Math.min(2*scale,8);
  ctx.shadowOffsetX=2*scale;ctx.shadowOffsetY=3*scale;
  for(const footprint of plano.edificios)shape(footprint.map(p=>project(p)),'#c8ceca');
  ctx.restore();
  const depth=p=>p.reduce((sum,v)=>sum+project(v)[1],0)/p.length;
  [...plano.edificios].sort((a,b)=>depth(a)-depth(b)).forEach(building);
  pins=[];
  const used=[];
  plano.tramos.forEach((t,i)=>{
    if(selected !== null && selected !== i){
      flowLines[i].forEach(line=>line.style.visibility='hidden');
      return;
    }
    const area=t.zona.map(p=>project(p));
    shape(area,'#f4d5c4','#b87f61',0.95);
    ctx.save();ctx.clip();
    const x=area.map(p=>p[0]),y=area.map(p=>p[1]),top=Math.max(0,Math.min(...y)),bottom=Math.min(height,Math.max(...y));
    const paso=clamp(scale*3,7,40);
    const left=Math.max(0,Math.min(...x))-(bottom-top);
    const right=Math.min(width,Math.max(...x));
    const offset=(area[0][0]+area[0][1]-bottom)%paso;
    for(let a=Math.floor(left/paso)*paso+offset;a<right+paso;a+=paso){
      shape([[a,bottom],[a+bottom-top,top]],null,'#d6a184',0.85,false);
    }
    ctx.restore();

    const band = clamp(1.35 * scale, 2.15, 9);
    const paths = t.lineas.map(line => line.map(p => project(p)));
    // Paint all outlines first so junctions read as one pedestrian corridor.
    paths.forEach(path => shape(path, null, '#fff', band + 1.4, false));
    paths.forEach((path, j) => {
      shape(path, null, '#2377aa', band, false);
      const line = flowLines[i][j];
      line.setAttribute('points', path.map(point => point.join(',')).join(' '));
      line.style.visibility = 'visible';
    });
    const ref=referencias[t.id];
    dibujarCerramiento(vallas[i],selected !== null);
    ref.jersey.forEach(dibujarJersey);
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
function resize() {
  const box=canvas.getBoundingClientRect();
  if(!box.width||!box.height) return;
  if(width===undefined) camera.angle=box.width<600 ? -1.17 : -0.24;
  width=box.width;height=box.height;
  const ratio=Math.min(window.devicePixelRatio||1,4);
  canvas.width=Math.round(width*ratio);canvas.height=Math.round(height*ratio);
  ctx.setTransform(ratio,0,0,ratio,0,0); draw();
}
const descriptions=[
  'El itinerario discurre por ambos lados de la obra y enlaza sus dos cabeceras.',
  'El itinerario pasa junto a la obra entre Pintor Aparicio y Portugal. En el extremo de Portugal aparece un ramal transversal.'
];
const segments=document.querySelector('.segments');
plano.tramos.forEach((t,i)=>{
  const link=document.createElement('a');
  link.href='#obra/'+t.id;
  link.innerHTML='<b>'+(i+1)+'</b><span>'+t.nombre+'<small>'+t.red+'</small></span><i aria-hidden="true">→</i>';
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

function openAddress(){
  const hash=window.location.hash;
  // La portada de demostración abre el primer cartel. Un enlace desconocido abre el índice.
  const index=hash ? plano.tramos.findIndex(t=>hash==='#obra/'+t.id) : 0;
  selected=index<0 ? null : index;
  const t=plano.tramos[selected];
  const general=selected===null;
  segments.hidden=!general;
  document.querySelector('#detalle').hidden=general;
  document.querySelector('#nota-cruce').hidden=!t || !referencias[t.id].marcas;
  document.querySelector('#documentacion').open=false;
  if(t){
    const ref=referencias[t.id];
    document.querySelector('#resumen-tramo').textContent=descriptions[selected];
    document.querySelector('#referencias-tramo').textContent=ref.texto;
    const url='recursos/plano-'+t.id+'.webp';
    const img=document.querySelector('#recorte');
    img.src=url;img.alt='Extracto de '+t.red+' entre '+t.nombre+'. '+ref.texto;
    document.querySelector('#abrir-recorte').href=url;
  }
  showView('mapa');
  reset();
}
function pan(dx,dy){
  const x=dx/scale,y=dy/(scale*Math.cos(camera.pitch)),c=Math.cos(camera.angle),s=Math.sin(camera.angle);
  camera.x=clamp(camera.x-x*c-y*s,230,1470);
  camera.y=clamp(camera.y+x*s-y*c,320,1065);
}
function desplazamientoPlano([x,y]){
  const dx=(x-width/2)/scale, dy=(y-height/2)/(scale*Math.cos(camera.pitch));
  const c=Math.cos(camera.angle), s=Math.sin(camera.angle);
  return [dx*c+dy*s,-dx*s+dy*c];
}
function zoom(factor,desde=[width/2,height/2],hasta=desde,giro=0){
  const antes=desplazamientoPlano(desde);
  camera.zoom=clamp(camera.zoom*factor,0.65,24);
  camera.angle+=giro;
  scale=escalaBase()*camera.zoom;
  const despues=desplazamientoPlano(hasta);
  camera.x+=antes[0]-despues[0];
  camera.y+=antes[1]-despues[1];
  draw();
}
function turn(angle,pitch=0){camera.angle+=angle;camera.pitch=clamp(camera.pitch+pitch,0,1.02);draw();}
document.querySelector('#zoomIn').onclick=()=>zoom(1.3);
document.querySelector('#zoomOut').onclick=()=>zoom(1/1.3);
document.querySelector('#rotate').onclick=()=>turn(Math.PI/12);
document.querySelector('#reset').onclick=reset;
canvas.onwheel=e=>{e.preventDefault();zoom(Math.exp(-e.deltaY*.0015),point(e));};
canvas.oncontextmenu=e=>e.preventDefault();
const point=e=>{const r=canvas.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top];};
function pair(){
  const [a,b]=pointers.values(),dx=b[0]-a[0],dy=b[1]-a[1];
  return {angle:Math.atan2(dy,dx),length:Math.max(1,Math.hypot(dx,dy)),x:(a[0]+b[0])/2,y:(a[1]+b[1])/2};
}
canvas.onpointerdown=e=>{
  canvas.setPointerCapture(e.pointerId);
  pointers.set(e.pointerId,point(e));
  if(pointers.size===1){dragged=false;gesture=point(e);}
  if(pointers.size>1) dragged=true;
};
canvas.onpointermove=e=>{
  if(!pointers.has(e.pointerId))return;
  const old=pointers.get(e.pointerId),before=pointers.size===2?pair():null;
  pointers.set(e.pointerId,point(e));
  if(before){
    const after=pair();
    zoom(after.length/before.length,[before.x,before.y],[after.x,after.y],after.angle-before.angle);
    return;
  }else{
    const [x,y]=point(e), dx=x-old[0],dy=y-old[1];
    if(Math.hypot(x-gesture[0],y-gesture[1])>4)dragged=true;
    if(!dragged)return;
    if(e.shiftKey||e.buttons===2){turn(dx*.008,dy*.005);return;}
    pan(dx,dy);
  }
  draw();
};
canvas.onpointerup=e=>{
  pointers.delete(e.pointerId);
  if(!dragged){
    const box=canvas.getBoundingClientRect(),i=pins.findIndex(([x,y])=>Math.hypot(e.clientX-box.left-x,e.clientY-box.top-y)<22);
    if(i>=0) location.hash='obra/'+plano.tramos[i].id;
  }
};
canvas.onpointercancel=e=>{dragged=true;pointers.delete(e.pointerId);};
canvas.onkeydown=e=>{
  const steps={ArrowUp:[0,35],ArrowDown:[0,-35],ArrowLeft:[35,0],ArrowRight:[-35,0]};
  if(steps[e.key]){e.preventDefault();pan(...steps[e.key]);draw();}
  if(e.key==='+'||e.key==='=')zoom(1.2);
  if(e.key==='-')zoom(1/1.2);
  if(e.key==='Home'){e.preventDefault();reset();}
};
function showView(id){
  document.querySelector('#mapa').hidden=id!=='mapa';
  document.querySelector('#avisos').hidden=id!=='avisos';
  document.querySelector('#general').hidden=id!=='mapa'||selected===null;
  document.querySelectorAll('[data-view]').forEach(btn=>{
    if(btn.dataset.view===id)btn.setAttribute('aria-current','page');
    else btn.removeAttribute('aria-current');
  });
  const t=plano.tramos[selected];
  const titulo=id==='avisos'?'Avisos de obra':(t?.nombre || 'Mapa general');
  document.querySelector('h1').textContent=titulo;
  document.title=titulo+' · Paso peatonal';
  document.querySelector('.meta').textContent='Reyes Católicos · Fase 6';
  if(id==='mapa')resize();
}
document.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>showView(b.dataset.view));
document.querySelector('#volver').onclick=()=>{showView('mapa');canvas.focus();};
window.addEventListener('hashchange',()=>{openAddress();document.querySelector('h1').focus({preventScroll:true});document.querySelector('main').scrollTop=0;window.scrollTo(0,0);});
openAddress();
new ResizeObserver(resize).observe(canvas);
