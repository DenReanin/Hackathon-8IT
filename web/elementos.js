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

// Geometría simulada fija en coordenadas del plano. Dos módulos vecinos
// comparten la misma coordenada de unión, también después de girar y ampliar.
function crearVallas(zona, lados) {
  const modulos = [], uniones = new Map();
  for (const lado of lados) {
    const a = zona[lado], b = zona[(lado + 1) % zona.length];
    const dx = b[0] - a[0], dy = b[1] - a[1];
    const cantidad = Math.ceil(Math.hypot(dx, dy) / 19);
    let inicio = a;
    for (let j = 1; j <= cantidad; j++) {
      const fin = j === cantidad ? b : [a[0] + dx*j/cantidad, a[1] + dy*j/cantidad];
      modulos.push([inicio, fin]);
      uniones.set(inicio.join(','), inicio);
      uniones.set(fin.join(','), fin);
      inicio = fin;
    }
  }
  return {modulos, uniones:[...uniones.values()], esquinas:zona.filter(p => uniones.has(p.join(',')))};
}

const vallas = plano.tramos.map(t => crearVallas(t.zona, referencias[t.id].ladosModulares));

function dibujarCerramiento(valla, detalle) {
  const alto = 1.35;
  for (const [a,b] of valla.modulos) {
    const cimaA = project(a,alto), cimaB = project(b,alto);
    if (detalle && scale > 3) {
      // Zócalo y montantes del módulo conceptual, con el mismo par de extremos.
      shape([project(a),project(b),project(b,0.46),project(a,0.46)],'#bd943c');
      for (let j=0;j<4;j++) {
        const t=j/4, p=[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
        shape([project(p),project(p,alto)],null,'#ac842e',clamp(scale*0.10,0.6,2.6),false);
      }
      shape([project(b),cimaB],null,'#ac842e',clamp(scale*0.10,0.6,2.6),false);
    }
    shape([cimaA,cimaB],null,'#a47921',clamp(0.34*scale,1,4),false);
  }
  ctx.fillStyle = '#195675';
  for (const p of detalle ? valla.uniones : valla.esquinas) {
    const [x,y] = project(p,alto);
    ctx.beginPath();ctx.arc(x,y,clamp(0.43*scale,detalle?1.45:1,5),0,Math.PI*2);ctx.fill();
  }
}

// Cada pieza roja y cada flecha tienen su propia huella extraída del PDF.
function dibujarJersey(huella) {
  const base = huella.map(p => project(p));
  const cima = huella.map(p => project(p,0.6));
  for (let i=0;i<base.length;i++) {
    const j = (i+1)%base.length;
    shape([base[i],base[j],cima[j],cima[i]],'#994e43');
  }
  shape(cima,'#c86b58','#9c5145',0.45);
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
