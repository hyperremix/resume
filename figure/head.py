"""His head: a few round shapes, like everything else in this world.

Measured in metres, as on the site: x forwards, y up, z to his right.
"""

import numpy as np

import skeleton as sk
from clothes import Surface, ease, extruded, grid
from gear import curve, follow, tube
from mesh import Mesh, joined

VERSION = "C"  # Which of the heads below he gets

VERSIONS = {
    # Close to the peg dolls: solid dark eyes, a button nose, one line for a smile
    "A": {
        "skull": ((0.042, 1.628), (0.134, 0.126, 0.127)),  # Middle (x, y) and half its depth, height and width
        "jaw": ((0.058, 1.55), (0.112, 0.1, 0.114), 2.3),  # The same, and how square: 2 is round
        "blend": 0.06,  # How softly the two go into each other
        "nose": ((0.176, 1.592), (0.024, 0.019, 0.021), 0.012),
        "ear": (0.03, 1.594, 0.034),  # Middle (x, y), half its height
        "eye": (0.047, 1.624, 0.0125, 0.0165),  # Out from the middle, y, half its width and height
        "brow": (0.02, 0.074, 1.659, 0.0085, 0.006),  # From, to, y, how thick, how much the arch rises
        "smile": (0.04, 1.545, 0.015, 0.0042),  # Half its width, y, how far the corners rise, how thick
        "hairline": (1.7, 0.062),  # Its height on the forehead, and how far in front of the ear the temple is
        "beanie": (1.683, 1.61),  # How low its rim comes, in front and behind
        # The long hair: where one lock ends and the next begins, at the forehead and at the crown, in degrees
        # to his right, and how high each of them is
        "partings": ((-60, -36, -8, 24, 58), (-52, -24, 6, 32, 54)),
        "locks": (0.6, 0.95, 1.1, 0.75),
        "volume": (0.026, 0.036, 0.008),  # How high the hair stands at the forehead, at most, and at the crown
        "lean": 0.3,  # How far it leans forwards over the forehead
        "round": 0.12,  # How round the locks begin there
        "crown": 142,  # Where it ends, in degrees over the head
    },
    # A stronger caricature: a big quiff over a broad jaw
    "B": {
        "skull": ((0.04, 1.672), (0.138, 0.128, 0.125)),
        "jaw": ((0.058, 1.568), (0.13, 0.12, 0.15), 2.8),
        "blend": 0.05,
        "nose": ((0.198, 1.61), (0.038, 0.028, 0.033), 0.015),
        "ear": (0.024, 1.624, 0.041),
        "eye": (0.046, 1.66, 0.0145, 0.0195),
        "brow": (0.013, 0.084, 1.71, 0.0145, 0.009),
        "smile": (0.06, 1.556, 0.024, 0.0056),
        "hairline": (1.756, 0.07),
        "beanie": (1.746, 1.644),
        "partings": ((-60, -22, 22, 60), (-50, -6, 32, 54)),
        "locks": (0.5, 1.0, 0.68),
        "volume": (0.075, 0.09, 0.008),
        "lean": 0.55,
        "round": 0.24,
        "crown": 142,
    },
    # As in an animated film: white eyes with a big blue iris
    "C": {
        "skull": ((0.04, 1.636), (0.13, 0.128, 0.119)),
        "jaw": ((0.066, 1.546), (0.1, 0.095, 0.097), 2.2),
        "blend": 0.05,
        "nose": ((0.18, 1.582), (0.028, 0.019, 0.02), 0.014),
        "ear": (0.03, 1.6, 0.032),
        "eye": (0.041, 1.618, 0.0215, 0.0168),
        "white": (0.0158, 0.0098, 0.0034),  # How big the iris, the pupil and the light in it are
        "brow": (0.018, 0.07, 1.651, 0.0072, 0.005),
        "smile": (0.034, 1.538, 0.012, 0.0038),
        "hairline": (1.716, 0.06),
        "beanie": (1.694, 1.615),
        "partings": ((-60, -38, -14, 12, 36, 60), (-52, -28, -2, 22, 40, 55)),
        "locks": (0.55, 0.85, 1.05, 1.0, 0.65),
        "volume": (0.036, 0.048, 0.008),
        "lean": 0.45,
        "round": 0.16,
        "crown": 144,
    },
}
LOOK = VERSIONS[VERSION]


