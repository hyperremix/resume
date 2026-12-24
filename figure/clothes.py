"""The green polo, the jeans and the sneakers."""

import hashlib

import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree

import drape
import makehuman as mh
import person as pn
import skeleton as sk
from mesh import Mesh


def ease(value, start, end):
    t = np.clip((value - start) / (end - start), 0, 1)
    return t * t * (3 - 2 * t)


class Surface:
    """Something to lay other things on."""

    def __init__(self, mesh):
        self.mesh = mesh
        triangles = [(f[0][0], f[i][0], f[i + 1][0]) for f in mesh.faces for i in range(1, len(f) - 1)]
        self.triangles = np.array(triangles)
        self.tree = BVHTree.FromPolygons([Vector(v) for v in mesh.verts], triangles)

    def nearest(self, point):
        at, normal, index, distance = self.tree.find_nearest(Vector(point))
        return np.array(at), np.array(normal), index, distance

    def hit(self, origin, direction, reach=10.0):
        at, normal, index, _ = self.tree.ray_cast(Vector(origin), Vector(direction), reach)
        return None if at is None else (np.array(at), np.array(normal), index)

    def share(self, point, index):
        a, b, c = self.mesh.verts[self.triangles[index]]
        u, v, w = b - a, c - a, point - a
        d = (u @ u) * (v @ v) - (u @ v) ** 2 + 1e-18
        s = ((v @ v) * (w @ u) - (u @ v) * (w @ v)) / d
        t = ((u @ u) * (w @ v) - (u @ v) * (w @ u)) / d
        return np.clip([1 - s - t, s, t], 0, 1)

    def weights(self, verts):
        """What something lying on this moves with."""
        out = []
        for p in verts:
            at, _, index, _ = self.nearest(p)
            share = self.share(at, index)
            out.append(share @ self.mesh.weights[self.triangles[index]] / share.sum())
        return np.array(out)

    def at(self, point, gap):
        """The nearest spot, exactly `gap` outside."""
        at, normal, _, _ = self.nearest(point)
        return at + normal * gap

    def off(self, point, gap):
        """The same spot, but at least `gap` outside."""
        at, normal, _, _ = self.nearest(point)
        return point + normal * max(0, gap - (point - at) @ normal)


def extruded(mesh, rim, rows, uv_step=(0, -0.02)):
    """Adds rows of vertices to an open edge. `rows` are functions of the edge's vertices."""
    # Where a seam of the texture meets the edge, both sides keep their own coordinates
    uv_of = {(a[0], b[0]): (a[1], b[1]) for a, b in mesh.edges()}
    verts, uvs, weights, faces = [mesh.verts], [mesh.uvs], [mesh.weights], list(mesh.faces)
    count, uv_count, edge = len(mesh.verts), len(mesh.uvs), mesh.verts[rim]
    ring, sides = list(rim), [uv_of[a, b] for a, b in zip(rim, rim[1:] + rim[:1])]
    flat = mesh.uvs[np.array(sides)]
    for k, row in enumerate(rows, 1):
        verts.append(row(edge))
        weights.append(mesh.weights[rim])
        uvs.append((flat + np.array(uv_step) * k).reshape(-1, 2))
        new = [count + i for i in range(len(rim))]
        new_sides = [(uv_count + 2 * i, uv_count + 2 * i + 1) for i in range(len(rim))]
        for i, ((ta, tb), (na, nb)) in enumerate(zip(sides, new_sides)):
            j = (i + 1) % len(rim)
            faces.append([(ring[j], tb), (ring[i], ta), (new[i], na), (new[j], nb)])
        ring, sides, count, uv_count = new, new_sides, count + len(rim), uv_count + 2 * len(rim)
    return Mesh(np.vstack(verts), faces, np.vstack(uvs), np.vstack(weights))


def hemmed(mesh, rim, thick, deep):
    """Turns an open edge inwards, so that the cloth has a thickness."""
    normals, centre = mesh.normals()[rim], mesh.verts[rim].mean(0)
    inside = mesh.neighbours()
    up = np.array([np.mean([mesh.verts[n] for n in inside[v] if n not in rim] or [mesh.verts[v]], 0) for v in rim])
    along = up - mesh.verts[rim]
    along /= np.maximum(np.linalg.norm(along, axis=1, keepdims=True), 1e-9)
    return extruded(
        mesh,
        rim,
        [
            lambda e: e - normals * thick - along * thick * 0.4,
            lambda e: e - normals * thick * 1.6 + along * deep,
        ],
        (0, 0),
    )


SLEEVE = 0.055  # How much longer than MakeHuman's T-shirt


