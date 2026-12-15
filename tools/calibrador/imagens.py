# -*- coding: utf-8 -*-
"""Apoio para imagens: PNG sem Pillow, checagem do Pillow e fonte para a arte de teste."""
import struct
import zlib
from tkinter import messagebox

import numpy as np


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
