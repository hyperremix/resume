"""A piece of him: vertices, faces whose corners carry texture coordinates, and which bones it follows."""

from collections import Counter, defaultdict

import numpy as np


class Mesh:
    def __init__(self, verts, faces, uvs, weights=None):
        self.verts, self.faces = np.array(verts, float), [list(map(tuple, f)) for f in faces]
        self.uvs, self.weights = np.array(uvs, float), weights

    def only(self, keep):
        """The faces for which `keep(their vertices)` holds, and nothing they do not need."""
        return Mesh(self.verts, [f for f in self.faces if keep([v for v, _ in f])], self.uvs, self.weights).tidy()

    def tidy(self):
        used = sorted({v for f in self.faces for v, _ in f})
        seen = sorted({t for f in self.faces for _, t in f})
        v_to, t_to = {v: i for i, v in enumerate(used)}, {t: i for i, t in enumerate(seen)}
        faces = [[(v_to[v], t_to[t]) for v, t in f] for f in self.faces]
        self.kept = np.array(used)
        out = Mesh(self.verts[used], faces, self.uvs[seen], None if self.weights is None else self.weights[used])
        out.kept = self.kept
        return out

    def edges(self):
        for f in self.faces:
            for a, b in zip(f, f[1:] + f[:1]):
                yield a, b

    def rims(self):
        """The loops of vertices along its open edges, in order, longest first."""
        count = Counter(tuple(sorted((a[0], b[0]))) for a, b in self.edges())
        after = {a[0]: b[0] for a, b in self.edges() if count[tuple(sorted((a[0], b[0])))] == 1}
        loops = []
        while after:
            start, at = next(iter(after.items()))
            loop = [start]
            del after[start]
            while at != start and at in after:
                loop.append(at)
                at = after.pop(at)
            loops.append(loop)
        return sorted(loops, key=len, reverse=True)

    def neighbours(self):
        near = defaultdict(set)
        for (a, _), (b, _) in self.edges():
            near[a].add(b)
            near[b].add(a)
        return near

    def subdivided(self):
        """Catmull-Clark, once, for the vertices; texture coordinates and weights are halved in between."""
        v, count = self.verts, len(self.verts)
        carry = [self.weights] if self.weights is not None else []
        middles = np.array([v[[c[0] for c in f]].mean(0) for f in self.faces])
        middle_uv = np.array([self.uvs[[c[1] for c in f]].mean(0) for f in self.faces])
        sides = defaultdict(list)
        for i, f in enumerate(self.faces):
            for a, b in zip(f, f[1:] + f[:1]):
                sides[tuple(sorted((a[0], b[0])))].append(i)
        edge_at = {e: count + len(self.faces) + i for i, e in enumerate(sides)}
        edge_points = np.array(
            [
                (v[a] + v[b]) / 2 if len(fs) == 1 else (v[a] + v[b] + middles[fs[0]] + middles[fs[1]]) / 4
                for (a, b), fs in sides.items()
            ]
        )
        face_sum, edge_sum, n = np.zeros_like(v), np.zeros_like(v), np.zeros(count)
        rim_sum, rim = np.zeros_like(v), np.zeros(count)
        for i, f in enumerate(self.faces):
            for a, _ in f:
                face_sum[a] += middles[i]
                n[a] += 1
        degree = np.zeros(count)
        for (a, b), fs in sides.items():
            for p, q in ((a, b), (b, a)):
                edge_sum[p] += (v[p] + v[q]) / 2
                degree[p] += 1
                if len(fs) == 1:
                    rim_sum[p] += v[q]
                    rim[p] += 1
        safe = np.maximum(n, 1)[:, None]
        points = (face_sum / safe + 2 * edge_sum / np.maximum(degree, 1)[:, None] + (safe - 3) * v) / safe
        points = np.where(rim[:, None] == 2, 0.75 * v + rim_sum / 8, np.where(rim[:, None] > 0, v, points))
        weights = None
        if carry:
            w = self.weights
            weights = np.vstack(
                [w, [w[[c[0] for c in f]].mean(0) for f in self.faces], [(w[a] + w[b]) / 2 for a, b in sides]]
            )
        uvs = [*self.uvs, *middle_uv]
        halves, faces = {}, []

        def half(a, b):
            key = tuple(sorted((a[1], b[1])))
            if key not in halves:
                halves[key] = len(uvs)
                uvs.append((self.uvs[a[1]] + self.uvs[b[1]]) / 2)
            return edge_at[tuple(sorted((a[0], b[0])))], halves[key]

        for i, f in enumerate(self.faces):
            for before, at, after in zip(f[-1:] + f[:-1], f, f[1:] + f[:1]):
                centre = (count + i, len(self.uvs) + i)
                faces.append([at, half(at, after), centre, half(before, at)])
        return Mesh(np.vstack([points, middles, edge_points]), faces, uvs, weights)

    def normals(self):
        out = np.zeros_like(self.verts)
        for f in self.faces:
            corners = self.verts[[v for v, _ in f]]
            normal = sum(np.cross(corners[i] - corners[0], corners[i + 1] - corners[0]) for i in range(1, len(f) - 1))
            out[[v for v, _ in f]] += normal
        return out / np.maximum(np.linalg.norm(out, axis=1, keepdims=True), 1e-12)

    def facing(self, inside):
        """Turns the faces so that they are seen from outside."""
        out = self.verts - inside
        if (self.normals() * out).sum() < 0:
            self.faces = [f[::-1] for f in self.faces]
        return self

    def smoothed(self, amount, times=1, fixed=()):
        verts, near = self.verts.copy(), self.neighbours()
        order = [np.array(sorted(near[i])) if near[i] else np.array([i]) for i in range(len(verts))]
        free = np.ones(len(verts), bool)
        free[list(fixed)] = False
        for _ in range(times):
            mean = np.array([verts[o].mean(0) for o in order])
            verts[free] += (mean - verts)[free] * amount
        return Mesh(verts, self.faces, self.uvs, self.weights)


def joined(parts):
    verts, uvs, faces, weights, v, t = [], [], [], [], 0, 0
    for p in parts:
        verts.append(p.verts)
        uvs.append(p.uvs)
        weights.append(p.weights)
        faces += [[(a + v, b + t) for a, b in f] for f in p.faces]
        v, t = v + len(p.verts), t + len(p.uvs)
    return Mesh(np.vstack(verts), faces, np.vstack(uvs), np.vstack(weights))
