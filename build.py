#!/usr/bin/env python3
"""Monta o index.html juntando os arquivos de src/ (HTML, CSS, JS e o motor WebAssembly).

Uso:   python3 build.py
Ordem: os arquivos de cada pasta são juntados pela ordem do nome (por isso os números na frente).
"""
import base64
import pathlib

RAIZ = pathlib.Path(__file__).parent
SRC = RAIZ / "src"


def juntar(pasta, ext):
    arquivos = sorted((SRC / pasta).glob("*" + ext))
    return "".join(a.read_text(encoding="utf-8") for a in arquivos), len(arquivos)


html, n_html = juntar("html", ".html")
css, n_css = juntar("css", ".css")
js, n_js = juntar("js", ".js")

wasm_b64 = base64.b64encode((SRC / "engine" / "engine.wasm").read_bytes()).decode()
js = js.replace("{{WASM_B64}}", wasm_b64)
html = html.replace("{{STYLE}}", css).replace("{{SCRIPT}}", js)

saida = RAIZ / "index.html"
saida.write_text(html, encoding="utf-8", newline="")
print("index.html gerado: %d bytes (%d HTML + %d CSS + %d JS + motor .wasm)" % (len(html.encode("utf-8")), n_html, n_css, n_js))
