/* ============================================================
   EXPORTAR GIF GIRANDO: janela com prévias de velocidade, opção padrão/personalizada e geração
   (o desenho dos quadros e a compressão do GIF acontecem no motor Rust)
   ============================================================ */
const gifd=$('#gifd'),GBG={transparent:null,white:0xffffff,black:0x000000,gray:0x2b2f36};
let gifBusy=false,gifCancel=false,gifRaf=0,gifLast=0;

// ---- opções atuais -> {frames, delay (ms), size, bg, dir, period (s)} ----
const gifMode=()=>gifd.querySelector('[name=gmode]:checked').value;
function gifParams(){
  const bg=$('#gbg').value;
  if(gifMode()==='std'){
    const sp=gifd.querySelector('[name=gspd]:checked').value,p=GIF_PRESETS[sp];
    return{frames:p.frames,delay:p.delay,size:GIF_STD.size,bg,dir:1,period:p.frames*p.delay/1000}}
  const per=+$('#gper').value,fps=+$('#gfps').value;
  const frames=Math.min(GIF_MAX_FRAMES,Math.max(8,Math.round(per*fps)));
  const delay=Math.max(20,Math.round(per*1000/frames/10)*10);       // o GIF conta em centésimos de segundo
  return{frames,delay,size:+$('#gsize').value,bg,dir:+$('#gdir').value,period:frames*delay/1000}}
const fmtS=n=>n.toFixed(1).replace('.',',');
function gifLabels(){
  Object.entries(GIF_PRESETS).forEach(([k,p])=>{const c=gifd.querySelector('[data-gp='+k+'] small');c.textContent=fmtS(p.frames*p.delay/1000)+' s por volta · '+p.frames+' quadros'});
  $('#gperv').textContent=fmtS(+$('#gper').value)+' s';$('#gfpsv').textContent=$('#gfps').value+' quadros/s';
  const g=gifParams();$('#gcvt').textContent=fmtS(g.period)+' s por volta · '+g.frames+' quadros';
  $('#ginfo').textContent=g.frames+' quadros · '+fmtS(g.period)+' s por volta · até '+g.size+' px'+(g.bg==='transparent'&&st.shadow?' · com fundo transparente a sombra suave quase some':'');
  gifd.querySelectorAll('.gcard[data-gp]').forEach(c=>c.classList.toggle('sel',c.querySelector('input').checked));
  $('#gstd').hidden=gifMode()!=='std';$('#gcus').hidden=gifMode()!=='custom'}

// ---- lembra as escolhas neste navegador ----
const GIF_FIELDS=['gper','gfps','gsize','gdir','gbg'];
function gifSave(){try{localStorage.setItem('dvd.gif',JSON.stringify({mode:gifMode(),spd:gifd.querySelector('[name=gspd]:checked').value,v:GIF_FIELDS.map(i=>$('#'+i).value)}))}catch(_){}}
function gifRestore(){let s=null;try{s=JSON.parse(localStorage.getItem('dvd.gif')||'null')}catch(_){}
  if(!s)return;const r=(n,v)=>{const e=gifd.querySelector('[name='+n+'][value='+v+']');if(e)e.checked=true};r('gmode',s.mode);r('gspd',s.spd);
  (s.v||[]).forEach((v,i)=>{const e=$('#'+GIF_FIELDS[i]);if(e)e.value=v})}

// ---- um quadro do modelo no ângulo ay, no motor (software); devolve nada, o resultado fica no Rust ----
function gifRender(S,ss,ay,zoom){   // devolve o ponteiro dos pixels RGBA
  RS.scene_group(2,0,-shY()*zoom,0,1,st.shadow?1:0);
  if(st.type==='custom'&&gl&&CM.parts)return custRender(S,tx,ay,zoom,tl.v);
  const p=f32p(rparams(camMode==='p',tx,ay,zoom,tl.v)),o=RS.render(S,S,ss,p);RS.dealloc(p,48);return o}
const gifZoom=()=>Math.min(st.zoom,st.mode==='both'?.9:1.2);

// ---- prévias ao vivo: giram na velocidade de cada opção ----
function gifPreviewTick(t){
  if(!gifd.open){gifRaf=0;return}
  gifRaf=requestAnimationFrame(gifPreviewTick);
  if(gifBusy||t-gifLast<100)return;gifLast=t;
  const list=gifMode()==='std'
    ?[...gifd.querySelectorAll('.gcard[data-gp]')].map(c=>({c:c.querySelector('canvas'),per:GIF_PRESETS[c.dataset.gp].frames*GIF_PRESETS[c.dataset.gp].delay/1000,dir:1}))
    :[(g=>({c:$('#gcv'),per:g.period,dir:g.dir}))(gifParams())];
  list.forEach(({c,per,dir})=>{const S=c.width,o=gifRender(S,1,ty+dir*2*Math.PI*((t/1000/per)%1),gifZoom());
    c.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(RS.memory.buffer,o,S*S*4),S,S),0,0)})}

