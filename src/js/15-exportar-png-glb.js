/* ============================================================
   EXPORTAR: mensagens, download, gerar PNG e modelo 3D (.glb)
   ============================================================ */
const msg=t=>$('#msg').textContent=t;
async function save(blob,name,u){let dl=null;try{dl=await claude.use('downloads')}catch(e){}
 if(dl){try{await dl.save({filename:name,data:blob});return true}catch(e){if(e&&e.code==='declined')msg('Download cancelado.');else msg('Não deu para baixar aqui ('+((e&&e.code)||'erro')+'). Clique com o botão direito (ou segure) na imagem e salve.');return false}}
 else{const a=document.createElement('a');a.href=u;a.download=name;a.click();return true}}
function addRes(blob,name){const u=URL.createObjectURL(blob),d=document.createElement('div');d.className='card';
 d.innerHTML='<img alt="Resultado 3D"><button class="gel sm" type="button">Baixar '+name+'</button>';d.querySelector('img').src=u;
 d.querySelector('button').onclick=()=>save(blob,name,u);$('#res').prepend(d);closed.delete('resw');$('#resw').hidden=false;tbRefresh();$('#resw').scrollIntoView({block:'nearest'})}
$('#gen').onclick=async()=>{const S=+$('#size').value,z=st.zoom;
  msg('Gerando…');await new Promise(r=>setTimeout(r,40));
  st.zoom=Math.min(z,st.mode==='both'?.9:1.2);const q0=st.q;if(q0!=='h'){st.q='h';buildCase();buildDisc();layout()}
  RS.scene_group(2,0,-shY()*st.zoom,0,1,st.shadow?1:0);
  const o=(st.type==='custom'&&gl&&CM.parts)?custRender(S,tx,ty,st.zoom,tl.v):(()=>{const p=f32p(rparams(camMode==='p',tx,ty,st.zoom,tl.v)),o1=RS.render(S,S,S<=1600?2:1,p);RS.dealloc(p,48);return o1})();
  const c=cv(S,S),x=c.getContext('2d');x.putImageData(new ImageData(new Uint8ClampedArray(RS.memory.buffer.slice(o,o+S*S*4)),S,S),0,0);
  const bb=new Uint32Array(RS.memory.buffer,RS.alpha_bbox(S,S,6),4);let x0=bb[0],y0=bb[1],x1=bb[2],y1=bb[3];
  st.zoom=z;if(q0!=='h'){st.q=q0;dirty=true}resize();
  if(x1<x0){msg('Nada para exportar.');return}
  const pd=12;x0=Math.max(0,x0-pd);y0=Math.max(0,y0-pd);x1=Math.min(S-1,x1+pd);y1=Math.min(S-1,y1+pd);
  const o2=cv(x1-x0+1,y1-y0+1);o2.getContext('2d').drawImage(c,x0,y0,o2.width,o2.height,0,0,o2.width,o2.height);
  o2.toBlob(b=>{addRes(b,'capa-3d-'+(st.mode==='disc'?'disco':st.type==='std'?'padrao':st.type==='cd'?'cd':st.type==='glb'?'modelo3d':st.type==='custom'?'modelo-custom':'slim')+'.png');msg('Pronto! '+o2.width+' × '+o2.height+' px, fundo transparente.')},'image/png')};

// o .glb nao esta na lista de formatos que o site pode baixar direto, entao dentro do Claude ele vai num .zip (empacotado no Rust)
async function exportGLB(){
 const btn=$('#expglb');btn.disabled=true;msg('Montando o modelo 3D…');
 try{
  const n=RS.export_begin();
  for(let i=0;i<n;i++){const id=RS.export_tex_id(i),c=texCv.get(id);if(!c)continue;
   const blob=await new Promise(r=>c.toBlob(r,'image/png')),ab=new Uint8Array(await blob.arrayBuffer()),p=RS.alloc(ab.length);
   new Uint8Array(RS.memory.buffer,p,ab.length).set(ab);RS.export_png(id,p,ab.length);RS.dealloc(p,ab.length)}
  const len=RS.export_finish(),pp=RS.res_ptr(),glb=new Uint8Array(RS.memory.buffer.slice(pp,pp+len));
  const blob=new Blob([glb],{type:'model/gltf-binary'}),name='caixa-'+(st.type==='glb'?'cr-dvd':st.type)+'.glb';
  let dlc=null;try{dlc=await claude.use('downloads')}catch(e){}
  let ok;if(dlc){const zn=name.replace(/\.glb$/,'.zip'),nm=new TextEncoder().encode(name),a=RS.alloc(nm.length),b=RS.alloc(glb.length);
   new Uint8Array(RS.memory.buffer,a,nm.length).set(nm);new Uint8Array(RS.memory.buffer,b,glb.length).set(glb);
   const zl=RS.make_zip(a,nm.length,b,glb.length);RS.dealloc(a,nm.length);RS.dealloc(b,glb.length);
   const zp=RS.res_ptr(),zb=new Blob([new Uint8Array(RS.memory.buffer.slice(zp,zp+zl))],{type:'application/zip'});
   ok=await save(zb,zn,URL.createObjectURL(zb));if(ok)msg('Baixei '+zn+'. Descompacte para pegar o '+name+' (em metros, Y para cima).')}
  else{ok=await save(blob,name,URL.createObjectURL(blob));if(ok)msg('Modelo exportado: '+name+' (em metros, Y para cima).')}
 }catch(e){msg('Não consegui exportar o modelo: '+(e&&e.message||e))}
 btn.disabled=false}
$('#expglb').onclick=exportGLB;