def tshirt(person):
    obj, verts, weights = person.wear("clothes/male_casualsuit04/male_casualsuit04.mhclo")
    piece = pn.pieces(obj)
    top = max(range(2), key=lambda k: verts[piece == k][:, 1].mean())
    shirt = Mesh(verts, obj.faces, obj.uvs, weights).only(lambda f: piece[f[0]] == top)
    hem = max(shirt.rims(), key=len)
    # Long enough to cover the belt when he leans forwards
    shirt = extruded(shirt, hem, [lambda e: e - [0, 0.045, 0]])
    for side, sign in (("L", -1), ("R", 1)):
        a, b = person.joints[f"upper.{side}"], person.joints[f"fore.{side}"]
        axis = (b - a) / np.linalg.norm(b - a)
        rim = next(r for r in shirt.rims() if sign * shirt.verts[r][:, 2].mean() > 0.1)
        shirt = extruded(shirt, rim, [lambda e: e + axis * SLEEVE / 2, lambda e: e + axis * SLEEVE])
        # Wider towards the end than the T-shirt
        along = (shirt.verts - a) @ axis
        arm = shirt.weights[:, [sk.NAMES.index(f"upper.{side}"), sk.NAMES.index(f"shoulder.{side}")]].sum(1)
        out = shirt.verts - a - along[:, None] * axis
        ease = np.clip(along / 0.16, 0, 1) * np.clip(arm * 1.5 - 0.3, 0, 1)
        shirt.verts = shirt.verts + out * (0.16 * ease)[:, None]
    return shirt.subdivided()


def draped(person, shirt):
    steps = np.linspace(0, 1, drape.STEPS)
    skin = [[v for v, _ in f] for f, g in zip(mh.base().faces, mh.base().groups) if g == "body"]
    body = [person.lower(person.apart, person.weights, t)[: pn.SKIN] for t in steps]
    cloth = [person.lower(shirt.verts, shirt.weights, t) for t in steps]
    # The neck and the ribbed cuffs keep their shape, the rest hangs from them
    height = cloth[0][:, 1]
    pinned = np.clip((height - (height.max() - 0.045)) / 0.03, 0, 1)
    near = shirt.neighbours()
    for rim in shirt.rims():
        if len(rim) < 60 and height[rim].max() < height.max() - 0.05:
            ring = set(rim)
            for hold in (1, 1, 0.5):
                pinned[list(ring)] = np.maximum(pinned[list(ring)], hold)
                ring |= {n for v in ring for n in near[v]}
    key = hashlib.sha1(np.round(np.concatenate([*body, *cloth]), 5).tobytes() + pinned.tobytes()).hexdigest()[:12]
    kept = mh.SOURCES / f"drape-{key}.npy"
    if not kept.exists():
        faces = [[v for v, _ in f] for f in shirt.faces]
        np.save(kept, drape.drape(body, skin, cloth, faces, pinned, stiff=5))
    shirt.verts = np.load(kept)
    return untangled(shirt.smoothed(0.35, 1, [v for r in shirt.rims() for v in r]))


def untangled(shirt):
    """The simulation leaves a fold or two that lie over themselves. Those are ironed out."""
    calm = shirt.smoothed(0.5, 40, [v for r in shirt.rims() for v in r])
    folded = (shirt.normals() * calm.normals()).sum(1) < 0.55
    below = shirt.verts[:, 1] < shirt.verts[:, 1].max() - 0.2
    near, amount = shirt.neighbours(), (folded & below).astype(float)
    for _ in range(8):
        amount = np.array([max(amount[i], 0.88 * max(amount[j] for j in near[i])) for i in range(len(amount))])
    amount = np.where(below, ease(amount, 0.3, 0.75), 0)
    shirt.verts = shirt.verts + (calm.verts - shirt.verts) * amount[:, None]
    return shirt


OPEN = 0.085  # How far down the polo is open


def opened(shirt, even):
    """Cuts the front from the neck down and folds the two sides away. `even` is the shirt before it was
    draped, when its middle was still a straight line."""
    front = {v for v in range(len(even)) if abs(even[v][2]) < 0.001 and even[v][0] > 0}
    top = max(front, key=lambda v: even[v][1])
    near, line = shirt.neighbours(), [top]
    while shirt.verts[line[-1]][1] > shirt.verts[top][1] - OPEN:
        line.append(min((n for n in near[line[-1]] if n in front and n not in line), key=lambda n: even[n][1]))
    bottom = shirt.verts[line[-1]]
    double = {v: len(shirt.verts) + i for i, v in enumerate(line[:-1])}
    middles = [even[[v for v, _ in f]][:, 2].mean() for f in shirt.faces]
    faces = [[(double.get(v, v) if z > 0 else v, t) for v, t in f] for f, z in zip(shirt.faces, middles)]
    verts = np.vstack([shirt.verts, shirt.verts[line[:-1]]])
    weights = np.vstack([shirt.weights, shirt.weights[line[:-1]]])
    side = np.sign(np.r_[even[:, 2], even[line[:-1], 2]])
    side[line[:-1]], side[list(double.values())], side[line[-1]] = -1, 1, 0
    depth = np.clip((verts[:, 1] - bottom[1]) / (shirt.verts[top][1] - bottom[1]), 0, 1.2)
    aside = 0.03 * depth**0.8 * np.clip(1 - np.abs(verts[:, 2]) / 0.09, 0, 1) * (verts[:, 0] > 0)
    verts[:, 2] += side * aside
    out = Mesh(verts, faces, shirt.uvs, weights)
    return out, line, double, bottom


