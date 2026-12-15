/* ============================================================
   TEMAS: fundo animado e troca de tema (Aero, PS2, Wii, Xbox)
   ============================================================ */
// ---------- temas ----------
const bg=$('#bg'),bx=bg.getContext('2d');let skin='aero',bgDirty=true;
const rnd=(()=>{let a=7;return()=>(a=a*16807%2147483647)/2147483647})();
const cols=Array.from({length:48},()=>({x:rnd(),w:.012+rnd()*.035,h:.15+rnd()*.55,p:rnd()*6.28,s:.25+rnd()*.5,a:.12+rnd()*.25}));
const rrect=(x,y,w,h,r)=>{bx.beginPath();bx.moveTo(x+r,y);bx.arcTo(x+w,y,x+w,y+h,r);bx.arcTo(x+w,y+h,x,y+h,r);bx.arcTo(x,y+h,x,y,r);bx.arcTo(x,y,x+w,y,r);bx.closePath()};
function bgSize(){bg.width=innerWidth;bg.height=innerHeight;bgDirty=true}addEventListener('resize',bgSize);bgSize();
function drawBg(t){if(skin==='aero')return;const W=bg.width,H=bg.height;bx.clearRect(0,0,W,H);let g;
 if(skin==='ps2'){g=bx.createLinearGradient(0,0,0,H);g.addColorStop(0,'#01020a');g.addColorStop(1,'#0c1a4a');bx.fillStyle=g;bx.fillRect(0,0,W,H);
  g=bx.createRadialGradient(W/2,H*.85,0,W/2,H*.85,W*.6);g.addColorStop(0,'rgba(70,110,255,.28)');g.addColorStop(1,'rgba(70,110,255,0)');bx.fillStyle=g;bx.fillRect(0,0,W,H);
  const base=H*.84;
  cols.forEach(c=>{const x=c.x*W,w=c.w*W,hh=(c.h+Math.sin(t*c.s+c.p)*.1)*H*.8;let q=bx.createLinearGradient(0,base-hh,0,base);q.addColorStop(0,'rgba(180,205,255,'+c.a+')');q.addColorStop(1,'rgba(50,80,220,'+c.a*.15+')');bx.fillStyle=q;bx.fillRect(x,base-hh,w,hh);
   bx.fillStyle='rgba(220,235,255,'+c.a*.7+')';bx.fillRect(x,base-hh,w,2);
   q=bx.createLinearGradient(0,base,0,base+hh*.35);q.addColorStop(0,'rgba(90,130,255,'+c.a*.3+')');q.addColorStop(1,'rgba(90,130,255,0)');bx.fillStyle=q;bx.fillRect(x,base,w,hh*.35)});ps2fx(t,W,H)}
 else if(skin==='wii'){g=bx.createLinearGradient(0,0,0,H);g.addColorStop(0,'#f7f9fb');g.addColorStop(1,'#dde6ec');bx.fillStyle=g;bx.fillRect(0,0,W,H);
  const tw=W*.21,th=H*.22,gx=W*.02,gy=H*.03,ox=(W-(4*tw+3*gx))/2,oy=(H-(3*th+2*gy))/2-H*.03,sel=Math.floor(t/2)%12;
  for(let j=0;j<3;j++)for(let i=0;i<4;i++){const x=ox+i*(tw+gx),y=oy+j*(th+gy);bx.save();bx.shadowColor='rgba(100,130,150,.28)';bx.shadowBlur=14;bx.shadowOffsetY=4;bx.fillStyle='rgba(255,255,255,.8)';rrect(x,y,tw,th,16);bx.fill();bx.restore();
   bx.lineWidth=j*4+i===sel?4:1.5;bx.strokeStyle=j*4+i===sel?'rgba(60,170,240,'+(.55+.3*Math.sin(t*3))+')':'rgba(176,194,206,.7)';rrect(x,y,tw,th,16);bx.stroke()}}
 else{bx.fillStyle='#020402';bx.fillRect(0,0,W,H);
  for(let k=0;k<3;k++){const cx=W*(.3+.25*k+.08*Math.sin(t*.3+k*2)),cy=H*(.4+.2*Math.cos(t*.25+k));g=bx.createRadialGradient(cx,cy,0,cx,cy,W*.4);g.addColorStop(0,'rgba(80,210,40,.22)');g.addColorStop(1,'rgba(80,210,40,0)');bx.fillStyle=g;bx.fillRect(0,0,W,H)}
  for(let k=0;k<4;k++){bx.beginPath();bx.moveTo(0,H);for(let x=0;x<=W;x+=12)bx.lineTo(x,H*(.62+.07*k)+Math.sin(x*.006+t*(.3+.1*k)+k*1.7)*H*.05);bx.lineTo(W,H);bx.fillStyle='rgba(70,190,40,'+(.07+.02*k)+')';bx.fill()}
  const z=Math.min(W,H)*.28;bx.save();bx.translate(W*.78,H*.45);bx.lineCap='round';
  [[.09,'rgba(120,235,60,.10)'],[.02,'rgba(200,255,140,.14)']].forEach(([lw,cl])=>{bx.lineWidth=Math.min(W,H)*lw;bx.strokeStyle=cl;bx.beginPath();bx.moveTo(-z,-z);bx.lineTo(z,z);bx.moveTo(z,-z);bx.lineTo(-z,z);bx.stroke()});bx.restore();xbfx(t,W,H)}}
