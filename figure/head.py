"""His hair, and what he puts on his head and around his neck in winter."""

import numpy as np

import skeleton as sk
from clothes import Surface, ease, grid
from mesh import Mesh


class Skull:
    """Finds spots on the bare head by two angles: how far back from the nose over the crown, and how far
    to his right."""

    def __init__(self, skin, person):
        only = skin.weights[:, sk.NAMES.index("head")] > 0.5
        self.surface = Surface(skin.only(lambda f: only[f].all()))
        verts = self.surface.mesh.verts
        self.top = verts[:, 1].max()
        self.eyes = person.eyes[:, 1].mean()
        self.ear = verts[np.abs(verts[:, 2]).argmax()]
        behind = verts[(verts[:, 1] > self.eyes)]
        self.centre = np.array([(behind[:, 0].max() + behind[:, 0].min()) / 2, self.eyes + 0.02, 0])
        self.size = sk.HEAD / 1.09  # The measures below were taken on a slightly smaller head
        self.weights = np.zeros(len(sk.NAMES))
        self.weights[sk.NAMES.index("head")] = 1

    def way(self, back, aside):
        back, aside = np.radians(back), np.radians(aside)
        return np.array([np.cos(back) * np.cos(aside), np.sin(back) * np.cos(aside), np.sin(aside)])

    def at(self, back, aside, height=0.0):
        way = self.way(back, aside)
        spot, _, _ = self.surface.hit(self.centre + way * 0.4, -way)
        return spot + way * height * self.size

    def weigh(self, verts):
        return np.tile(self.weights, (len(verts), 1))

    def inside(self, p):
        """How far a spot is inside the hairline, in metres: positive where hair grows."""
        p = np.atleast_2d(p)
        x, y, z = (p - [self.centre[0], self.eyes, 0]).T / self.size
        z = np.abs(z)
        # The forehead: high, a little higher still at the temples
        line = 0.074 + 0.009 * ease(z, 0.02, 0.05) - 0.016 * ease(z, 0.052, 0.068)
        front = y - line
        # Down the temple to the sideburns in front of the ear
        ear = (self.ear - [self.centre[0], self.eyes, 0]) / self.size
        temple = (ear[0] + 0.036 + 0.012 * ease(y, 0.0, 0.05)) - x
        over_ear = np.hypot((x - ear[0] - 0.006) / 0.68, y - ear[1] + 0.01) - 0.031
        burns = y - (ear[1] - 0.012)
        sides = np.minimum(np.minimum(temple, burns), over_ear)
        nape = y - (ear[1] - 0.04)
        behind = np.minimum(np.minimum(ear[0] - 0.012 - x, nape), over_ear)
        round_off = 0.007  # No sharp corners at the temples
        return round_off * np.logaddexp(np.logaddexp(front / round_off, sides / round_off), behind / round_off)


CROWN = 148  # Where the long hair ends, in degrees over the head
WIDE = 60  # And how far down the sides it goes


def volume(t, s):
    """How high the long hair stands over the head: t from the hairline back, s across, -1 to 1."""
    t = np.clip(t, 0, 1.2)
    # Up from the forehead in one sweep, then lower and lower towards the crown
    ridge = 0.004 + 0.0235 * ease(t, -0.04, 0.2) - 0.0165 * ease(t, 0.3, 1.0)
    lean = 1 + 0.14 * s  # Fuller on the side it is combed to
    edge = 0.0095 * ease(t, -0.02, 0.1)
    return edge + (ridge * lean - edge) * (1 - ease(np.abs(s), 0.32, 1.0))


def short_sides(skull, skin):
    """A thin coat over the back and sides. It uses the texture of the skin it grows out of."""
    near = skull.inside(skin.verts)
    head = skin.weights[:, sk.NAMES.index("head")] > 0.6
    coat = skin.only(lambda f: head[f].all() and near[f].max() > -0.004)
    near = skull.inside(coat.verts)
    height = coat.verts[:, 1] - skull.eyes
    thick = np.clip(near * 0.35, -0.0015, 0.0035 + 0.0055 * ease(height, -0.03, 0.07))
    coat.verts = coat.verts + coat.normals() * thick[:, None]
    return coat


def noise(rng, rows, columns, along, across):
    """Smooth noise on a sheet, with features of so many rows and columns."""
    coarse = rng.uniform(-1, 1, (int(rows / along) + 3, int(columns / across) + 3))
    r, c = np.arange(rows) / along, np.arange(columns) / across
    i, j = r.astype(int), c.astype(int)
    u, v = ease(r - i, 0, 1)[:, None], ease(c - j, 0, 1)[None]
    a, b = coarse[i][:, j], coarse[i][:, j + 1]
    d, e = coarse[i + 1][:, j], coarse[i + 1][:, j + 1]
    return (a * (1 - v) + b * v) * (1 - u) + (d * (1 - v) + e * v) * u


