"""The colours of everything, texel by texel."""

import bpy
import numpy as np

import makehuman as mh
from clothes import Surface, ease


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


SKIN = rgb("#cf9b80")
BLOND, STRAW, ROOTS = rgb("#c4a06c"), rgb("#e5cea0"), rgb("#86683f")
SIDES = rgb("#a38258")
BEARD, BROWS, LIPS = rgb("#7d5636"), rgb("#8b5f38"), rgb("#c06a5c")


class Face:
    """Where things are in his face: x forwards, y up, z to his right."""

    def __init__(self, person, skull, skin, brows):
        self.photo = Photo("skins/young_caucasian_male/young_lightskinned_male_diffuse.png", 2)
        self.brow_photo, self.brows = Photo("eyebrows/eyebrow009/eyebrow009.png", 32), brows
        self.skull, self.eyes, self.skin = skull, person.eyes, Surface(skin)
        self.eye = person.eyes.mean(0)
        uv = {v: t for f in skin.faces for v, t in f}
        flat = skin.uvs[[uv[v] for v in range(len(skin.verts))]]
        lips = skin.verts[self.lips(flat) > 0.6]
        self.mouth, self.half = lips.mean(0), np.abs(lips[:, 2]).max()
        self.corner = lips[np.abs(lips[:, 2]).argmax()]
        front = skin.verts[(np.abs(skin.verts[:, 2]) < 0.012) & (skin.verts[:, 0] > self.mouth[0] - 0.05)]
        nose = front[(front[:, 1] < self.eye[1]) & (front[:, 1] > self.mouth[1])]
        self.nose = nose[nose[:, 0].argmax()]
        self.chin = front[(front[:, 0] > self.mouth[0] - 0.02) & (front[:, 1] < self.mouth[1])][:, 1].min()

    def lid(self, eye):
        """The lower edge of the lid over an eye, as anyone in front of him sees it: z and y."""
        found = []
        for z in eye[2] + np.linspace(-1.4, 1.4, 57) * self.ball:
            for y in eye[1] + np.linspace(0.9, -0.7, 81) * self.ball:
                deep = self.ball**2 - (y - eye[1]) ** 2 - (z - eye[2]) ** 2
                hit = self.skin.hit(np.array([eye[0] + 0.08, y, z]), np.array([-1.0, 0, 0]))
                if deep > 0 and (hit is None or hit[0][0] < eye[0] + deep**0.5):
                    found.append((z, y))
                    break
        return np.array(found).T

    def lips(self, flat):
        colour = self.photo.at(flat)
        near = (flat[:, 0] > 0.885) & (flat[:, 0] < 0.932) & (np.abs(flat[:, 1] - 0.485) < 0.036)
        return ease(colour[:, 0] - colour[:, 1], 0.27, 0.36) * near


