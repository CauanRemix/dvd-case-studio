/* ============================================================
   ÍCONES: caixas e ângulos desenhados em SVG, legendas, botão de câmera
   ============================================================ */
const ANG={'0.6,0':'3/4 frente','0,0':'Frente','-0.55,0':'3/4 direita','1.5708,0':'Lombada','2.59,0':'Costas 3/4 (lombada)','3.1416,0':'Costas','3.69,0':'Costas 3/4'};
function boxSvg(yaw,o){o=o||{};const w=o.w||10,h=o.h||14,d=o.d||4,c=Math.cos(yaw),s=Math.sin(yaw),k=Math.min(19/h,19/(w*Math.abs(c)+d*Math.abs(s)));
 const F=[['f',-w/2,d/2,w/2,d/2,0,1],['b',w/2,-d/2,-w/2,-d/2,0,-1],['s',-w/2,-d/2,-w/2,d/2,-1,0],['r',w/2,d/2,w/2,-d/2,1,0]];let out='';const P=(x,z)=>x*c+z*s;
 F.forEach(([n,x1,z1,x2,z2,nx,nz])=>{if(-nx*s+nz*c<=.02)return;const xa=P(x1,z1)*k+12,xb=P(x2,z2)*k+12,t=12-h*k/2,bt=12+h*k/2,op=o.clear?(n==='f'?.3:.18):(n==='f'?.9:n==='s'?.6:n==='b'?.3:.5);
  out+='<polygon points="'+xa+','+t+' '+xb+','+t+' '+xb+','+bt+' '+xa+','+bt+'" fill="currentColor" fill-opacity="'+op+'" stroke="currentColor" stroke-width="1" stroke-linejoin="round"/>';
  if(n==='b')[.35,.5,.65].forEach(f=>{out+='<path d="M'+(xa+(xb-xa)*.2)+' '+(t+(bt-t)*f)+'H'+(xa+(xb-xa)*.8)+'" stroke="currentColor" stroke-width=".9" opacity=".7"/>'});
  if(n==='s'){out+='<path d="M'+(xa+xb)/2+' '+(t+2)+'V'+(bt-2)+'" stroke="currentColor" stroke-width=".9" opacity=".8"/>'}
  if(n==='f'&&o.clear)out+='<rect x="'+(Math.min(xa,xb)+1.2)+'" y="'+(t+1.5)+'" width="'+(Math.abs(xb-xa)-2.4)+'" height="'+(bt-t-3)+'" fill="currentColor" fill-opacity=".6"/>'});
 return '<svg viewBox="0 0 24 24" aria-hidden="true">'+out+'</svg>'}
const SV=b=>'<svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor" stroke="currentColor">'+b+'</svg>';
const ICN={disc:SV('<circle cx="12" cy="12" r="9.5" fill-opacity=".25"/><circle cx="12" cy="12" r="3.4" fill="none"/><circle cx="12" cy="12" r="1.1"/>'),
 back:SV('<circle cx="15" cy="11.5" r="7.5" fill-opacity=".28"/><rect x="3.5" y="3.5" width="10.5" height="17" rx="1.2" fill-opacity=".85"/>'),
 front:SV('<rect x="2.5" y="3" width="10.5" height="17" rx="1.2" fill-opacity=".6"/><circle cx="14.5" cy="14.5" r="7" fill-opacity=".35"/><circle cx="14.5" cy="14.5" r="1.3" stroke="none"/>'),
 side:SV('<rect x="1.5" y="4" width="8.5" height="16" rx="1.2" fill-opacity=".8"/><circle cx="17" cy="14" r="6.5" fill-opacity=".3"/><circle cx="17" cy="14" r="1.2" stroke="none"/>')};
const ICONS={type:{std:()=>boxSvg(.6,{w:10,h:14,d:4}),slim:()=>boxSvg(.6,{w:10,h:14,d:2}),cd:()=>boxSvg(.6,{w:13,h:11.5,d:3.5,clear:1}),glb:()=>boxSvg(.6,{w:10,h:14,d:4.5}),custom:()=>boxSvg(.6,{w:10,h:14,d:3})},mode:{case:()=>boxSvg(.6,{w:10,h:14,d:4}),disc:()=>ICN.disc,both:()=>ICN.back},dpos:{back:()=>ICN.back,front:()=>ICN.front,side:()=>ICN.side}};
const LBL={type:{std:'DVD / PS2 · 13 mm',slim:'Slim · 7 mm',cd:'C.R CD jewel',glb:'C.R DVD',custom:'Meu modelo (.glb)'},mode:{case:'Só a caixa',disc:'Só o disco',both:'Caixa + disco'},dpos:{back:'Disco atrás da caixa',front:'Disco na frente da caixa',side:'Disco ao lado da caixa'}};
Object.keys(ICONS).forEach(g=>{document.querySelectorAll('[name='+g+']').forEach(i=>{const l=i.closest('label'),n=LBL[g][i.value];l.classList.add('ic');l.title=n;i.setAttribute('aria-label',n);l.querySelector('span').innerHTML=ICONS[g][i.value]()});
 const row=document.querySelector('[name='+g+']').closest('.row'),cp=document.createElement('small');cp.className='cap selcap';cp.dataset.g=g;row.insertAdjacentElement('afterend',cp)});
function selCap(g){const i=document.querySelector('[name='+g+']:checked'),c=document.querySelector('.selcap[data-g='+g+']');if(c&&i)c.textContent=i.getAttribute('aria-label')}
['type','mode','dpos'].forEach(selCap);
addEventListener('change',e=>{if(e.target&&e.target.name)selCap(e.target.name)});
document.querySelectorAll('[data-a]').forEach(b=>{const n=ANG[b.dataset.a]||b.textContent.trim(),yaw=+b.dataset.a.split(',')[0];b.classList.add('ic2');b.title=n;b.setAttribute('aria-label',n);b.innerHTML=boxSvg(yaw);b.addEventListener('click',()=>{$('#angcap').textContent=n})});
const fl=$('#flip');fl.classList.add('ic2');fl.textContent='↻';fl.title='Virar 180° (ver a contra-capa)';fl.setAttribute('aria-label','Virar 180°');
const camBtn=$('#camBtn'),CAMI={p:SV('<path d="M3 19L8 6H16L21 19Z" fill="none" stroke-width="1.6" stroke-linejoin="round"/><path d="M5.5 12.5H18.5M4.2 15.7H19.8M10.7 6L9.2 19M13.3 6L14.8 19" fill="none" stroke-width="1.1"/>'),o:SV('<rect x="5" y="5" width="14" height="14" fill="none" stroke-width="1.6"/><path d="M5 9.7H19M5 14.3H19M9.7 5V19M14.3 5V19" fill="none" stroke-width="1.1"/>')};
function setCam(m){camMode=m;camBtn.innerHTML=CAMI[m];camBtn.setAttribute('aria-pressed',m==='o');camBtn.title=m==='o'?'Câmera ortográfica (chapada). Clique para perspectiva':'Câmera em perspectiva (3D). Clique para ortográfica';$('#vplbl').textContent=m==='o'?'Ortográfica':'Perspectiva'}
camBtn.addEventListener('pointerdown',e=>e.stopPropagation());camBtn.onclick=()=>setCam(camMode==='p'?'o':'p');setCam('p');

