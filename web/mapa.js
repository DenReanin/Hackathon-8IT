const canvas = document.querySelector('#map');
const ctx = canvas.getContext('2d');
const camera = {x:815,y:676,angle:0,pitch:0.66,zoom:1};
const pointers = new Map();
let width, height, scale, selected = null, pins = [], gesture, dragged = false;
const clamp = (v,min,max) => Math.max(min,Math.min(max,v));
let selectedFence = null;
let fenceTargets = [];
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

function drawFence(fence, section, index) {
  const a = project(fence.a), b = project(fence.b);
  const highlighted = selected === section && selectedFence === index;
  const radius = highlighted ? 6 : clamp(scale * 2, 2.8, 4.5);
  fenceTargets.push({a, b, section, index});
  shape([a,b], null, '#353225', radius + 2, false);
  shape([a,b], null, '#ffcd43', radius, false);
  [a, b].forEach(([x,y], i) => {
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, 2 * Math.PI);
    ctx.fillStyle = '#fff6b8'; ctx.fill();
    ctx.strokeStyle = '#353225'; ctx.lineWidth = 1.8; ctx.stroke();
    if (highlighted) {
      const labelY = y - 15;
      shape([[x,y-radius],[x,labelY-1]], null, '#353225', 1.5, false);
      ctx.font = 'bold 15px system-ui'; ctx.textAlign = 'center';
      ctx.lineWidth = 4; ctx.strokeStyle = '#fff'; ctx.fillStyle = '#282719';
      const letter = i === 0 ? 'A' : 'B';
      ctx.strokeText(letter, x, labelY - 3); ctx.fillText(letter, x, labelY - 3);
    }
  });
}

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
  const base=footprint.map(p=>project(p)),roof=footprint.map(p=>project(p,12));
  for(let i=0;i<base.length;i++){
    const j=(i+1)%base.length;
    if(base[j][0]<base[i][0]){
      const shade=base[j][1]<base[i][1]?'#cbd1d1':'#dadfdd';
      shape([base[i],base[j],roof[j],roof[i]],shade,'#bac3c0',0.4);
    }
  }
  shape(roof,'#f8f9f6','#d6dbd7',0.55);
}
function draw() {
  if(!width||!height) return;
  const narrow=width<600;
  scale=(narrow ? Math.min(width/520,height/780) : Math.min(width/1060,height/435))*camera.zoom;
  ctx.clearRect(0,0,width,height);
  ctx.lineJoin='round';ctx.lineCap='round';
  plano.manzanas.forEach(p=>shape(p.map(v=>project(v)),'#ebece6','#d4d8d2'));
  ctx.save();
  ctx.shadowColor='rgba(52,66,62,.14)';ctx.shadowBlur=6*scale;
  ctx.shadowOffsetX=2*scale;ctx.shadowOffsetY=3*scale;
  for(const footprint of plano.edificios)shape(footprint.map(p=>project(p)),'#c8ceca');
  ctx.restore();
  const depth=p=>p.reduce((sum,v)=>sum+project(v)[1],0)/p.length;
  [...plano.edificios].sort((a,b)=>depth(a)-depth(b)).forEach(building);
  pins=[]; fenceTargets=[];
  const used=[];
  plano.tramos.forEach((t,i)=>{
    const area=t.zona.map(p=>project(p));
    shape(area,'#fae6c4','#af7137',0.95);
    ctx.save();ctx.clip();
    const x=area.map(p=>p[0]),y=area.map(p=>p[1]),top=Math.min(...y),bottom=Math.max(...y);
    for(let a=Math.min(...x)-bottom+top;a<Math.max(...x)+5;a+=8){
      shape([[a,bottom],[a+bottom-top,top]],null,'#c58650',1.1,false);
    }
    ctx.restore();
    const active = selected === null || selected === i;
    const band = clamp(6.5 * scale, narrow ? 5.5 : 7.5, 21);
    const paths = t.lineas.map(line => line.map(p => project(p)));
    // Paint all outlines first so junctions read as one pedestrian corridor.
    paths.forEach(path => shape(path, null, '#fff', band + 3.5, false));
    paths.forEach(path => shape(path, null, active ? '#173996' : '#697684', band + 1.8, false));
    paths.forEach((path, j) => {
      shape(path, null, active ? '#4676ee' : '#8591a0', band, false);
      const line = flowLines[i][j];
      line.setAttribute('points', path.map(point => point.join(',')).join(' '));
      line.style.visibility = active ? 'visible' : 'hidden';
    });
    t.vallas.forEach((fence, j) => drawFence(fence, i, j));
    const [px,py]=project(t.centro), cy=py-23;
    shape([[px,py],[px,cy]],null,'#174bea',2,false);
    ctx.beginPath();ctx.arc(px,cy,12,0,Math.PI*2);ctx.fillStyle='#174bea';ctx.fill();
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
    if (selectedFence !== null && fenceTargets.some(({a,b}) =>
      [a,b].some(([ex,ey]) => Math.abs(px-ex)<60 && Math.abs(py-ey)<32))) return;
    ctx.font=(i===0?'600 ':'')+(i===0?17:14)+'px system-ui';
    const half=ctx.measureText(name).width/2+3;
    if(used.some(([cx,cy,h])=>Math.abs(cx-px)<half+h && Math.abs(cy-py)<17)) return;
    if(pins.some(([cx,cy])=>Math.abs(cx-px)<half+10 && Math.abs(cy-py)<18)) return;
    used.push([px,py,half]);ctx.textAlign='center';ctx.strokeStyle='#f5f7f8';ctx.lineWidth=4;
    ctx.strokeText(name,px,py);ctx.fillStyle=i===0?'#263638':'#52606a';ctx.fillText(name,px,py);
  });
}
function resize() {
  const box=canvas.getBoundingClientRect();
  if(!box.width||!box.height) return;
  if(width===undefined) camera.angle=box.width<600 ? -1.17 : -0.24;
  width=box.width;height=box.height;
  const ratio=Math.min(window.devicePixelRatio||1,2);
  canvas.width=Math.round(width*ratio);canvas.height=Math.round(height*ratio);
  ctx.setTransform(ratio,0,0,ratio,0,0); draw();
}
function reset(){
  Object.assign(camera,{x:815,y:676,angle:width<600?-1.17:-0.24,pitch:0.66,zoom:1});
  selected=null;selectedFence=null;details();draw();
}
const descriptions=[
  'El plano muestra trazos peatonales en ambos lados de la zona de saneamiento, entre Óscar Esplá y Churruca.',
  'El plano muestra un tramo peatonal junto a la zona de abastecimiento, entre Pintor Aparicio y Portugal.'
];
const segments=document.querySelector('.segments');
plano.tramos.forEach((t,i)=>{
  const btn=document.createElement('button');
  btn.innerHTML='<b>'+(i+1)+'</b><span>'+t.nombre+'<small>'+t.red+'</small></span>';
  btn.setAttribute('aria-pressed','false');btn.onclick=()=>focusSegment(i);segments.append(btn);
});
function details(){
  [...segments.children].forEach((b,i)=>b.setAttribute('aria-pressed',String(selected===i)));
  const panel=document.querySelector('#detalle');panel.hidden=selected===null;
  document.querySelector('#resumen-tramo').textContent = selected === null ? '' : descriptions[selected];
  const list = document.querySelector('#vallas');
  list.replaceChildren();
  if (selected !== null) {
    plano.tramos[selected].vallas.forEach((fence, i) => {
      const button = document.createElement('button');
      button.textContent = 'Valla ' + fence.lugar;
      button.onclick = () => focusFence(selected, i);
      list.append(button);
    });
  }
  updateFenceDetails();
}
function updateFenceDetails() {
  Array.from(document.querySelector('#vallas').children).forEach((button, i) =>
    button.setAttribute('aria-pressed', String(i === selectedFence)));
  const fence = selectedFence === null ? null : plano.tramos[selected].vallas[selectedFence];
  const text = document.querySelector('#extremos');
  text.textContent = fence ? 'Valla simulada ' + fence.lugar +
    '. Las balizas A y B marcan sus dos extremos. El segmento amarillo indica su posición y orientación.' : '';
}
function focusSegment(i){
  selected=i;selectedFence=null;
  [camera.x,camera.y]=plano.tramos[i].centro;
  camera.zoom=width<600?2:2.35;details();draw();
}
function focusFence(section, index) {
  if (selected !== section) focusSegment(section);
  selectedFence = index;
  const {a,b} = plano.tramos[section].vallas[index];
  camera.x = (a[0] + b[0]) / 2; camera.y = (a[1] + b[1]) / 2;
  camera.zoom = width < 600 ? 4.4 : 3.5;
  updateFenceDetails();draw();
}
function nearestFence(x,y) {
  let best = null, nearest = 13;
  for (const fence of fenceTargets) {
    const {a,b} = fence, dx = b[0]-a[0], dy = b[1]-a[1];
    const fraction = clamp(((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy),0,1);
    const distance = Math.hypot(x-a[0]-fraction*dx, y-a[1]-fraction*dy);
    if (distance < nearest) { best = fence; nearest = distance; }
  }
  return best;
}
function pan(dx,dy){
  const x=dx/scale,y=dy/(scale*Math.cos(camera.pitch)),c=Math.cos(camera.angle),s=Math.sin(camera.angle);
  camera.x=clamp(camera.x-x*c-y*s,230,1470);
  camera.y=clamp(camera.y+x*s-y*c,320,1065);
}
function zoom(factor){camera.zoom=clamp(camera.zoom*factor,0.65,5);draw();}
function turn(angle,pitch=0){camera.angle+=angle;camera.pitch=clamp(camera.pitch+pitch,0,1.02);draw();}
document.querySelector('#zoomIn').onclick=()=>zoom(1.3);
document.querySelector('#zoomOut').onclick=()=>zoom(1/1.3);
document.querySelector('#rotate').onclick=()=>turn(Math.PI/12);
document.querySelector('#reset').onclick=reset;
canvas.onwheel=e=>{e.preventDefault();zoom(Math.exp(-e.deltaY*.0015));};
canvas.oncontextmenu=e=>e.preventDefault();
const point=e=>[e.clientX,e.clientY];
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
    const after=pair();camera.angle+=after.angle-before.angle;
    camera.zoom=clamp(camera.zoom*after.length/before.length,0.65,5);pan(after.x-before.x,after.y-before.y);
  }else{
    const dx=e.clientX-old[0],dy=e.clientY-old[1];
    if(Math.hypot(e.clientX-gesture[0],e.clientY-gesture[1])>4)dragged=true;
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
    const fence=nearestFence(e.clientX-box.left,e.clientY-box.top);
    if(fence) focusFence(fence.section,fence.index);
    else if(i>=0) focusSegment(i);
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
  document.querySelector('.legend').style.visibility=id==='mapa'?'visible':'hidden';
  document.querySelectorAll('[data-view]').forEach(btn=>{
    if(btn.dataset.view===id)btn.setAttribute('aria-current','page');
    else btn.removeAttribute('aria-current');
  });
  if(id==='mapa')resize();
}
document.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>showView(b.dataset.view));
document.querySelector('#volver').onclick=()=>{showView('mapa');reset();canvas.focus();};
resize(); new ResizeObserver(resize).observe(canvas);