def skin(t, face):
    photo = face.photo.at(t.flat)[:, :3]
    x, y, z = t.at.T
    head = y > 1.43
    grow = face.skull.inside(t.at) if head.any() else np.zeros(len(x))
    grow = np.where(head, grow, -1)

    # The photo gives the small differences on his hands and arms; his face is one even colour
    usual = np.array([0.905, 0.705, 0.575])
    shade = np.clip(photo / usual, 0.55, 1.12) ** 0.9
    colour = SKIN * np.where(head[:, None], 1, shade)

    def spot(where, size, side=False):
        d = np.stack([x, y, np.abs(z) if side else z], 1) - where
        return np.exp(-((d / size) ** 2).sum(1))

    # Sunburnt where the sun gets first
    m, e, n = face.mouth, face.eye, face.nose
    red = 0.75 * spot(n, [0.02, 0.016, 0.014])
    red += 0.6 * spot([e[0], m[1] + 0.036, 0.042], [0.05, 0.017, 0.021], True)
    red += 0.3 * spot([e[0] + 0.01, e[1] + 0.05, 0], [0.05, 0.02, 0.045])
    red += 0.7 * ease(np.abs(z), 0.081, 0.092) * head * (y > m[1])
    colour = mix(colour, colour * [1.0, 0.83, 0.79], np.clip(red, 0, 1))

    lips = face.lips(t.flat)
    colour = mix(colour, LIPS, lips * 0.75)
    inside = ease(photo[:, 0] - photo[:, 1], 0.36, 0.42) * (lips == 0) * head
    colour = mix(colour, rgb("#4d1f1c"), inside)

    # Stubble: from the sideburns down along the jaw, over the chin and the lip
    grain = noise(t.at * 900, 1) * 0.6 + noise(t.at * 420, 2) * 0.5
    ear = face.skull.ear
    s = np.clip((x - ear[0] - 0.02) / (face.corner[0] - ear[0] - 0.02), 0, 1)
    edge = np.interp(s, [0, 0.12, 0.45, 0.8, 1], [e[1] - 0.004, e[1] - 0.022, m[1] + 0.012, m[1] + 0.004, m[1] - 0.002])
    beard = ease(edge - y, -0.007, 0.011) * ease(x - ear[0], 0.012, 0.024) * ease(y, face.chin - 0.03, face.chin - 0.006)
    beard *= 1 - 0.75 * ease(-t.normal[:, 1], 0.62, 0.95)
    full = 0.62 + 0.38 * np.maximum(ease(face.half * 1.25 - np.abs(z), 0, 0.012) * (y < m[1]), ease(0.05 - np.abs(z), 0, 0.02) * (y < m[1] - 0.012))
    beard = beard * full
    lip = ease(face.half * 1.12 - np.abs(z), -0.004, 0.008) * ease(y, m[1] + 0.001, m[1] + 0.006) * ease(n[1] - 0.01 - y, -0.003, 0.004)
    lip *= x > face.corner[0] - 0.004
    # It runs around the corners of the mouth
    around = ease(0.0095 - np.hypot(np.abs(z) - face.half - 0.006, (y - m[1] + 0.006) * 0.55), -0.004, 0.005) * (x > face.corner[0] - 0.012)
    beard = np.maximum.reduce([beard, lip * 0.95, around * 0.35]) * (1 - np.clip(lips * 1.6, 0, 1)) * (1 - inside) * head
    colour = mix(colour, BEARD, beard * 0.42)

    # Brows, in the shape of MakeHuman's
    near = np.nonzero(head & (np.abs(y - e[1] - 0.018) < 0.03) & (x > e[0]) & (np.abs(z) < 0.075))[0]
    hairs = np.zeros(len(x))
    uv = {v: k for f in face.brows.mesh.faces for v, k in f}
    for i in near:
        at, _, which, far = face.brows.nearest(t.at[i])
        if far < 0.007:
            share = face.brows.share(at, which)
            flat = share @ face.brows.mesh.uvs[[uv[v] for v in face.brows.triangles[which]]] / share.sum()
            hairs[i] = face.brow_photo.at(flat[None])[0, 3]
    colour = mix(colour, BROWS, ease(hairs, 0.08, 0.26) * 0.9)

    # Lashes: one dark line along the upper lids, thicker on the outside
    for eye in face.eyes:
        across, edge = face.lid(eye)
        above = y - np.interp(z, across, edge)
        out = np.clip((z - eye[2]) * np.sign(eye[2]) / face.ball, -1, 1)
        thick = 0.0019 + 0.0006 * out
        line = ease(thick - above, 0, 0.0008) * ease(above, -0.004, -0.003) * (x > eye[0])
        line *= ease(z, across[0] - 0.003, across[0]) * ease(-z, -across[-1] - 0.003, -across[-1])
        colour = mix(colour, rgb("#3a2418"), line * 0.95)

    # Hair starts softly, one by one
    root = ease(grow + 0.0022 * grain, -0.005, 0.004)
    strands = noise(np.stack([x * 150, y * 330, z * 150], 1), 3) * 0.7 + noise(t.at * 45, 8) * 0.15 + grain * 0.3
    short = mix(SIDES, STRAW, ease(strands, 0, 1.2) * 0.4)
    short = mix(short, ROOTS, ease(-strands, 0, 1.2) * 0.6)
    short = mix(short, BLOND * (1 + 0.1 * strands[:, None]), ease(y - e[1], 0.015, 0.075) * 0.85)
    colour = mix(colour, short, root * 0.94)

    rough = np.where(head, 0.58, 0.62) + 0.12 * root + 0.06 * beard - 0.16 * lips
    height = (0.0002 * grain * beard + 0.0004 * strands * root) * head

    # Below the knees it is a sock
    sock = y < 0.4
    ribs = np.cos(np.arctan2(x, np.abs(z) - 0.115) * 26)
    colour[sock] = (rgb("#d9d4c6") * (0.94 + 0.06 * ribs[:, None]))[sock]
    rough[sock], height[sock] = 0.95, 0
    return colour * shut(np.where(head, t.open, 0.5 + 0.5 * t.open), 0.5), rough, height


