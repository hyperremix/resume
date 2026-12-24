"""What he carries and puts on: backpack, shoulder bag, beanie and scarf."""

import numpy as np

import skeleton as sk
from clothes import Surface, ease, grid
from mesh import joined


def follow(name):
    def weigh(verts):
        out = np.zeros((len(verts), len(sk.NAMES)))
        out[:, sk.NAMES.index(name)] = 1
        return out

    return weigh


def curve(points, count):
    """A smooth line through a few points (Catmull-Rom), evenly spaced."""
    p = np.array([2 * np.array(points[0]) - points[1], *points, 2 * np.array(points[-1]) - points[-2]], float)
    fine = []
    for i in range(1, len(p) - 2):
        for t in np.linspace(0, 1, 24, endpoint=i == len(p) - 3):
            a, b, c, d = p[i - 1 : i + 3]
            fine.append(0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t**2 + (3 * b - a - 3 * c + d) * t**3))
    fine = np.array(fine)
    far = np.r_[0, np.cumsum(np.linalg.norm(np.diff(fine, axis=0), axis=1))]
    at = np.linspace(0, far[-1], count)
    return np.stack([np.interp(at, far, fine[:, k]) for k in range(3)], 1)


def pillow(size, at, weigh, uv, rows=10, columns=28, square=5, bulge=0.0):
    """A stuffed box: `size` is its depth, height and width, `at` the middle of its bottom."""
    depth, height, width = np.array(size) / 2
    sheet = []
    for i in range(rows):
        # Rounded towards the top and the bottom
        a = np.pi * (i / (rows - 1) - 0.5)
        y = np.sign(np.sin(a)) * abs(np.sin(a)) ** (2 / square)
        near = max(abs(np.cos(a)) ** (2 / square), 0.02)
        row = []
        for j in range(columns):
            b = 2 * np.pi * j / columns
            c, s = np.cos(b), np.sin(b)
            x = np.sign(c) * abs(c) ** (2 / square)
            z = np.sign(s) * abs(s) ** (2 / square)
            full = 1 + bulge * (1 - y * y) * (1 - z * z) * (x < 0)
            row.append(np.array(at) + [x * depth * near * full, height + y * height, z * width * near])
        sheet.append(row)
    centre = np.array(at) + [0, height, 0]
    return grid(sheet, uv, weigh, closed=True).facing(centre)


def ribbon(lay, path, half, thick, uv, clear=0.002, ends=()):
    """A strap: lies flat on what is under it, with round edges. `ends` are the spots it is sewn to."""
    along = np.gradient(path, axis=0)
    along /= np.linalg.norm(along, axis=1, keepdims=True)
    rows = []
    for k, p in enumerate(path):
        spot, normal, _, _ = lay.nearest(p)
        across = np.cross(along[k], normal)
        across /= np.linalg.norm(across)
        h, t = half(k / (len(path) - 1)), thick(k / (len(path) - 1))
        top = [(-1.0, clear), (-1.0, t * 0.75), (-0.6, t), (0, t * 1.08), (0.6, t), (1.0, t * 0.75), (1.0, clear)]
        row = []
        for a, up in top:
            q = spot + across * a * h
            ground, n, _, _ = lay.nearest(q)
            row.append(ground + n * up + (q - ground) * 0.35)
        rows.append(row)
    rows = np.array(rows)
    for _ in range(2):  # Webbing does not follow every crease
        rows[1:-1] = rows[1:-1] / 2 + (rows[:-2] + rows[2:]) / 4
    rows = [[lay.off(p, clear if j in (0, 6) else thick(k / (len(path) - 1)) * 0.7) for j, p in enumerate(row)] for k, row in enumerate(rows)]
    for at, spot in zip((0, -1), ends):
        edge = np.array(rows[at])
        away = [edge + (np.array(spot) - edge.mean(0)) * t for t in (0.5, 1)]
        rows = [*away[::-1], *rows] if at == 0 else [*rows, *away]
    out = grid(rows, uv, lay.weights)
    up = np.array([lay.nearest(p)[1] for p in out.verts])
    if (out.normals() * up).sum() < 0:
        out.faces = [f[::-1] for f in out.faces]
    return out