def ellipsoid(p, at, size, square=2.0):
    """About how far a spot is outside an ellipsoid, or with a higher `square` a rounded box."""
    way = p - at
    k = np.maximum((np.abs(way / size) ** square).sum(-1) ** (1 / square), 1e-9)
    return np.linalg.norm(way, axis=-1) * (1 - 1 / k)


def blended(a, b, soft):
    """The union of two shapes, with a fillet in between."""
    h = np.clip(0.5 + 0.5 * (b - a) / soft, 0, 1)
    return b + (a - b) * h - soft * h * (1 - h)


def ball(at, size, frame=np.eye(3), rows=14, columns=22):
    """An ellipsoid. The columns of `frame` are its own axes."""
    up = np.linspace(-np.pi / 2, np.pi / 2, rows)
    around = np.linspace(0, 2 * np.pi, columns, endpoint=False)
    up[[0, -1]] *= 0.995
    ring = lambda a: [np.array(at) + frame @ (np.array([np.cos(a) * np.cos(b), np.sin(a), np.cos(a) * np.sin(b)]) * size) for b in around]
    return grid([ring(a) for a in up], lambda i, j: (j, i), follow("head"), closed=True).facing(np.array(at))


class Skull:
    """The bare head, and where things go on it."""

    def __init__(self, look=LOOK):
        self.look = look
        (sx, sy), self.half = look["skull"]
        self.centre = np.array([sx, sy - 0.02, 0])
        self.weights = follow("head")(np.zeros((1, 3)))[0]
        self.rim = look["beanie"]
        self.ear = np.array([look["ear"][0], look["ear"][1], 0])
        self.form = self.shaped()
        self.surface = Surface(self.form)
        verts = self.form.verts
        self.top = verts[:, 1].max()

    def outside(self, p):
        """How far a spot is outside the head."""
        (sx, sy), size = self.look["skull"]
        (jx, jy), jaw, square = self.look["jaw"]
        (nx, ny), nose, soft = self.look["nose"]
        head = blended(ellipsoid(p, [sx, sy, 0], size), ellipsoid(p, [jx, jy, 0], jaw, square), self.look["blend"])
        return blended(head, ellipsoid(p, [nx, ny, 0], nose), soft)

    def edge(self, ways, outside):
        """How far the surface of a shape is from the middle of the head, in every direction."""
        steps = np.linspace(0.08, 0.3, 90)
        far = np.array([outside(self.centre + ways * s) for s in steps])
        last = len(steps) - 1 - np.argmax(far[::-1] < 0, axis=0)
        low, high = steps[last], steps[np.minimum(last + 1, len(steps) - 1)]
        for _ in range(12):
            middle = (low + high) / 2
            inside = outside(self.centre + ways * middle[:, None]) < 0
            low, high = np.where(inside, middle, low), np.where(inside, high, middle)
        return np.where((far < 0).any(0), low, 0)

    def globe(self, count):
        """Directions all around, on the six sides of a cube, closer together in the middle of each."""
        line = np.linspace(-1, 1, count + 1)
        line = line * (0.72 + 0.28 * line**2)
        ways, uvs, faces, seen = [], [], [], {}
        for side in range(6):
            axis, sign = side // 2, 1 - 2 * (side % 2)
            index = {}
            for i, a in enumerate(line):
                for j, b in enumerate(line):
                    way = np.zeros(3)
                    way[axis], way[(axis + 1) % 3], way[(axis + 2) % 3] = sign, np.tan(a * np.pi / 4), np.tan(b * np.pi / 4) * sign
                    way /= np.linalg.norm(way)
                    key = tuple(np.round(way, 6) + 0.0)
                    if key not in seen:
                        seen[key] = len(ways)
                        ways.append(way)
                    index[i, j] = (seen[key], len(uvs))
                    uvs.append([side * 1.1 + i / count, j / count])
            faces += [[index[i, j], index[i + 1, j], index[i + 1, j + 1], index[i, j + 1]] for i in range(count) for j in range(count)]
        return np.array(ways), uvs, faces

    def shaped(self):
        ways, uvs, faces = self.globe(32)
        verts = self.centre + ways * self.edge(ways, self.outside)[:, None]
        return Mesh(verts, faces, uvs, self.weigh(verts)).facing(self.centre)

    def weigh(self, verts):
        return np.tile(self.weights, (len(verts), 1))

    def front(self, y, z):
        """The spot at that height and width on his face, and the way out of it."""
        at, normal, _ = self.surface.hit([self.centre[0] + 0.4, y, z], [-1, 0, 0])
        return at, normal

    def at(self, back, aside, height=0.0):
        """Two angles: how far back from the nose over the crown, and how far to his right."""
        back, aside = np.radians(back), np.radians(aside)
        way = np.array([np.cos(back) * np.cos(aside), np.sin(back) * np.cos(aside), np.sin(aside)])
        spot, _, _ = self.surface.hit(self.centre + way * 0.4, -way)
        return spot + way * height

    def inside(self, p):
        """How far a spot is inside the hairline, in metres: positive where hair grows."""
        x, y, z = np.atleast_2d(p).T
        z = np.abs(z) / self.half[2]
        line, temple = self.look["hairline"]
        front = y - line + 0.03 * ease(z, 0.55, 0.95)
        ex, ey, _ = self.ear
        over_ear = np.hypot((x - ex) / 0.8, y - ey) - self.look["ear"][2] * 1.12
        sides = np.minimum(np.minimum(ex + temple - 0.35 * np.clip(ey + 0.03 - y, 0, 1) - x, y - ey + 0.012), over_ear)
        behind = np.minimum(np.minimum(ex - 0.006 - x, y - ey + 0.03 + 0.03 * ease(ex - x, 0.0, 0.07)), over_ear)
        round_off = 0.008
        return round_off * np.logaddexp(np.logaddexp(front / round_off, sides / round_off), behind / round_off)

    def stubble(self, p):
        """From the sideburns along the jaw to the mouth, 0 to 1."""
        x, y, _ = p.T
        half, low, rise, _ = self.look["smile"]
        ex, ey, _ = self.ear
        # Down in front of the ear, low over the cheek, up again to the lip
        cheek = np.linspace(0, 1, 101)
        top = np.interp(cheek, [0.1, 0.25, 0.45, 0.7, 0.86, 0.95], [ey + 0.01, ey - 0.025, low + 0.002, low - 0.002, low + rise, low + rise + 0.012])
        for _ in range(30):
            top[1:-1] = (top[:-2] + top[1:-1] + top[2:]) / 3
        top = np.interp((x - ex) / (self.form.verts[:, 0].max() - 0.02 - ex), cheek, top)
        behind = ex + 0.01 + 0.35 * np.clip(ey - 0.02 - y, 0, 1)
        return ease(top - y, -0.009, 0.009) * ease(x - behind, -0.012, 0.012)


