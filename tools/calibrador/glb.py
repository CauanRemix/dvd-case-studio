# -*- coding: utf-8 -*-
"""Leitura e escrita de arquivos .glb (glTF binário) e lista das peças do modelo."""
import json
import struct

import numpy as np

from .constantes import CT, NC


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
