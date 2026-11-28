// Capas del detalle en coordenadas del plano. La cámara se comparte con el mapa general.
const simbolos = new Image();
simbolos.src = 'recursos/senales.png';

function dibujarCerramiento(zona, detalle) {
  const centro = zona.reduce(([x,y],p) => [x+p[0]/zona.length,y+p[1]/zona.length], [0,0]);
  // Montaje ilustrativo dentro del límite de obra. Los postes son los extremos de cada módulo.
  const borde = zona.map(([x,y]) => [x + (centro[0]-x)*0.012, y + (centro[1]-y)*0.15]);
  const lados = borde.map((a,i) => [a,borde[(i+1)%borde.length]]);
  lados.sort(([a,b],[c,d]) => project(a)[1]+project(b)[1]-project(c)[1]-project(d)[1]);
  for (const [a,b] of lados) {
    const trazo = (p,q,z,color,grosor) => shape([project(p,z),project(q,z)],null,color,grosor,false);
    const pasos = Math.max(1,Math.ceil(Math.hypot(a[0]-b[0],a[1]-b[1])/13));
    const punto = t => [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
    const altura = detalle ? 4.8 : 1.8;
    trazo(a,b,altura,'#805a24',detalle?2.4:1.2);
    trazo(a,b,altura,'#efb540',detalle?1.45:0.7);
    if (!detalle) continue;
    trazo(a,b,0.9,'#99733a',1.1);
    for (let j=0;j<=pasos;j++) {
      const pie=punto(j/pasos);
      shape([project(pie),project(pie,altura+0.35)],null,'#73572e',1.45,false);
      if (j < pasos) {
        for (const offset of [0.25,0.5,0.75]) {
          const barrote=punto((j+offset)/pasos);
          shape([project(barrote,1),project(barrote,altura)],null,'#ba924e',0.9,false);
        }
      }
    }
    const [x,y]=project(a,altura);
    ctx.beginPath();ctx.arc(x,y,1.8,0,Math.PI*2);ctx.fillStyle='#fff2aa';ctx.fill();ctx.strokeStyle='#73572e';ctx.lineWidth=1;ctx.stroke();
  }
}

function dibujarReferencias(ref, etiquetas) {
  for (const linea of ref.jersey) {
    const pts=linea.map(p=>project(p));
    shape(pts,null,'#faf7ed',3.8,false);
    ctx.save();ctx.setLineDash([5,4]);shape(pts,null,'#ab4140',3.2,false);ctx.restore();
  }
  const [a,b]=ref.panel.map(p=>project(p));
  ctx.save();ctx.translate((a[0]+b[0])/2,(a[1]+b[1])/2);
  ctx.rotate(Math.atan2(b[1]-a[1],b[0]-a[0]));
  const largo=Math.hypot(b[0]-a[0],b[1]-a[1]);
  ctx.fillStyle='#fff';ctx.fillRect(-largo/2,-3,largo,6);ctx.strokeStyle='#9e4d42';ctx.lineWidth=0.8;ctx.strokeRect(-largo/2,-3,largo,6);
  for(let x=-largo/2+1;x<largo/2-4;x+=6)shape([[x,-2],[x+3,0],[x,2]],null,'#b5392f',1.6,false);
  ctx.restore();
  if (simbolos.naturalWidth) {
    // El pictograma y el número se leen de frente. Las flechas conservan el giro del plano.
    const limites=[1,3,5,9,14], obras=[0,2,6,8,15];
    for (const [icono,x,y] of ref.senales) {
      const [px,py]=project([x,y]);
      const tam=clamp(scale*14,22,33);
      const indice=limites.includes(icono)?5:obras.includes(icono)?15:icono;
      ctx.save();ctx.translate(px,py);
      if(icono===11 || icono===4)ctx.rotate(camera.angle);
      ctx.drawImage(simbolos,indice*64,0,64,64,-tam/2,-tam/2,tam,tam);
      ctx.restore();etiquetas.push([px,py,tam/2]);
    }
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