def short_sides(skull, thick=0.008):
    """The hair around the sides and the back: one even coat with a clear, round edge."""
    inside = lambda p: skull.inside(p) - thick * 0.8  # The rim comes on top of this
    verts, near = skull.form.verts.copy(), inside(skull.form.verts)
    slope = lambda p: np.stack([(inside(p + step) - inside(p - step)) / 0.002 for step in np.eye(3) * 0.001], 1)
    # Wherever the hairline passes between two vertices, the nearer one goes and lies on it
    pairs = np.array([(a[0], b[0]) for a, b in skull.form.edges()])
    pairs = pairs[near[pairs[:, 0]] * near[pairs[:, 1]] < 0]
    nearer = np.unique(np.where(np.abs(near[pairs[:, 0]]) < np.abs(near[pairs[:, 1]]), pairs[:, 0], pairs[:, 1]))
    for _ in range(3):
        p = verts[nearer]
        inwards = slope(p)
        p = p - inwards * (inside(p) / np.maximum((inwards**2).sum(1), 0.05))[:, None]
        verts[nearer] = [skull.surface.nearest(q)[0] for q in p]
    near[nearer] = 0
    faces = [[corner for corner in f if near[corner[0]] >= 0] for f in skull.form.faces]
    coat = Mesh(verts, [f for f in faces if len(f) > 2], skull.form.uvs, skull.form.weights).tidy()
    out = lambda p: (p - skull.centre) / np.linalg.norm(p - skull.centre, axis=1, keepdims=True)
    bare = coat.verts
    coat.verts = bare + out(bare) * thick
    for rim in coat.rims():
        up = out(bare[rim])
        aside = -slope(bare[rim])
        aside -= up * (aside * up).sum(1, keepdims=True)
        aside /= np.linalg.norm(aside, axis=1, keepdims=True)
        turns = [lambda e, a=a: e + (aside * np.sin(a) - up * (1 - np.cos(a))) * thick for a in np.radians([35, 70, 100])]
        coat = extruded(coat, rim, turns, (0, 0))
    return coat


