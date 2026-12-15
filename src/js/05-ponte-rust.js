/* ============================================================
   PONTE COM O RUST: cria texturas e malhas no motor (mkTex, add, kill)
   ============================================================ */
const f32p=a=>{const p=RS.alloc(a.length*4);new Float32Array(RS.memory.buffer,p,a.length).set(a);return p};
const texCv=new Map(),gTex=[[],[],[]];
function mkTex(c,g,srgb=true,flip=true){const w=c.width,h=c.height,d=c.getContext('2d').getImageData(0,0,w,h).data,p=RS.alloc(d.length);
  new Uint8Array(RS.memory.buffer,p,d.length).set(d);const id=RS.tex_create(p,w,h,(srgb?1:0)|(flip?2:0));RS.dealloc(p,d.length);gTex[g].push(id);texCv.set(id,c);texMeta.set(id,{srgb,flip});return id}
function kill(g){RS.scene_clear(g);gTex[g].forEach(id=>{RS.tex_free(id);texCv.delete(id);texMeta.delete(id);if(glT.has(id)){gl.deleteTexture(glT.get(id));glT.delete(id)}});gTex[g]=[]}
const MT=(c,o={})=>[c[0],c[1],c[2],o.tex??-1,o.shin??30,...(o.spec||[.0667,.0667,.0667]),o.op??1,(o.dbl?1:0)|(o.tr?2:0)|((o.dw??1)?4:0)|(o.basic?8:0)|(o.gloss?16:0),o.at??0,o.ord??0];
const LC=(p=[0,0,0],rx=0,ry=0,s=[1,1,1])=>[...p,rx,ry,...s];
function add(kind,g,loc,mat,geo){const a=[...loc,...mat,...geo],p=f32p(a);RS.scene_add(kind,g,p,a.length);RS.dealloc(p,a.length*4)}
const shT=(()=>{const c=cv(256,256),x=c.getContext('2d'),g=x.createRadialGradient(128,128,0,128,128,128);g.addColorStop(0,'rgba(0,30,60,.55)');g.addColorStop(1,'rgba(0,30,60,0)');x.fillStyle=g;x.fillRect(0,0,256,256);return mkTex(c,2,false,true)})();
const glossT=(()=>{const c=cv(64,256),x=c.getContext('2d'),g=x.createLinearGradient(0,0,64,256);g.addColorStop(0,'rgba(255,255,255,.3)');g.addColorStop(.38,'rgba(255,255,255,.04)');g.addColorStop(.5,'rgba(255,255,255,0)');g.addColorStop(.62,'rgba(255,255,255,.1)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,64,256);
 x.globalCompositeOperation='destination-out';const fd=(x0,y0,x1,y1,rx,ry,rw,rh)=>{const k=x.createLinearGradient(x0,y0,x1,y1);k.addColorStop(0,'rgba(0,0,0,1)');k.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=k;x.fillRect(rx,ry,rw,rh)};
 fd(0,0,6,0,0,0,6,256);fd(64,0,58,0,58,0,6,256);fd(0,0,0,12,0,0,64,12);fd(0,256,0,244,0,244,64,12);x.globalCompositeOperation='source-over';return mkTex(c,2,false,true)})();
add(1,2,LC([0,0,0],-Math.PI/2),MT([1,1,1],{tex:shT,basic:1,tr:1,dw:0}),[320,260]);

