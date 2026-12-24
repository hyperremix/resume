"""One texture for everything he is and wears: packs the parts, and hands out their texels to paint."""

import numpy as np

GAP = 3  # Texels between two islands


def islands(mesh):
    """Which connected piece of the texture every texture coordinate belongs to."""
    parent = np.arange(len(mesh.uvs))

    def root(i):
        while parent[i] != i:
            parent[i] = parent[parent[i]]
            i = parent[i]
        return i

    for f in mesh.faces:
        for _, t in f[1:]:
            parent[root(t)] = root(f[0][1])
    return np.unique([root(i) for i in range(len(parent))], return_inverse=True)[1]


def triangles(mesh):
    return np.array([(f[0], f[i], f[i + 1]) for f in mesh.faces for i in range(1, len(f) - 1)])


def size_of(points):
    a, b = points[:, 1] - points[:, 0], points[:, 2] - points[:, 0]
    if points.shape[2] == 2:
        return np.abs(a[:, 0] * b[:, 1] - a[:, 1] * b[:, 0]).sum()
    return np.linalg.norm(np.cross(a, b), axis=1).sum()


def packed(boxes, size):
    """Drops boxes (width, height) from high to low onto a skyline. None if they do not fit."""
    sky, spots = np.zeros(size, int), {}
    for i in sorted(range(len(boxes)), key=lambda i: (-boxes[i][1], -boxes[i][0])):
        w, h = boxes[i][0] + GAP, boxes[i][1] + GAP
        if w > size:
            return None
        tops = np.lib.stride_tricks.sliding_window_view(sky, w).max(1)
        x = int(tops.argmin())
        if tops[x] + h > size:
            return None
        spots[i] = (x, int(tops[x]))
        sky[x : x + w] = tops[x] + h
    return [spots[i] for i in range(len(boxes))]