class Comb:
    """Lays the long hair back from the hairline, and a little to his right."""

    def __init__(self, skull):
        self.skull = skull
        self.asides = np.linspace(-1, 1, 41)
        self.starts = np.array([self.hairline(s) for s in self.asides])

    def hairline(self, s):
        backs = np.linspace(20, 100, 81)
        inside = [self.skull.inside(self.skull.at(b, s * WIDE))[0] for b in backs]
        return np.interp(0.0005, np.maximum.accumulate(inside), backs)

    def at(self, t, s, height):
        s = np.clip(s, -1.03, 1.03)
        start = np.interp(s, self.asides, self.starts)
        return self.skull.at(start + (CROWN - start) * t, s * WIDE, height)

    def across(self, s, t):
        return s + 0.24 * t * (1 - np.abs(s) ** 3)


def strand(comb, rng, t, s, long, wide):
    """A few hairs that lie loosely on top of the rest."""
    steps, spine = 8, []
    for k in range(steps):
        u = k / (steps - 1)
        at_t, at_s = t + long * u, comb.across(s, t + long * u) + 0.02 * np.sin(u * 4 + s * 9)
        off = 0.0003 + 0.0012 * np.sin(np.pi * min(1, u * 1.15)) - 0.003 * (u == 0) - 0.0025 * (u == 1)
        spine.append(comb.at(at_t, at_s, volume(at_t, at_s) + off))
    spine = np.array(spine)
    along = np.gradient(spine, axis=0)
    along /= np.linalg.norm(along, axis=1, keepdims=True)
    up = spine - comb.skull.centre
    up -= along * (up * along).sum(1, keepdims=True)
    up /= np.linalg.norm(up, axis=1, keepdims=True)
    across = np.cross(along, up)
    rows = []
    for k in range(steps):
        half = wide * np.sin(np.pi * (0.12 + 0.86 * k / (steps - 1))) ** 0.7
        rows.append([spine[k] + across[k] * half * c + up[k] * half * h for c, h in ((1, -0.25), (0.45, 0.3), (-0.45, 0.3), (-1, -0.25))])
    tone = rng.uniform(0.05, 0.85)
    return grid(rows, lambda i, j: (tone + j * 0.08, 0.98 - (t + long * i) * 0.9), comb.skull.weigh).facing(comb.skull.centre)


def swept_back(skull):
    """The long hair on top. The rows of the sheet follow the hair, so its grooves and streaks do too."""
    rng, comb = np.random.default_rng(5), Comb(skull)
    rows, columns = 30, 84
    ts = np.linspace(0, 1, rows) ** 1.25 * 1.1 - 0.012
    ss = np.linspace(-1, 1, columns)
    grooves = 0.0021 * noise(rng, rows, columns, 9, 5) + 0.0016 * noise(rng, rows, columns, 6, 2.1)
    sheet = []
    for i, t in enumerate(ts):
        row = []
        for j, s0 in enumerate(ss):
            s = comb.across(s0, t)
            deep = ease(t, 0.0, 0.12) * (1 - ease(np.abs(s0), 0.86, 1)) * (1 - 0.4 * ease(t, 0.8, 1.1))
            sunk = 0.004 * ease(np.abs(s0), 0.93, 1) + 0.006 * ease(t, 0.97, 1.1)
            high = volume(t, s) + grooves[i, j] * deep - sunk
            row.append(comb.at(t, s, high if i else -0.003))
        sheet.append(row)
    top = grid(sheet, lambda i, j: (0.01 + 0.98 * j, 0.99 - 0.89 * (ts[round(i * (rows - 1))] + 0.012)), skull.weigh).facing(skull.centre)
    loose = [
        strand(comb, rng, rng.uniform(0.02, 0.6) if k > 9 else 0.01, rng.uniform(-0.85, 0.8), rng.uniform(0.25, 0.45), rng.uniform(0.0016, 0.0032))
        for k in range(34)
    ]
    return [top, *loose]


def joined(parts):
    verts, uvs, faces, weights, v, t = [], [], [], [], 0, 0
    for p in parts:
        verts.append(p.verts)
        uvs.append(p.uvs)
        weights.append(p.weights)
        faces += [[(a + v, b + t) for a, b in f] for f in p.faces]
        v, t = v + len(p.verts), t + len(p.uvs)
    return Mesh(np.vstack(verts), faces, np.vstack(uvs), np.vstack(weights))
