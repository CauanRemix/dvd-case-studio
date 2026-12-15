/* ============================================================
   RENDERIZAÇÃO · laço principal: tamanho do canvas, desenho na GPU ou no Rust, quadros
   ============================================================ */
let rx=0,ry=.6,sigS='',refine=0,camMode='p';
const rparams=(persp,ax,ay,z,lp)=>[persp?1:0,ax,ay,z,lp[0],lp[1],lp[2],.42*st.br,.55*st.br,.1,.2*st.br,st.gl];
/* ACABAMENTO: mapas de normal/relevo e specular de papel e plástico, gerados por código (tileáveis) */
const FIN={mode:'none',k:1},matCache={};
function matMaps(k){if(matCache[k])return matCache[k];
 const S=512,H=new Float32Array(S*S),pp=k==='paper';let sd=pp?7:13;const R=()=>(sd=sd*16807%2147483647)/2147483647,Wr=v=>(v%S+S)%S;
 (pp?[[8,.5],[16,.3],[32,.2],[64,.12],[128,.07]]:[[4,.05],[8,.04]]).forEach(([n,am])=>{const g=Float32Array.from({length:n*n},R);
  for(let y=0;y<S;y++)for(let x=0;x<S;x++){const fx=x*n/S,fy=y*n/S,x0=fx|0,y0=fy|0,tx=fx-x0,ty=fy-y0,sx=tx*tx*(3-2*tx),sy=ty*ty*(3-2*ty),i=(a,b)=>g[(b%n)*n+a%n];
   H[y*S+x]+=am*((i(x0,y0)*(1-sx)+i(x0+1,y0)*sx)*(1-sy)+(i(x0,y0+1)*(1-sx)+i(x0+1,y0+1)*sx)*sy)}});
 const stroke=(cnt,l0,l1,amp)=>{for(let s=0;s<cnt;s++){let x=R()*S,y=R()*S;const an=R()*Math.PI,len=l0+R()*(l1-l0),dx=Math.cos(an),dy=Math.sin(an);for(let t=0;t<len;t++){H[Wr(y|0)*S+Wr(x|0)]+=amp;x+=dx;y+=dy}}};
 if(pp){for(let i=0;i<S*S;i++)H[i]+=R()*.1;stroke(2600,8,32,.12)}else stroke(45,60,220,-.07);
 let mean=0;for(let i=0;i<S*S;i++)mean+=H[i];mean/=S*S;
 const N=new Uint8Array(S*S*4),P=new Uint8Array(S*S*4),st2=pp?4:3,cl=v=>Math.max(0,Math.min(255,v));
 for(let y=0;y<S;y++)for(let x=0;x<S;x++){const i=y*S+x,nx=(H[y*S+Wr(x-1)]-H[y*S+Wr(x+1)])*st2,ny=(H[Wr(y-1)*S+x]-H[Wr(y+1)*S+x])*st2,l=Math.hypot(nx,ny,1),o=i*4,sv=cl((.5+(H[i]-mean)*(pp?.9:1.6))*255);
  N[o]=cl((nx/l*.5+.5)*255);N[o+1]=cl((ny/l*.5+.5)*255);N[o+2]=cl((1/l*.5+.5)*255);N[o+3]=255;P[o]=P[o+1]=P[o+2]=sv;P[o+3]=255}
 gl.activeTexture(gl.TEXTURE3);
 const an=gl.getExtension('EXT_texture_filter_anisotropic'),mk=a=>{const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,S,S,0,gl.RGBA,gl.UNSIGNED_BYTE,a);gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.REPEAT);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.REPEAT);
  if(an)gl.texParameterf(gl.TEXTURE_2D,an.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(8,gl.getParameter(an.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));return t};
 const r={n:mk(N),s:mk(P),shin:pp?6:140,sp:pp?.25:1.8,t:pp?[4,3]:[3,2]};gl.activeTexture(gl.TEXTURE0);return matCache[k]=r}