def hairline(skull, aside):
    backs = np.linspace(15, 110, 96)
    inside = [skull.inside(skull.at(b, aside))[0] for b in backs]
    return np.interp(0.0, np.maximum.accumulate(inside), backs)


def swept_back(skull):
    """The long hair on top: a few big locks side by side, up from the forehead and back over the crown."""
    forehead, crown = skull.look["partings"]
    first, most, last = skull.look["volume"]
    out = []
    across = np.sin(np.linspace(-np.pi / 2, np.pi / 2, 13))
    ts = np.r_[0, 0.004, 0.015, 0.035, 0.065, 0.1, np.linspace(0.15, 0.9, 13), 0.94, 0.97, 0.99, 1]
    for k, high in enumerate(skull.look["locks"]):
        rows = []
        for t in ts:
            deep = 0.55 * (1 - ease(t, 0.25, 0.95))  # The furrows between the locks run out at the crown
            # Round at both ends, and highest a little behind the forehead
            volume = np.interp(t, [0, 0.1, 0.28, 0.6, 1], [first, 0.6 * first + 0.4 * most, most, (most + last) / 2, last])
            volume *= high * np.sqrt(1 - (1 - min(t / skull.look["round"], 1)) ** 2) * np.sqrt(1 - max(0, (t - 0.8) / 0.2) ** 2)
            row = []
            for c in across:
                f = (c + 1) / 2
                bulge = np.sqrt(1 - c * c)
                start = forehead[k] + (forehead[k + 1] - forehead[k]) * f
                end = crown[k] + (crown[k + 1] - crown[k]) * f
                aside = start + (end - start) * ease(t, -0.2, 1)
                begin = hairline(skull, start) - 3 + 4 * (1 - bulge)
                back = begin + (skull.look["crown"] - begin) * t
                height = volume * (1 - deep + deep * bulge)
                spot = skull.at(back, aside, height)
                row.append(spot + [skull.look["lean"] * height * (1 - ease(t, 0, 0.4)), 0, 0])
            # The sides go down into the head
            rows.append([under(skull, row[0]), *row, under(skull, row[-1])])
        out.append(grid(rows, lambda i, j: (j, i), skull.weigh).facing(skull.centre))
    return joined(out)


def under(skull, spot):
    """The spot straight under it, just inside the head."""
    way = spot - skull.centre
    way = way / np.linalg.norm(way)
    return skull.surface.hit(skull.centre + way * 0.4, -way)[0] - way * 0.004


def ears(skull):
    x, y, half = skull.look["ear"]
    out = []
    for side in (-1, 1):
        at = skull.surface.hit([x, y, side * 0.3], [0, 0, -side])[0]
        # A little open towards the front
        outwards = np.array([0.45, 0, side * 1.0])
        outwards /= np.linalg.norm(outwards)
        frame = np.stack([np.cross([0, 1, 0], outwards), [0, 1, 0], outwards], 1)
        size = np.array([half * 0.7, half, half * 0.42])
        ear = ball(at + [0, 0, side * 0.006], size, frame, 12, 20)
        # And hollow in the middle
        own = (ear.verts - at - [0, 0, side * 0.006]) @ frame / size
        dent = 0.8 * (1 - ease(np.hypot(own[:, 0], own[:, 1]), 0.2, 0.85)) * (own[:, 2] > 0)
        ear.verts = ear.verts - np.outer(dent * size[2], outwards)
        out.append(ear)
    return joined(out)


