# -*- coding: utf-8 -*-
"""Calibrador 3D (janela gráfica) para o DVD Case Studio 3D
=======================================================
Prepara um .glb para receber a arte: marque as peças e as faces (frente, verso, lombada), ajuste a
posição, teste com uma imagem e salve o modelo calibrado.

Requisitos: Python 3.8+, tkinter e numpy (Pillow é opcional, só para testar com uma imagem).
    pip install numpy          # Ubuntu/Debian: sudo apt install python3-tk python3-pil
Rodar:
    python3 tools/calibrador_3d.py              # ou:  python3 tools/calibrador_3d.py meu_modelo.glb

O código está dividido em tools/calibrador/:
    constantes.py  tipos do glTF, faces, papéis e cores
    glb.py         ler/gravar .glb e listar as peças
    imagens.py     PNG sem Pillow, fonte e checagem do Pillow
    icones.py      ícones desenhados por código
    ajuda.py       balões de ajuda e texto do manual
    janela.py      a janela (3D, atlas, controles, UV e exportação)
"""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from calibrador.janela import main  # noqa: E402

if __name__ == "__main__":
    main()
