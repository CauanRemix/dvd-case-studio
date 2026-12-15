/* ============================================================
   CONTROLES DO PAINEL: tipo de caixa, cena, fonte da imagem, desempenho
   ============================================================ */
document.querySelectorAll('[name=type]').forEach(r=>r.onchange=()=>{$('#cmrow').style.display=r.value==='custom'?'flex':'none';if(r.value==='custom'&&!CM.parts){$('#cmf').click();return}st.type=r.value;defaults();sched();goA(r.value==='cd'?.9:.6);tx=0});
document.querySelectorAll('[name=mode]').forEach(r=>r.onchange=()=>{st.mode=r.value;sched()});
document.querySelectorAll('[name=dpos]').forEach(r=>r.onchange=()=>{st.dpos=r.value;layout()});
document.querySelectorAll('[name=cam]').forEach(r=>r.onchange=()=>{camMode=r.value==='o'?'o':'p'});
$('#only').onchange=e=>{st.only=e.target.checked;sched('c')};
document.querySelectorAll('[name=src]').forEach(r=>r.onchange=()=>{st.src=r.value;$('#onebox').hidden=r.value!=='one';$('#partsbox').hidden=r.value==='one';sched('c')});
const bind=(id,k,w)=>{$(id).oninput=e=>{st[k]=+e.target.value;sched(w)}};
$('#holo').onchange=e=>{st.holo=e.target.checked;sched('d')};
document.querySelectorAll('[name=q]').forEach(r=>r.onchange=()=>{st.q=r.value;resize();sched()});
$('#lazy').onchange=e=>st.lazy=e.target.checked;$('#anim').onchange=e=>{st.anim=e.target.checked;bgDirty=true};


$('#fit').onchange=e=>{st.fit=e.target.value;sched('c')};$('#mar').onchange=e=>{st.mar=e.target.checked;sched('c')};
$('#swaprb').onchange=e=>{document.body.classList.toggle('swaprb',e.target.checked);try{localStorage.setItem('swaprb',e.target.checked?'1':'0')}catch(_){}};
try{if(localStorage.getItem('swaprb')==='1'){$('#swaprb').checked=true;document.body.classList.add('swaprb')}}catch(_){}

