"""The colours of everything, texel by texel."""

import bpy
import numpy as np

import makehuman as mh
from clothes import ease


def rgb(code):
    return np.array([int(code[i : i + 2], 16) for i in (1, 3, 5)]) / 255


def mix(a, b, t):
    t = np.asarray(t)[..., None] if np.ndim(t) else t
    return a + (b - a) * t


class Photo:
    """One of MakeHuman's textures, made smaller to about the size it is used at."""

    def __init__(self, path, shrink=1):
        image = bpy.data.images.load(str(mh.SYSTEM / path))
        w, h = image.size
        pixels = np.empty(w * h * 4, np.float32)
        image.pixels.foreach_get(pixels)
        pixels = pixels.reshape(h, w, 4).astype(float)
        self.pixels = pixels.reshape(h // shrink, shrink, w // shrink, shrink, 4).mean((1, 3))

    def at(self, uv):
        h, w = self.pixels.shape[:2]
        x, y = np.clip(uv[:, 0] * w - 0.5, 0, w - 1.001), np.clip(uv[:, 1] * h - 0.5, 0, h - 1.001)
        i, j = x.astype(int), y.astype(int)
        s, t, p = (x - i)[:, None], (y - j)[:, None], self.pixels
        return (p[j, i] * (1 - s) + p[j, i + 1] * s) * (1 - t) + (p[j + 1, i] * (1 - s) + p[j + 1, i + 1] * s) * t


def noise(p, seed=0):
    """Smooth noise from -1 to 1, one bump per unit."""
    p = np.asarray(p, float)
    cell = np.floor(p).astype(np.int64)
    t = p - cell
    t, total = t * t * (3 - 2 * t), 0
    for corner in np.ndindex(*(2,) * p.shape[1]):
        key = np.full(len(p), seed * 7919 + 17, np.int64)
        for k, c in enumerate(corner):
            key = (key * 6364136223846793005 + (cell[:, k] + c) * 2654435761 + 1013904223) & 0x7FFFFFFFFFFF
            key ^= key >> 17
        value = (key * 2685821657736338717 & 0x7FFFFFFFFFFF) / 0x7FFFFFFFFFFF * 2 - 1
        total = total + value * np.prod([t[:, k] if c else 1 - t[:, k] for k, c in enumerate(corner)], 0)
    return total


SKIN, STUBBLE = rgb("#eab08a"), rgb("#d6a578")
BLOND, SHADE, BROWS = rgb("#e6bd72"), rgb("#cfa562"), rgb("#a27950")
INK, LINE = rgb("#1d2233"), rgb("#6b3426")


def flat(colour, rough, deep=0.35):
    """One colour all over, a little darker where less light gets in."""

    def painter(t, skull):
        return colour * shut(t.open, deep), np.full(len(t.at), rough), 0.0

    return painter


def shut(open, deep):
    return (1 - deep * np.clip(1 - open, 0, 1) ** 1.3)[:, None]


def skin(t, skull):
    x, y, z = t.at.T
    colour, rough, _ = flat(SKIN, 0.55)(t, skull)
    # Below the knees it is a sock
    sock = y < 0.4
    ribs = np.cos(np.arctan2(x, np.abs(z) - 0.115) * 26)
    colour[sock] = (rgb("#d9d4c6") * (0.94 + 0.06 * ribs[:, None]) * shut(t.open, 0.5))[sock]
    rough[sock] = 0.95
    return colour, rough, 0.0


def face(t, skull):
    """The skin of his head, with his stubble as one soft shape."""
    return mix(SKIN, STUBBLE, skull.stubble(t.at)) * shut(t.open, 0.35), np.full(len(t.at), 0.55), 0.0


eyes = flat(INK, 0.1, 0)
whites, iris = flat(rgb("#f3ece2"), 0.25, 0.3), flat(rgb("#5b8fb0"), 0.25, 0)
pupil, light = flat(INK, 0.1, 0), flat(rgb("#ffffff"), 0.3, 0)
brows = flat(BROWS, 0.6, 0.2)
smile = flat(LINE, 0.5, 0)
hair = flat(BLOND, 0.5, 0.55)


def sides(t, skull):
    """Darker the shorter it is."""
    long = ease(t.at[:, 1], skull.ear[1], skull.top - 0.02)
    return mix(SHADE, BLOND, long) * shut(t.open, 0.4), np.full(len(t.at), 0.55), 0.0


POLO, POLO_DARK = rgb("#0b7a4f"), rgb("#075c3b")


def polo(t, skull, dark=0.0):
    weave = noise(t.at * 260, 5) * 0.5 + noise(t.at * 30, 6) * 0.5
    colour = mix(POLO, POLO_DARK, dark) * (1 + 0.05 * weave[:, None])
    height = np.zeros(len(t.at))
    if hasattr(t, "hem"):
        # A double seam above every edge, and ribbed cuffs
        for far in (0.017, 0.021):
            line = np.exp(-(((t.hem - far) / 0.0016) ** 2))
            colour = colour * (1 - 0.22 * line[:, None])
            height -= 0.0005 * line
    return colour * shut(t.open, 0.4), np.full(len(t.at), 0.86), height + 0.0002 * weave


def buttons(t, skull):
    return np.tile(rgb("#efe9dc"), (len(t.at), 1)), np.full(len(t.at), 0.35), 0.0


class Denim:
    def __init__(self):
        self.photo = Photo("clothes/male_casualsuit06/male_casualsuit06_diffuse.png", 4)
        self.bumps = Photo("clothes/male_casualsuit06/male_casualsuit06_normal.png", 4)

    def __call__(self, t, skull):
        photo = self.photo.at(t.flat)[:, :3]
        grey = photo @ [0.3, 0.55, 0.15]
        # The leather patch and the orange thread stay, the blue becomes his
        thread = ease(photo[:, 0] - photo[:, 2], -0.06, 0.03)
        blue = mix(rgb("#233a6c"), rgb("#8aa2cf"), np.clip((grey - 0.18) / 0.5, 0, 1))
        colour = mix(blue, photo * 0.9, thread)
        bumps = self.bumps.at(t.flat)[:, :3] * 2 - 1
        slope = bumps[:, :2] / np.maximum(bumps[:, 2:], 0.3) * 0.8
        return colour * shut(t.open, 0.6), np.full(len(t.at), 0.88), 0.0, slope


def shoes(t, skull):
    x, y, z = t.at.T
    z = np.abs(z)
    leather = rgb("#ece7da") * (1 + 0.02 * noise(t.at * 90, 7)[:, None])
    # The seam of the toe cap and the one around the heel
    toe = np.exp(-(((x - 0.128 + 6 * (z - 0.118) ** 2) / 0.0022) ** 2)) * (y > 0.012)
    heel = np.exp(-(((x + 0.028 + 0.25 * (y - 0.03)) / 0.0022) ** 2)) * (y > 0.012)
    colour = leather * (1 - 0.3 * np.maximum(toe, heel)[:, None])
    colour = mix(colour, rgb("#0b7a4f"), ease(-0.044 - x, 0, 0.003) * ease(y, 0.045, 0.048) * 0.9)
    height = -0.0006 * np.maximum(toe, heel)
    # Laces over the tongue
    up = t.normal[:, 1] > 0.35
    tongue = ease(0.021 - np.abs(z - 0.114), 0, 0.003) * ease(x, 0.03, 0.034) * ease(0.108 - x, 0, 0.004) * up
    colour = mix(colour, rgb("#bfb7a5"), tongue)
    bar = np.cos((x - 0.036) / 0.0125 * 2 * np.pi)
    colour = mix(colour, rgb("#fffdf6"), tongue * ease(bar, 0.0, 0.3))
    colour = mix(colour, rgb("#6f695c"), tongue * ease(-bar, 0.1, 0.8))
    height += 0.0012 * tongue * bar
    # The sole: white rubber on gum
    sole = ease(0.0085 - y, -0.0008, 0.0008)
    colour = mix(colour, rgb("#f7f3e8"), sole)
    colour = mix(colour, rgb("#a89f8d"), np.exp(-(((y - 0.0088) / 0.0014) ** 2)) * 0.8)
    colour = mix(colour, rgb("#b98350"), ease(-0.0085 - y, -0.0008, 0.0008))
    return colour * shut(t.open, 0.5), 0.55 + 0.25 * sole, height


def zones(u):
    return u < 0.74, (u >= 0.74) & (u < 0.87), u >= 0.87


def stitches(u, v, lines, each=46):
    """Dashes along lines given as (axis, place)."""
    out = 0
    for axis, place in lines:
        across, along = (u, v) if axis == "u" else (v, u)
        out = np.maximum(out, (np.abs(across - place) < 0.006) * (np.cos(along * each * 2 * np.pi) > -0.3))
    return out


def backpack(p):
    u, v = p.flat.T
    cloth, web, trim = zones(u)
    weave = np.cos(u * 300) * np.cos(v * 300) * 0.4 + noise(p.flat * 40, 21) * 0.6
    colour = rgb("#b5392a") * (1 + 0.07 * weave[:, None])
    # Darker canvas at the bottom, with a seam
    colour = mix(colour, rgb("#7f2219") * (1 + 0.07 * weave[:, None]), cloth * ease(0.2 - v, 0, 0.01))
    colour = mix(colour, rgb("#e0a08c"), stitches(u, v, [("v", 0.215)]) * cloth * 0.8)
    ribs = np.cos(u * 2 * np.pi / 0.0225)
    colour = np.where(web[:, None], rgb("#93291e") * (1 + 0.1 * ribs[:, None]), colour)
    teeth = np.cos(v * 2 * np.pi * 40)
    colour = np.where(trim[:, None], mix(rgb("#3a2a26"), rgb("#c9a15a"), ease(teeth, 0, 0.4)), colour)
    return colour, np.where(trim, 0.45, 0.85), np.where(web, 0.0005 * ribs, 0.0003 * weave)


def shoulder_bag(p):
    u, v = p.flat.T
    cloth, web, trim = zones(u)
    grain = noise(p.flat * [30, 45], 31) * 0.6 + noise(p.flat * 90, 32) * 0.4
    colour = np.where((cloth & (v > 0.55))[:, None], rgb("#9a6438"), rgb("#b87f49"))
    colour = colour * (1 + 0.1 * grain[:, None])
    colour = mix(colour, rgb("#ecd3a0"), stitches(u, v, [("v", 0.63)], 60) * cloth * 0.7)
    edge = np.minimum(u - 0.76, 0.85 - u)
    colour = np.where(web[:, None], mix(rgb("#8a5a35"), rgb("#ecd3a0"), (np.abs(edge - 0.012) < 0.004) * (np.cos(v * 400) > 0) * 0.5), colour)
    buckle = trim & (np.abs(v - 0.45) < 0.16)
    colour = np.where(trim[:, None], np.where(buckle[:, None], rgb("#d8b25c"), rgb("#7d5236")), colour)
    return colour, np.where(buckle, 0.35, 0.6 + 0.08 * grain), 0.0004 * grain * cloth


def beanie(p):
    u, v = p.flat.T
    # Little v's in columns, three to a rib
    column = u * 6
    stitch = np.cos(2 * np.pi * (v * 34 + np.abs(column % 1 - 0.5)))
    rib = -np.cos(column * 2 * np.pi)
    cuff = ease(0.41 - v, -0.004, 0.004)
    colour = mix(rgb("#3f7fc4"), rgb("#2f659f"), cuff)
    colour = colour * (1 + 0.09 * stitch + 0.12 * np.minimum(rib, 0.3))[:, None]
    return colour, np.full(len(u), 0.95), 0.0007 * rib + 0.0004 * stitch


def scarf(p):
    u, v = p.flat.T
    rows = np.cos(2 * np.pi * (v * 40 + 0.8 * np.abs((u * 18) % 1 - 0.5)))
    ribs = np.cos(u * 18 * 2 * np.pi)
    colour = rgb("#f1b02c") * (1 + 0.08 * rows + 0.08 * ribs)[:, None]
    end = u > 0.64
    for place in (0.12, 0.2):  # Two stripes and a fringe at the end that hangs down
        colour = mix(colour, rgb("#a9651c") * (1 + 0.08 * rows[:, None]), end * ease(0.018 - np.abs(v - place), 0, 0.006))
    colour = mix(colour, rgb("#8f5a12"), end * (v < 0.07) * ease(np.cos(u * 40 * 2 * np.pi), 0.2, 0.7) * 0.8)
    return colour, np.full(len(u), 0.95), 0.0006 * rows + 0.0006 * ribs
