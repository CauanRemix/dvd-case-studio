/* ============================================================
   RENDERIZAÇÃO NA GPU (WebGL2): shaders, texturas e malhas na placa de vídeo
   ============================================================ */
// ================= GPU (WebGL2): o Rust prepara a cena, a placa de vídeo desenha =================
const cvEl=$('#cv'),texMeta=new Map(),glT=new Map();
const VS=`#version 300 es
in vec3 aP;in vec3 aN;in vec2 aT;
uniform mat4 uVP,uM;uniform mat3 uNM;
out vec3 vW;out vec3 vN;out vec2 vT;
void main(){vec4 w=uM*vec4(aP,1.);vW=w.xyz;vN=uNM*aN;vT=aT;gl_Position=uVP*w;}`;
const FS=`#version 300 es
precision highp float;
in vec3 vW;in vec3 vN;in vec2 vT;
uniform vec3 uCol,uSpec,uEye;uniform float uOp,uShin,uAT,uAmb;
uniform float uMatOn,uMatK,uMatShin,uMatSp;uniform vec2 uTile;uniform sampler2D uNrm,uSpm;
uniform bool uBasic,uDbl,uPersp,uOpaque,uHasTex,uFlip,uFace;
uniform sampler2D uTex;uniform vec3 uLD[3],uLC[3];uniform float uLI[3];
out vec4 o;
vec3 enc(vec3 c){c=clamp(c,0.,1.);return mix(c*12.92,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c));}
vec3 pn(vec3 N,vec3 p,vec2 uv,vec3 m){vec3 dp1=dFdx(p),dp2=dFdy(p);vec2 du1=dFdx(uv),du2=dFdy(uv);vec3 a=cross(dp2,N),b=cross(N,dp1);vec3 T=a*du1.x+b*du2.x,B=a*du1.y+b*du2.y;float iv=inversesqrt(max(max(dot(T,T),dot(B,B)),1e-12));return normalize(mat3(T*iv,B*iv,N)*m);}
void main(){
 vec3 N=normalize(vN),V=uPersp?normalize(uEye-vW):vec3(0.,0.,1.);
 if(uFace&&dot(N,V)<0.){if(!uDbl)discard;N=-N;}
 vec3 alb=uCol;float a=uOp;
 if(uHasTex){vec2 t=vT;if(uFlip)t.y=1.-t.y;vec4 tx=texture(uTex,t);alb*=tx.rgb;a*=tx.a;}
 float sh=uShin,sk=1.;
 if(uMatOn>0.){vec2 mu=vT*uTile;vec3 nm=texture(uNrm,mu).xyz*2.-1.;nm.xy*=uMatK;nm.z=max(nm.z,.2);N=pn(N,vW,mu,nm);sk=uMatSp*mix(1.,texture(uSpm,mu).r*2.,min(uMatK,1.));sh=uMatShin;}
 if(uAT>0.&&a<uAT)discard;
 vec3 rgb=alb;
 if(!uBasic){vec3 diff=vec3(uAmb),sp=vec3(0.);
  for(int i=0;i<3;i++){vec3 L=normalize(uLD[i]);float nl=max(dot(N,L),0.);
   if(nl>0.){float irr=uLI[i]*nl;diff+=irr*uLC[i];vec3 H=normalize(L+V);float nh=max(dot(N,H),0.),lh=max(dot(L,H),0.);
    float f=pow(1.-lh,5.),d=.25*(sh*.5+1.)*pow(nh,sh)*irr;sp+=(uSpec+(1.-uSpec)*f)*d*uLC[i]*sk;}}
  rgb=alb*diff+sp;}
 rgb=enc(rgb);
 if(uOpaque){float m=min(a,1.);o=vec4(rgb*m,m);}else o=vec4(rgb,a);
}`;
function mkProg(g){const sh=(t,src)=>{const o=g.createShader(t);g.shaderSource(o,src);g.compileShader(o);if(!g.getShaderParameter(o,g.COMPILE_STATUS)){console.warn(g.getShaderInfoLog(o));return null}return o};
 const v=sh(g.VERTEX_SHADER,VS),f=sh(g.FRAGMENT_SHADER,FS);if(!v||!f)return null;const p=g.createProgram();g.attachShader(p,v);g.attachShader(p,f);
 g.bindAttribLocation(p,0,'aP');g.bindAttribLocation(p,1,'aN');g.bindAttribLocation(p,2,'aT');g.linkProgram(p);
 if(!g.getProgramParameter(p,g.LINK_STATUS)){console.warn(g.getProgramInfoLog(p));return null}return p}
let gl=null,prog=null;
try{const tg=document.createElement('canvas').getContext('webgl2');
 const di=tg&&tg.getExtension('WEBGL_debug_renderer_info'),rn=di?String(tg.getParameter(di.UNMASKED_RENDERER_WEBGL)):'';
 if(tg&&!/swiftshader|llvmpipe|softpipe|software|basic render/i.test(rn)&&mkProg(tg)){gl=cvEl.getContext('webgl2',{alpha:true,premultipliedAlpha:true,antialias:true});if(gl)prog=mkProg(gl);if(!prog)gl=null}}catch(e){gl=null}
const cx2=gl?null:cvEl.getContext('2d');
if(gl)Object.assign(PR,{m:1.25,h:2});
const U={};if(gl)['VP','M','NM','Col','Spec','Eye','Op','Shin','AT','Amb','Basic','Dbl','Persp','Opaque','HasTex','Flip','Face','Tex','LD','LC','LI','MatOn','MatK','MatShin','MatSp','Tile','Nrm','Spm'].forEach(n=>U[n]=gl.getUniformLocation(prog,'u'+n));
function glTex(id){let t=glT.get(id);if(t)return t;const c=texCv.get(id),m=texMeta.get(id);if(!c||!m)return null;
 const d=c.getContext('2d').getImageData(0,0,c.width,c.height);t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);
 gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);
 gl.texImage2D(gl.TEXTURE_2D,0,m.srgb?gl.SRGB8_ALPHA8:gl.RGBA8,c.width,c.height,0,gl.RGBA,gl.UNSIGNED_BYTE,d.data);gl.generateMipmap(gl.TEXTURE_2D);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
 const an=gl.getExtension('EXT_texture_filter_anisotropic');if(an)gl.texParameterf(gl.TEXTURE_2D,an.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(8,gl.getParameter(an.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
 glT.set(id,t);return t}
let gVer=-1;const gMesh=new Map();
function glMesh(i){let m=gMesh.get(i);if(m)return m;const n=RS.mesh_nverts(i),ni=RS.mesh_nidx(i),vao=gl.createVertexArray();gl.bindVertexArray(vao);
 const buf=(ptr,len,loc,sz)=>{const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(RS.memory.buffer,ptr,len),gl.STATIC_DRAW);gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,sz,gl.FLOAT,false,0,0);return b};
 const bs=[buf(RS.mesh_pos_ptr(i),n*3,0,3),buf(RS.mesh_nor_ptr(i),n*3,1,3),buf(RS.mesh_uv_ptr(i),n*2,2,2)];let ib=null;
 if(ni){ib=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint32Array(RS.memory.buffer,RS.mesh_idx_ptr(i),ni),gl.STATIC_DRAW)}
 gl.bindVertexArray(null);m={vao,n,ni,bs,ib};gMesh.set(i,m);return m}

