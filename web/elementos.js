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

// Los módulos usan dos extremos en coordenadas locales. Un punto en la unión
// representa los extremos contiguos; el número y posición de balizas son ilustrativos.
function dibujarCerramiento(zona, ladosModulares, detalle) {
  const centro=zona.reduce(([x,y],[px,py])=>[x+px/zona.length,y+py/zona.length],[0,0]);
  // Desplazamiento gráfico hacia el interior: mantener el recorrido visible junto al borde.
  const borde=zona.map(([x,y])=>[x+(centro[0]-x)*0.02,y+(centro[1]-y)*0.29]);
  const grosor=detalle ? clamp(3.5*scale,3,8) : clamp(2.2*scale,1.4,4);
  const nodos=new Map();
  for(const lado of ladosModulares){
    const a=borde[lado], b=borde[(lado+1)%borde.length];
    const paneles=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/19));
    const pa=project(a), pb=project(b);
    const dx=(pb[0]-pa[0])/paneles,dy=(pb[1]-pa[1])/paneles;
    const longitud=Math.hypot(dx,dy);
    ctx.save();ctx.translate(...pa);ctx.rotate(Math.atan2(dy,dx));
    ctx.fillStyle='#dfad36';ctx.strokeStyle='#946f22';ctx.lineWidth=0.8;
    for(let j=0;j<paneles;j++){
      const margen=Math.min(longitud*0.1,1.1);
      ctx.beginPath();
      ctx.roundRect(j*longitud+margen,-grosor/2,longitud-2*margen,grosor,0.7);
      ctx.fill();ctx.stroke();
    }
    ctx.restore();
    for(let j=0;j<=paneles;j++){
      if(!detalle && j!==0 && j!==paneles) continue;
      const p=[pa[0]+j*dx,pa[1]+j*dy];
      nodos.set(p.map(v=>v.toFixed(2)).join(','),p);
    }
  }
  const radio=detalle ? clamp(grosor*0.55,1.7,3.6) : 1.6;
  ctx.fillStyle='#215f83';
  for(const [x,y] of nodos.values()){
    ctx.beginPath();ctx.arc(x,y,radio,0,Math.PI*2);ctx.fill();
  }
}

function dibujarJersey(linea) {
  const pts=linea.map(p=>project(p));
  shape(pts,null,'#996959',3.8,false);
  ctx.save();ctx.setLineDash([6,5]);shape(pts,null,'#f8ece2',2.4,false);ctx.restore();
}

function dibujarReferencias(ref, etiquetas) {
  const [a,b]=ref.panel.map(p=>project(p));
  ctx.save();ctx.translate((a[0]+b[0])/2,(a[1]+b[1])/2);
  ctx.rotate(Math.atan2(b[1]-a[1],b[0]-a[0]));
  const largo=Math.hypot(b[0]-a[0],b[1]-a[1]);
  ctx.fillStyle='#fff';ctx.fillRect(-largo/2,-3,largo,6);ctx.strokeStyle='#9e4d42';ctx.lineWidth=0.8;ctx.strokeRect(-largo/2,-3,largo,6);
  for(let x=-largo/2+1;x<largo/2-4;x+=6)shape([[x,-2],[x+3,0],[x,2]],null,'#b5392f',1.6,false);
  ctx.restore();
  for (const [tipo,x,y] of ref.senales) {
    const [px,py]=project([x,y]), tam=clamp(scale*14,20,30);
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
