/* ============================================================
   ENVIAR IMAGENS: colar (Ctrl+V ou botão), arrastar ou escolher arquivo
   ============================================================ */

// Cada caixa de envio é um "slot": guarda a imagem numa variável e diz o que precisa ser redesenhado
// (c = capa, d = disco). Nada abre a janela de arquivos sozinho: o clique só seleciona a caixa.
const SLOTS=[
  {id:'dz1',name:'Capa completa',set:i=>wrapImg=i,what:'c'},
  {id:'dz3',name:'Frente',set:i=>partF=i,what:'c'},
  {id:'dz4',name:'Lombada',set:i=>partS=i,what:'c'},
  {id:'dz5',name:'Contra-capa',set:i=>partB=i,what:'c'},
  {id:'dz2',name:'Arte do disco',set:i=>discImg=i,what:'d'}
];
SLOTS.forEach(s=>{s.el=$('#'+s.id);s.hint=s.el.querySelector('small');s.hint0=s.hint.textContent;s.file=s.el.querySelector('input[type=file]')});
let hoverSlot=null,activeSlot=null;
const slotVisible=s=>s.el.offsetParent!==null;

// carrega uma imagem (arquivo ou blob colado) dentro de um slot
function loadImage(slot,blob,label){
  if(!blob||!blob.type||!blob.type.startsWith('image/')){msg('Isso não é uma imagem. Copie uma imagem e tente de novo.');return false}
  const url=URL.createObjectURL(blob),im=new Image();
  im.onload=()=>{slot.set(im);slot.hint.textContent=(label||blob.name||'imagem')+' · '+im.width+'×'+im.height+' px';slot.el.classList.add('ok');sched(slot.what);
    msg('Imagem colocada em "'+slot.name+'".')};
  im.onerror=()=>msg('Não consegui abrir essa imagem.');
  im.src=url;return true}

// qual caixa recebe a imagem colada: a que está sob o mouse > a última selecionada > a primeira vazia
function pasteTarget(){
  if(hoverSlot&&slotVisible(hoverSlot))return hoverSlot;
  if(activeSlot&&slotVisible(activeSlot))return activeSlot;
  const vis=SLOTS.filter(slotVisible);
  return vis.find(s=>!s.el.classList.contains('ok'))||vis[0]}
function selectSlot(s){activeSlot=s;SLOTS.forEach(x=>x.el.classList.toggle('active',x===s))}

// Ctrl+V em qualquer lugar da página
document.addEventListener('paste',e=>{
  const t=e.target;if(t&&(t.isContentEditable||/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)&&t.type!=='range'&&t.type!=='checkbox'&&t.type!=='radio'))return;
  const cd=e.clipboardData;if(!cd)return;
  let f=null;for(const it of cd.items||[])if(it.kind==='file'&&it.type.startsWith('image/')){f=it.getAsFile();break}
  if(!f&&cd.files&&cd.files.length)f=Array.from(cd.files).find(x=>x.type.startsWith('image/'));
  if(!f){msg('Não achei nenhuma imagem na área de transferência.');return}
  e.preventDefault();const s=pasteTarget();if(s){selectSlot(s);loadImage(s,f,'imagem colada')}});

// botão "Colar": lê a área de transferência (alguns navegadores bloqueiam; aí vale o Ctrl+V)
async function pasteButton(slot){
  selectSlot(slot);
  try{
    const items=await navigator.clipboard.read();
    for(const it of items){const ty=it.types.find(x=>x.startsWith('image/'));if(ty){loadImage(slot,await it.getType(ty),'imagem colada');return}}
    msg('Não há imagem copiada. Copie uma imagem e clique em Colar de novo.');
  }catch(err){msg('O navegador não deixou o botão ler a área de transferência. Aperte Ctrl+V com o mouse sobre a caixa "'+slot.name+'".')}}

SLOTS.forEach(s=>{
  const el=s.el;
  el.addEventListener('pointerenter',()=>hoverSlot=s);el.addEventListener('pointerleave',()=>{if(hoverSlot===s)hoverSlot=null});
  el.addEventListener('focus',()=>selectSlot(s));
  el.addEventListener('click',e=>{if(e.target.closest('button'))return;selectSlot(s);msg('Caixa "'+s.name+'" selecionada: copie uma imagem e aperte Ctrl+V.')});
  el.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target===el){e.preventDefault();pasteButton(s)}});
  el.querySelector('[data-paste]').onclick=()=>pasteButton(s);
  el.querySelector('[data-browse]').onclick=()=>{selectSlot(s);s.file.click()};
  s.file.onchange=()=>{if(s.file.files[0])loadImage(s,s.file.files[0]);s.file.value=''};
  el.ondragover=e=>{e.preventDefault();el.classList.add('hov')};el.ondragleave=()=>el.classList.remove('hov');
  el.ondrop=e=>{e.preventDefault();el.classList.remove('hov');selectSlot(s);loadImage(s,e.dataTransfer.files[0])}});

