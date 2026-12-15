/* ============================================================
   MODELOS 3D · medidas: dims() de cada caixa, capa de exemplo, recorte de imagem
   ============================================================ */
// Medidas de cada caixa. fw/bw/sp = frente, contra-capa e lombada da ARTE; d = espessura da caixa;
// W/H = tamanho da caixa; ah = altura da capa no 3D; hh = altura da arte. Os números vêm de SIZES (05-config.js).
const CM={mm:{front:130,back:130,spine:13},parts:null,name:'',tid:-1,bk:[.15,.15,.17]};
function dims(){const k=st.type,B=SIZES.box;
  if(k==='custom'){const c=CM.mm,s=SIZES.dvd;return{fw:c.front,bw:c.back,sp:c.spine,d:s.depth,W:B.W,H:B.H,ah:B.wrapH,hh:s.height,cd:0,glb:0,custom:1}}
  if(k==='cd'){const s=SIZES.cd;return{fw:s.front,bw:s.back,sp:s.spine,d:s.depth,W:142,H:125,ah:122,hh:s.height,cd:1,glb:0}}
  const s=k==='slim'?SIZES.slim:SIZES.dvd;
  return{fw:s.front,bw:s.back,sp:s.spine,d:s.depth,W:B.W,H:B.H,ah:B.wrapH,hh:s.height,cd:0,glb:k==='glb'?1:0}}
function shY(){return st.mode==='disc'?91:dims().H/2+1}
function ph(){const k=st.type;if(ph.k!==k){ph.c=ph0();ph.k=k}return ph.c}
function coverRect(im,rw,rh,z,ox,oy){const iw=im.width,ih=im.height,k=Math.max(rw/iw,rh/ih)*z,w=rw/k,h=rh/k;return[(iw-w)/2*(1+ox),(ih-h)/2*(1+oy),w,h]}
// onde começam a lombada (ss) e a frente, em % da imagem completa (calculado das medidas de SIZES)
function defaults(){const m=dims(),t=m.bw+m.fw+m.sp;st.ss=m.bw/t*100;st.sw=m.sp/t*100}
function ph0(){const W=1360,H=930,c=cv(W,H),x=c.getContext('2d'),m=dims(),t=m.bw+m.fw+m.sp,b=m.bw/t*W,s=m.sp/t*W;
 const g=x.createLinearGradient(0,0,W,H);g.addColorStop(0,'#1aa6e8');g.addColorStop(.6,'#7fe0ff');g.addColorStop(1,'#8fe05a');x.fillStyle=g;x.fillRect(0,0,W,H);
 x.fillStyle='rgba(255,255,255,.35)';for(let i=0;i<14;i++){x.beginPath();x.arc((i*263)%W,(i*181)%H,40+(i*29)%90,0,7);x.fill()}
 x.fillStyle='rgba(8,50,90,.6)';x.fillRect(b,0,s,H);x.fillStyle='#fff';x.textAlign='center';x.font='bold 64px Trebuchet MS';
 x.fillText('CONTRA-CAPA',b/2,H/2);x.fillText('SUA CAPA AQUI',b+s+(W-b-s)/2,H/2);
 x.save();x.translate(b+s/2,H/2);x.rotate(Math.PI/2);x.font='bold '+Math.min(54,s*.7|0)+'px Trebuchet MS';x.fillText('LOMBADA',0,s*.25);x.restore();return c}

