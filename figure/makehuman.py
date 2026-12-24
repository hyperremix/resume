"""Reads the CC0 assets of MakeHuman: the base mesh, its sliders, and what is worn on top of it.

MakeHuman measures in decimetres, y up, facing +z, with the left hand at +x.
"""

from functools import lru_cache
from pathlib import Path

import numpy as np

SOURCES = Path(__file__).parent / "sources"
DATA = SOURCES / "makehuman" / "makehuman" / "data"
SYSTEM = SOURCES / "system"


class Obj:
    """Vertices, texture coordinates, and faces as lists of (vertex, texture coordinate)."""

    def __init__(self, path):
        verts, uvs, self.faces, self.groups = [], [], [], []
        group = ""
        for line in Path(path).read_text().splitlines():
            kind, *rest = line.split() or [""]
            if kind == "v":
                verts.append([float(c) for c in rest[:3]])
            elif kind == "vt":
                uvs.append([float(c) for c in rest[:2]])
            elif kind == "g":
                group = rest[0]
            elif kind == "f":
                corners = [c.split("/") for c in rest]
                self.faces.append([(int(c[0]) - 1, int(c[1]) - 1) for c in corners])
                self.groups.append(group)
        self.verts, self.uvs = np.array(verts), np.array(uvs)


@lru_cache
def base():
    return Obj(DATA / "3dobjs" / "base.obj")


@lru_cache(maxsize=None)
def target(name):
    """The offsets of one slider, as (vertex numbers, offsets)."""
    rows = [
        line.split()
        for line in (DATA / "targets" / f"{name}.target").read_text().splitlines()
        if line.strip() and not line.startswith("#")
    ]
    offsets = np.array([[float(c) for c in r[1:4]] for r in rows]).reshape(-1, 3)
    return np.array([int(r[0]) for r in rows], int), offsets


def body(sliders):
    verts = base().verts.copy()
    for name, amount in sliders.items():
        index, offset = target(name)
        verts[index] += offset * amount
    return verts


class Worn:
    """Something that MakeHuman ties to the skin, and that follows it into any shape."""

    def __init__(self, path):
        path = SYSTEM / path
        self.scales, ties = {}, []
        obj = path.with_suffix(".obj")
        reading = False
        for line in path.read_text().splitlines():
            words = line.split()
            if not words or line.startswith("#"):
                continue
            if words[0] in ("x_scale", "y_scale", "z_scale"):
                self.scales["xyz".index(words[0][0])] = (int(words[1]), int(words[2]), float(words[3]))
            elif words[0] == "obj_file":
                obj = path.parent / words[1]
            elif words[0] == "verts":
                reading = True
            elif reading and words[0].lstrip("-").isdigit():
                ties.append([float(w) for w in words])
            elif reading and ties:
                break
        self.obj = Obj(obj)
        self.corners = np.array([[int(c) for c in t[:3]] if len(t) > 1 else [int(t[0])] * 3 for t in ties])
        self.weights = np.array([t[3:6] if len(t) > 1 else [1, 0, 0] for t in ties])
        self.offsets = np.array([t[6:9] if len(t) > 1 else [0, 0, 0] for t in ties])

    def on(self, skin):
        scale = np.ones(3)
        for axis, (a, b, size) in self.scales.items():
            scale[axis] = abs(skin[a][axis] - skin[b][axis]) / size
        return np.einsum("ijk,ij->ik", skin[self.corners], self.weights) + self.offsets * scale
