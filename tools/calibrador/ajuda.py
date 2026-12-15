# -*- coding: utf-8 -*-
"""Balãozinhos de ajuda (Tip) e o texto do manual."""
import tkinter as tk


class Tip:
    """Balãozinho de ajuda ao passar o mouse."""
    def __init__(self, w, text):
        self.w, self.t, self.tw, self.id = w, text, None, None
        w.bind("<Enter>", self.enter, add="+")
        w.bind("<Leave>", self.leave, add="+")
        w.bind("<ButtonPress>", self.leave, add="+")

    def enter(self, e=None):
        self.id = self.w.after(450, self.show)

    def show(self):
        x, y = self.w.winfo_rootx() + 14, self.w.winfo_rooty() + self.w.winfo_height() + 4
        self.tw = tk.Toplevel(self.w)
        self.tw.wm_overrideredirect(True)
        self.tw.wm_geometry("+%d+%d" % (x, y))
        tk.Label(self.tw, text=self.t, bg="#fffbe0", relief="solid", borderwidth=1, justify="left",
                 wraplength=320, padx=6, pady=3).pack()

    def leave(self, e=None):
        if self.id:
            self.w.after_cancel(self.id)
            self.id = None
        if self.tw:
            self.tw.destroy()
            self.tw = None


MANUAL = [
    ("h1", "Manual do Calibrador 3D"),
    ("p", "Este programa prepara um modelo 3D (.glb) para receber a arte da capa no DVD Case Studio 3D. "
          "Ele descobre onde a imagem deve aparecer no modelo (frente, verso e lombada) e grava um novo arquivo já ajustado."),
    ("h2", "Passo a passo rápido", "inicio"),
    ("p", "1. Clique em \"Abrir modelo\" e escolha o seu .glb.\n"
          "2. Escolha o modo (Arte inteira ou Partes separadas).\n"
          "3. Em \"Peças\", marque a(s) peça(s) que recebem a arte. As de material \"Arte\" já vêm marcadas.\n"
          "4. Em \"Faces\", diga o que é cada face: frente, verso, lombada ou sem arte. Confira no 3D: cada face mostra o nome em cima.\n"
          "5. Em \"Posição da arte\", ajuste para os lados, para cima/baixo e o zoom.\n"
          "6. Use \"Testar com uma arte\" para ver a sua imagem no modelo.\n"
          "7. Se algo ficar errado (espelhado, de cabeça para baixo), veja os Ajustes avançados.\n"
          "8. Clique em \"Salvar calibrado\"."),
    ("h2", "Modo", "modo"),
    ("b", "Arte inteira: "), ("p", "a capa toda é uma imagem só (verso | lombada | frente) e você calibra ela como uma peça única. "
          "Os ajustes de posição e zoom mexem em tudo de uma vez, e as partes andam juntas. "
          "Se só existir uma face com arte, a imagem inteira vai nela.\n"),
    ("b", "Partes separadas: "), ("p", "cada parte (frente, verso e lombada) é calibrada sozinha. "
          "A posição, o zoom e o espelhamento de uma parte não mudam as outras."),
    ("h2", "1. Peças que recebem arte", "pecas"),
    ("p", "É a lista das peças (malhas) do arquivo, com o material de cada uma. Marque só as que mostram a imagem. "
          "Segure Ctrl para marcar várias. Peças de materiais protegidos aparecem em cinza e não podem ser marcadas "
          "(veja \"Materiais protegidos\" nos Ajustes avançados). As peças que não recebem arte aparecem em cinza no 3D."),
    ("h2", "2. O que é cada face", "faces"),
    ("p", "Cada peça é dividida em até 6 lados: +X, -X, +Y, -Y, +Z e -Z. O sinal indica para qual lado do eixo a face olha. "
          "Ao lado do nome aparece quantos triângulos a face tem e a porcentagem da área: as faces grandes costumam ser a frente e o verso, e as pequenas a lombada e as bordas.\n"
          "Clique no nome (ou no botão \"ver\") para o 3D girar até aquela face e ela ficar com contorno amarelo.\n"
          "Papéis: frente, verso, lombada ou sem arte. \"Sem arte\" faz a face virar uma peça separada com o material escolhido nos Ajustes avançados (normalmente o plástico). "
          "O botão \"Trocar frente e verso\" inverte os dois."),
    ("h2", "3. Posição da arte", "pos"),
    ("p", "Três controles: deslocar para os lados, deslocar para cima/baixo e zoom. \"Zerar\" volta ao padrão.\n"
          "No modo Arte inteira existe um ajuste só, para a capa toda. No modo Partes separadas, escolha em \"Ajustando\" qual parte quer mexer: frente, verso ou lombada.\n"
          "Zoom acima de 100% aproxima a imagem (mostra menos dela); abaixo de 100% afasta."),
    ("h2", "Testar com uma arte", "teste"),
    ("p", "Carrega uma imagem (PNG ou JPG) e a mostra aplicada no 3D e no atlas, só para conferir. Nada é gravado no modelo. "
          "No modo Arte inteira ou Partes separadas a imagem deve ser a capa aberta: verso | lombada | frente, nessa ordem.\n"
          "O botão \"Arte de teste\" cria uma imagem pronta com os textos FRENTE, VERSO e LOMBADA e uma seta de TOPO: "
          "se o texto aparecer ao contrário ou de cabeça para baixo no 3D, use espelhar ou virar nos Ajustes avançados. "
          "Precisa do Pillow (pip install pillow).\n"
          "Enquanto uma arte está carregada, os nomes sobre as faces ficam escondidos para não cobrir a imagem."),
    ("h2", "Ajustes avançados", "avancado"),
    ("b", "Eixo que aponta para cima: "), ("p", "diz qual eixo do modelo é a altura. Se a arte aparecer deitada ou de lado, tente outro eixo.\n"),
    ("b", "Espelhar / Virar: "), ("p", "espelhar troca esquerda por direita (resolve texto ao contrário); virar troca cima por baixo (resolve arte de cabeça para baixo). Cada papel tem o seu.\n"),
    ("b", "Medidas da arte (mm): "), ("p", "são as larguras de verso, lombada e frente na imagem da capa. Mude se a sua capa for diferente, por exemplo uma lombada mais grossa. "
          "A altura só deixa o atlas com a proporção certa.\n"),
    ("b", "Materiais protegidos: "), ("p", "marque os materiais que nunca devem receber arte (acrílico, plástico...). "
          "As peças desses materiais ficam bloqueadas na lista de peças. Se o modelo tiver um material \"Arte\", os outros já vêm protegidos.\n"),
    ("b", "Material das faces sem arte: "), ("p", "material que as faces marcadas como \"sem arte\" vão receber."),
    ("h2", "O 3D", "d3"),
    ("p", "Arraste com o botão esquerdo para girar, use a roda do mouse para o zoom e os botões \"Ver\" para olhar de frente cada lado. "
          "Só aparece o lado virado para você. Cores: verde = frente, azul = verso, laranja = lombada, vermelho escuro = face da peça de arte que está sem arte, cinza = outras peças. "
          "O indicador no canto mostra os eixos X (vermelho), Y (verde) e Z (azul)."),
    ("h2", "O atlas", "atlas"),
    ("p", "É a imagem da arte vista de frente, com as regiões [verso | lombada | frente]. As linhas mostram onde cada triângulo do modelo cai nessa imagem. "
          "O topo do atlas é o topo da arte. Se a linha de uma face estiver fora da sua região, a calibração está errada. "
          "Marque ou desmarque \"Mostrar atlas\" para escondê-lo e ganhar espaço."),
    ("h2", "4. Salvar", "salvar"),
    ("p", "Grava um novo .glb (o original não é alterado) e um arquivo .calib.json ao lado com as suas escolhas. "
          "Faces com arte recebem o UV novo e as faces sem arte viram uma peça separada."),
    ("h2", "Problemas comuns", "problemas"),
    ("p", "A arte está espelhada: marque \"espelhar\" no papel dela (Ajustes avançados).\n"
          "A arte está de cabeça para baixo: marque \"virar\", ou mude o eixo que aponta para cima.\n"
          "Frente e verso estão trocados: botão \"Trocar frente e verso\".\n"
          "A arte está deslocada: use a Posição da arte.\n"
          "A lombada não aparece: procure pela face pequena (poucos triângulos) clicando nas faces, e escolha \"lombada\".\n"
          "Apareceu arte em uma borda: marque essa face como \"sem arte\".\n"
          "Não consigo marcar uma peça: o material dela está protegido (Ajustes avançados)."),
]