function ps2fx(t,W,H){
 for(let i=0;i<7;i++){const x0=W*(.08+.84*((i*37%7)/7)),y0=H*(.12+.42*((i*53%11)/11))+Math.sin(t*.5+i)*14,s=24+(i%3)*14,a=t*.35+i,ox=Math.cos(a)*s*.45,oy=Math.sin(a)*s*.45;
  bx.lineWidth=1.2;bx.strokeStyle='rgba(190,215,255,.45)';bx.fillStyle='rgba(120,160,255,.10)';
  bx.beginPath();bx.rect(x0+ox,y0+oy,s,s);bx.fill();bx.stroke();
  bx.beginPath();[[0,0],[s,0],[s,s],[0,s]].forEach(([dx,dy])=>{bx.moveTo(x0+dx,y0+dy);bx.lineTo(x0+ox+dx,y0+oy+dy)});bx.stroke();
  bx.beginPath();bx.rect(x0,y0,s,s);bx.fill();bx.stroke()}
 for(let i=0;i<14;i++){const ph=i*.9,sp=.25+(i%5)*.07,rx=W*(.16+(i%4)*.07),ry=H*(.07+(i%3)*.03),cx=W*(.5+.06*Math.sin(i)),cy=H*(.42+.05*(i%4));
  for(let k=3;k>=0;k--){const a=t*sp+ph-k*.07,x=cx+Math.cos(a)*rx,y=cy+Math.sin(a)*ry,z=(Math.sin(a)+1)/2,r=(2+z*4.5)*(1-k*.1),al=(1-k/4)*(.35+z*.5),g=bx.createRadialGradient(x,y,0,x,y,r*4);
   g.addColorStop(0,'rgba(255,255,255,'+al+')');g.addColorStop(.25,'rgba(150,190,255,'+al*.6+')');g.addColorStop(1,'rgba(80,120,255,0)');bx.fillStyle=g;bx.beginPath();bx.arc(x,y,r*4,0,7);bx.fill()}}}
function xbfx(t,W,H){const r=Math.min(W,H)*.16,x=W*.16+Math.sin(t*.3)*12,y=H*.68+Math.cos(t*.4)*10;let g=bx.createRadialGradient(x-r*.3,y-r*.35,r*.05,x,y,r);
 g.addColorStop(0,'rgba(220,255,190,.55)');g.addColorStop(.5,'rgba(90,200,40,.28)');g.addColorStop(1,'rgba(20,90,10,.15)');bx.fillStyle=g;bx.beginPath();bx.arc(x,y,r,0,7);bx.fill();
 bx.strokeStyle='rgba(170,255,110,.35)';bx.lineWidth=2;bx.stroke();bx.save();bx.translate(x,y);bx.rotate(t*.2);bx.scale(1,.28);bx.beginPath();bx.arc(0,0,r*1.35,0,7);bx.strokeStyle='rgba(150,255,90,.3)';bx.stroke();bx.restore()}
const rmo=matchMedia('(prefers-reduced-motion:reduce)').matches;
let lastBg=0;(function bl(t){const an=st.anim&&!rmo;if((an&&t-lastBg>66)||bgDirty){lastBg=t;drawBg(an?t/1000:0);bgDirty=false}requestAnimationFrame(bl)})(0);
function setSkin(s){skin=s;bgDirty=true;document.body.dataset.skin=s;try{localStorage.setItem('skin',s)}catch(e){}}
document.querySelectorAll('[name=skin]').forEach(r=>r.onchange=()=>setSkin(r.value));
try{const s0=localStorage.getItem('skin');if(['ps2','wii','xbox'].includes(s0)){setSkin(s0);document.querySelector('[name=skin][value='+s0+']').checked=true}}catch(e){}

