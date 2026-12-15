/* ============================================================
   MEU MODELO (.glb): leitor + desenho na GPU. O motor Rust só empresta a posição/rotação/zoom (item invisível)
   ============================================================ */
function parseGLB(buf){const dv=new DataView(buf);if(dv.getUint32(0,true)!==0x46546C67)throw 'não é um .glb';
 let off=12,js=null,bin=null;while(off<buf.byteLength){const n=dv.getUint32(off,true),t=dv.getUint32(off+4,true);
  if(t===0x4E4F534A)js=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,off+8,n)));else if(t===0x004E4942)bin=new Uint8Array(buf,off+8,n);off+=8+n}
 if(!js||!bin)throw '.glb sem dados';
 const BP={5120:1,5121:1,5122:2,5123:2,5125:4,5126:4},NC={SCALAR:1,VEC2:2,VEC3:3,VEC4:4},NR={5120:127,5121:255,5122:32767,5123:65535},d2=new DataView(bin.buffer,bin.byteOffset,bin.byteLength);
 const rd=(i,flt)=>{const a=js.accessors[i],bv=js.bufferViews[a.bufferView],nc=NC[a.type],bs=BP[a.componentType],stp=bv.byteStride||bs*nc,o=(bv.byteOffset||0)+(a.byteOffset||0),out=flt?new Float32Array(a.count*nc):new Uint32Array(a.count*nc);
  for(let r=0;r<a.count;r++)for(let c=0;c<nc;c++){const p=o+r*stp+c*bs;let v;switch(a.componentType){case 5126:v=d2.getFloat32(p,true);break;case 5125:v=d2.getUint32(p,true);break;case 5123:v=d2.getUint16(p,true);break;case 5122:v=d2.getInt16(p,true);break;case 5121:v=d2.getUint8(p);break;default:v=d2.getInt8(p)}
   if(flt&&a.normalized&&NR[a.componentType])v/=NR[a.componentType];out[r*nc+c]=v}return out};
 const mul=(a,b)=>{const o=new Array(16).fill(0);for(let i=0;i<4;i++)for(let j=0;j<4;j++)for(let k=0;k<4;k++)o[j*4+i]+=a[k*4+i]*b[j*4+k];return o};
 const nm=n=>{if(n.matrix)return n.matrix;const[x,y,z,w]=n.rotation||[0,0,0,1],s=n.scale||[1,1,1],t=n.translation||[0,0,0];
  return[(1-2*(y*y+z*z))*s[0],2*(x*y+z*w)*s[0],2*(x*z-y*w)*s[0],0,2*(x*y-z*w)*s[1],(1-2*(x*x+z*z))*s[1],2*(y*z+x*w)*s[1],0,2*(x*z+y*w)*s[2],2*(y*z-x*w)*s[2],(1-2*(x*x+y*y))*s[2],0,t[0],t[1],t[2],1]};
 const prims=[],walk=(i,P)=>{const n=js.nodes[i],M=mul(P,nm(n));
  if(n.mesh!=null)js.meshes[n.mesh].primitives.forEach(p=>{if((p.mode??4)!==4||p.attributes.POSITION==null)return;
   const pos=rd(p.attributes.POSITION,1),N=pos.length/3,nor=p.attributes.NORMAL!=null?rd(p.attributes.NORMAL,1):new Float32Array(N*3),uv=p.attributes.TEXCOORD_0!=null?rd(p.attributes.TEXCOORD_0,1):new Float32Array(N*2),idx=p.indices!=null?rd(p.indices,0):Uint32Array.from({length:N},(_,q)=>q);
   for(let v=0;v<N*3;v+=3){const x=pos[v],y=pos[v+1],z=pos[v+2];pos[v]=M[0]*x+M[4]*y+M[8]*z+M[12];pos[v+1]=M[1]*x+M[5]*y+M[9]*z+M[13];pos[v+2]=M[2]*x+M[6]*y+M[10]*z+M[14];
    const a=nor[v],b=nor[v+1],c=nor[v+2],X=M[0]*a+M[4]*b+M[8]*c,Y=M[1]*a+M[5]*b+M[9]*c,Z=M[2]*a+M[6]*b+M[10]*c,l=Math.hypot(X,Y,Z)||1;nor[v]=X/l;nor[v+1]=Y/l;nor[v+2]=Z/l}
   prims.push({pos,nor,uv,idx,mat:(js.materials&&p.material!=null&&js.materials[p.material].name)||''})});
  (n.children||[]).forEach(c=>walk(c,M))};
 (js.scenes[js.scene||0].nodes).forEach(i=>walk(i,[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]));
 if(!prims.length)throw 'sem malhas';
 const mn=[1e9,1e9,1e9],mx=[-1e9,-1e9,-1e9];prims.forEach(p=>{for(let v=0;v<p.pos.length;v+=3)for(let c=0;c<3;c++){mn[c]=Math.min(mn[c],p.pos[v+c]);mx[c]=Math.max(mx[c],p.pos[v+c])}});
 const k=SIZES.box.H/((mx[1]-mn[1])||1),ct=[0,1,2].map(c=>(mn[c]+mx[c])/2);   // centraliza e leva a altura (Y) para a altura da caixa do app
 prims.forEach(p=>{for(let v=0;v<p.pos.length;v+=3)for(let c=0;c<3;c++)p.pos[v+c]=(p.pos[v+c]-ct[c])*k});
 return prims}
