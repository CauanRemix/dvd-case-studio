/* ============================================================
   ÂNGULO E ZOOM: arrastar para girar, botões de ângulo, virar, zoom
   ============================================================ */
let drag=null;const stg=$('#stage');
stg.addEventListener('pointerdown',e=>{drag=[e.clientX,e.clientY];stg.setPointerCapture(e.pointerId)});
stg.addEventListener('pointermove',e=>{if(!drag)return;ty+=(e.clientX-drag[0])*.011;tx=Math.max(-.8,Math.min(.8,tx+(e.clientY-drag[1])*.008));drag=[e.clientX,e.clientY]});
stg.addEventListener('pointerup',()=>drag=null);

$('#zm').oninput=e=>st.zoom=+e.target.value;$('#sh').onchange=e=>st.shadow=e.target.checked;
const goA=a=>{ty+=((a-ty)%(2*Math.PI)+3*Math.PI)%(2*Math.PI)-Math.PI};
document.querySelectorAll('[data-a]').forEach(b=>b.onclick=()=>{const[a,c]=b.dataset.a.split(',').map(Number);goA(a);tx=c});
$('#flip').onclick=()=>{ty+=Math.PI;tx=0};


