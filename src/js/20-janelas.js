/* ============================================================
   JANELAS: minimizar, maximizar, fechar, barra de tarefas, cores da caixa, divisor
   ============================================================ */
const closed=new Set(),NAMES={pw:'Painel',vw:'Visualização 3D',resw:'Resultados'};
function tbRefresh(){const c=$('#chips');c.innerHTML='';closed.forEach(id=>{const b=document.createElement('button');b.type='button';b.className='chip';b.textContent=NAMES[id];b.onclick=()=>openWin(id);c.appendChild(b)});$('main').dataset.c=($('#pw').hidden?'p':'')+($('#vw').hidden?'v':'');setTimeout(resize,60)}
function openWin(id){closed.delete(id);const w=$('#'+id);w.hidden=false;w.classList.remove('min');tbRefresh()}
function closeWin(id){const w=$('#'+id);w.classList.remove('max');w.hidden=true;closed.add(id);tbRefresh()}
function maxWin(id){const w=$('#'+id),on=!w.classList.contains('max');document.querySelectorAll('.win.max').forEach(x=>{x.classList.remove('max');x.querySelector('.b-max').textContent='▢'});if(on){w.classList.add('max');w.classList.remove('min');w.querySelector('.b-max').textContent='❐'}setTimeout(resize,60)}
['pw','vw','resw'].forEach(id=>{const w=$('#'+id);
 w.querySelector('.b-min').onclick=e=>{const m=w.classList.toggle('min');e.currentTarget.textContent=m?'▭':'–';setTimeout(resize,60)};
 w.querySelector('.b-max').onclick=()=>maxWin(id);w.querySelector('.b-x').onclick=()=>closeWin(id);
 w.querySelector('h2').addEventListener('dblclick',e=>{if(!e.target.closest('button'))maxWin(id)})});
$('#orb').onclick=()=>{Array.from(closed).forEach(openWin);document.querySelectorAll('.win.min').forEach(w=>{w.classList.remove('min');w.querySelector('.b-min').textContent='–'});setTimeout(resize,60)};
addEventListener('keydown',e=>{if(e.key==='Escape')document.querySelectorAll('.win.max').forEach(w=>maxWin(w.id))});
const clk=()=>{$('#clk').textContent=new Date().toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'})};clk();setInterval(clk,15000);
$('#compact').onchange=e=>{document.body.classList.toggle('compact',e.target.checked);setTimeout(resize,60)};
document.querySelectorAll('#pw fieldset>legend').forEach(l=>{l.tabIndex=0;const t=()=>l.parentElement.classList.toggle('col');l.addEventListener('click',e=>{if(!e.target.closest('button'))t()});l.addEventListener('keydown',e=>{if(e.target===l&&(e.key==='Enter'||e.key===' ')){e.preventDefault();t()}})});
const CC=[['#0b0d12','Preto'],['#e9edf2','Branco'],['#1d56c9','Azul'],['#c8283a','Vermelho'],['#1f9a52','Verde'],['#e86fb3','Rosa'],['#e8b923','Amarelo'],['#6a3fc9','Roxo']],HC=[['rainbow','Arco-íris'],['#4aa8ff','Azul'],['#ff5fd2','Rosa'],['#5dffa0','Verde'],['#ffd24a','Dourado'],['#9a7dff','Roxo'],['#ffffff','Branco']];
function swatches(id,name,list,def,fn){const el=$(id);list.forEach(([v,n])=>{const l=document.createElement('label');l.className='sw';l.title=n;l.innerHTML='<input type="radio" name="'+name+'"'+(v===def?' checked':'')+'><span></span>';const i=l.querySelector('input');i.setAttribute('aria-label',n);
 l.querySelector('span').style.background=v==='rainbow'?'conic-gradient(#ff5fd2,#ffd860,#7dffa0,#5fd4ff,#8a7dff,#ff5fd2)':v;i.onchange=()=>fn(v);el.appendChild(l)})}
swatches('#ccs','cc',CC,'#0b0d12',v=>{st.cc=v;sched('c')});
swatches('#hcs','hc',HC,'rainbow',v=>{st.hc=v;sched('d')});
const sp=$('#split');let sx=null,sw0=0;
sp.onpointerdown=e=>{sx=e.clientX;sw0=$('#pw').offsetWidth;sp.setPointerCapture(e.pointerId)};
sp.onpointermove=e=>{if(sx===null)return;$('main').style.setProperty('--pw',Math.max(260,Math.min(620,sw0+e.clientX-sx))+'px')};
sp.onpointerup=()=>sx=null;
if(window.ResizeObserver)new ResizeObserver(()=>resize()).observe($('#stage'));

