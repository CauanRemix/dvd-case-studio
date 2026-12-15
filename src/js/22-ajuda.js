/* ============================================================
   AJUDA: medidas e guias de corte, janela "Como usar", imagem-guia
   ============================================================ */
function guides(){const d=D(),tot=dims().bw+dims().fw+d,gw=$('#gw'),gd=$('#gd');if(!gw||!$('#info').open)return;
 const P3=v=>Math.round(v/25.4*300),fc=v=>v.toFixed(1).replace('.',','),ss=st.ss/100,sv=st.sw/100;
 const dm=dims(),fv=dm.fw,hh=dm.hh;
 let h='<b>Tamanhos ideais (300 dpi)</b><br>Capa completa: '+P3(tot)+' × '+P3(hh)+' px ('+fc(tot/10)+' × '+fc(hh/10)+' cm)<br>Contra-capa: '+P3(dm.bw)+' × '+P3(hh)+' px ('+fc(dm.bw/10)+' × '+fc(hh/10)+' cm)<br>Lombada: '+P3(d)+' × '+P3(hh)+' px ('+fc(d/10)+' × '+fc(hh/10)+' cm)<br>Frente: '+P3(fv)+' × '+P3(hh)+' px ('+fc(fv/10)+' × '+fc(hh/10)+' cm)';
 if(st.src==='one'&&wrapImg){const iw=wrapImg.width;h+='<br><br><b>Sua imagem</b><br>'+iw+' × '+wrapImg.height+' px · contra-capa '+Math.round(ss*iw)+' px ('+fc(ss*tot/10)+' cm) · lombada '+Math.round(sv*iw)+' px ('+fc(sv*tot/10)+' cm) · frente '+Math.round((1-ss-sv)*iw)+' px ('+fc((1-ss-sv)*tot/10)+' cm)'}
 if(st.src==='parts'){h+='<br>';[['Frente',partF],['Lombada',partS],['Contra-capa',partB]].forEach(([n,im])=>{if(im)h+='<br>'+n+': '+im.width+' × '+im.height+' px'})}
 $('#measC').innerHTML=h;
 let hd='<b>Tamanhos ideais (300 dpi)</b><br>Disco: '+P3(120)+' px (12 cm)<br>Miolo: '+P3(30)+' px (3 cm)<br>Furo: '+P3(15)+' px (1,5 cm)<br>Arte ideal: '+P3(120)+' × '+P3(120)+' px, quadrada';
 if(discImg){const q=coverRect(discImg,1,1,st.dz,st.dx,st.dy);hd+='<br><br><b>Sua arte</b><br>'+discImg.width+' × '+discImg.height+' px · área usada '+Math.round(q[2])+' px'}
 $('#measD').innerHTML=hd;
 const Wc=640,Hc=Math.round(Wc*dims().ah/tot);gw.width=Wc;gw.height=Hc;const x=gw.getContext('2d');
 if(wrapCanvas)x.drawImage(wrapCanvas,0,0,Wc,Hc);else{x.fillStyle='#223';x.fillRect(0,0,Wc,Hc)}
 const a=ss*Wc,b=(ss+sv)*Wc;x.fillStyle='rgba(0,0,0,.25)';x.fillRect(a,0,b-a,Hc);
 x.shadowColor='#000';x.shadowBlur=5;x.strokeStyle='#fff';x.lineWidth=3;x.setLineDash([10,7]);[a,b].forEach(v=>{x.beginPath();x.moveTo(v,0);x.lineTo(v,Hc);x.stroke()});
 x.setLineDash([]);x.fillStyle='#fff';x.textAlign='center';x.font='bold 26px Trebuchet MS';x.fillText('Contra-capa',a/2,34);x.fillText('Frente',(b+Wc)/2,34);
 x.save();x.translate((a+b)/2+8,Hc/2);x.rotate(-Math.PI/2);x.font='bold 20px Trebuchet MS';x.fillText('Lombada',0,0);x.restore();
 const S=320,c=S/2,k=c/60;gd.width=S;gd.height=S;const y=gd.getContext('2d');
 y.fillStyle='#10161f';y.fillRect(0,0,S,S);
 if(discImg){const q=coverRect(discImg,1,1,st.dz,st.dx,st.dy);y.drawImage(discImg,q[0],q[1],q[2],q[3],0,0,S,S)}else{y.fillStyle='#cfe3ee';y.fillRect(0,0,S,S);y.fillStyle='#2a8fd0';y.font='bold 28px Trebuchet MS';y.textAlign='center';y.fillText('sua arte aqui',c,c+90)}
 y.beginPath();y.rect(0,0,S,S);y.arc(c,c,c-2,0,7);y.fillStyle='rgba(0,0,0,.65)';y.fill('evenodd');
 y.beginPath();y.arc(c,c,15.2*k,0,7);y.arc(c,c,7.5*k,0,7);y.fillStyle='rgba(90,170,255,.45)';y.fill('evenodd');
 y.beginPath();y.arc(c,c,7.5*k,0,7);y.fillStyle='rgba(0,0,0,.85)';y.fill();
 y.lineWidth=2;y.setLineDash([6,4]);y.strokeStyle='#fff';[c-2,15.2*k,7.5*k].forEach(r=>{y.beginPath();y.arc(c,c,r,0,7);y.stroke()});
 y.setLineDash([]);y.font='bold 13px Trebuchet MS';y.textAlign='center';const lab=(t,px,py)=>{y.lineWidth=3;y.strokeStyle='#000';y.strokeText(t,px,py);y.fillStyle='#fff';y.fillText(t,px,py)};
 lab('corte externo 120 mm',c,16);lab('miolo 30 mm',c,c+15.2*k+16);lab('furo 15 mm',c,c+7.5*k-6+0);}
