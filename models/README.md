# Modelos 3D

## factory/: modelos de fábrica

Exportados do próprio app (botão "Exportar modelo 3D (.glb)"), em **metros, com o eixo Y para cima**.
Estão aqui para você abrir no Blender, estudar as medidas ou usar de base para um modelo novo.
O app **não lê** esses arquivos: ele usa os modelos que já estão dentro do motor (`src/engine/engine.wasm`).

| Arquivo | Caixa | Peças | Triângulos | Tamanho (L × A × P) |
|---|---|---|---|---|
| `dvd-ps2.glb` | DVD / PS2, 13 mm | 4 | 1322 | 135 × 190 × 13 mm |
| `slim.glb` | Slim, 7 mm | 4 | 1322 | 135 × 190 × 7 mm |
| `cd-jewel.glb` | CD jewel case | 19 | 296 | 142 × 125 × 11 mm |
| `cr-dvd.glb` | C.R DVD | 2 | 592 | 133 × 190 × 13 mm |

Os materiais saem como "Material 1, 2, 3...", sem o nome "Arte": para calibrar um deles, renomeie o material da arte para **Arte** no Blender.
Os arquivos já trazem a imagem de exemplo ("SUA CAPA AQUI") embutida.

## examples/: para testar o calibrador

| Arquivo | O que é |
|---|---|
| `Capa.glb` | Caixa de DVD com os materiais **Plastico** e **Arte** (a mesma geometria do `cr-dvd.glb`). |
| `CD.glb` | Caixa de CD com **Acrilico**, **Plastico**, **Plastico2** e **Art**. A frente aponta para o eixo X. |

Abra um deles em `python3 tools/calibrador_3d.py models/examples/Capa.glb`.
