# DVD Case Studio 3D

Gerador de capas 3D de DVD / CD / PS2 direto no navegador. Você envia a arte da capa, escolhe a caixa,
ajusta ângulo, luz e acabamento, e baixa um **PNG com fundo transparente** ou um **GIF girando**.
Também aceita **modelos 3D próprios** (`.glb`), preparados com o calibrador que vem junto.

## Estrutura do projeto

```
index.html                  App pronto, num arquivo só (GERADO pelo build.py; é o que o GitHub Pages publica)
build.py                    Junta os arquivos de src/ e gera o index.html

src/
  html/                     A página, em pedaços (ordem = número no nome)
    00-head.html              <head>, metadados e o lugar do CSS ({{STYLE}})
    10-icones-svg.html        filtros/ícones SVG usados na interface
    20-header.html            cabeçalho, faixa de aviso e seletor de tema
    30-painel-controle.html   painel de controle (caixa, acabamento, imagem, disco, luz, desempenho, botões)
    40-visualizacao-3d.html   janela da visualização 3D
    50-resultados.html        lista de PNGs/GIFs gerados
    60-rodape.html            rodapé e barra de tarefas
    70-dialogo-como-usar.html janela "Como usar"
    71-dialogo-info.html      janela de informações
    72-dialogo-gif.html       janela "GIF girando"
    99-script.html            onde entra o JavaScript ({{SCRIPT}})
  css/                      Estilos
    01-base.css  02-janelas.css  03-controles.css  04-palco-3d.css  05-gif-girando.css  06-temas.css  07-modos.css
  js/                       JavaScript do app (um arquivo por assunto, na ordem de execução)
    01-nucleo  02-configuracao  03-estado  04-gpu-webgl  05-ponte-rust  06-modelos-medidas
    07-meu-modelo-glb  08-modelos-caixa  09-modelos-disco  10-cena  11-render-laco  12-angulo-zoom
    13-enviar-imagens  14-controles  15-exportar-png-glb  16-exportar-gif  17-temas  18-icones
    19-luz  20-janelas  21-desempenho  22-ajuda  23-arranque
  engine/engine.wasm        Motor Rust já compilado (cena, render por software, PNG/GIF). O código Rust não está aqui.

models/
  factory/                  Os 4 modelos de fábrica do app, exportados em .glb (veja models/README.md)
  examples/                 Modelos de exemplo para testar o calibrador (Capa.glb e CD.glb)

tools/
  calibrador_3d.py          Lançador do calibrador gráfico
  calibrador/               Código do calibrador, em módulos (constantes, glb, imagens, icones, ajuda, janela)
```

## Rodando o app

Abra o `index.html` no navegador (precisa de WebGL2). Para publicar, qualquer hospedagem estática serve,
por exemplo o **GitHub Pages**: *Settings → Pages → Deploy from a branch → `main` / root*.

## Desenvolvimento

Edite os arquivos de `src/` e gere o app de novo:

```bash
python3 build.py                                   # recria o index.html
python3 - <<'PY'                                   # confere a sintaxe do JavaScript gerado
import re
s = open('index.html', encoding='utf-8').read()
open('/tmp/app.js', 'w', encoding='utf-8').write(max(re.findall(r'<script(?![^>]*src)[^>]*>(.*?)</script>', s, re.S), key=len))
PY
node --check /tmp/app.js
```

Não edite o `index.html` à mão: ele é sobrescrito a cada build. Faça commit do `src/` e do `index.html` gerado.

**Importante:** todos os arquivos de `src/js/` fazem parte de um mesmo bloco `(async()=>{ ... })()`; o primeiro abre
e o último (`23-arranque.js`) fecha. Eles compartilham as mesmas variáveis, por isso a ordem dos números importa.

## Usando um modelo 3D próprio

1. Faça o modelo no Blender (ou similar) com um material chamado **Arte** (ou *Art*) na parte que recebe a imagem. Exporte em `.glb`.
2. Rode o calibrador:
   ```bash
   pip install numpy            # Ubuntu/Debian: sudo apt install python3-tk python3-pil
   python3 tools/calibrador_3d.py
   ```
3. No calibrador: abra o `.glb`, marque as peças que recebem arte, diga o que é cada face (frente, verso, lombada ou sem arte),
   ajuste a posição se precisar e use **Testar com uma arte** para conferir. Clique em **Salvar calibrado**.
   Isso grava um `.glb` novo e um `.calib.json` ao lado.
4. No app, escolha **Meu modelo (.glb)** e selecione o `.glb` calibrado (e, se quiser, o `.calib.json` junto).

O botão **Manual** dentro do calibrador explica cada controle. Os modelos de `models/examples/` servem para testar.

## Limitações conhecidas

- O app assume que a altura do modelo é o eixo **Y**.
- O botão "Exportar modelo 3D (.glb)" não funciona para o modelo próprio.
- O código-fonte do motor Rust não está neste repositório: só o WebAssembly compilado (`src/engine/engine.wasm`).
- No modelo próprio, o PNG e o GIF são capturados da GPU (WebGL), não do motor Rust; podem sair um pouco diferentes dos modelos de fábrica.

## Licença

Defina aqui a licença do projeto.