// ---- janela "Como usar" + imagem-guia ----
const how=$('#how');
function drawGuide(c,Wc,Hc){const m=dims(),d=m.sp,tot=m.bw+m.fw+d,ss=m.bw/tot,fs=(m.bw+d)/tot,x=c.getContext('2d'),X=u=>u*Wc,k=Wc/1500,P3=v=>Math.round(v/25.4*300),ff=sz=>'bold '+Math.round(sz*k)+'px "Trebuchet MS",Verdana,sans-serif';
 c.width=Wc;c.height=Hc;x.fillStyle='#ecf0f5';x.fillRect(0,0,Wc,Hc);
 [[0,ss,'#78aaeb'],[ss,fs,'#f0aa50'],[fs,1,'#6cc88c']].forEach(([a,b,col])=>{x.fillStyle=col;x.fillRect(X(a),0,X(b)-X(a),Hc)});
 x.strokeStyle='#c81e1e';x.lineWidth=Math.max(2,3*k);[ss,fs].forEach(u=>{x.beginPath();x.moveTo(X(u),0);x.lineTo(X(u),Hc);x.stroke()});
 x.fillStyle='#141e32';x.textAlign='center';
 [['CONTRA-CAPA',ss/2,m.bw],['FRENTE',(fs+1)/2,m.fw]].forEach(([t,u,wd])=>{x.font=ff(46);x.fillText(t,X(u),Hc*.45);x.font=ff(24);x.fillText(wd+' × '+m.hh+' mm · '+P3(wd)+' × '+P3(m.hh)+' px',X(u),Hc*.45+36*k)});
 x.save();x.translate(X((ss+fs)/2)+8*k,Hc/2);x.rotate(-Math.PI/2);x.font=ff(20);x.fillText('LOMBADA '+d+' mm · '+P3(d)+' px',0,0);x.restore();
 x.font=ff(22);x.fillText('Capa completa: '+P3(tot)+' × '+P3(m.hh)+' px (300 dpi)',Wc/2,Hc-30*k);x.fillText('Linhas vermelhas = cortes entre contra-capa, lombada e frente',Wc/2,40*k)}
function openHow(){const m=dims(),tot=m.bw+m.fw+m.sp,c=$('#hc');drawGuide(c,1000,Math.round(1000*m.hh/tot));how.showModal()}
$('#howb').onclick=openHow;$('#hx').onclick=()=>how.close();how.addEventListener('click',e=>{if(e.target===how)how.close()});
$('#hdl').onclick=()=>{const m=dims(),tot=m.bw+m.fw+m.sp,P3=v=>Math.round(v/25.4*300),c=document.createElement('canvas');drawGuide(c,P3(tot),P3(m.hh));c.toBlob(b=>save(b,'guia-capa-'+(st.type==='glb'?'cr-dvd':st.type)+'.png',URL.createObjectURL(b)),'image/png')};
const dlg=$('#info');
function itab(w){$('#ipc').hidden=w!=='c';$('#ipd').hidden=w!=='d'}
function openInfo(w){document.querySelector('[name=itab][value='+w+']').checked=true;itab(w);dlg.showModal();guides()}
document.querySelectorAll('[data-i]').forEach(b=>b.onclick=()=>openInfo(b.dataset.i));
document.querySelectorAll('[name=itab]').forEach(r=>r.onchange=()=>itab(r.value));
$('#ix').onclick=()=>dlg.close();
dlg.addEventListener('click',e=>{if(e.target===dlg)dlg.close()});

