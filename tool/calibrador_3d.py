#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Calibrador 3D  -  prepara um .glb para o DVD Case Studio 3D
============================================================
Janela simples (sem terminal):
  1. Abrir .glb  ->  o modelo aparece em 3D (arraste com o mouse para girar, roda do mouse = zoom).
  2. Marque as peças que recebem arte (as de material "Arte" já vêm marcadas).
  3. Para cada FACE (+X, -X, +Y, -Y, +Z, -Z) escolha: frente, verso, lombada ou "sem arte".
  4. Escolha o modo: "Partes separadas" (contra-capa | lombada | frente) ou "Arte inteira".
  5. Salvar calibrado  ->  grava um novo .glb (e um .calib.json ao lado).

Requisitos: Python 3.8+ com tkinter (já vem no Python do Windows/macOS) e numpy:
    pip install numpy
Rodar:  python calibrador_3d.py   (ou  python calibrador_3d.py meu_modelo.glb)
"""
import base64, copy, json, math, os, struct, sys, zlib
import numpy as np
import tkinter as tk
from tkinter import ttk, filedialog, messagebox

CT = {5120: np.int8, 5121: np.uint8, 5122: np.int16, 5123: np.uint16, 5125: np.uint32, 5126: np.float32}
NC = {"SCALAR": 1, "VEC2": 2, "VEC3": 3, "VEC4": 4, "MAT2": 4, "MAT3": 9, "MAT4": 16}
DIRS = [(0, 1), (0, -1), (1, 1), (1, -1), (2, 1), (2, -1)]
DNAME = ["+X", "-X", "+Y", "-Y", "+Z", "-Z"]
ROLES = ["sem arte", "frente", "verso", "lombada"]
RKEY = {"sem arte": None, "frente": "front", "verso": "back", "lombada": "spine"}
RCOL = {None: "#8a4a4a", "front": "#3fae6a", "back": "#4a7fd0", "spine": "#e6962f"}
NEUTRAL = "#5d6370"


# ------------------------------------------------------------------ GLB (leitura / escrita)
def load_glb(path):
    d = open(path, "rb").read()
    if d[:4] != b"glTF":
        raise ValueError("Este arquivo não é um .glb válido.")
    off, js, binc = 12, None, b""
    while off < len(d):
        ln, tp = struct.unpack("<II", d[off:off + 8])
        ch = d[off + 8:off + 8 + ln]
        off += 8 + ln
        if tp == 0x4E4F534A:
            js = json.loads(ch.decode("utf-8"))
        elif tp == 0x004E4942:
            binc = ch
    if js is None:
        raise ValueError("O .glb não tem bloco JSON.")
    return js, bytearray(binc)


def save_glb(path, g, b):
    while len(b) % 4:
        b.append(0)
    g["buffers"][0]["byteLength"] = len(b)
    g["buffers"][0].pop("uri", None)
    j = json.dumps(g, separators=(",", ":")).encode("utf-8")
    j += b" " * ((4 - len(j) % 4) % 4)
    out = struct.pack("<4sII", b"glTF", 2, 20 + len(j) + 8 + len(b))
    out += struct.pack("<II", len(j), 0x4E4F534A) + j + struct.pack("<II", len(b), 0x004E4942) + bytes(b)
    open(path, "wb").write(out)


def read_raw(g, b, i):
    a = g["accessors"][i]
    n, dt, cnt = NC[a["type"]], np.dtype(CT[a["componentType"]]), a["count"]
    if "bufferView" not in a:
        return np.zeros((cnt, n), dt)
    bv = g["bufferViews"][a["bufferView"]]
    size = dt.itemsize * n
    stride = bv.get("byteStride") or size
    start = bv.get("byteOffset", 0) + a.get("byteOffset", 0)
    raw = np.frombuffer(bytes(b), dtype=np.uint8, count=stride * (cnt - 1) + size, offset=start)
    rows = np.lib.stride_tricks.as_strided(raw, (cnt, size), (stride, 1))
    return rows.copy().view(dt).reshape(cnt, n)


def read_float(g, b, i):
    arr = read_raw(g, b, i)
    if g["accessors"][i].get("normalized"):
        arr = arr / float(np.iinfo(arr.dtype).max)
    return arr.astype(np.float64)


def add_accessor(g, b, data, like=None, ctype=5126, typ="VEC2", normalized=False, minmax=False):
    if like is not None:
        ctype, typ, normalized = like["componentType"], like["type"], like.get("normalized", False)
    data = np.ascontiguousarray(data.astype(CT[ctype]))
    while len(b) % 4:
        b.append(0)
    g.setdefault("bufferViews", []).append({"buffer": 0, "byteOffset": len(b), "byteLength": data.nbytes, "target": 34962})
    b.extend(data.tobytes())
    acc = {"bufferView": len(g["bufferViews"]) - 1, "componentType": ctype, "count": len(data), "type": typ}
    if normalized:
        acc["normalized"] = True
    if minmax:
        acc["min"], acc["max"] = data.min(0).tolist(), data.max(0).tolist()
    g.setdefault("accessors", []).append(acc)
    return len(g["accessors"]) - 1


def node_matrix(n):
    if "matrix" in n:
        return np.array(n["matrix"], float).reshape(4, 4).T
    x, y, z, w = n.get("rotation", [0, 0, 0, 1])
    R = np.array([[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)],
                  [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)],
                  [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]])
    M = np.eye(4)
    M[:3, :3] = R * np.array(n.get("scale", [1, 1, 1]))
    M[:3, 3] = n.get("translation", [0, 0, 0])
    return M


def collect_parts(g, b):
    """Todas as primitivas de triângulos, com posição no espaço do mundo e a face (±X/±Y/±Z) de cada triângulo."""
    parts, seen = [], set()

    def walk(i, P):
        n = g["nodes"][i]
        M = P @ node_matrix(n)
        if "mesh" in n and n["mesh"] not in seen:
            seen.add(n["mesh"])
            m = g["meshes"][n["mesh"]]
            for pi, p in enumerate(m["primitives"]):
                at = p["attributes"]
                if p.get("mode", 4) != 4 or "POSITION" not in at:
                    continue
                pos = read_float(g, b, at["POSITION"])
                w = (np.c_[pos, np.ones(len(pos))] @ M.T)[:, :3]
                idx = read_raw(g, b, p["indices"]).reshape(-1).astype(np.int64) if "indices" in p else np.arange(len(pos))
                tri = idx.reshape(-1, 3)
                P3 = w[tri]
                fn = np.cross(P3[:, 1] - P3[:, 0], P3[:, 2] - P3[:, 0])
                if "NORMAL" in at:
                    nv = read_float(g, b, at["NORMAL"]) @ np.linalg.inv(M[:3, :3])
                    fv = nv[tri].mean(1)
                    sgn_src = np.where(np.abs(fv).max(1, keepdims=True) > 1e-12, fv, fn)
                else:
                    sgn_src = fn
                dom = np.argmax(np.abs(fn), 1)
                neg = sgn_src[np.arange(len(tri)), dom] < 0
                mi = p.get("material")
                parts.append(dict(id=len(parts), mesh=n["mesh"], prim=pi, tri=tri, P3=P3, area=np.linalg.norm(fn, axis=1) / 2,
                                  grp=dom * 2 + neg.astype(int), matidx=mi,
                                  mat=g["materials"][mi].get("name", "") if mi is not None else "",
                                  name="%s.%d" % (m.get("name") or "mesh%d" % n["mesh"], pi)))
        for c in n.get("children", []):
            walk(c, M)

    for r in g["scenes"][g.get("scene", 0)]["nodes"]:
        walk(r, np.eye(4))
    return parts


# ------------------------------------------------------------------ interface
def png_bytes(arr):
    """RGBA uint8 (h,w,4) -> bytes PNG (sem precisar de Pillow)."""
    h, w, _ = arr.shape
    a = np.zeros((h, w * 4 + 1), np.uint8)
    a[:, 1:] = arr.reshape(h, -1)

    def chunk(t, d):
        return struct.pack(">I", len(d)) + t + d + struct.pack(">I", zlib.crc32(t + d) & 0xFFFFFFFF)
    return (b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", struct.pack(">IIBBBBB", w, h, 8, 6, 0, 0, 0)) +
            chunk(b"IDAT", zlib.compress(a.tobytes(), 1)) + chunk(b"IEND", b""))


def need_pil():
    try:
        import PIL.Image  # noqa
        return True
    except ImportError:
        messagebox.showinfo("Falta o Pillow", "Para testar com uma arte, instale o Pillow:\n\n"
                            "  pip install pillow\n\nou, no Ubuntu/Debian:\n\n  sudo apt install python3-pil")
        return False


def get_font(size):
    from PIL import ImageFont
    for f in ("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", "C:/Windows/Fonts/arialbd.ttf",
              "/System/Library/Fonts/Supplemental/Arial Bold.ttf", "/Library/Fonts/Arial Bold.ttf"):
        try:
            return ImageFont.truetype(f, size)
        except OSError:
            pass
    try:
        return ImageFont.load_default(size)
    except TypeError:
        return ImageFont.load_default()


ICON_FG = "#2f6db5"


def draw_icon(c, kind, bg, fg=ICON_FG):
    """Ícones simples desenhados com linhas (sem emoji, funcionam em qualquer sistema)."""
    def L(*a, w=2):
        c.create_line(*a, fill=fg, width=w)
    if kind == "layers":
        for dy in (12, 7, 2):
            c.create_polygon(2, dy + 5, 11, dy, 20, dy + 5, 11, dy + 10, outline=fg, fill=bg, width=2)
    elif kind == "cube":
        c.create_polygon(11, 2, 19, 6, 19, 15, 11, 20, 3, 15, 3, 6, outline=fg, fill=bg, width=2)
        L(11, 11, 11, 20)
        L(11, 11, 3, 6)
        L(11, 11, 19, 6)
    elif kind == "faces":
        c.create_rectangle(2, 3, 20, 19, outline=fg, width=2)
        L(8, 3, 8, 19)
        L(13, 3, 13, 19)
    elif kind == "move":
        L(11, 3, 11, 19)
        L(3, 11, 19, 11)
        for pts in ((11, 1, 8, 5, 14, 5), (11, 21, 8, 17, 14, 17), (1, 11, 5, 8, 5, 14), (21, 11, 17, 8, 17, 14)):
            c.create_polygon(*pts, fill=fg, outline=fg)
    elif kind == "image":
        c.create_rectangle(2, 4, 20, 18, outline=fg, width=2)
        c.create_oval(5, 7, 9, 11, fill=fg, outline=fg)
        c.create_polygon(3, 17, 9, 12, 13, 15, 16, 12, 19, 17, fill=fg, outline=fg)
    elif kind == "gear":
        for k in range(8):
            a = k * math.pi / 4
            L(11 + 6 * math.cos(a), 11 + 6 * math.sin(a), 11 + 9.5 * math.cos(a), 11 + 9.5 * math.sin(a), w=3)
        c.create_oval(5, 5, 17, 17, outline=fg, width=2)
        c.create_oval(9, 9, 13, 13, outline=fg, width=2)
    elif kind == "save":
        c.create_rectangle(3, 3, 19, 19, outline=fg, width=2)
        c.create_rectangle(6, 3, 15, 8, fill=fg, outline=fg)
        c.create_rectangle(6, 12, 16, 19, outline=fg, width=2)
    elif kind == "folder":
        c.create_polygon(2, 5, 9, 5, 11, 8, 20, 8, 20, 18, 2, 18, outline=fg, fill=bg, width=2)
    elif kind == "book":
        c.create_rectangle(4, 3, 18, 19, outline=fg, width=2)
        L(8, 3, 8, 19)
        L(10, 8, 16, 8, w=1)
        L(10, 12, 16, 12, w=1)
    elif kind == "lock":
        c.create_rectangle(5, 10, 17, 19, fill=fg, outline=fg)
        c.create_arc(7, 3, 15, 14, start=0, extent=180, style="arc", outline=fg, width=2)
    elif kind == "help":
        c.create_oval(1, 1, 21, 21, fill=fg, outline=fg)
        c.create_text(11, 11, text="?", fill="white", font=("", 10, "bold"))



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


class App:
    def __init__(self, root):
        self.root = root
        root.title("Calibrador 3D - DVD Case Studio")
        root.geometry("%dx%d" % (min(1360, root.winfo_screenwidth() - 30), min(800, root.winfo_screenheight() - 90)))
        self.g = self.b = None
        self.parts = []
        self.path = ""
        self.yaw, self.pitch, self.zoom = -0.6, 0.45, 1.0
        self.hl = None
        self.busy = False
        self.mode = tk.StringVar(value="inteira")
        self.up = tk.IntVar(value=1)
        self.roles = [tk.StringVar(value="sem arte") for _ in range(6)]
        self.flips = {k: (tk.BooleanVar(), tk.BooleanVar()) for k in ("front", "back", "spine")}
        self.mm = {"back": tk.StringVar(value="130"), "spine": tk.StringVar(value="13"), "front": tk.StringVar(value="130")}
        self.nomat = tk.StringVar()
        self.alt = tk.StringVar(value="184")
        self.show_atlas = tk.BooleanVar(value=True)
        self.adv_open = False
        self.block = {}
        self.xf = {k: [0.0, 0.0, 1.0] for k in ("all", "front", "back", "spine")}
        self.xsel = tk.StringVar(value="front")
        self.sx, self.sy, self.sz = tk.DoubleVar(value=0), tk.DoubleVar(value=0), tk.DoubleVar(value=100)
        self.tx, self.ty, self.tz = tk.StringVar(), tk.StringVar(), tk.StringVar()
        self._loading = False
        self.tex = self.tex_pil = self._img = self._aimg = self._after = None
        self.fast = False
        self.status = tk.StringVar(value="Abra um arquivo .glb para começar.")
        self._build()

    # ---- montagem da janela
    def icon(self, parent, kind, size=22):
        bg = ttk.Style().lookup("TFrame", "background") or "#d9d9d9"
        c = tk.Canvas(parent, width=size, height=size, bg=bg, highlightthickness=0)
        draw_icon(c, kind, bg)
        return c

    def _build(self):
        root = self.root
        st = ttk.Style()
        st.configure("Step.TLabel", font=("", 11, "bold"))
        st.configure("Hint.TLabel", foreground="#666", font=("", 9))
        st.configure("Big.TButton", font=("", 10, "bold"), padding=6)

        def tbtn(parent, kind, text, cmd, side="left", padx=(0, 10)):
            f = ttk.Frame(parent)
            ic = self.icon(f, kind)
            ic.pack(side="left", padx=(2, 4))
            ic.bind("<Button-1>", lambda e: cmd())
            ttk.Button(f, text=text, command=cmd, style="Big.TButton").pack(side="left")
            f.pack(side=side, padx=padx)

        top = ttk.Frame(root, padding=(10, 8))
        top.pack(fill="x")
        tbtn(top, "folder", "Abrir modelo (.glb)…", self.open)
        tbtn(top, "save", "Salvar calibrado…", self.save)
        tbtn(top, "book", "Manual", self.manual, side="right", padx=(10, 0))
        ck = ttk.Checkbutton(top, text="Mostrar atlas", variable=self.show_atlas, command=self.toggle_atlas)
        ck.pack(side="right", padx=16)
        Tip(ck, "Mostra ou esconde o atlas (a imagem da arte dividida).")
        root.bind("<F1>", lambda e: self.manual())
        ttk.Separator(root).pack(fill="x")
        ttk.Label(root, textvariable=self.status, relief="sunken", anchor="w", padding=(8, 2)).pack(side="bottom", fill="x")

        body = ttk.Frame(root)
        body.pack(fill="both", expand=True)
        body.columnconfigure(1, weight=1)
        body.rowconfigure(0, weight=1)

        # coluna da esquerda (rolável)
        lw = ttk.Frame(body)
        lw.grid(row=0, column=0, sticky="ns")
        cvl = tk.Canvas(lw, width=372, highlightthickness=0)
        sb = ttk.Scrollbar(lw, orient="vertical", command=cvl.yview)
        cvl.configure(yscrollcommand=sb.set)
        sb.pack(side="right", fill="y")
        cvl.pack(side="left", fill="y")
        left = ttk.Frame(cvl, padding=(10, 8, 6, 8))
        cvl.create_window((0, 0), window=left, anchor="nw", width=362)
        left.bind("<Configure>", lambda e: cvl.configure(scrollregion=cvl.bbox("all")))

        def wheel(e):
            if str(e.widget).startswith(str(cvl)):
                cvl.yview_scroll(-1 if (e.num == 4 or e.delta > 0) else 1, "units")
        for ev in ("<MouseWheel>", "<Button-4>", "<Button-5>"):
            root.bind_all(ev, wheel, add="+")

        def step(parent, kind, titulo, dica, key=None):
            f = ttk.Frame(parent)
            f.pack(fill="x", pady=(0, 12))
            h = ttk.Frame(f)
            h.pack(fill="x")
            self.icon(h, kind).pack(side="left", padx=(0, 6))
            ttk.Label(h, text=titulo, style="Step.TLabel").pack(side="left")
            if key:
                hc = self.icon(h, "help", 20)
                hc.pack(side="right")
                hc.config(cursor="hand2")
                hc.bind("<Button-1>", lambda e: self.manual(key))
                Tip(hc, "Abrir a ajuda desta etapa no manual")
            if dica:
                ttk.Label(f, text=dica, style="Hint.TLabel", wraplength=340, justify="left").pack(anchor="w", pady=(2, 4))
            return f

        f0 = step(left, "layers", "Modo", "Como a arte será calibrada no modelo.", "modo")
        r1 = ttk.Radiobutton(f0, text="Arte inteira  (a capa toda num bloco só)", variable=self.mode, value="inteira", command=self.on_mode)
        r2 = ttk.Radiobutton(f0, text="Partes separadas  (cada parte sozinha)", variable=self.mode, value="partes", command=self.on_mode)
        r1.pack(anchor="w")
        r2.pack(anchor="w")
        Tip(r1, "A imagem é a capa aberta (verso | lombada | frente). Os ajustes de posição valem para tudo junto.")
        Tip(r2, "Cada parte tem o seu próprio ajuste de posição, zoom e espelhamento, sem mexer nas outras.")

        f1 = step(left, "cube", "1   Peças que recebem arte", "Clique nas peças onde a imagem aparece. As de material Arte já vêm marcadas. Ctrl marca várias.", "pecas")
        self.lb = tk.Listbox(f1, selectmode="multiple", height=4, exportselection=False, activestyle="none")
        self.lb.pack(fill="x")
        self.lb.bind("<<ListboxSelect>>", lambda e: self.on_select())

        f2 = step(left, "faces", "2   O que é cada face", "Escolha frente, verso, lombada ou sem arte. Clique no nome da face para vê-la no 3D.", "faces")
        self.rows = []
        for d in range(6):
            r = ttk.Frame(f2)
            r.pack(fill="x", pady=2)
            sw = tk.Label(r, width=2, bg="#999")
            sw.pack(side="left", padx=(0, 6))
            lab = ttk.Label(r, text=DNAME[d], width=18, cursor="hand2")
            lab.pack(side="left")
            lab.bind("<Button-1>", lambda e, d=d: self.highlight(d))
            cb = ttk.Combobox(r, values=ROLES, textvariable=self.roles[d], state="readonly", width=9)
            cb.pack(side="left")
            cb.bind("<<ComboboxSelected>>", lambda e: self.refresh())
            ttk.Button(r, text="ver", width=5, command=lambda d=d: self.highlight(d)).pack(side="left", padx=(4, 0))
            self.rows.append((lab, cb, sw))
        sbtn = ttk.Button(f2, text="Trocar frente e verso", command=self.swap)
        sbtn.pack(anchor="w", pady=(6, 0))
        Tip(sbtn, "Inverte os papéis: o que era frente vira verso e vice-versa.")

        fp = step(left, "move", "3   Posição da arte", "Desloque ou aumente a imagem sobre o modelo. Em Arte inteira vale para a capa toda; em Partes separadas escolha a parte.", "pos")
        rr = ttk.Frame(fp)
        rr.pack(fill="x", pady=(0, 4))
        ttk.Label(rr, text="Ajustando:").pack(side="left", padx=(0, 4))
        self.xrb = {}
        for k, nome in (("all", "Arte toda"), ("front", "Frente"), ("back", "Verso"), ("spine", "Lombada")):
            rb = ttk.Radiobutton(rr, text=nome, variable=self.xsel, value=k, command=self.load_xf)
            rb.pack(side="left", padx=2)
            self.xrb[k] = rb

        def slider(label, var, lo, hi, txt, tip):
            r = ttk.Frame(fp)
            r.pack(fill="x", pady=1)
            ttk.Label(r, text=label, width=11).pack(side="left")
            sc = ttk.Scale(r, from_=lo, to=hi, variable=var, command=lambda v: self.on_slide())
            sc.pack(side="left", fill="x", expand=True, padx=4)
            ttk.Label(r, textvariable=txt, width=6).pack(side="left")
            Tip(sc, tip)
        slider("← →  lados", self.sx, -50, 50, self.tx, "Desloca a arte para a esquerda ou para a direita.")
        slider("↑ ↓  altura", self.sy, -50, 50, self.ty, "Desloca a arte para cima ou para baixo.")
        slider("Zoom", self.sz, 50, 200, self.tz, "Acima de 100% aproxima a imagem; abaixo, afasta.")
        zb = ttk.Button(fp, text="Zerar", command=self.reset_xf, width=8)
        zb.pack(anchor="w", pady=(4, 0))

        ft = step(left, "image", "Testar com uma arte  (opcional)", "Veja uma imagem no modelo para conferir se ficou certa. "
                  "A imagem deve ser a capa aberta: verso | lombada | frente.", "teste")
        rt = ttk.Frame(ft)
        rt.pack(fill="x")
        b1 = ttk.Button(rt, text="Escolher imagem…", command=self.load_tex)
        b2 = ttk.Button(rt, text="Arte de teste", command=self.make_test)
        b3 = ttk.Button(rt, text="Tirar", command=self.clear_tex, width=6)
        for b_ in (b1, b2, b3):
            b_.pack(side="left", padx=(0, 4))
        Tip(b1, "Carrega uma imagem (PNG/JPG) só para visualizar. Nada é gravado no modelo.")
        Tip(b2, "Cria uma imagem com textos e setas. Mostra na hora se algo está espelhado ou de cabeça para baixo.")

        f3 = ttk.Frame(left)
        f3.pack(fill="x", pady=(0, 12))
        h3 = ttk.Frame(f3)
        h3.pack(fill="x")
        self.icon(h3, "gear").pack(side="left", padx=(0, 6))
        self.adv_btn = ttk.Button(h3, text="▸  Ajustes avançados (se a arte sair errada)", command=self.toggle_adv)
        self.adv_btn.pack(side="left", fill="x", expand=True)
        hc = self.icon(h3, "help", 20)
        hc.pack(side="right", padx=(6, 0))
        hc.config(cursor="hand2")
        hc.bind("<Button-1>", lambda e: self.manual("avancado"))
        Tip(hc, "Abrir a ajuda desta etapa no manual")
        self.adv = ttk.Frame(f3, padding=(6, 8, 0, 0))
        ttk.Label(self.adv, text="Use só se a arte sair espelhada, deitada ou de cabeça para baixo.", style="Hint.TLabel",
                  wraplength=340).pack(anchor="w", pady=(0, 6))
        r = ttk.Frame(self.adv)
        r.pack(fill="x")
        ttk.Label(r, text="Eixo que aponta para cima:").pack(side="left")
        for i, t in enumerate("XYZ"):
            ttk.Radiobutton(r, text=t, variable=self.up, value=i, command=self.refresh).pack(side="left", padx=4)
        Tip(r, "Qual eixo do modelo é a altura. Se a arte aparecer deitada, troque.")
        for key, nome in (("front", "Frente"), ("back", "Verso"), ("spine", "Lombada")):
            r = ttk.Frame(self.adv)
            r.pack(fill="x", pady=1)
            ttk.Label(r, text=nome, width=9).pack(side="left")
            c1 = ttk.Checkbutton(r, text="espelhar ↔", variable=self.flips[key][0], command=self.refresh)
            c2 = ttk.Checkbutton(r, text="virar ↕", variable=self.flips[key][1], command=self.refresh)
            c1.pack(side="left")
            c2.pack(side="left", padx=8)
            Tip(c1, "Troca esquerda por direita. Resolve texto escrito ao contrário.")
            Tip(c2, "Troca cima por baixo. Resolve arte de cabeça para baixo.")
        ttk.Label(self.adv, text="Medidas da arte (mm)").pack(anchor="w", pady=(8, 2))
        r = ttk.Frame(self.adv)
        r.pack(fill="x")
        for key, lbl in (("back", "verso"), ("spine", "lombada"), ("front", "frente")):
            ttk.Label(r, text=lbl).pack(side="left", padx=(0, 2))
            ttk.Entry(r, textvariable=self.mm[key], width=5).pack(side="left", padx=(0, 8))
            self.mm[key].trace_add("write", lambda *a: self.refresh())
        r = ttk.Frame(self.adv)
        r.pack(fill="x", pady=(4, 0))
        ttk.Label(r, text="altura").pack(side="left", padx=(0, 2))
        ttk.Entry(r, textvariable=self.alt, width=5).pack(side="left")
        self.alt.trace_add("write", lambda *a: self.refresh())
        Tip(r, "Só deixa o atlas com a proporção certa. Não muda o modelo.")

        hb = ttk.Frame(self.adv)
        hb.pack(fill="x", pady=(10, 2))
        self.icon(hb, "lock", 18).pack(side="left", padx=(0, 4))
        ttk.Label(hb, text="Materiais protegidos (não recebem arte)").pack(side="left")
        ttk.Label(self.adv, text="Marque os materiais que nunca devem receber a arte. As peças deles ficam bloqueadas na lista 1.",
                  style="Hint.TLabel", wraplength=340).pack(anchor="w")
        self.blkf = ttk.Frame(self.adv)
        self.blkf.pack(fill="x", padx=(8, 0), pady=(2, 0))
        ttk.Label(self.blkf, text="(abra um modelo)", style="Hint.TLabel").pack(anchor="w")

        r = ttk.Frame(self.adv)
        r.pack(fill="x", pady=(10, 0))
        ttk.Label(r, text="Material das faces sem arte:").pack(side="left")
        self.nomat_cb = ttk.Combobox(r, textvariable=self.nomat, state="readonly", width=14)
        self.nomat_cb.pack(side="left", padx=4)

        fs = ttk.Frame(left)
        fs.pack(fill="x", pady=(4, 0))
        h = ttk.Frame(fs)
        h.pack(fill="x", pady=(0, 4))
        self.icon(h, "save").pack(side="left", padx=(0, 6))
        ttk.Label(h, text="4   Salvar", style="Step.TLabel").pack(side="left")
        ttk.Button(fs, text="Salvar calibrado…", command=self.save, style="Big.TButton").pack(fill="x")

        # centro: 3D
        mid = ttk.Frame(body, padding=(0, 8, 0, 8))
        mid.grid(row=0, column=1, sticky="nsew")
        vb = ttk.Frame(mid)
        vb.pack(fill="x")
        ttk.Label(vb, text="Ver:").pack(side="left")
        for d in range(6):
            ttk.Button(vb, text=DNAME[d], width=4, command=lambda d=d: self.look(d)).pack(side="left", padx=1)
        ttk.Label(vb, text="   arraste = girar · roda = zoom", style="Hint.TLabel").pack(side="left")
        self.cv = tk.Canvas(mid, bg="#1b1e26", highlightthickness=0)
        self.cv.pack(fill="both", expand=True, pady=(4, 0))
        self.cv.bind("<B1-Motion>", self.drag)
        self.cv.bind("<Button-1>", lambda e: setattr(self, "_p", (e.x, e.y)))
        self.cv.bind("<MouseWheel>", lambda e: self.wheel(1.1 if e.delta > 0 else 0.9))
        self.cv.bind("<Button-4>", lambda e: self.wheel(1.1))
        self.cv.bind("<Button-5>", lambda e: self.wheel(0.9))
        self.cv.bind("<Configure>", lambda e: self.draw3d())

        # direita: atlas
        self.atp = ttk.Frame(body, padding=(8, 8, 10, 8), width=300)
        self.atp.grid(row=0, column=2, sticky="ns")
        self.atp.grid_propagate(False)
        ah = ttk.Frame(self.atp)
        ah.pack(fill="x")
        self.icon(ah, "image").pack(side="left", padx=(0, 6))
        ttk.Label(ah, text="Atlas da arte", style="Step.TLabel").pack(side="left")
        hc = self.icon(ah, "help", 20)
        hc.pack(side="right")
        hc.config(cursor="hand2")
        hc.bind("<Button-1>", lambda e: self.manual("atlas"))
        Tip(hc, "Abrir a ajuda do atlas no manual")
        ttk.Label(self.atp, text="Como a imagem da arte é dividida. As linhas mostram onde cada face do modelo cai nela. "
                  "O topo do atlas é o topo da arte.", style="Hint.TLabel", wraplength=280, justify="left").pack(anchor="w", pady=(2, 6))
        self.at = tk.Canvas(self.atp, bg="#1b1e26", highlightthickness=0)
        self.at.pack(fill="both", expand=True)
        self.at.bind("<Configure>", lambda e: self.drawatlas())
        self.on_mode()

    def toggle_atlas(self):
        if self.show_atlas.get():
            self.atp.grid()
        else:
            self.atp.grid_remove()
        self.root.after(30, self.refresh)

    def toggle_adv(self):
        self.adv_open = not self.adv_open
        if self.adv_open:
            self.adv.pack(fill="x")
            self.adv_btn.config(text="▾  Ajustes avançados (se a arte sair errada)")
        else:
            self.adv.pack_forget()
            self.adv_btn.config(text="▸  Ajustes avançados (se a arte sair errada)")

    def manual(self, key=None):
        win = tk.Toplevel(self.root)
        win.title("Manual - Calibrador 3D")
        win.geometry("700x640")
        fr = ttk.Frame(win)
        fr.pack(fill="both", expand=True)
        sb = ttk.Scrollbar(fr)
        sb.pack(side="right", fill="y")
        t = tk.Text(fr, wrap="word", padx=18, pady=14, yscrollcommand=sb.set, font=("", 11), spacing3=4, relief="flat")
        t.pack(side="left", fill="both", expand=True)
        sb.config(command=t.yview)
        t.tag_config("h1", font=("", 17, "bold"), spacing3=10)
        t.tag_config("h2", font=("", 13, "bold"), spacing1=14, spacing3=4, foreground="#1f5fa8")
        t.tag_config("b", font=("", 11, "bold"))
        marks = {}
        for item in MANUAL:
            tag, txt = item[0], item[1]
            if tag == "h2" and len(item) > 2:
                marks[item[2]] = t.index("end-1c")
            t.insert("end", txt + ("\n" if tag in ("h1", "h2") else ""), tag if tag != "p" else ())
            if tag == "p" and not txt.endswith("\n"):
                t.insert("end", "\n")
        t.config(state="disabled")
        if key in marks:
            win.update_idletasks()
            t.yview(marks[key])

    # ---- posição da arte (ajuste por parte ou da arte toda)
    def on_mode(self):
        ins = self.mode.get() == "inteira"
        if ins:
            self.xsel.set("all")
        elif self.xsel.get() == "all":
            self.xsel.set("front")
        for k, rb in self.xrb.items():
            rb.config(state="normal" if (k == "all") == ins else "disabled")
        self.load_xf()
        self.refresh()

    def fmt_xf(self):
        self.tx.set("%+d%%" % round(self.sx.get()))
        self.ty.set("%+d%%" % round(self.sy.get()))
        self.tz.set("%d%%" % round(self.sz.get()))

    def load_xf(self):
        dx, dy, zm = self.xf[self.xsel.get()]
        self._loading = True
        self.sx.set(dx * 100)
        self.sy.set(dy * 100)
        self.sz.set(zm * 100)
        self._loading = False
        self.fmt_xf()

    def on_slide(self):
        if self._loading:
            return
        self.xf[self.xsel.get()] = [self.sx.get() / 100.0, self.sy.get() / 100.0, max(self.sz.get() / 100.0, 0.05)]
        self.fmt_xf()
        self.refresh()

    def reset_xf(self):
        self.xf[self.xsel.get()] = [0.0, 0.0, 1.0]
        self.load_xf()
        self.refresh()

    # ---- abrir / dados
    def open(self, path=None):
        path = path or filedialog.askopenfilename(title="Escolha o modelo", filetypes=[("Modelo 3D", "*.glb")])
        if not path:
            return
        try:
            g, b = load_glb(path)
            parts = collect_parts(g, b)
            if not parts:
                raise ValueError("Não achei malhas de triângulos nesse modelo.")
        except Exception as ex:
            messagebox.showerror("Erro ao abrir", str(ex))
            return
        self.g, self.b, self.parts, self.path = g, b, parts, path
        names = []
        for p in parts:
            if p["mat"] and p["mat"] not in names:
                names.append(p["mat"])
        has_art = any("art" in n.lower() for n in names)
        self.block = {n: tk.BooleanVar(value=has_art and "art" not in n.lower()) for n in names}
        for w in self.blkf.winfo_children():
            w.destroy()
        for n in names:
            ttk.Checkbutton(self.blkf, text=n, variable=self.block[n], command=self.on_block).pack(anchor="w")
        init = {p["id"] for p in parts if "art" in p["mat"].lower() and not self.is_blocked(p)} or \
               {p["id"] for p in parts if not self.is_blocked(p)}
        self.fill_list(init)
        mats = [m.get("name", "mat%d" % i) for i, m in enumerate(g.get("materials", []))]
        self.nomat_cb["values"] = mats
        pick = [m for m in mats if "plast" in m.lower() or "acril" not in m.lower() and "art" not in m.lower()]
        self.nomat.set(pick[0] if pick else (mats[0] if mats else ""))
        allp = np.vstack([p["P3"].reshape(-1, 3) for p in parts])
        self.center = (allp.max(0) + allp.min(0)) / 2
        self.radius = max(np.linalg.norm(allp.max(0) - allp.min(0)) / 2, 1e-9)
        self.on_parts(auto=True)
        fr = [d for d in range(6) if self.roles[d].get() == "frente"]
        self.zoom = 1.0
        self.look(fr[0] if fr else 4, tilt=True)
        self.status.set("Aberto: %s" % os.path.basename(path))

    def is_blocked(self, p):
        v = self.block.get(p["mat"])
        return bool(v and v.get())

    def fill_list(self, keep):
        self._want = set(keep)
        self.lb.delete(0, "end")
        for p in self.parts:
            bl = self.is_blocked(p)
            self.lb.insert("end", "%s  ·  %s  ·  %d faces%s" % (p["name"], p["mat"] or "-", len(p["tri"]), "  (protegida)" if bl else ""))
            self.lb.itemconfig(p["id"], fg="#9a9a9a" if bl else "black")
            if p["id"] in keep and not bl:
                self.lb.selection_set(p["id"])

    def on_block(self):
        self.fill_list(self._want)
        self.on_parts()

    def on_select(self):
        for i in self.lb.curselection():
            if self.is_blocked(self.parts[i]):
                self.lb.selection_clear(i)
        self._want = set(self.lb.curselection()) | {i for i in self._want if self.is_blocked(self.parts[i])}
        self.on_parts()

    def sel(self):
        return [self.parts[i] for i in self.lb.curselection() if not self.is_blocked(self.parts[i])]

    def on_parts(self, auto=False):
        sel = self.sel()
        info = [[0, 0.0] for _ in range(6)]
        for p in sel:
            for d in range(6):
                m = p["grp"] == d
                info[d][0] += int(m.sum())
                info[d][1] += float(p["area"][m].sum())
        tot = sum(i[1] for i in info) or 1
        for d, (lab, cb, sw) in enumerate(self.rows):
            lab.config(text="Face %s  ·  %d tri · %d%%" % (DNAME[d], info[d][0], round(100 * info[d][1] / tot)))
            cb.config(state="readonly" if info[d][0] else "disabled")
            if not info[d][0]:
                self.roles[d].set("sem arte")
        if auto and sel:
            allp = np.vstack([p["P3"].reshape(-1, 3) for p in sel])
            size = allp.max(0) - allp.min(0)
            t = int(np.argmin(size))
            self.up.set(1 if t != 1 else 2)
            for d in range(6):
                self.roles[d].set("sem arte")
            if info[t * 2][0]:
                self.roles[t * 2].set("frente")
            if info[t * 2 + 1][0]:
                self.roles[t * 2 + 1].set("verso")
        self.refresh()

    def swap(self):
        a = [i for i in range(6) if self.roles[i].get() == "frente"]
        b = [i for i in range(6) if self.roles[i].get() == "verso"]
        for i in a:
            self.roles[i].set("verso")
        for i in b:
            self.roles[i].set("frente")
        self.refresh()

    def highlight(self, d):
        self.hl = d
        self.look(d)

    # ---- cálculo do UV
    def regions(self):
        try:
            mm = {k: max(float(v.get().replace(",", ".")), 0.001) for k, v in self.mm.items()}
        except ValueError:
            mm = {"back": 130, "spine": 13, "front": 130}
        tot = sum(mm.values())
        return {"back": (0, mm["back"] / tot), "spine": (mm["back"] / tot, (mm["back"] + mm["spine"]) / tot),
                "front": ((mm["back"] + mm["spine"]) / tot, 1.0)}, mm

    def layout(self):
        """Regiões [verso|lombada|frente] na imagem. Arte inteira com uma face só = imagem toda nela."""
        reg, mm = self.regions()
        used = {RKEY[r.get()] for r in self.roles} - {None}
        single = self.mode.get() == "inteira" and len(used) == 1
        if single:
            reg = dict(reg)
            reg[next(iter(used))] = (0.0, 1.0)
        return reg, mm, single, used

    def compute(self):
        sel = self.sel()
        reg, _, _, _ = self.layout()
        whole = self.mode.get() == "inteira"
        res = {p["id"]: [np.zeros((len(p["tri"]), 3, 2), np.float32), np.full(len(p["tri"]), -1)] for p in sel}
        for d in range(6):
            role = RKEY[self.roles[d].get()]
            if role is None:
                continue
            a, s = DIRS[d]
            n = np.zeros(3)
            n[a] = s
            up = np.zeros(3)
            up[self.up.get()] = 1
            fwd = -n
            right = np.cross(fwd, up)
            if np.linalg.norm(right) < 1e-6:
                up = np.zeros(3)
                up[(a + 1) % 3] = 1
                right = np.cross(fwd, up)
            right /= np.linalg.norm(right)
            upv = np.cross(right, fwd)
            C = [(p["id"], p["grp"] == d) for p in sel if (p["grp"] == d).any()]
            if not C:
                continue
            pts = np.vstack([sel_p["P3"][m].reshape(-1, 3) for pid, m in C for sel_p in [self.parts[pid]]])
            u_all, v_all = pts @ right, pts @ upv
            ulo, uhi, vlo, vhi = u_all.min(), u_all.max(), v_all.min(), v_all.max()
            fu, fv = (x.get() for x in self.flips[role])
            u0, u1 = reg[role]
            dx, dy, zm = self.xf["all" if whole else role]
            for pid, m in C:
                P3 = self.parts[pid]["P3"][m]
                u = (P3 @ right - ulo) / max(uhi - ulo, 1e-12)
                v = 1 - (P3 @ upv - vlo) / max(vhi - vlo, 1e-12)
                if fu:
                    u = 1 - u
                if fv:
                    v = 1 - v
                if whole:        # arte inteira: a capa toda se move junto
                    ua, va = u0 + u * (u1 - u0), v
                    ua, va = (ua - 0.5) / zm + 0.5 - dx, (va - 0.5) / zm + 0.5 - dy
                else:            # partes separadas: cada parte tem o seu ajuste
                    ul, vl = (u - 0.5) / zm + 0.5 - dx, (v - 0.5) / zm + 0.5 - dy
                    ua, va = u0 + ul * (u1 - u0), vl
                res[pid][0][m] = np.stack([ua, va], -1)
                res[pid][1][m] = ("front", "back", "spine").index(role)
        return res

    # ---- desenho
    def refresh(self):
        if not self.parts or self.busy:
            return
        self.uvres = self.compute()
        for d, (lab, cb, sw) in enumerate(self.rows):
            sw.config(bg=RCOL[RKEY[self.roles[d].get()]] if str(cb.cget("state")) != "disabled" else "#cfcfcf")
        self.draw3d()
        self.drawatlas()

    def look(self, d, tilt=False):
        a, s = DIRS[d]
        self.yaw, self.pitch = 0.0, 0.0
        if a == 0:
            self.yaw = -s * math.pi / 2
        elif a == 1:
            self.pitch = s * math.pi / 2
        elif s < 0:
            self.yaw = math.pi
        if tilt:
            self.yaw += 0.45
            self.pitch += 0.25
        self.draw3d()

    def drag(self, e):
        px, py = getattr(self, "_p", (e.x, e.y))
        self.yaw += (e.x - px) * 0.01
        self.pitch += (e.y - py) * 0.01
        self._p = (e.x, e.y)
        self.quick()

    def wheel(self, f):
        self.zoom = min(max(self.zoom * f, 0.3), 6)
        self.quick()

    def quick(self):
        """Enquanto gira, desenha a arte em baixa resolução; ao parar, redesenha nítido."""
        self.fast = self.tex is not None
        self.draw3d()
        if self._after:
            self.root.after_cancel(self._after)
        if self.fast:
            self._after = self.root.after(160, self.settle)

    def settle(self):
        self._after = None
        self.fast = False
        self.draw3d()

    def draw3d(self):
        cv = self.cv
        cv.delete("all")
        W, H = cv.winfo_width(), cv.winfo_height()
        if not self.parts:
            cv.create_text(W / 2, H / 2, text="Abra um .glb", fill="#778", font=("", 14))
            return
        cy, sy, cp, sp = math.cos(self.yaw), math.sin(self.yaw), math.cos(self.pitch), math.sin(self.pitch)
        R = np.array([[1, 0, 0], [0, cp, -sp], [0, sp, cp]]) @ np.array([[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]])
        nrm = np.zeros((6, 3))
        for d, (ax, sg) in enumerate(DIRS):
            nrm[d, ax] = sg
        nv = nrm @ R.T                                   # normais de cada face no espaço da tela
        light = np.array([0.3, 0.5, 0.8]) / 0.99
        sc = min(W, H) * 0.42 / self.radius * self.zoom
        scr = lambda q: (W / 2 + q[0] * sc, H / 2 - q[1] * sc)
        selids = {p["id"] for p in self.sel()}
        other, art, lab, ttris = [], [], {}, []
        uvres = getattr(self, "uvres", {})
        for p in self.parts:
            Q = (p["P3"] - self.center) @ R.T
            z = Q[:, :, 2].mean(1)
            is_art = p["id"] in selids
            for t in np.nonzero(nv[p["grp"], 2] > 0.02)[0]:     # só faces viradas para você
                d = p["grp"][t]
                pts = [c for q in Q[t] for c in scr(q)]
                if not is_art:
                    other.append((z[t], pts))
                    continue
                role = RKEY[self.roles[d].get()]
                sh = 0.6 + 0.4 * max(0.0, float(nv[d] @ light))
                textured = self.tex is not None and role is not None and p["id"] in uvres
                art.append((z[t], pts, RCOL[role], sh, self.hl == d, textured))
                if textured:
                    ttris.append((z[t], pts, uvres[p["id"]][0][t]))
                if role and not textured:
                    c = lab.setdefault(d, [0.0, 0.0, 0])
                    q = Q[t].mean(0)
                    c[0] += q[0]; c[1] += q[1]; c[2] += 1
        for z, pts in sorted(other, key=lambda x: x[0]):
            cv.create_polygon(pts, fill="#2a2f3b", outline="#444b5e")
        hlq = []
        for z, pts, col, sh, hl, textured in sorted(art, key=lambda x: x[0]):
            if textured:
                if hl:
                    hlq.append(pts)
                continue
            r, g_, b_ = (int(col[i:i + 2], 16) for i in (1, 3, 5))
            cv.create_polygon(pts, fill="#%02x%02x%02x" % (int(r * sh), int(g_ * sh), int(b_ * sh)),
                              outline="#ffe14d" if hl else "#101218", width=3 if hl else 1)
        if ttris:
            self.render_tex(ttris, W, H)
        for pts in hlq:
            cv.create_polygon(pts, fill="", outline="#ffe14d", width=3)
        for d, (x, y, n) in lab.items():
            nome = {"front": "FRENTE", "back": "VERSO", "spine": "LOMBADA"}[RKEY[self.roles[d].get()]]
            px, py = scr((x / n, y / n))
            cv.create_text(px + 1, py + 1, text=nome, fill="black", font=("", 13, "bold"))
            cv.create_text(px, py, text=nome, fill="white", font=("", 13, "bold"))
        # legenda
        for i, (col, txt) in enumerate(((RCOL["front"], "frente"), (RCOL["back"], "verso"), (RCOL["spine"], "lombada"),
                                        (RCOL[None], "face da peça de arte sem arte"), ("#2a2f3b", "outras peças"))):
            cv.create_rectangle(10, 10 + i * 18, 22, 22 + i * 18, fill=col, outline="#888")
            cv.create_text(28, 16 + i * 18, text=txt, anchor="w", fill="#ccd", font=("", 9))
        # eixos (X vermelho, Y verde, Z azul)
        ox, oy = 50, H - 45
        for i, (c, nm) in enumerate((("#ff6b6b", "X"), ("#6bff8a", "Y"), ("#6bb0ff", "Z"))):
            e = np.zeros(3)
            e[i] = 1
            q = R @ e
            cv.create_line(ox, oy, ox + q[0] * 32, oy - q[1] * 32, fill=c, width=2, arrow="last")
            cv.create_text(ox + q[0] * 44, oy - q[1] * 44, text=nm + (" ↑cima" if self.up.get() == i else ""), fill=c, font=("", 9, "bold"))

    def render_tex(self, tris, W, H):
        k = 0.5 if self.fast else 1.0
        w, h = max(int(W * k), 2), max(int(H * k), 2)
        buf = np.zeros((h, w, 4), np.uint8)
        th, tw = self.tex.shape[:2]
        for z, pts, UV in sorted(tris, key=lambda x: x[0]):
            S = np.array(pts, float).reshape(3, 2) * k
            x0, y0 = S[0]
            v0, v1 = S[1] - S[0], S[2] - S[0]
            den = v0[0] * v1[1] - v1[0] * v0[1]
            if abs(den) < 1e-9:
                continue
            xa, xb = max(int(S[:, 0].min()), 0), min(int(S[:, 0].max()) + 1, w - 1)
            ya, yb = max(int(S[:, 1].min()), 0), min(int(S[:, 1].max()) + 1, h - 1)
            if xb < xa or yb < ya:
                continue
            X, Y = np.meshgrid(np.arange(xa, xb + 1) + 0.5, np.arange(ya, yb + 1) + 0.5)
            dx, dy = X - x0, Y - y0
            b1 = (dx * v1[1] - v1[0] * dy) / den
            b2 = (v0[0] * dy - dx * v0[1]) / den
            b0 = 1 - b1 - b2
            m = (b0 >= -1e-3) & (b1 >= -1e-3) & (b2 >= -1e-3)
            if not m.any():
                continue
            u = b0[m] * UV[0, 0] + b1[m] * UV[1, 0] + b2[m] * UV[2, 0]
            v = b0[m] * UV[0, 1] + b1[m] * UV[1, 1] + b2[m] * UV[2, 1]
            px = np.clip((u * (tw - 1)).round().astype(int), 0, tw - 1)
            py = np.clip((v * (th - 1)).round().astype(int), 0, th - 1)
            ys, xs = np.nonzero(m)
            buf[ya + ys, xa + xs, :3] = self.tex[py, px]
            buf[ya + ys, xa + xs, 3] = 255
        img = tk.PhotoImage(data=base64.b64encode(png_bytes(buf)).decode())
        if k < 1:
            img = img.zoom(2)
        self._img = img
        self.cv.create_image(0, 0, image=img, anchor="nw")

    def set_tex(self, im):
        self.tex_pil = im
        self.tex = np.asarray(im.convert("RGB"))
        self.refresh()
        self.status.set("Arte de teste carregada (só para visualizar, nada é gravado).")

    def load_tex(self):
        if not need_pil():
            return
        from PIL import Image
        path = filedialog.askopenfilename(title="Escolha a imagem da arte",
                                          filetypes=[("Imagem", "*.png *.jpg *.jpeg *.webp *.bmp"), ("Todos", "*.*")])
        if not path:
            return
        try:
            im = Image.open(path).convert("RGB")
        except Exception as ex:
            messagebox.showerror("Erro ao abrir a imagem", str(ex))
            return
        im.thumbnail((1400, 1400))
        self.set_tex(im)

    def clear_tex(self):
        self.tex = self.tex_pil = None
        self.refresh()

    def make_test(self):
        """Imagem de teste: cores por região, textos e seta de topo (revela espelhamento / de cabeça para baixo)."""
        if not need_pil():
            return
        from PIL import Image, ImageDraw
        reg, mm, single, used = self.layout()
        partes = not single
        wmm = sum(mm.values()) if partes else mm[next(iter(used))]
        sc = 1400.0 / max(wmm, self.altura())
        W, H = int(wmm * sc), int(self.altura() * sc)
        im = Image.new("RGB", (W, H), (40, 44, 56))
        d = ImageDraw.Draw(im)
        zonas = ([("VERSO", reg["back"], (50, 90, 160)), ("LOMBADA", reg["spine"], (190, 120, 40)),
                  ("FRENTE", reg["front"], (45, 140, 80))] if partes else [("ARTE", (0.0, 1.0), (60, 90, 150))])
        for nome, (a, b), col in zonas:
            xa, xb = int(a * W), int(b * W)
            d.rectangle([xa, 0, xb, H], fill=col)
            for i in range(1, 10):                                   # grade
                d.line([xa, H * i // 10, xb, H * i // 10], fill=tuple(min(255, c + 40) for c in col))
            d.rectangle([xa, 0, xb - 1, H - 1], outline=(255, 255, 255), width=3)
            if nome == "LOMBADA":
                f = get_font(max(int((xb - xa) * 0.55), 12))
                tw_, th_ = d.textbbox((0, 0), nome, font=f)[2:]
                t = Image.new("RGBA", (tw_ + 10, th_ + 10), (0, 0, 0, 0))
                ImageDraw.Draw(t).text((5, 0), nome, font=f, fill="white")
                t = t.rotate(-90, expand=True)
                im.paste(t, (xa + (xb - xa - t.width) // 2, int(H * 0.15)), t)
            else:
                f = get_font(max(int((xb - xa) * 0.16), 14))
                tw_, th_ = d.textbbox((0, 0), nome, font=f)[2:]
                d.text((xa + (xb - xa - tw_) // 2, H // 2 - th_ // 2), nome, font=f, fill="white")
                f2 = get_font(max(int((xb - xa) * 0.07), 10))
                d.text((xa + 16, 12), "F  TOPO", font=f2, fill="white")        # a letra F revela espelhamento
                d.polygon([(xa + (xb - xa) // 2, 10), (xa + (xb - xa) // 2 - 22, 52), (xa + (xb - xa) // 2 + 22, 52)], fill="white")
                d.text((xa + 16, H - 12 - th_ // 2), "BASE", font=f2, fill="white", anchor="ls")
        self.set_tex(im)

    def altura(self):
        try:
            return max(float(self.alt.get().replace(",", ".")), 1.0)
        except ValueError:
            return 184.0

    def drawatlas(self):
        at = self.at
        at.delete("all")
        if not self.parts or not self.show_atlas.get():
            return
        W, H = at.winfo_width(), at.winfo_height()
        m = 6
        reg, mm, single, used = self.layout()
        partes = not single
        aspect = (mm[next(iter(used))] if single else sum(mm.values())) / self.altura()
        aw = W - 2 * m
        ah = aw / aspect
        if ah > H - 2 * m:
            ah = H - 2 * m
            aw = ah * aspect
        x0, y0 = (W - aw) / 2, m
        self._aimg = None
        if self.tex_pil is not None:
            from PIL import Image
            rs = self.tex_pil.convert("RGBA").resize((max(int(aw), 2), max(int(ah), 2)))
            self._aimg = tk.PhotoImage(data=base64.b64encode(png_bytes(np.asarray(rs))).decode())
            at.create_image(x0, y0, image=self._aimg, anchor="nw")
        if partes and self._aimg is not None:
            for k, nome in (("back", "VERSO"), ("spine", "LOMBADA"), ("front", "FRENTE")):
                xa, xb = x0 + reg[k][0] * aw, x0 + reg[k][1] * aw
                at.create_rectangle(xa, y0, xb, y0 + ah, outline="#fff")
        elif self._aimg is not None:
            at.create_rectangle(x0, y0, x0 + aw, y0 + ah, outline="#fff")
        elif partes:
            for k, nome in (("back", "VERSO"), ("spine", "LOMBADA"), ("front", "FRENTE")):
                xa, xb = x0 + reg[k][0] * aw, x0 + reg[k][1] * aw
                at.create_rectangle(xa, y0, xb, y0 + ah, fill=RCOL[k], stipple="gray25", outline="#ddd")
                if xb - xa > 46:
                    at.create_text((xa + xb) / 2, y0 + 12, text=nome, fill="white", font=("", 9, "bold"))
        else:
            at.create_rectangle(x0, y0, x0 + aw, y0 + ah, outline="#ddd")
            at.create_text(x0 + aw / 2, y0 + 12, text="ARTE INTEIRA", fill="white", font=("", 9, "bold"))
        cols = ["#7dffb0", "#8fb8ff", "#ffc36e"]
        for pid, (uv, role) in self.uvres.items():
            for t in range(len(uv)):
                if role[t] < 0:
                    continue
                pts = []
                for u, v in uv[t]:
                    pts += [x0 + u * aw, y0 + v * ah]
                at.create_polygon(pts, fill="", outline=cols[role[t]])

    # ---- salvar
    def save(self):
        if not self.parts:
            return
        sel = self.sel()
        if not sel or all(RKEY[r.get()] is None for r in self.roles):
            messagebox.showwarning("Nada a salvar", "Escolha pelo menos uma peça e uma face com arte.")
            return
        out = filedialog.asksaveasfilename(defaultextension=".glb", filetypes=[("Modelo 3D", "*.glb")],
                                           initialfile=os.path.splitext(os.path.basename(self.path))[0] + "_calibrado.glb")
        if not out:
            return
        try:
            self.export(out)
        except Exception as ex:
            messagebox.showerror("Erro ao salvar", repr(ex))
            return
        messagebox.showinfo("Pronto", "Modelo calibrado salvo em:\n%s" % out)
        self.status.set("Salvo: %s" % os.path.basename(out))

    def export(self, out):
        g, b = copy.deepcopy(self.g), bytearray(self.b)
        res = self.compute()
        mats = [m.get("name", "") for m in self.g.get("materials", [])]
        nomat = mats.index(self.nomat.get()) if self.nomat.get() in mats else None
        extra = {}
        for p in self.sel():
            uv, role = res[p["id"]]
            src = self.g["meshes"][p["mesh"]]["primitives"][p["prim"]]
            has_art, no_art = role >= 0, role < 0

            def build(mask, uvs, material):
                ids = p["tri"][mask].reshape(-1)
                attrs = {}
                for k, ai in src["attributes"].items():
                    like = self.g["accessors"][ai]
                    attrs[k] = add_accessor(g, b, read_raw(self.g, self.b, ai)[ids], like=like, minmax=(k == "POSITION"))
                if uvs is not None:
                    attrs["TEXCOORD_0"] = add_accessor(g, b, uvs[mask].reshape(-1, 2), ctype=5126, typ="VEC2")
                new = {"attributes": attrs, "mode": 4}
                if material is not None:
                    new["material"] = material
                return new

            prims = g["meshes"][p["mesh"]]["primitives"]
            keep = []
            if has_art.any():
                keep.append(build(has_art, uv, src.get("material")))
            if no_art.any():
                keep.append(build(no_art, None, nomat if nomat is not None else src.get("material")))
            prims[p["prim"]] = keep[0]
            for k in keep[1:]:
                prims.append(k)
        save_glb(out, g, b)
        reg, mm = self.regions()
        side = os.path.splitext(out)[0] + ".calib.json"
        json.dump({"modo": self.mode.get(), "larguras_mm": mm, "eixo_cima": "XYZ"[self.up.get()],
                   "faces": {DNAME[d]: self.roles[d].get() for d in range(6)},
                   "espelhar": {k: [v[0].get(), v[1].get()] for k, v in self.flips.items()},
                   "posicao_dx_dy_zoom": self.xf,
                   "materiais_protegidos": [n for n, v in self.block.items() if v.get()]},
                  open(side, "w"), indent=2, ensure_ascii=False)


def main():
    root = tk.Tk()
    app = App(root)
    if len(sys.argv) > 1 and os.path.exists(sys.argv[1]):
        root.after(100, lambda: app.open(sys.argv[1]))
    root.mainloop()


if __name__ == "__main__":
    main()
