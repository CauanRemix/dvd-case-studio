
const WASM_B64="{{WASM_B64}}";
(async()=>{
/* ============================================================
   NÚCLEO: carrega o motor Rust/WASM e funções de apoio (seletor, canvas, cores)
   ============================================================ */
const RS=(await WebAssembly.instantiate(Uint8Array.from(atob(WASM_B64),c=>c.charCodeAt(0)),{})).instance.exports;
const $=s=>document.querySelector(s),cv=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
const hx=s=>parseInt(s.slice(1),16),hex=n=>[(n>>16&255)/255,(n>>8&255)/255,(n&255)/255],css=s=>hex(hx(s));
const mixc=(n,f)=>{const t=f>0?255:0,a=Math.abs(f),L=v=>Math.round(v+(t-v)*a);return L(n>>16&255)<<16|L(n>>8&255)<<8|L(n&255)};
// muda um slider por código (e avisa o app como se o usuário tivesse arrastado)
const setSlider=(id,v)=>{const e=$(id);e.value=v;e.dispatchEvent(new Event('input'))};
const hexs=n=>'#'+n.toString(16).padStart(6,'0');

