/* ============================================================
   MODELOS 3D · disco: textura (arte + verso holográfico) e malhas do disco
   ============================================================ */
function holoStops(n){const a=[];if(st.hc==='rainbow'){for(let i=0;i<n;i++)a.push(RB[i%5]);a.push(RB[0]);return a}
  const c=hx(st.hc),pat=[.5,0,.25,-.3,0,.5],m=f=>hexs(mixc(c,f));
  for(let i=0;i<n;i++)a.push(m(pat[i%6]));a.push(m(pat[0]));return a}
function discTex(fr){const S=1024,R=S/2,T=Math.round(1024*QT[st.q]),c=cv(T,T),x=c.getContext('2d');x.scale(T/S,T/S);x.save();x.beginPath();x.arc(R,R,R,0,7);x.arc(R,R,130,0,7);x.clip('evenodd');
 const g=x.createRadialGradient(R,R,0,R,R,R);g.addColorStop(0,'#fff');g.addColorStop(1,'#cfe3ee');x.fillStyle=g;x.fillRect(0,0,S,S);
 if(fr&&discImg){const q=coverRect(discImg,1,1,st.dz,st.dx,st.dy);x.drawImage(discImg,q[0],q[1],q[2],q[3],0,0,S,S)}
 else if(fr){x.fillStyle='#2a8fd0';x.font='bold 150px Trebuchet MS';x.textAlign='center';x.fillText('DVD',R,R+210)}
 if(x.createConicGradient){const q=x.createConicGradient(0,R,R);['rgba(255,255,255,.28)','rgba(120,200,255,.14)','rgba(255,170,230,.16)','rgba(255,255,255,.3)','rgba(150,255,200,.14)','rgba(255,255,255,.28)'].forEach((cl,i,a)=>q.addColorStop(i/(a.length-1),cl));x.fillStyle=q;x.fillRect(0,0,S,S)}
 if(!fr&&st.holo&&x.createConicGradient){const q2=x.createConicGradient(Math.PI/5,R,R);holoStops(10).forEach((c,i,a)=>q2.addColorStop(i/(a.length-1),c));x.globalAlpha=.6;x.fillStyle=q2;x.fillRect(0,0,S,S);x.globalAlpha=1}
 x.restore();
 x.save();x.beginPath();x.arc(R,R,130,0,7);x.arc(R,R,64,0,7);x.clip('evenodd');const g2=x.createRadialGradient(R,R,64,R,R,130);g2.addColorStop(0,'rgba(170,215,255,.6)');g2.addColorStop(1,'rgba(110,175,255,.4)');x.fillStyle=g2;x.fillRect(0,0,S,S);x.restore();
 x.strokeStyle='rgba(255,255,255,.8)';x.lineWidth=4;[130,106,66].forEach(r=>{x.beginPath();x.arc(R,R,r,0,7);x.stroke()});return c}
function buildDisc(){kill(1);const R=60,t=.6;
 add(2,1,LC([0,0,t]),MT([1,1,1],{tex:mkTex(discTex(true),1),tr:1,shin:90,spec:hex(0x888888)}),[7.5,R,96]);
 add(2,1,LC([0,0,-t],0,Math.PI),MT([1,1,1],{tex:mkTex(discTex(false),1),tr:1,shin:100,spec:[1,1,1]}),[7.5,R,96]);
 const em=MT(hex(0xc9d6df),{dbl:1,shin:80});
 add(3,1,LC([0,0,0],Math.PI/2),em,[R,R,t*2,96]);add(3,1,LC([0,0,0],Math.PI/2),em,[7.5,7.5,t*2,48])}