const cmArt=p=>/art/i.test(p.mat),cmGlass=p=>/acril|glass|vidro|cristal/i.test(p.mat);
function cmFace(parts,fk){   // gira o modelo (em Y) para a face "frente" ficar virada para a câmera (+Z)
 if(!fk){const mn=[1e9,1e9,1e9],mx=[-1e9,-1e9,-1e9];parts.filter(cmArt).forEach(p=>{for(let v=0;v<p.pos.length;v+=3)for(let c=0;c<3;c++){mn[c]=Math.min(mn[c],p.pos[v+c]);mx[c]=Math.max(mx[c],p.pos[v+c])}});
  fk=(mx[0]-mn[0])<(mx[2]-mn[2])&&(mx[0]-mn[0])<(mx[1]-mn[1])?'+X':'+Z'}
 const f={'-Z':[-1,0,0,-1],'+X':[0,-1,1,0],'-X':[0,1,-1,0]}[fk];if(!f)return;
 const[a,b,c,d]=f;parts.forEach(p=>[p.pos,p.nor].forEach(A=>{for(let v=0;v<A.length;v+=3){const x=A[v],z=A[v+2];A[v]=a*x+b*z;A[v+2]=c*x+d*z}}))}
function cmMesh(p){if(p.vao)return p;const vao=gl.createVertexArray();gl.bindVertexArray(vao);
 const bf=(a,loc,sz)=>{const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,a,gl.STATIC_DRAW);gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,sz,gl.FLOAT,false,0,0)};
 bf(p.pos,0,3);bf(p.nor,1,3);bf(p.uv,2,2);const ib=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,p.idx,gl.STATIC_DRAW);gl.bindVertexArray(null);p.vao=vao;return p}
function drawCustom(k){const mdl=new Float32Array(RS.memory.buffer,RS.draw_model_ptr(k),16),nmx=new Float32Array(RS.memory.buffer,RS.draw_nmat_ptr(k),9);
 gl.uniformMatrix4fv(U.M,false,mdl);gl.uniformMatrix3fv(U.NM,false,nmx);
 gl.uniform1f(U.AT,0);gl.uniform1i(U.Basic,0);gl.uniform1i(U.Dbl,1);gl.uniform1i(U.Face,1);gl.uniform1i(U.Flip,0);
 [...CM.parts].sort((a,b)=>cmGlass(a)-cmGlass(b)).forEach(p=>{const art=cmArt(p),gs=cmGlass(p);
  if(art){gl.uniform3f(U.Col,1,1,1);gl.uniform3f(U.Spec,.133,.133,.133);gl.uniform1f(U.Shin,45)}
  else if(gs){gl.uniform3f(U.Col,.47,.71,.92);gl.uniform3f(U.Spec,.81,.89,1);gl.uniform1f(U.Shin,130)}
  else{gl.uniform3f(U.Col,CM.bk[0],CM.bk[1],CM.bk[2]);gl.uniform3f(U.Spec,.42,.44,.47);gl.uniform1f(U.Shin,85)}
  gl.uniform1f(U.Op,gs?.26:1);gl.uniform1i(U.Opaque,gs?0:1);
  const tx=art&&CM.tid>=0?glTex(CM.tid):null;gl.uniform1i(U.HasTex,tx?1:0);if(tx){gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,tx)}
  const mm=tx&&FIN.mode!=='none'?matMaps(FIN.mode):null;gl.uniform1f(U.MatOn,mm?1:0);
  if(mm){gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,mm.n);gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,mm.s);gl.activeTexture(gl.TEXTURE0);
   gl.uniform1f(U.MatK,FIN.k);gl.uniform1f(U.MatShin,mm.shin);gl.uniform1f(U.MatSp,mm.sp);gl.uniform2f(U.Tile,mm.t[0],mm.t[1])}
  if(gs){gl.enable(gl.BLEND);gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA)}else gl.disable(gl.BLEND);
  gl.depthMask(!gs);gl.bindVertexArray(cmMesh(p).vao);gl.drawElements(gl.TRIANGLES,p.idx.length,gl.UNSIGNED_INT,0)})}
function buildCustom(C,bk){CM.tid=mkTex(C,0,true,false);CM.bk=hex(hx(bk));
 add(0,0,LC(),MT([1,1,1],{tex:CM.tid,at:2,dbl:1}),[0])}   // item invisível: só serve para o Rust calcular a matriz do grupo