document.querySelectorAll('[name=fin]').forEach(e=>e.addEventListener('change',()=>{FIN.mode=e.value}));
$('#fk').addEventListener('input',e=>{FIN.k=+e.target.value});if(!gl)$('#finf').hidden=true;
function drawGL(w=cvEl.width,h=cvEl.height,P0){if(!w||!h)return;
 const P=P0||rparams(camMode==='p',rx,ry,st.zoom,tl.cur),p=f32p(P),cnt=RS.prepare(w,h,p);RS.dealloc(p,48);
 const v=RS.scene_ver();if(v!==gVer){gMesh.forEach(m=>{gl.deleteVertexArray(m.vao);m.bs.forEach(b=>gl.deleteBuffer(b));if(m.ib)gl.deleteBuffer(m.ib)});gMesh.clear();gVer=v}
 gl.viewport(0,0,w,h);gl.clearColor(0,0,0,0);gl.depthMask(true);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
 gl.useProgram(prog);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.disable(gl.CULL_FACE);
 const pe=camMode==='p';gl.uniformMatrix4fv(U.VP,false,new Float32Array(RS.memory.buffer,RS.vp_ptr(),16));
 gl.uniform3f(U.Eye,0,pe?28:0,600);gl.uniform1i(U.Persp,pe?1:0);
 gl.uniform3fv(U.LD,[...tl.cur,-300,60,200,-250,120,-300]);gl.uniform3fv(U.LC,[1,1,1,.749,.91,1,1,1,1]);gl.uniform1fv(U.LI,[P[8],P[9],P[10]]);gl.uniform1f(U.Amb,P[7]);gl.uniform1i(U.Tex,0);gl.uniform1i(U.Nrm,1);gl.uniform1i(U.Spm,2);
 for(let k=0;k<cnt;k++){const mi=RS.draw_mesh(k),gm=glMesh(mi),mt=new Float32Array(RS.memory.buffer,RS.mesh_mat_ptr(mi),13),fl=mt[9]|0,line=mt[12]>0,tr=fl&2,tid=mt[3]|0;
  if(st.type==='custom'&&CM.parts&&mt[10]>1.5){drawCustom(k);continue}
  gl.uniformMatrix4fv(U.M,false,new Float32Array(RS.memory.buffer,RS.draw_model_ptr(k),16));gl.uniformMatrix3fv(U.NM,false,new Float32Array(RS.memory.buffer,RS.draw_nmat_ptr(k),9));
  gl.uniform3f(U.Col,mt[0],mt[1],mt[2]);gl.uniform3f(U.Spec,mt[5],mt[6],mt[7]);gl.uniform1f(U.Shin,mt[4]);gl.uniform1f(U.Op,(fl&16)?st.gl:mt[8]);gl.uniform1f(U.AT,mt[10]);
  gl.uniform1i(U.Basic,(fl&8)||line?1:0);gl.uniform1i(U.Dbl,fl&1?1:0);gl.uniform1i(U.Face,line?0:1);gl.uniform1i(U.Opaque,tr?0:1);
  const tx=tid>=0?glTex(tid):null;gl.uniform1i(U.HasTex,tx?1:0);if(tx){gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,tx);gl.uniform1i(U.Flip,texMeta.get(tid).flip?1:0)}
   const mm=FIN.mode!=='none'&&tid>=0&&gTex[0].includes(tid)?matMaps(FIN.mode):null;gl.uniform1f(U.MatOn,mm?1:0);
   if(mm){gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,mm.n);gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,mm.s);gl.activeTexture(gl.TEXTURE0);
    gl.uniform1f(U.MatK,FIN.k);gl.uniform1f(U.MatShin,mm.shin);gl.uniform1f(U.MatSp,mm.sp);gl.uniform2f(U.Tile,mm.t[0],mm.t[1])}
  if(tr){gl.enable(gl.BLEND);gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA)}else gl.disable(gl.BLEND);
  gl.depthMask((fl&4)?true:false);gl.bindVertexArray(gm.vao);
  if(line)gl.drawArrays(gl.LINES,0,gm.n);else gl.drawElements(gl.TRIANGLES,gm.ni,gl.UNSIGNED_INT,0)}
 gl.bindVertexArray(null)}
const lo=document.createElement('canvas'),lx=lo.getContext('2d');let isc=.75,lastSc=1;
function drawFrame(ss,sc=1){const W=cvEl.width,H=cvEl.height;if(!W||!H)return;const w=Math.max(16,Math.round(W*sc)),h=Math.max(16,Math.round(H*sc)),p=f32p(rparams(camMode==='p',rx,ry,st.zoom,tl.cur));
  const o=RS.render(w,h,ss,p);RS.dealloc(p,48);const img=new ImageData(new Uint8ClampedArray(RS.memory.buffer,o,w*h*4),w,h);lastSc=sc;
  if(sc===1)cx2.putImageData(img,0,0);else{lo.width=w;lo.height=h;lx.putImageData(img,0,0);cx2.clearRect(0,0,W,H);cx2.imageSmoothingEnabled=true;cx2.drawImage(lo,0,0,W,H)}}
function resize(){const s=$('#stage'),w=s.clientWidth,h=s.clientHeight;if(!w||!h)return;const pr=Math.min(devicePixelRatio||1,PR[st.q]),W2=Math.round(w*pr),H2=Math.round(h*pr);
  if(cvEl.width!==W2||cvEl.height!==H2){cvEl.width=W2;cvEl.height=H2}gen++}
addEventListener('resize',resize);
let wakeT=0,fc=false,lastRb=0,mvOn=false;const pf={n:0,last:0,a:[]};const wk=()=>{wakeT=performance.now()+1800};['input','change','click','pointerdown','resize','keydown','wheel'].forEach(e=>addEventListener(e,wk,true));addEventListener('pointermove',e=>{if(e.buttons)wk()},true);
// quadro a quadro: reconstrói se preciso, suaviza a rotação e desenha (iniciado em 98-boot.js)
function loop(){if(dirty&&performance.now()-lastRb>140){lastRb=performance.now();rebuild()}
  ry+=(ty-ry)*.18;rx+=(tx-rx)*.18;tl.cur=tl.cur.map((v,i)=>v+(tl.v[i]-v)*.15);
  RS.scene_group(2,0,-shY()*st.zoom,0,1,st.shadow?1:0);
  const sg=[rx.toFixed(4),ry.toFixed(4),tl.cur.map(v=>v.toFixed(1)).join(),st.zoom,st.br,st.gl,camMode,st.shadow,st.q,cvEl.width,cvEl.height,gen,FIN.mode,FIN.k].join('|'),now=performance.now();
  // enquanto mexe: 1 amostra por pixel (rapido); ao parar: refaz com supersampling (suave)
  if(gl){if(sg!==sigS){sigS=sg;drawGL();perf()}}
  else if(sg!==sigS){sigS=sg;const t0=performance.now();drawFrame(1,isc);const dt=performance.now()-t0;
    // resolucao adaptativa: mira ~20 ms por quadro enquanto mexe
    if(dt>24)isc=Math.max(.3,isc*.88);else if(dt<12)isc=Math.min(1,isc*1.08);refine=now+150;perf()}
  else if(refine&&now>=refine){refine=0;if(SSQ[st.q]>1||lastSc<1)drawFrame(SSQ[st.q])}
  requestAnimationFrame(loop)}