def tube(path, radius, weigh, uv, sides=8):
    path = np.array(path)
    along = np.gradient(path, axis=0)
    along /= np.linalg.norm(along, axis=1, keepdims=True)
    side = np.cross(along, [0, 0, 1.0]) if abs(along[len(along) // 2][2]) < 0.8 else np.cross(along, [0, 1.0, 0])
    side /= np.linalg.norm(side, axis=1, keepdims=True)
    up = np.cross(along, side)
    rows = [[p + r * (s * np.cos(a) + u * np.sin(a)) for a in np.linspace(0, 2 * np.pi, sides, endpoint=False)] for p, s, u, r in zip(path, side, up, np.broadcast_to(radius, len(path)))]
    out = grid(rows, uv, weigh, closed=True)
    v, f = out.verts, out.faces[0]
    a, b, c = (v[i] for i, _ in f[:3])
    if np.cross(b - a, c - a) @ ((a + c) / 2 - path[0]) < 0:
        out.faces = [f[::-1] for f in out.faces]
    return out


def back_of(lay, height, width):
    """How far back his back goes in a window of that size."""
    hits = [lay.hit([-1, y, z], [1, 0, 0]) for y in np.linspace(*height, 8) for z in np.linspace(-width, width, 7)]
    return min(h[0][0] for h in hits if h)


# The texture of the packs: the left part is cloth, the right part webbing, zip and leather
CLOTH = lambda i, j: (0.02 + 0.7 * j, 0.02 + 0.96 * i)
WEBBING = lambda i, j: (0.76 + 0.09 * j, 0.02 + 0.96 * i)
TRIM = lambda i, j: (0.89 + 0.09 * j, 0.02 + 0.96 * i)


def backpack(lay):
    weigh, low = follow("chest"), 0.965
    back = back_of(lay, (low + 0.05, 1.32), 0.1) - 0.004
    parts = [
        pillow((0.15, 0.44, 0.29), (back - 0.075, low, 0), weigh, CLOTH, 13, 32, 5, 0.12),
        pillow((0.06, 0.21, 0.225), (back - 0.155, low + 0.03, 0), weigh, CLOTH, 9, 24, 5, 0.25),
    ]
    top = low + 0.432
    parts.append(tube(curve([(back - 0.05, top - 0.01, -0.035), (back - 0.052, top + 0.03, -0.022), (back - 0.052, top + 0.03, 0.022), (back - 0.05, top - 0.01, 0.035)], 9), 0.006, weigh, WEBBING, 6))
    # Zips: one around the lid, one over the pocket
    shell = Surface(joined(parts[:2]))
    for y, wide, high in ((low + 0.31, 0.122, 0.075), (low + 0.185, 0.086, 0.012)):
        arc = [(y + high * (1 - abs(k) ** 2.5), wide * k) for k in np.linspace(-1, 1, 17)]
        parts.append(tube([shell.hit([-1, h, z], [1, 0, 0])[0] for h, z in arc], 0.0036, weigh, TRIM, 6))
    for side in (-1, 1):
        path = curve(
            [
                (back + 0.01, 1.36, side * 0.105),
                (-0.045, 1.425, side * 0.127),
                (0.03, 1.41, side * 0.132),
                (0.09, 1.33, side * 0.13),
                (0.115, 1.23, side * 0.128),
                (0.085, 1.13, side * 0.145),
                (0.02, 1.07, side * 0.165),
                (back + 0.03, 1.03, side * 0.135),
                (back - 0.004, 1.02, side * 0.115),
            ],
            30,
        )
        padded = lambda u: 1 - ease(u, 0.52, 0.62)
        ends = [(back - 0.012, 1.352, side * 0.1), (back - 0.012, 1.01, side * 0.112)]
        parts.append(ribbon(lay, path, lambda u: 0.011 + 0.013 * padded(u), lambda u: 0.006 + 0.007 * padded(u), WEBBING, ends=ends))
    return joined(parts)


def shoulder_bag(lay):
    weigh, low = follow("spine"), 0.93
    back = back_of(lay, (low, 1.12), 0.12) - 0.003
    parts = [
        pillow((0.085, 0.215, 0.29), (back - 0.0425, low, 0), weigh, CLOTH, 11, 32, 7, 0.06),
        # The flap lies over it
        pillow((0.1, 0.135, 0.3), (back - 0.0475, low + 0.095, 0), weigh, lambda i, j: (0.02 + 0.7 * j, 0.55 + 0.43 * i), 9, 32, 8, 0.08),
    ]
    for z in (-0.075, 0.075):
        parts.append(pillow((0.008, 0.062, 0.024), (back - 0.102, low + 0.062, z), weigh, TRIM, 5, 12, 4))
    path = curve(
        [
            (back - 0.03, 1.1, 0.142),
            (back + 0.02, 1.115, 0.155),
            (0.03, 1.115, 0.17),
            (0.12, 1.15, 0.095),
            (0.13, 1.21, 0.015),
            (0.11, 1.272, -0.056),
            (0.075, 1.362, -0.11),
            (0.015, 1.425, -0.128),
            (-0.05, 1.42, -0.122),
            (back - 0.005, 1.3, -0.1),
            (back - 0.02, 1.13, -0.11),
        ],
        44,
    )
    ends = [(back - 0.04, 1.09, 0.142), (back - 0.04, 1.1, -0.12)]
    parts.append(ribbon(lay, path, lambda u: 0.017, lambda u: 0.0075, WEBBING, ends=ends))
    return joined(parts)


def beanie(skull, lay):
    """Knitted, close to the head, with the rim turned over once."""
    columns, ribs = 120, 30
    ways = np.linspace(0, 2 * np.pi, columns, endpoint=False)
    knit = np.cos(ways * ribs)

    def spot(a, rise):
        way = np.array([np.cos(rise) * np.cos(a), np.sin(rise), np.cos(rise) * np.sin(a)])
        return lay.hit(skull.centre + way * 0.4, -way)[0], way

    # Just over the brows, over the tips of the ears, down to the back of the head
    front, behind = skull.rim
    low = np.full(columns, -0.8)
    high = np.full(columns, 1.2)
    for _ in range(12):
        middle = (low + high) / 2
        above = np.array([spot(a, m)[0][1] for a, m in zip(ways, middle)]) > (front + behind) / 2 + (front - behind) / 2 * np.cos(ways)
        low, high = np.where(above, low, middle), np.where(above, middle, high)

    def ring(up, out, ribbed=1.0):
        points = []
        for a, start, k in zip(ways, low, knit):
            rise = start + (np.pi / 2 - start) * up
            found, way = spot(a, rise)
            points.append(found + way * (out + 0.0015 * k * ribbed * np.cos(rise) ** 0.5))
        points = np.array(points)
        for _ in range(3):  # Wool does not follow the ears
            points = points / 2 + (np.roll(points, 2, 0) + np.roll(points, -2, 0)) / 4
        return points

    cuff = [(0.0, -0.001, 0), (-0.005, 0.0155, 0.5), (0.08, 0.0185, 1), (0.2, 0.0195, 1), (0.32, 0.019, 1), (0.385, 0.0165, 1), (0.395, 0.0125, 0.3)]
    rows = [ring(*c) for c in cuff]
    for t in np.linspace(0.43, 0.985, 10):
        rows.append(ring(t, 0.0125 + 0.012 * ease(t, 0.4, 0.95), 1 - t))
    # The texture holds a few ribs and is used back and forth all the way around
    fold = lambda j: abs((j * 10) % 2 - 1)
    out = grid(rows, lambda i, j: (0.02 + 0.96 * fold(j), 0.02 + 0.96 * i), skull.weigh, closed=True)
    # Close the crown
    tip, last = len(out.verts), len(out.verts) - columns
    out.verts = np.vstack([out.verts, rows[-1].mean(0) + [0, 0.0015, 0]])
    out.weights = np.vstack([out.weights, skull.weights])
    out.uvs = np.vstack([out.uvs, [0.5, 0.98]])
    out.faces += [[(last + j, 0), (last + (j + 1) % columns, 0), (tip, 0)] for j in range(columns)]
    out.faces[-columns:] = [[(v, len(out.uvs) - 1) for v, _ in f] for f in out.faces[-columns:]]
    return out.facing(skull.centre)


def scarf(lay):
    """Twice around the neck, one end down his chest."""
    rng, parts = np.random.default_rng(3), []
    for turn, (height, tilt, thick, far) in enumerate(((1.458, 0.12, 0.021, 0.0), (1.436, 0.4, 0.027, 0.012))):
        ways = np.linspace(0, 2 * np.pi, 41)
        path = []
        for a in ways:
            way = np.array([np.cos(a), 0, np.sin(a)])
            start = np.array([0.004, height - tilt * 0.09 * np.cos(a), 0])
            found = lay.hit(start + way * 0.4, -way)
            r = np.clip((found[0] - start) @ way, 0.06, 0.09 + turn * 0.035 * max(0, np.cos(a))) + 0.01 + far
            path.append(start + way * r + [0, 0.003 * np.sin(a * 3 + turn), 0])
        path = np.array([lay.off(p, thick * 0.6) for p in path])
        for _ in range(4):
            path[:-1] = path[:-1] / 2 + (np.roll(path[:-1], 1, 0) + np.roll(path[:-1], -1, 0)) / 4
        path[-1] = path[0]
        rows = []
        for k, a in enumerate(ways):
            way, wave = np.array([np.cos(a), 0, np.sin(a)]), 1 + 0.07 * np.sin(a * 5 + turn * 2)
            ring = []
            for b in np.linspace(0, 2 * np.pi, 14, endpoint=False):
                crease = 1 + 0.16 * np.cos(b * 4 + a * 2 + turn)
                ring.append(path[k] + way * np.cos(b) * thick * 0.72 * crease * wave + np.array([0, np.sin(b) * thick * crease * wave, 0]))
            rows.append(ring)
        fold = lambda i: abs((i * 4) % 2 - 1)
        ring = grid(rows, lambda i, j: (0.02 + 0.6 * abs(2 * j - 1), 0.02 + 0.96 * fold(i)), lay.weights, closed=True)
        flat = np.array([p for p in path for _ in range(14)])
        if ((ring.normals()) * (ring.verts - flat)).sum() < 0:
            ring.faces = [f[::-1] for f in ring.faces]
        parts.append(ring)
    path = curve([(0.115, 1.41, 0.04), (0.135, 1.35, 0.046), (0.145, 1.28, 0.052), (0.15, 1.2, 0.055), (0.15, 1.13, 0.057)], 16)
    end = ribbon(lay, path, lambda u: 0.03 + 0.012 * ease(u, 0, 0.4), lambda u: 0.019 - 0.004 * u, lambda i, j: (0.66 + 0.32 * j, 0.98 - 0.96 * i), 0.006)
    parts.append(end)
    return joined(parts)
