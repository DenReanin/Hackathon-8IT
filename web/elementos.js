// Pictogramas propios en una cuadrícula de 24 unidades, con el mismo peso de trazo.
const glifos = {
  obras: new Path2D('M3 20 12 4 21 20 Z M14.5 10.5 11 14 M10 13 12 15 10.5 17 8.5 15 Z'),
  direccion: new Path2D('M12 18 V6 M7.5 10.5 12 6 16.5 10.5'),
  giro: new Path2D('M8 17 V13 Q8 10 11 10 H16 M13 7 16 10 13 13 M5.5 18.5 18.5 5.5'),
  disco: new Path2D('M6.5 13.5 14 6 M8 16 16 8 M10 18 17.5 10.5')
};

function dibujarSenal(tipo, x, y, size) {
  ctx.save();
  ctx.translate(x,y);
  ctx.scale(size/24,size/24);
  if(tipo==='direccion' || tipo==='giro') ctx.rotate(camera.angle + (tipo==='direccion'?0.2:0));
  ctx.translate(-12,-12);
  ctx.lineWidth=1.8;
  ctx.strokeStyle=tipo==='direccion'?'#476772':'#735748';
  ctx.fillStyle=tipo==='direccion'?'#eff5f4':'#fff9ef';
  if(tipo==='obras'){
    ctx.fillStyle='#fff3dd';
    ctx.fill(glifos.obras);
    ctx.stroke(glifos.obras);
  } else {
    ctx.beginPath();ctx.arc(12,12,9,0,Math.PI*2);ctx.fill();ctx.stroke();
    if(tipo==='limite'){
      ctx.fillStyle='#593f33';ctx.font='bold 9.5px system-ui';ctx.textAlign='center';
      ctx.fillText('20',12,15.5);
    } else {
      ctx.stroke(glifos[tipo]);
    }
  }
  ctx.restore();
}

function crearModuloValla(a, b) {
  const {semianchoPie, barrotes} = perfilValla;
  const dx = b[0] - a[0], dy = b[1] - a[1];
  const longitud = Math.hypot(dx, dy);
  const punto = t => [a[0] + t*dx, a[1] + t*dy];
  const apoyoX = -dy*semianchoPie/longitud, apoyoY = dx*semianchoPie/longitud;
  return {
    inicio: punto(0.045),
    fin: punto(0.955),
    barras: Array.from({length:barrotes}, (_,i) => punto(0.045 + 0.91*(i+1)/(barrotes+1))),
    pies: [punto(0.15), punto(0.85)].map(([x,y]) => [
      [x-apoyoX, y-apoyoY],
      [x+apoyoX, y+apoyoY]
    ])
  };
}

// Geometría simulada fija en coordenadas del plano. Dos módulos vecinos
// comparten la misma coordenada de unión, también después de girar y ampliar.
function crearVallas(zona, lados) {
  const modulos = [], uniones = new Map();
  for (const lado of lados) {
    const a = zona[lado], b = zona[(lado + 1) % zona.length];
    const dx = b[0] - a[0], dy = b[1] - a[1];
    const cantidad = Math.ceil(Math.hypot(dx, dy) / perfilValla.longitud);
    let inicio = a;
    for (let j = 1; j <= cantidad; j++) {
      const fin = j === cantidad ? b : [a[0] + dx*j/cantidad, a[1] + dy*j/cantidad];
      modulos.push(crearModuloValla(inicio, fin));
      uniones.set(inicio.join(','), inicio);
      uniones.set(fin.join(','), fin);
      inicio = fin;
    }
  }
  return {modulos, uniones:[...uniones.values()], esquinas:zona.filter(p => uniones.has(p.join(',')))};
}

const vallas = plano.tramos.map(t => crearVallas(t.zona, referencias[t.id].ladosModulares));