def grid(rows, uv, weigh, closed=False):
    """A sheet through rows of points. `uv` maps (row, column) from 0..1 to the texture."""
    rows = np.array(rows)
    r, c = rows.shape[:2]
    verts = rows.reshape(-1, 3)
    uvs = [uv(i / (r - 1), j / (c if closed else c - 1)) for i in range(r) for j in range(c + closed)]
    width, faces = c + closed, []
    for i in range(r - 1):
        for j in range(c if closed else c - 1):
            k = (j + 1) % c
            faces.append(
                [
                    (i * c + j, i * width + j),
                    (i * c + k, i * width + j + 1),
                    ((i + 1) * c + k, (i + 1) * width + j + 1),
                    ((i + 1) * c + j, (i + 1) * width + j),
                ]
            )
    return Mesh(verts, faces, uvs, weigh(verts))


def resampled(points, count):
    points = np.array(points)
    far = np.r_[0, np.cumsum(np.linalg.norm(np.diff(points, axis=0), axis=1))]
    at = np.linspace(0, far[-1], count)
    return np.stack([np.interp(at, far, points[:, k]) for k in range(3)], 1)


def collar(shirt, skin, start, end):
    """Stands up around the neck, turns over, and lies down on the shoulders in two points."""
    lay, neck = Surface(shirt), Surface(skin)
    rim = max(shirt.rims(), key=lambda r: shirt.verts[r][:, 1].mean())
    a, b = rim.index(start), rim.index(end)
    ways = [
        [rim[(a + k) % len(rim)] for k in range((b - a) % len(rim) + 1)],
        [rim[(a - k) % len(rim)] for k in range((a - b) % len(rim) + 1)],
    ]
    base = resampled(shirt.verts[min(ways, key=lambda w: shirt.verts[w][:, 0].min())], 49)
    base = base[::-1] if base[0][2] < 0 else base  # From his right to his left, or it would be inside out
    count, middle = len(base), np.array([0.012, 0, 0])
    out = (base - middle) * [1, 0, 1]
    out /= np.linalg.norm(out, axis=1, keepdims=True)
    # 0 at the opening, 1 where the collar has come around to the side, and on to the back
    back = np.minimum(np.arange(count), np.arange(count)[::-1]) / (count // 2)
    side = np.where(np.arange(count) < count // 2, np.sign(base[0][2]), np.sign(base[-1][2]))
    fold = np.array([neck.at(p + [0, 0.026 + 0.01 * k, 0], 0.009) for p, k in zip(base, back)])
    tips = base + out * 0.031 + [0, -0.028, 0]
    corner = np.stack([base[:, 0] + 0.03, base[:, 1] - 0.052, side * 0.058], 1)
    first = int(count * 0.17)
    for ends, step in ((0, 1), (count - 1, -1)):
        for k in range(first):
            tips[ends + step * k] = corner[ends] + (tips[ends + step * first] - corner[ends]) * k / first
    tips = np.array([lay.at(p, 0.0075) for p in tips])
    inner = [np.array([neck.off(base[j] + (fold[j] - base[j]) * t, 0.005) for j in range(count)]) for t in (-0.25, 0.3, 0.7)]
    over = fold + out * 0.007 + [0, 0.001, 0]
    down = [over + (tips - over) * t + out * 0.006 * np.sin(np.pi * t) for t in (0.2, 0.42, 0.64, 0.84)]
    rows = [*inner, fold, over, *down, tips]
    for k, row in enumerate(rows):
        for _ in range(3 if k < 9 else 1):
            row[1:-1] = row[1:-1] / 2 + (row[:-2] + row[2:]) / 4
        if k > 4:
            for _ in range(3):  # Where the rim of the shirt is near, single spots go astray
                row[:] = [lay.off(p, 0.007) for p in row]
                row[1:-1] = row[1:-1] / 2 + (row[:-2] + row[2:]) / 4
    way = tips - rows[-2]
    way /= np.linalg.norm(way, axis=1, keepdims=True)
    rows.append(np.array([lay.at(p, 0.002) for p in tips - way * 0.008]))
    return grid(rows, lambda i, j: (j, 1 - i), lay.weights)


def strip(lay, points, across, thick, uv, columns=5):
    """A band of cloth lying on something: `points` run along it, `across` gives half its width."""
    rows = []
    for k, p in enumerate(points):
        a = across(k)
        flat = [lay.off(p + a * s, thick) for s in np.linspace(-1, 1, columns)]
        rows.append([lay.off(p - a * 1.02, -0.001), *flat, lay.off(p + a * 1.02, -0.001)])
    return grid(rows, uv, lay.weights)


def button(lay, height, radius=0.0062, sides=10):
    spot, normal, _ = lay.hit([1, height, 0], [-1, 0, 0])
    right = np.cross([0, 1, 0], normal)
    right /= np.linalg.norm(right)
    up = np.cross(normal, right)
    circle = [np.cos(a) * right + np.sin(a) * up for a in np.linspace(0, 2 * np.pi, sides, endpoint=False)]
    rows = [[spot + normal * h + c * r for c in circle] for r, h in ((radius, 0.003), (radius, 0.0062), (radius * 0.75, 0.0075), (0.0005, 0.0062))]
    return grid(rows, lambda i, j: (j, i), lay.weights, closed=True)


def polo(person, skin, trousers):
    shirt = tshirt(person)
    even = shirt.verts
    shirt, line, double, bottom = opened(draped(person, shirt), even)
    below, belt = Surface(trousers), trousers.verts[:, 1].max() + 0.02
    for v in np.nonzero(shirt.verts[:, 1] < belt)[0]:
        shirt.verts[v] = below.off(shirt.verts[v], 0.006)
    # The hem goes along with the trousers when he lifts a leg
    along = ease(belt - shirt.verts[:, 1], 0, 0.07)[:, None]
    shirt.weights = shirt.weights * (1 - along) + below.weights(shirt.verts) * along
    parts = {}
    lay = Surface(shirt)
    edges = [shirt.verts[line], shirt.verts[[double[v] for v in line[:-1]] + [line[-1]]]]
    for name, edge, sign in (("bandL", edges[0], -1), ("bandR", edges[1], 1)):
        path = resampled(edge, 9)
        parts[name] = strip(lay, path + [0, 0, sign * 0.011], lambda k: np.array([0, 0, 0.0125]), 0.0035, lambda i, j: (j, 1 - i))
    below = [bottom + [0, 0.008 - 0.07 * t, 0] for t in np.linspace(0, 1, 7)]
    parts["placket"] = strip(lay, below, lambda k: np.array([0, 0, 0.015]), 0.0045, lambda i, j: (j, 1 - i))
    parts["buttons"] = [button(Surface(parts["placket"]), bottom[1] - d) for d in (0.006, 0.046)]
    parts["collar"] = collar(shirt, skin, line[0], double[line[0]])
    # The shirt under the collar stays with it when he lifts an arm
    over, arms = Surface(parts["collar"]), [i for i, n in enumerate(sk.NAMES) if n[:5] in ("shoul", "upper")]
    free = ease(np.array([over.nearest(v)[3] for v in shirt.verts]), 0.012, 0.06)
    lent = shirt.weights[:, arms] * (1 - free)[:, None]
    shirt.weights[:, arms] -= lent
    shirt.weights[:, sk.NAMES.index("chest")] += lent.sum(1)
    parts["collar"].weights = Surface(shirt).weights(parts["collar"].verts)
    for _ in range(3):  # Two cuffs and the hem at the bottom
        rims = [r for r in shirt.rims() if shirt.verts[r][:, 1].mean() < shirt.verts[:, 1].max() - 0.12]
        shirt = hemmed(shirt, rims[_], 0.0035, 0.02)
    parts["shirt"] = shirt
    return parts


def jeans(person):
    obj, verts, weights = person.wear("clothes/male_casualsuit06/male_casualsuit06.mhclo")
    piece = pn.pieces(obj)
    legs = min(range(2), key=lambda k: verts[piece == k][:, 1].mean())
    out = Mesh(person.lower(verts, weights, 1), obj.faces, obj.uvs, weights).only(lambda f: piece[f[0]] == legs)
    for rim in [r for r in out.rims() if out.verts[r][:, 1].mean() < 0.3]:
        out = hemmed(out, rim, 0.003, 0.015)
    return out


def shoes(person):
    """Shoes and socks."""
    obj, verts, weights = person.wear("clothes/shoes05/shoes05.mhclo")
    piece = pn.pieces(obj)
    whole = Mesh(person.lower(verts, weights, 1), obj.faces, obj.uvs, weights)
    return whole.only(lambda f: piece[f[0]] < 2), whole.only(lambda f: piece[f[0]] >= 2)
