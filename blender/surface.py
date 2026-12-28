"""Tag every triangle of the exported tower with its real material.

  blender -b --factory-startup -P blender/surface.py

Reads public/models/castoria-tower.glb (written by build.py), rebuilds the same
geometry from tower.py without re-baking, matches the two triangle by triangle
and writes public/models/castoria-tower-pbr.glb with one extra attribute:
  _SURF  rgb = square root of the bare surface colour, a = material layer
The layer numbers match LAYERS in src/components/villa/villa3d/surfaceLayers.ts
"""
import json
import os
import struct
import sys

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
sys.dont_write_bytecode = True
import kit  # noqa: E402

CONCRETE, WOOD, PLANKS, STONE, TILES, METAL, FABRIC, ROCK, LEAF, PLAIN = range(10)
WOODS = "#8a5f3c #5a3a26 #b0814f #6b4a30 #6b4a34 #7b5840 #4a3a34 #c98a4a #8a6238 #c57b4c #d9b184 #d7b48a".split()
METALS = "#4a4658 #c79a5c #8a86a0 #5b566c #b9b4c4 #15121c #7a6c94 #3c3745 #8f97b8 #2a2c38".split()
STONES = "#6a5a58 #c9c2dc #d5c9bd #332d3c #2b2632 #3a3340 #6a5f68 #5a4c50 #4a3f4a".split()
SHELLS = "#2a2634 #1b1824 #3a3442 #6e6460 #4e4956 #63565c #4f4034 #33404a #3a4468 #3f3560 #4c3560 #6b4f3c #5a5058".split()
RUGS = "#4b4152 #4f7058 #6d4a44 #8b5a66 #54476a #4d5a4a #443e4c #6d3f38 #7a5648".split()
FLOORS = {"#a58a6c": PLANKS, "#5d5660": TILES, "#7a6458": TILES, "#575060": TILES, "#b0814f": PLANKS}

hexes, soft, vary_hex = {}, [False], [None]
lin0, add0, grid0 = kit.lin, kit.add, kit.grid


def lin(h):
    c = lin0(h)
    hexes[c] = h
    return c


def layer(col, kind, ch):
    if kind == "leaf":
        return LEAF
    if ch == "rocks":
        return ROCK
    if vary_hex[0]:
        h = vary_hex[0]
        r, _, b = lin0(h)
        return FLOORS.get(h, PLANKS if r > b * 2.2 else TILES)
    h = hexes.get(col, "")
    if h == "#6a5446":
        return PLANKS
    if h == "#2a1c14":
        return ROCK
    if soft[0] and kind == "matte" and h != "#15121c":
        return FABRIC
    if h in SHELLS:
        return CONCRETE
    if kind == "gloss" and h in METALS:
        return METAL
    if h in WOODS:
        return WOOD
    if h in STONES and kind == "gloss":
        return STONE
    if h in RUGS:
        return FABRIC
    return PLAIN


def add(verts, faces, col, kind="matte", smooth=False, glow=(0, 0)):
    c = kit.lin(col) if isinstance(col, str) else col
    add0(verts, faces, c, kind, smooth, glow)
    ch = kit._chunk[-1]
    b = kit.BUCKETS[(ch, kind)]
    b.__dict__.setdefault("t", []).extend([layer(c, kind, ch)] * len(verts))


def grid(o, u, v, col, kind="matte", tess=0.9, glow=(0, 0), vary=0.0, rng=None):
    vary_hex[0] = col if vary and isinstance(col, str) else None
    grid0(o, u, v, col, kind, tess, glow, vary, rng)
    vary_hex[0] = None


kit.lin, kit.add, kit.grid = lin, add, grid
import tower  # noqa: E402

for name in ("sofa", "chair", "stool", "bed"):
    fn = getattr(tower, name, None)
    if fn:
        def wrap(*a, _fn=fn, **k):
            soft[0] = True
            _fn(*a, **k)
            soft[0] = False
        setattr(tower, name, wrap)
tower.build()

