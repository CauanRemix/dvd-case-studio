/* ============================================================
   LUZ: direção, brilho da luz, brilho do plástico e "Minha luz" padronizada
   ============================================================ */

// Luz que o motor usa: v = alvo, cur = valor atual (a luz desliza até o alvo)
const tl={v:[500,140,160],cur:[500,140,160],set(x,y,z){this.v=[x,y,z]}};

// ---- direção da luz (botões com ícone) ----
document.querySelectorAll('[data-l]').forEach(b=>b.onclick=()=>{tl.set(...b.dataset.l.split(',').map(Number))});
// ---- brilhos (sliders) ----
$('#br').oninput=e=>{st.br=+e.target.value;saveLight()};$('#gl').oninput=e=>{st.gl=+e.target.value;saveLight()};

// ---- ícones dos botões de luz ----
const LIT={'500,140,160':['Luz pela direita','r'],'-500,140,160':['Luz pela esquerda','l'],'0,100,500':['Luz de frente','f'],'0,500,150':['Luz de cima','t'],'250,120,-400':['Contraluz (de trás)','b']};
function sunSvg(x,y){let o='<circle cx="'+x+'" cy="'+y+'" r="2.1" stroke="none"/>';for(let i=0;i<8;i++){const a=i*Math.PI/4;o+='<path d="M'+(x+Math.cos(a)*3.4)+' '+(y+Math.sin(a)*3.4)+'L'+(x+Math.cos(a)*4.9)+' '+(y+Math.sin(a)*4.9)+'" stroke-width="1" fill="none"/>'}return o}
function lightSvg(k){let o='';
 if(k==='r')o='<circle cx="9" cy="12" r="5.6" fill-opacity=".2"/><path d="M9 6.4A5.6 5.6 0 0 1 9 17.6Z" stroke="none" fill-opacity=".95"/>'+sunSvg(19.5,12);
 else if(k==='l')o='<circle cx="15" cy="12" r="5.6" fill-opacity=".2"/><path d="M15 17.6A5.6 5.6 0 0 1 15 6.4Z" stroke="none" fill-opacity=".95"/>'+sunSvg(4.5,12);
 else if(k==='t')o='<circle cx="12" cy="15.5" r="5.6" fill-opacity=".2"/><path d="M6.4 15.5A5.6 5.6 0 0 1 17.6 15.5Z" stroke="none" fill-opacity=".95"/>'+sunSvg(12,4.5);
 else if(k==='p')o='<circle cx="11" cy="13" r="7.4" fill-opacity=".22"/><circle cx="11" cy="13" r="3.6" stroke="none" fill-opacity=".95"/><path d="M11 3.6V5.4M11 20.6V22.4M1.6 13H3.4M18.6 13H20.4" stroke-width="1.2" fill="none"/><path d="M19 3l1.1 2.3 2.5.3-1.8 1.7.5 2.5L19 8.6l-2.3 1.2.5-2.5-1.8-1.7 2.5-.3z" stroke="none"/>';
 else if(k==='f')o='<circle cx="12" cy="12" r="8" fill-opacity=".22"/><circle cx="12" cy="12" r="4" stroke="none" fill-opacity=".95"/><path d="M12 1.5V3.8M12 20.2V22.5M1.5 12H3.8M20.2 12H22.5" stroke-width="1.2" fill="none"/>';
 else o='<circle cx="12" cy="12" r="5" fill-opacity=".1" stroke-width="2.2"/><path d="M12 1.8V4M12 20V22.2M1.8 12H4M20 12H22.2M4.8 4.8L6.3 6.3M17.7 17.7L19.2 19.2M19.2 4.8L17.7 6.3M6.3 17.7L4.8 19.2" stroke-width="1.2" fill="none"/>';
 return SV(o)}
document.querySelectorAll('[data-l]').forEach(b=>{const L=LIT[b.dataset.l];if(!L)return;b.classList.add('ic2');b.title=L[0];b.setAttribute('aria-label',L[0]);b.innerHTML=lightSvg(L[1]);
 b.addEventListener('click',()=>{document.querySelectorAll('[data-l],[data-lp]').forEach(x=>x.classList.remove('on'));b.classList.add('on');$('#lcap').textContent=L[0];saveLight()})});
const l0=document.querySelector('[data-l="500,140,160"]');if(l0){l0.classList.add('on');$('#lcap').textContent='Luz pela direita'}

// ---- Minha luz (padronizada) e restaurar ----
// aplica direção + brilhos
function applyLight(p,label,btn){
  tl.set(...p.dir);setSlider('#br',p.br);setSlider('#gl',p.gl);
  document.querySelectorAll('[data-l],[data-lp]').forEach(x=>x.classList.remove('on'));if(btn)btn.classList.add('on');
  $('#lcap').textContent=label;saveLight();
  msg(label+' aplicada.')}
const mineBtn=document.querySelector('[data-lp="mine"]');
if(mineBtn){mineBtn.classList.add('ic2');mineBtn.innerHTML=lightSvg('p');
  mineBtn.title=LIGHT_MINE.name+' (luz de frente · brilho '+LIGHT_MINE.br+' · plástico '+LIGHT_MINE.gl+')';mineBtn.setAttribute('aria-label',mineBtn.title);
  mineBtn.onclick=()=>applyLight(LIGHT_MINE,LIGHT_MINE.name,mineBtn)}
const resetLight=()=>{const b=document.querySelector('[data-l="'+LIGHT_DEFAULT.dir.join(',')+'"]');applyLight(LIGHT_DEFAULT,'Luz pela direita',b)};
$('#rlight').onclick=resetLight;

// ---- guarda a última luz usada neste navegador ----
function saveLight(){try{localStorage.setItem('dvd.light',JSON.stringify({dir:tl.v,br:st.br,gl:st.gl}))}catch(_){}}
function restoreLight(){
  let s=null;try{s=JSON.parse(localStorage.getItem('dvd.light')||'null')}catch(_){}
  if(!s&&START_WITH_MINE)s={dir:LIGHT_MINE.dir,br:LIGHT_MINE.br,gl:LIGHT_MINE.gl};
  if(!s)return;
  tl.set(...s.dir);tl.cur=[...s.dir];
  [['br',s.br],['gl',s.gl]].forEach(([id,v])=>{const e=$('#'+id);e.value=v;st[id]=+v});
  const same=LIGHT_MINE.dir.join()===s.dir.join()&&LIGHT_MINE.br==s.br&&LIGHT_MINE.gl==s.gl;
  const b=same&&mineBtn?mineBtn:document.querySelector('[data-l="'+s.dir.join(',')+'"]');
  document.querySelectorAll('[data-l],[data-lp]').forEach(x=>x.classList.remove('on'));
  if(b){b.classList.add('on');$('#lcap').textContent=b===mineBtn?LIGHT_MINE.name:(LIT[b.dataset.l]||[''])[0]}}