function openGif(){gifRestore();gifLabels();gifd.showModal();if(!gifRaf)gifRaf=requestAnimationFrame(gifPreviewTick)}
function closeGif(){if(gifBusy)gifCancel=true;gifd.close()}
$('#gifb').onclick=openGif;$('#gx').onclick=closeGif;gifd.addEventListener('click',e=>{if(e.target===gifd)closeGif()});
gifd.addEventListener('input',()=>{gifLabels();gifSave()});gifd.addEventListener('change',()=>{gifLabels();gifSave()});
$('#gcancel').onclick=()=>{gifCancel=true};

// ---- gerar ----
const tick=()=>new Promise(r=>setTimeout(r,0));
async function makeGif(){
  if(gifBusy)return;
  const g=gifParams(),S=g.size,z0=st.zoom,q0=st.q,ss=S<=480?2:1;
  gifBusy=true;gifCancel=false;$('#gmake').disabled=true;$('#gprog').hidden=false;
  const prog=(i,n,t)=>{$('#gbar').value=Math.round(i/n*100);$('#gtxt').textContent=t};
  st.zoom=gifZoom();if(q0!=='h'){st.q='h';buildCase();buildDisc();layout()}
  try{
    // 1) caixa de recorte que serve para qualquer ângulo (amostra 24 ângulos em resolução menor)
    const H=Math.round(S/2);let x0=H,y0=H,x1=0,y1=0;
    for(let k=0;k<24;k++){
      if(gifCancel)throw'cancel';
      gifRender(H,1,ty+g.dir*2*Math.PI*k/24,st.zoom);
      const b=new Uint32Array(RS.memory.buffer,RS.alpha_bbox(H,H,6),4);x0=Math.min(x0,b[0]);y0=Math.min(y0,b[1]);x1=Math.max(x1,b[2]);y1=Math.max(y1,b[3]);
      prog(k,24,'Medindo o modelo…');if(k%4===3)await tick()}
    if(x1<x0)throw'vazio';
    const f=S/H,pad=Math.round(S*.04)+2;
    x0=Math.max(0,Math.floor(x0*f)-pad);y0=Math.max(0,Math.floor(y0*f)-pad);x1=Math.min(S-1,Math.ceil((x1+1)*f)+pad);y1=Math.min(S-1,Math.ceil((y1+1)*f)+pad);
    const cw=x1-x0+1,ch=y1-y0+1,bg=GBG[g.bg];
    // 2) quadros: o Rust desenha, recorta, escolhe as cores e comprime
    RS.gif_begin(cw,ch,Math.round(g.delay/10),bg===null?1:0,1);
    for(let i=0;i<g.frames;i++){
      if(gifCancel)throw'cancel';
      gifRender(S,ss,ty+g.dir*2*Math.PI*i/g.frames,st.zoom);RS.gif_frame(S,x0,y0,bg===null?0:bg);
      prog(i+1,g.frames,'Quadro '+(i+1)+' de '+g.frames);await tick()}
    const len=RS.gif_finish(),p=RS.res_ptr(),blob=new Blob([new Uint8Array(RS.memory.buffer.slice(p,p+len))],{type:'image/gif'});
    const nome='capa-3d-girando-'+(st.mode==='disc'?'disco':st.type==='std'?'padrao':st.type==='cd'?'cd':st.type==='glb'?'modelo3d':'slim')+'.gif';
    addRes(blob,nome);
    msg('GIF pronto! '+cw+' × '+ch+' px, '+g.frames+' quadros, '+(len/1048576).toFixed(1).replace('.',',')+' MB.');
    gifd.close();
  }catch(e){
    msg(e==='cancel'?'GIF cancelado.':e==='vazio'?'Nada para animar.':'Não consegui gerar o GIF: '+(e&&e.message||e))}
  finally{
    RS.gif_finish();    // descarta qualquer GIF incompleto
    st.zoom=z0;if(q0!=='h'){st.q=q0;dirty=true}resize();
    gifBusy=false;$('#gmake').disabled=false;$('#gprog').hidden=true}}
$('#gmake').onclick=makeGif;