function dibujarCerramiento(valla, detalle) {
  const {altura, zocalo, semianchoPie} = perfilValla;
  const bastidor = detalle && scale >= 0.75;
  const piezas = bastidor && scale >= 2;
  const grosor = bastidor ? clamp(scale*0.18, 0.8, 3) : 1.5;
  const margen = piezas ? 3 + semianchoPie*scale : 3;
  const marcos = new Path2D(), zocalos = new Path2D();
  const barras = new Path2D(), pies = new Path2D();

  for (const modulo of valla.modulos) {
    const {inicio, fin} = modulo;
    const cima = [project(inicio,altura), project(fin,altura)];
    const base = bastidor ? [project(inicio), project(fin)] : [];
    const contorno = bastidor ? [...base, cima[1], cima[0]] : cima;
    if (!enPantalla(contorno, margen)) continue;

    trazar(marcos, contorno, bastidor);
    if (bastidor) trazar(zocalos, [...base, project(fin,zocalo), project(inicio,zocalo)]);
    if (!piezas) continue;
    for (const barra of modulo.barras) {
      trazar(barras, [project(barra,zocalo), project(barra,altura)], false);
    }
    for (const pie of modulo.pies) trazar(pies, pie.map(p => project(p)), false);
  }

  if (bastidor) {
    ctx.fillStyle = '#d4a536';
    ctx.fill(zocalos);
  }
  ctx.strokeStyle = '#735318';
  ctx.lineWidth = grosor;
  ctx.stroke(marcos);
  if (piezas) {
    ctx.lineWidth = grosor*0.7;
    ctx.stroke(barras);
    ctx.lineWidth = grosor;
    ctx.strokeStyle = '#64543c';
    ctx.stroke(pies);
  }

  const radio = clamp(0.42*scale, detalle ? 1.7 : 1.3, 4.8);
  const puntos = new Path2D();
  for (const p of detalle ? valla.uniones : valla.esquinas) {
    const [x,y] = project(p,altura);
    if (x < -radio || x > width+radio || y < -radio || y > height+radio) continue;
    puntos.moveTo(x+radio,y);
    puntos.arc(x,y,radio,0,Math.PI*2);
  }
  ctx.fillStyle = '#164c76';
  ctx.fill(puntos);
  ctx.lineWidth = 0.65;
  ctx.strokeStyle = '#fff';
  ctx.stroke(puntos);
}

// Cada pieza roja y cada flecha tienen su propia huella extraída del PDF.
function dibujarBarrera(huella) {
  const base = huella.map(p => project(p));
  if (!enPantalla(base, 1 + 0.6*scale)) return;
  const cima = huella.map(p => project(p,0.6));
  for (let i=0;i<base.length;i++) {
    const j = (i+1)%base.length;
    shape([base[i],base[j],cima[j],cima[i]],'#994e43');
  }
  shape(cima,'#bc6254','#853c30',0.7);
}

function dibujarReferencias(ref, etiquetas) {
  for (const flecha of ref.panel) shape(flecha.map(p=>project(p)), '#ab4e43');
  for (const [tipo,x,y] of ref.senales) {
    const [px,py]=project([x,y]), tam=clamp(scale*6.5,13,33);
    dibujarSenal(tipo,px,py,tam);
    etiquetas.push([px,py,tam/2]);
  }
  for (const [x,y] of ref.marcas || []) {
    // Rayado gris del plano original, con interrogante para distinguir su estado documental.
    for(let j=-2;j<=2;j++){
      const p=[x+j*2.5,y];
      shape([project([p[0],y-5]),project([p[0],y+5])],null,'#636d73',clamp(scale*1.6,1.2,4),false);
    }
    const [px,py]=project([x+10,y]);
    ctx.fillStyle='#44535a';ctx.beginPath();ctx.arc(px,py,7,0,2*Math.PI);ctx.fill();
    ctx.fillStyle='white';ctx.font='bold 11px system-ui';ctx.textAlign='center';ctx.fillText('?',px,py+4);
    etiquetas.push([px,py,16]);
  }
  for(const [nombre,x,y] of ref.puntos){
    const [ancla,py]=project([x,y]);
    ctx.font='600 12px system-ui';ctx.textAlign='center';
    const half=ctx.measureText(nombre).width/2+4;
    if(ancla<0||ancla>width||py<16||py>height-10)continue;
    const px=clamp(ancla,half+5,width-half-5);
    if(etiquetas.some(([cx,cy,h])=>Math.abs(cx-px)<half+h&&Math.abs(py-cy)<16))continue;
    ctx.strokeStyle='#fff';ctx.lineWidth=3.5;ctx.strokeText(nombre,px,py);
    ctx.fillStyle='#3f5963';ctx.fillText(nombre,px,py);
    etiquetas.push([px,py,half]);
  }
}
