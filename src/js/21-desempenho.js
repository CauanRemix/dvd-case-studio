/* ============================================================
   DESEMPENHO e RESTAURAR: modo leve automático e botões ↺
   ============================================================ */
// ---- desempenho: detecta lentidao e liga o modo leve ----
function perf(){const t=performance.now();pf.n++;if(pf.n>150&&pf.last&&t-pf.last<120){pf.a.push(t-pf.last);if(pf.a.length>=45){pf.a.sort((x,y)=>x-y);const med=pf.a[22];pf.a=[];if(med>60&&!document.body.classList.contains('lite')){setLite(true);$('#lite').checked=true;msg('Notei lentidão e ativei o modo leve. Dá para desligar em Desempenho.')}}}pf.last=t}
function setLite(on){document.body.classList.toggle('lite',on);if(on){st.anim=false;$('#anim').checked=false;bgDirty=true;st.q='l';const r=document.querySelector('[name=q][value=l]');if(r)r.checked=true;resize();sched()}}
$('#lite').onchange=e=>setLite(e.target.checked);
// ---- botoes de restaurar ----
const resetZoom=()=>setSlider('#zm',1.2);
const resetAngle=()=>{goA(st.type==='cd'?.9:.6);tx=0;$('#angcap').textContent='3/4 frente'};
const resetAll=()=>{resetZoom();resetAngle();resetLight();setCam('p');const sh=$('#sh');sh.checked=false;sh.dispatchEvent(new Event('change'));msg('Zoom, ângulo, luz e câmera voltaram ao padrão.')};
$('#rzoom').onclick=resetZoom;$('#rang').onclick=resetAngle;$('#rall').onclick=resetAll;