# ------------------------------------------------------------------ match up
MODELS = os.path.join(HERE, "..", "public", "models")
raw = open(os.path.join(MODELS, "castoria-tower.glb"), "rb").read()
jl = struct.unpack_from("<I", raw, 12)[0]
doc, blob = json.loads(raw[20 : 20 + jl]), bytearray(raw[28 + jl :])
DT = {5120: np.int8, 5121: np.uint8, 5122: np.int16, 5123: np.uint16, 5125: np.uint32}
N = {"SCALAR": 1, "VEC3": 3, "VEC4": 4}


def read(i):
    a = doc["accessors"][i]
    v = doc["bufferViews"][a["bufferView"]]
    t, n = np.dtype(DT[a["componentType"]]), N[a["type"]]
    step = v.get("byteStride", t.itemsize * n) // t.itemsize
    off = v.get("byteOffset", 0) + a.get("byteOffset", 0)
    return np.frombuffer(bytes(blob), t, (a["count"] - 1) * step + n, off).copy(), step, n, a["count"]


def rows(i):
    d, step, n, c = read(i)
    out = np.zeros((c, n), d.dtype)
    for k in range(n):
        out[:, k] = d[k::step][:c]
    return out


for node in doc["nodes"]:
    ch, kind = node["name"].split("_")
    if kind in ("glow", "glass"):
        continue
    prim = doc["meshes"][node["mesh"]]["primitives"][0]
    b = kit.BUCKETS[(ch, kind)]
    v = np.array(b.v, np.float64)
    T, S = np.array(node["translation"]), node["scale"][0]
    tris = np.array([(f[0], f[k], f[k + 1]) for f in b.f for k in range(1, len(f) - 1)])
    # The exporter may split a quad along its other diagonal: list both.
    alt = np.array([(f[(k + 1) % 4], f[(k + 2) % 4], f[(k + 3) % 4]) if k else (f[0], f[1], f[3])
                    for f in b.f if len(f) == 4 for k in (0, 1)] or np.zeros((0, 3), int))
    src = np.r_[tris, alt]
    mid = v[src].mean(1)
    pos = rows(prim["attributes"]["POSITION"]) / 32767.0 * S + T
    idx = rows(prim["indices"]).reshape(-1, 3).astype(np.int64)
    want = pos[idx].mean(1)

    from mathutils.kdtree import KDTree

    kd = KDTree(len(mid))
    for i, p in enumerate(mid):
        kd.insert(p, i)
    kd.balance()
    near = [kd.find(p) for p in want]
    which = np.array([src[q[1]][0] for q in near])
    dist = np.array([q[2] for q in near])
    col, tag = np.array(b.c)[which], np.array(b.t)[which]
    out = np.zeros((len(pos), 4), np.uint8)
    rgba = np.c_[np.round(np.sqrt(np.clip(col, 0, 1)) * 255), tag].astype(np.uint8)
    for k in range(3):
        out[idx[:, k]] = rgba
    clash = np.mean(np.any(out[idx[:, 0]][:, 3:] != rgba[:, 3:], 1))
    print(f"[surface] {node['name']:12} off by >2 mm: {np.mean(dist > 0.002):.2%}  shared: {clash:.2%}  layers",
          dict(zip(*[q.tolist() for q in np.unique(tag, return_counts=True)])))
    while len(blob) % 4:
        blob.append(0)
    doc["bufferViews"].append({"buffer": 0, "byteOffset": len(blob), "byteLength": out.nbytes, "target": 34962, "byteStride": 4})
    blob.extend(out.tobytes())
    doc["accessors"].append({"bufferView": len(doc["bufferViews"]) - 1, "componentType": 5121, "normalized": True,
                             "count": len(out), "type": "VEC4"})
    prim["attributes"]["_SURF"] = len(doc["accessors"]) - 1

while len(blob) % 4:
    blob.append(0)
doc["buffers"][0]["byteLength"] = len(blob)
js = json.dumps(doc, separators=(",", ":")).encode()
js += b" " * (-len(js) % 4)
path = os.path.join(MODELS, "castoria-tower-pbr.glb")
with open(path, "wb") as f:
    f.write(struct.pack("<III", 0x46546C67, 2, 28 + len(js) + len(blob)))
    f.write(struct.pack("<II", len(js), 0x4E4F534A) + js)
    f.write(struct.pack("<II", len(blob), 0x004E4942) + bytes(blob))
print("[surface] wrote", os.path.normpath(path), round(os.path.getsize(path) / 1e6, 2), "MB")
