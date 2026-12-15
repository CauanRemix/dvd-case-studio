/* ============================================================
   MODELOS 3D · caixa: pinta a textura da capa e monta DVD, slim, CD jewel e C.R DVD
   ============================================================ */
function buildCase(){kill(0);const M=dims(),d=M.d,W=M.W,H=M.H,ah=M.ah,tot=M.bw+M.fw+M.sp;
 const pm=PM[st.q],ss=st.ss/100,sv=st.sw/100,fs=ss+sv,src=wrapImg||ph(),cw=Math.round(tot*pm),ch=Math.round(ah*pm);
 const C=cv(cw,ch),cx=C.getContext('2d');
 const cov=(im,x0,w0)=>{if(st.fit==='stretch'){cx.drawImage(im,0,0,im.width,im.height,x0,0,w0,ch);return}const q=coverRect(im,w0,ch,st.fz,st.fx,st.fy);cx.drawImage(im,q[0],q[1],q[2],q[3],x0,0,w0,ch)},dark=()=>{cx.fillStyle=st.cc;cx.fillRect(0,0,cw,ch)};
 if(st.src==='parts'){if(!(partF||partS||partB))cx.drawImage(ph(),0,0,cw,ch);else{dark();
   if(partB)cov(partB,0,ss*cw)
   if(partS)cx.drawImage(partS,0,0,partS.width,partS.height,ss*cw,0,sv*cw,ch);
   if(partF)cov(partF,fs*cw,(1-fs)*cw)}}
 else if(st.only){dark();cov(src,fs*cw,(1-fs)*cw)}
 else cx.drawImage(src,0,0,cw,ch);
 if(!M.cd&&!M.glb&&!M.custom){const mt=st.mar?.8*pm:0,mr=st.mar?1.8*pm:0;cx.fillStyle=st.cc;[[0,ss*cw],[fs*cw,cw-fs*cw]].forEach(([x0,w0])=>{cx.fillRect(x0,0,w0,mt);cx.fillRect(x0,ch-mt,w0,mt)});cx.fillRect(cw-mr,0,mr,ch);cx.fillRect(0,0,mr,ch);
  const rc=3.4*pm;cx.globalCompositeOperation='destination-out';[[cw,0,-1,1],[cw,ch,-1,-1],[0,0,1,1],[0,ch,1,-1]].forEach(([X,Y,sx,sy])=>{cx.beginPath();cx.moveTo(X,Y);cx.lineTo(X+sx*rc,Y);cx.quadraticCurveTo(X,Y,X,Y+sy*rc);cx.closePath();cx.fill()});cx.globalCompositeOperation='source-over'}
 wrapCanvas=C;
  const cc=css(st.cc),bk=st.cc==='#0b0d12'?'#25272b':st.cc;
  const gl=(w,h,x,y,z,back)=>add(1,0,LC([x,y,z],0,back?Math.PI:0),MT([.749,.878,1],{tex:glossT,basic:1,tr:1,dw:0,gloss:1}),[w,h]);
  if(M.glb){
  const Cm=cv(cw,ch),mx=Cm.getContext('2d'),s1=Math.round(ss*cw),s2=Math.round(fs*cw),b1=Math.round(.4731*cw),b2=Math.round(.5269*cw);
  mx.drawImage(C,0,0,s1,ch,0,0,b1,ch);mx.drawImage(C,s1,0,s2-s1,ch,b1,0,b2-b1,ch);mx.drawImage(C,s2,0,cw-s2,ch,b2,0,cw-b2,ch);
   const tg=mkTex(Cm,0,true,false);
   // achata o modelo só na espessura (z) para ter a mesma espessura da caixa/lombada (SIZES.dvd.depth)
   const zs=d/SIZES.glbMeshDepth,ZS=[1,1,zs];
   add(0,0,LC([0,0,0],0,0,ZS),MT(cc,{shin:90,spec:hex(0x8899aa),dbl:1}),[0]);
   add(0,0,LC([0,0,0],0,0,ZS),MT([1,1,1],{tex:tg,shin:45,spec:hex(0x222222),dbl:1}),[1]);
   gl(128.8,182.1,-1.9,0,7.45*zs,0);gl(128.8,182.1,-1.9,0,-7.45*zs,1);
  }else if(M.custom){buildCustom(C,bk)
  }else if(!M.cd){
   const zh=d/2+.05,xL=-W/2-.05,xR=W/2-1.5,L=xR-xL,q=Math.min(3,d/2-.3),bs=2;
   // moldura (extrusão com bisel) e capa: geradas no Rust
   add(5,0,LC([1.5,0,0],0,0,[(W-3)/W,1,1]),MT(cc,{shin:90,spec:hex(0x8899aa)}),[W-2*bs,H-2*bs,d-2*bs,bs,4.5,10,6]);
   add(6,0,LC(),MT([1,1,1],{tex:mkTex(C,0),at:.5,shin:45,spec:hex(0x222222)}),[W,ah,d,ss,sv]);
   [1,-1].forEach(sg=>add(7,0,LC([0,sg*ah/2,0]),MT(cc,{dbl:1}),[W,d,ss,sv]));
   gl(L-q,ah,(xL+q+xR)/2,0,zh+.07,0);gl(L-q,ah,(xL+q+xR)/2,0,-zh-.07,1);
  }else{
  const S=Math.round(2048*QT[st.q]),Cm=cv(S,S),mx=Cm.getContext('2d'),s1=Math.round(ss*cw),s2=Math.round(fs*cw),X=u=>u*S,y0=.019*S,hh=(.435-.019)*S;
  mx.fillStyle=st.cc;mx.fillRect(0,0,S,S);
  // as faces do modelo estao espelhadas na horizontal em relacao a vista de fora, entao cada parte entra espelhada
  const put=(sx,sw,u0,u1)=>{mx.save();mx.translate(X(u1),y0);mx.scale(-1,1);mx.drawImage(C,sx,0,sw,ch,0,0,X(u1)-X(u0),hh);mx.restore()};
  put(s1,s2-s1,.018,.045);put(s1,s2-s1,.523,.552);put(0,s1,.045,.523);put(s2,cw-s2,.552,.982);
   const tg=mkTex(Cm,0,true,false),bc=hex(hx(bk));
   add(0,0,LC(),MT(bc,{shin:85,spec:hex(0x6a7078),dbl:1}),[2]);
   const rc=hex(mixc(hx(bk),.1));
   for(let i=0;i<16;i++)add(4,0,LC([-70.3+.9*i,0,5.89]),MT(rc,{shin:95,spec:hex(0x8a9098)}),[.55,124.84,.36]);
   add(0,0,LC(),MT([1,1,1],{tex:tg,shin:45,spec:hex(0x222222),dbl:1}),[3]);
   add(0,0,LC(),MT(hex(0x78b4ea),{op:.26,tr:1,dw:0,dbl:1,shin:130,spec:hex(0xcfe4ff),ord:2}),[4]);
   add(8,0,LC(),MT([1,1,1],{op:.5,tr:1,ord:3}),[4,30]);
   gl(138,121,0,0,5.3,0);gl(138,121,0,0,-5.3,1);
  }
 }