def shut(open, deep):
    """Darker where little light gets in."""
    return (1 - deep * np.clip(1 - open, 0, 1) ** 1.3)[:, None]


def eyes(t, face):
    colour, rough = np.tile(rgb("#efe8df"), (len(t.at), 1)), np.full(len(t.at), 0.2)
    for eye in face.eyes:
        d = t.at - eye
        mine = np.linalg.norm(d, axis=1) < face.ball * 1.3
        d = d / face.ball - [0, 0.04, 0]  # He looks up a little, at whoever reads this
        out = np.where(d[:, 0] > 0, np.hypot(d[:, 1], d[:, 2]), 9)
        # Lighter towards the bottom, as if light falls through it, with a dark edge
        iris = mix(rgb("#50697a"), rgb("#9db6c2"), ease(-d[:, 1], -0.25, 0.45))
        iris = mix(iris, rgb("#2b4253"), ease(out, 0.45, 0.6))
        c = mix(rgb("#efe8df"), iris, ease(0.6 - out, -0.02, 0.03))
        c = mix(c, rgb("#14161c"), ease(0.29 - out, -0.02, 0.02))
        # The lid throws a shadow, and a window shines in it
        c = c * (1 - 0.35 * ease(d[:, 1], 0.2, 0.6)[:, None])
        c = mix(c, np.ones(3), ease(0.13 - np.hypot(d[:, 1] - 0.2, d[:, 2] + 0.2), -0.015, 0.02))
        colour[mine] = c[mine]
    return colour, rough, 0.0


def teeth(t, face):
    """One white band; every tooth on its own looks grim at this size."""
    colour = rgb("#fbf4ea") * (1 - 0.3 * ease(np.abs(t.at[:, 2]), 0.012, 0.03))[:, None]
    return colour, np.full(len(t.at), 0.3), 0.0


POLO, POLO_DARK = rgb("#0b7a4f"), rgb("#075c3b")


def polo(t, face, dark=0.0):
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


def buttons(t, face):
    return np.tile(rgb("#efe9dc"), (len(t.at), 1)), np.full(len(t.at), 0.35), 0.0


class Denim:
    def __init__(self):
        self.photo = Photo("clothes/male_casualsuit06/male_casualsuit06_diffuse.png", 4)
        self.bumps = Photo("clothes/male_casualsuit06/male_casualsuit06_normal.png", 4)

    def __call__(self, t, face):
        photo = self.photo.at(t.flat)[:, :3]
        grey = photo @ [0.3, 0.55, 0.15]
        # The leather patch and the orange thread stay, the blue becomes his
        thread = ease(photo[:, 0] - photo[:, 2], -0.06, 0.03)
        blue = mix(rgb("#233a6c"), rgb("#8aa2cf"), np.clip((grey - 0.18) / 0.5, 0, 1))
        colour = mix(blue, photo * 0.9, thread)
        bumps = self.bumps.at(t.flat)[:, :3] * 2 - 1
        slope = bumps[:, :2] / np.maximum(bumps[:, 2:], 0.3) * 0.8
        return colour * shut(t.open, 0.6), np.full(len(t.at), 0.88), 0.0, slope


def shoes(t, face):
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


def hair(p):
    """Streaks along the sheet: the texture's height runs from the crown (0) to the forehead (1)."""
    u, v = p.flat.T
    wide = noise(np.stack([u * 26, v * 2.2], 1), 11)
    fine = noise(np.stack([u * 95, v * 5], 1), 12)
    finest = noise(np.stack([u * 60, v * 9], 1), 13)
    tone = 0.45 * wide + 0.45 * fine + 0.3 * finest
    colour = mix(BLOND, STRAW, ease(tone, -0.05, 0.75))
    colour = mix(colour, ROOTS, ease(-tone, 0.05, 0.95) * 0.75)
    # Lighter where the sun gets, darker at the roots and down the sides
    colour = mix(colour, STRAW, 0.25 * np.exp(-(((v - 0.72) / 0.16) ** 2)))
    colour = mix(colour, SIDES * (1 + 0.18 * tone[:, None]), 0.75 * ease(np.abs(u - 0.5), 0.3, 0.5))
    colour = mix(colour, mix(BLOND, SIDES, 0.4) * (1 + 0.12 * tone[:, None]), 0.85 * ease(-v, -0.32, -0.12))
    colour = mix(colour, ROOTS, 0.5 * ease(v, 0.955, 1.0))
    return colour, 0.5 + 0.12 * tone, 0.0007 * tone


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
