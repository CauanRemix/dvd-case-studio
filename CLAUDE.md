# DVD Case Studio 3D: guia para o Claude

Gerador de capas 3D de DVD/CD. Interface em **português do Brasil**: mensagens, rótulos e comentários novos devem ficar em português.

## Estrutura (resumo; o README tem a árvore completa)
- `src/html/`, `src/css/`, `src/js/`: o app, em pedaços numerados. `build.py` junta tudo e gera `index.html`.
  **Rode `python3 build.py` depois de qualquer edição em `src/`. Nunca edite o `index.html` direto.**
- `src/js/` é um único bloco `(async()=>{ ... })()` partido em arquivos: o `01-nucleo.js` abre, o `23-arranque.js` fecha.
  Todos compartilham as mesmas variáveis (não são módulos ES). Mantenha a ordem dos números. A linha
  `const WASM_B64="{{WASM_B64}}"` em `01-nucleo.js` é um marcador do build: **não mexa nela**.
- `src/engine/engine.wasm`: motor Rust compilado. **Não existe código Rust neste repositório.**
- `models/factory/`: os 4 modelos de fábrica em .glb (só referência, o app não lê esses arquivos). `models/examples/`: modelos para testar o calibrador.
- `tools/calibrador_3d.py` (lançador) e `tools/calibrador/` (módulos): calibrador de `.glb` em Python + Tkinter + numpy (Pillow é opcional).

## Como o app desenha
- O motor Rust (`RS`) calcula cena, matrizes e faz o render por software (usado para PNG/GIF dos modelos de fábrica).
- A prévia usa WebGL2 (`drawGL`, em `04-gpu-webgl.js` e `11-render-laco.js`) lendo os dados da cena do Rust.
- **Meu modelo (.glb)** (`07-meu-modelo-glb.js`): `parseGLB` lê o arquivo; `drawCustom` desenha as malhas na GPU usando a matriz de um
  item invisível que o Rust calcula; `custRender` captura a GPU num framebuffer (MSAA) e entrega os pixels ao buffer do Rust,
  para PNG e GIF funcionarem.
- Cada botão de grupo (`type`, `mode`, `dpos`) precisa de uma entrada em `ICONS` e `LBL` (`18-icones.js`). Faltando uma, o app quebra na inicialização.

## Verificações antes de entregar
1. `python3 build.py` e checar a sintaxe do JS gerado (comando no README).
2. Abrir o `index.html` num navegador e conferir o console: erro de inicialização deixa o 3D vazio.
3. Calibrador: `python3 -m pyflakes tools/` (instale com `pip install pyflakes`) e abrir a janela com um modelo de `models/examples/`.

## Convenções
- Edições pequenas e pontuais; não reescreva arquivos inteiros.
- Não usar emoji colorido na interface do Tkinter (pode travar o Tk em alguns Linux); ícones são desenhados por código (`tools/calibrador/icones.py`).
- Preservar o comportamento dos modelos de fábrica (DVD, Slim, CD, C.R DVD) ao mexer no modelo próprio.