// ---- PNG/GIF do modelo custom: desenha na GPU (fora da tela, com suavização) e entrega os pixels ao Rust
const CF=new Map();
function cfFor(S){let f=CF.get(S);if(f)return f;
 if(CF.size>6){CF.forEach(o=>{gl.deleteFramebuffer(o.a);gl.deleteFramebuffer(o.b);gl.deleteRenderbuffer(o.c);gl.deleteRenderbuffer(o.d);gl.deleteRenderbuffer(o.e)});CF.clear()}
 const c1=gl.createRenderbuffer(),d1=gl.createRenderbuffer(),c2=gl.createRenderbuffer(),a=gl.createFramebuffer(),b=gl.createFramebuffer();
 gl.bindRenderbuffer(gl.RENDERBUFFER,c1);gl.renderbufferStorageMultisample(gl.RENDERBUFFER,4,gl.RGBA8,S,S);
 gl.bindRenderbuffer(gl.RENDERBUFFER,d1);gl.renderbufferStorageMultisample(gl.RENDERBUFFER,4,gl.DEPTH_COMPONENT24,S,S);
 gl.bindFramebuffer(gl.FRAMEBUFFER,a);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.RENDERBUFFER,c1);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,d1);
 gl.bindRenderbuffer(gl.RENDERBUFFER,c2);gl.renderbufferStorage(gl.RENDERBUFFER,gl.RGBA8,S,S);
 gl.bindFramebuffer(gl.FRAMEBUFFER,b);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.RENDERBUFFER,c2);
 gl.bindFramebuffer(gl.FRAMEBUFFER,null);f={a,b,c:c1,d:d1,e:c2};CF.set(S,f);return f}
function custRender(S,ax,ay,zoom,lp){const f=cfFor(S),P=rparams(camMode==='p',ax,ay,zoom,lp);
 gl.bindFramebuffer(gl.FRAMEBUFFER,f.a);drawGL(S,S,P);
 gl.bindFramebuffer(gl.READ_FRAMEBUFFER,f.a);gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,f.b);gl.blitFramebuffer(0,0,S,S,0,0,S,S,gl.COLOR_BUFFER_BIT,gl.NEAREST);
 gl.bindFramebuffer(gl.READ_FRAMEBUFFER,f.b);const px=new Uint8Array(S*S*4);gl.readPixels(0,0,S,S,gl.RGBA,gl.UNSIGNED_BYTE,px);gl.bindFramebuffer(gl.FRAMEBUFFER,null);
 const p=f32p(P),o=RS.render(S,S,1,p);RS.dealloc(p,48);const dst=new Uint8Array(RS.memory.buffer,o,S*S*4);   // o buffer do Rust é onde o GIF/PNG leem os pixels
 for(let y=0;y<S;y++){const s=(S-1-y)*S*4,d=y*S*4;for(let x=0;x<S*4;x+=4){const a=px[s+x+3];
  if(a){const q=255/a;dst[d+x]=Math.min(255,px[s+x]*q);dst[d+x+1]=Math.min(255,px[s+x+1]*q);dst[d+x+2]=Math.min(255,px[s+x+2]*q)}else{dst[d+x]=dst[d+x+1]=dst[d+x+2]=0}dst[d+x+3]=a}}
 return o}
$('#cmbtn').onclick=()=>$('#cmf').click();
$('#cmf').onchange=async e=>{const fs=[...e.target.files];e.target.value='';if(!fs.length)return;
 const gf=fs.find(f=>f.name.toLowerCase().endsWith('.glb')),jf=fs.find(f=>f.name.toLowerCase().endsWith('.json'));
 if(!gf){msg('Escolha também o arquivo .glb.');return}
 try{CM.parts=parseGLB(await gf.arrayBuffer());CM.name=gf.name;CM.mm={front:130,back:130,spine:13};let fk=null;
  if(jf){const j=JSON.parse(await jf.text()),m=j.larguras_mm;if(m&&m.front>0&&m.back>0&&m.spine>0)CM.mm={front:+m.front,back:+m.back,spine:+m.spine};const fc=j.faces&&Object.keys(j.faces).find(q=>j.faces[q]==='frente');if(fc)fk=fc}
  cmFace(CM.parts,fk);
  $('#cmname').textContent=gf.name+(jf?' + calibração':'');document.querySelector('[name=type][value=custom]').checked=true;selCap('type');$('#cmrow').style.display='flex';
  st.type='custom';defaults();sched();goA(.6);tx=0;msg('Modelo carregado: '+gf.name+(CM.parts.some(cmArt)?'':'  (não achei um material "Arte": a imagem não vai aparecer)'))}
 catch(er){msg('Não consegui abrir o modelo: '+er)}};