class Atlas:
    """`parts` are meshes by name with their density in texels per metre, or (width, height) for a part whose
    texture is a picture of its own."""

    def __init__(self, size, parts):
        self.size, self.parts = size, parts
        self.colour, self.height = np.zeros((size, size, 3)), np.zeros((size, size))
        self.slope, self.rough = np.zeros((size, size, 2)), np.ones((size, size))
        self.metres, self.filled = np.ones((size, size)), np.zeros((size, size), bool)

        boxes = []  # (part, corner of the box in its own texture, its size there, texels per unit)
        self.labels, box_of = {}, {}
        for name, (mesh, density) in parts.items():
            if isinstance(density, tuple):
                self.labels[name], box_of[name] = np.zeros(len(mesh.uvs), int), [len(boxes)]
                boxes.append((name, np.zeros(2), np.ones(2), np.array(density)))
                continue
            label, corners = islands(mesh), triangles(mesh)
            self.labels[name], box_of[name] = label, []
            for k in range(label.max() + 1):
                own, flat = corners[label[corners[:, 0, 1]] == k], mesh.uvs[label == k]
                low, high = flat.min(0), flat.max(0)
                # Left and right may share a place
                same = [i for i, b in enumerate(boxes) if b[0] == name and np.abs(np.r_[b[1] - low, b[1] + b[2] - high]).max() < 1e-3]
                box_of[name].append(same[0] if same else len(boxes))
                if same:
                    continue
                metric = np.sqrt(size_of(mesh.verts[own[:, :, 0]]) / size_of(mesh.uvs[own[:, :, 1]]))
                dense = density(low) if callable(density) else density
                boxes.append((name, low, high - low, np.full(2, metric * dense)))
        few, many = 0.2, 3.0
        for _ in range(24):
            grow = (few + many) / 2
            spots = packed([np.ceil(b[2] * b[3] * grow).astype(int) + 1 for b in boxes], size)
            if spots:
                few, best = grow, spots
            else:
                many = grow
        self.grow = few
        spots = [(low, low + wide, np.array(spot) + 0.5, per * few) for (_, low, wide, per), spot in zip(boxes, best)]
        self.places = {name: [spots[i] for i in which] for name, which in box_of.items()}

    def uvs(self, name, uvs, label):
        """Texture coordinates of a part, in texels from the top left corner."""
        out = np.zeros_like(uvs)
        for k, (low, high, spot, per) in enumerate(self.places[name]):
            own = label == k
            out[own] = spot + np.stack([uvs[own, 0] - low[0], high[1] - uvs[own, 1]], 1) * per
        return out

    def place(self, name, mesh, label=None):
        """The mesh with its texture coordinates in the atlas. `label` says which island they are on."""
        at = self.uvs(name, mesh.uvs, self.labels[name] if label is None else label) / self.size
        mesh.uvs = np.stack([at[:, 0], 1 - at[:, 1]], 1)
        return mesh

    def texels(self, name, **carried):
        """Every texel of a part: (rows, columns), and what is carried by its vertices or texture coordinates."""
        mesh = self.parts[name][0]
        flat, corners = self.uvs(name, mesh.uvs, self.labels[name]), triangles(mesh)
        rows, columns, shares, owners = [], [], [], []
        for k, tri in enumerate(flat[corners[:, :, 1]]):
            (ax, ay), (bx, by), (cx, cy) = tri
            area = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay)
            if abs(area) < 1e-9:
                continue
            x0, y0 = np.floor(tri.min(0) - 0.5).astype(int)
            x1, y1 = np.ceil(tri.max(0) + 0.5).astype(int)
            y, x = np.mgrid[y0 : y1 + 1, x0 : x1 + 1]
            px, py = x + 0.5 - ax, y + 0.5 - ay
            v = (px * (cy - ay) - (cx - ax) * py) / area
            w = ((bx - ax) * py - px * (by - ay)) / area
            u = 1 - v - w
            hit = (u >= -1e-3) & (v >= -1e-3) & (w >= -1e-3)
            rows.append(y[hit])
            columns.append(x[hit])
            shares.append(np.stack([u[hit], v[hit], w[hit]], 1))
            owners.append(np.full(hit.sum(), k))
        rows, columns = np.concatenate(rows), np.concatenate(columns)
        shares, owners = np.vstack(shares), np.concatenate(owners)
        _, once = np.unique(rows * self.size + columns, return_index=True)
        rows, columns, shares, owners = rows[once], columns[once], shares[once], owners[once]
        got = Texels()
        got.spot = (rows, columns)
        got.metres = np.sqrt(size_of(mesh.verts[corners[:, :, 0]]) / size_of(flat[corners[:, :, 1]]))
        for key, values in dict(at=mesh.verts, normal=mesh.normals(), flat=mesh.uvs, **carried).items():
            which = corners[owners][:, :, 1 if len(values) == len(mesh.uvs) and key == "flat" else 0]
            setattr(got, key, np.einsum("ij,ij...->i...", shares, np.asarray(values, float)[which]))
        return got

    def put(self, texels, colour, rough, height=0.0, slope=0.0):
        self.fill(texels.spot, colour, rough, height, slope, texels.metres)

    def picture(self, name):
        """The rows and columns of a part that brings its own picture, from 0 to 1, v upwards."""
        _, _, spot, per = self.places[name][0]
        x, y = (spot - 0.5).astype(int)
        w, h = np.ceil(per).astype(int) + 1
        v, u = np.mgrid[y : y + h, x : x + w]
        got = Texels()
        got.spot, got.shape = (v.ravel(), u.ravel()), (h, w)
        got.flat = np.stack([(u.ravel() - x) / per[0], 1 - (v.ravel() - y) / per[1]], 1)
        return got

    def fill(self, spot, colour, rough, height, slope, metres):
        self.colour[spot], self.rough[spot], self.height[spot] = np.clip(colour, 0, 1), rough, height
        self.slope[spot], self.metres[spot], self.filled[spot] = slope, metres, True

    def finished(self):
        """Colours, normals and roughness, painted a little over the edges."""
        layers = [self.colour, self.height[..., None], self.slope, self.rough[..., None], self.metres[..., None]]
        stack, filled = np.concatenate(layers, 2), self.filled.copy()
        stack[~filled] = 0
        for _ in range(8):
            total, count = np.zeros_like(stack), np.zeros(filled.shape)
            for shift in ((0, 1), (0, -1), (1, 0), (-1, 0)):
                total += np.roll(stack, shift, (0, 1))
                count += np.roll(filled, shift, (0, 1))
            new = ~filled & (count > 0)
            stack[new] = total[new] / count[new][:, None]
            filled |= new
        stack[~filled] = [*stack[filled][:, :3].mean(0), 0, 0, 0, 0.8, 1]
        colour, height, slope, rough, metres = np.split(stack, [3, 4, 6, 7], 2)
        across = (np.roll(height, -1, 1) - np.roll(height, 1, 1)) / (2 * metres)
        down = (np.roll(height, -1, 0) - np.roll(height, 1, 0)) / (2 * metres)
        normal = np.concatenate([slope[..., :1] - across, slope[..., 1:] + down, np.ones_like(across)], 2)
        normal /= np.linalg.norm(normal, axis=2, keepdims=True)
        return colour, normal * 0.5 + 0.5, rough[..., 0]


class Texels:
    pass
