/* ============================================================
   CENA: posição do disco/caixa, reconstrução quando algo muda
   ============================================================ */
let gen=0;
function layout(){const m=st.mode;let cp=[0,0,0],dp=[0,0,0],ds=1;
  if(m==='disc'){ds=1.5}
  else if(m==='both'){const P={back:[-35,0,0,42,-14,-12],front:[-45,0,0,35,-38,26],side:[-72,0,0,78,-32,0]}[st.dpos];cp=P.slice(0,3);dp=P.slice(3)}
  RS.scene_group(0,cp[0],cp[1],cp[2],1,m!=='disc'?1:0);RS.scene_group(1,dp[0],dp[1],dp[2],ds,m!=='case'?1:0);gen++}
function rebuild(){wk();if(dirty!=='d')buildCase();if(dirty!=='c')buildDisc();layout();guides();dirty=false}
const sched=w=>{dirty=(!dirty||dirty===w)?(w||true):true};


