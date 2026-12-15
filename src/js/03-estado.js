/* ============================================================
   ESTADO: tudo o que o usuário escolhe (st) e variáveis de imagem
   ============================================================ */
const st={type:'std',mode:'case',only:false,ss:47,sw:5,zoom:1.2,shadow:false,br:1,gl:.35,dpos:'back',dz:1,dx:0,dy:0,fz:1,fx:0,fy:0,holo:true,src:'one',fit:'stretch',mar:false,q:'m',lazy:true,f30:false,anim:true,ha:.3,hs:.85,cc:'#0b0d12',hc:'rainbow'};
let haloM=null,wrapImg=null,discImg=null,partF=null,partS=null,partB=null,wrapCanvas=null,ty=.6,tx=0,dirty=true;
const D=()=>dims().sp;   // largura da lombada (arte)

