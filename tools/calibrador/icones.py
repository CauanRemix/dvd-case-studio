# -*- coding: utf-8 -*-
"""Ícones simples desenhados com linhas (sem emoji, funcionam em qualquer sistema)."""
import math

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