def eyes(skull):
    """Solid and dark; or white, with an iris and a pupil lying on them."""
    out, (wide, y, w, h) = {}, skull.look["eye"]
    white = skull.look.get("white", ())
    for side in (-1, 1):
        at, normal = skull.front(y, side * wide)
        right = np.cross([0, 1, 0], normal)
        right /= np.linalg.norm(right)
        frame = np.stack([normal, np.cross(normal, right), right], 1)
        size = np.array([w * (0.4 if white else 0.6), h, w])
        middle = at - normal * size[0] * 0.4
        out.setdefault("whites" if white else "eyes", []).append(ball(middle, size, frame, 12, 24))
        for name, radius, lift in zip(("iris", "pupil", "light"), white, (0.001, 0.0024, 0.0036)):
            rows, aside = [], np.array([0, 0.0055, -0.005]) if name == "light" else np.zeros(3)
            for r in np.linspace(0.001, 1, 5) * radius:
                around = np.linspace(0, 2 * np.pi, 36, endpoint=False)
                # He looks at whoever is in front of him
                flat = np.stack([np.zeros(36), r * np.sin(around), r * np.cos(around) + side * 0.002], 1) + aside
                full = np.linalg.norm(flat / size, axis=1)
                flat *= np.minimum(1, 0.97 / np.maximum(full, 1e-9))[:, None]
                flat[:, 0] = size[0] * np.sqrt(1 - ((flat / size) ** 2).sum(1)) + lift
                rows.append(middle + flat @ frame.T)
            out.setdefault(name, []).append(grid(rows, lambda i, j: (j, i), skull.weigh, closed=True).facing(skull.centre))
    return {name: joined(parts) for name, parts in out.items()}


def on_face(skull, points, radius, sides=10):
    """A soft line lying on his face, through points given as (y, z)."""
    path = [skull.front(y, z) for y, z in points]
    path = np.array([at + normal * radius[1] for at, normal in path])
    far = np.r_[0, np.cumsum(np.linalg.norm(np.diff(path, axis=0), axis=1))]
    ends = np.clip(np.minimum(far, far[-1] - far) / radius[0], 0.02, 1)
    thick = radius[0] * np.sqrt(1 - (1 - ends) ** 2)
    return tube(path, thick, skull.weigh, lambda i, j: (j, i), sides)


def brows(skull):
    start, end, y, thick, arch = skull.look["brow"]
    out = []
    for side in (-1, 1):
        u = 0.5 - 0.5 * np.cos(np.linspace(0, np.pi, 17))
        points = [(y + arch * np.sin(np.pi * (0.15 + 0.75 * k)) - arch * 0.5 * k, side * (start + (end - start) * k)) for k in u]
        out.append(on_face(skull, points, (thick, 0.0)))
    return joined(out)


def smile(skull):
    half, y, rise, thick = skull.look["smile"]
    return on_face(skull, [(y + rise * k * k, half * k) for k in np.sin(np.linspace(-np.pi / 2, np.pi / 2, 29))], (thick, 0.0))


def neck(skin):
    """Round and plain, from under the collar up into the head."""
    x, y, z = skin.verts.T
    middle, half = np.array([0.026, 0.034]), np.array([0.056, 0.06])
    up = ease(y, 1.375, 1.425)
    way = np.stack([x - middle[0], z], 1) / half
    way /= np.maximum(np.linalg.norm(way, axis=1, keepdims=True), 1e-9)
    there = (np.abs(z) < 0.12) & (y > 1.37)
    skin.verts[there, 0] = (x + (middle[0] + way[:, 0] * half[0] - x) * up)[there]
    skin.verts[there, 2] = (z + (way[:, 1] * half[1] - z) * up)[there]
    return skin
