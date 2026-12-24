"""Fredrik's body in the pose the skeleton is tied to, and MakeHuman's clothes on it."""

import json
from pathlib import Path

import numpy as np

import makehuman as mh
import skeleton as sk
from face import SLIDERS, simpler

SHAPE = {
    "macrodetails/caucasian-male-young": 1,
    "macrodetails/universal-male-young-averagemuscle-averageweight": 1,
}
SKIN = 13380  # The vertices after these are MakeHuman's helpers


class Person:
    def __init__(self):
        likeness = json.loads((Path(__file__).parent / "likeness.json").read_text())
        # His clothes and his height are made to the first, whatever his face does
        self.lifelike = mh.body(SHAPE | likeness)
        self.raw = raw = simpler(mh.body(SHAPE | likeness | SLIDERS), SKIN)
        self.floor = self.lifelike[:SKIN, 1].min()
        self.scale = sk.HEIGHT / (self.lifelike[:SKIN, 1].max() - self.floor)
        self.apart = self.fit(raw)
        self.weights = sk.skin_weights(len(raw))
        self.joints = sk.joints(self.fit(self.lifelike))
        self.apart = self.bigger_head(self.apart, self.weights)
        self.turns = sk.at_ease(self.joints)
        self.rest, _ = sk.place(self.joints, self.turns)
        self.verts = self.lower(self.apart, self.weights, 1)

        balls = self.wear("eyes/low-poly/low-poly.mhclo", raw)[1]
        self.eyes = np.array([(b.min(0) + b.max(0)) / 2 for b in (balls[balls[:, 2] < 0], balls[balls[:, 2] > 0])])

    def fit(self, raw):
        return sk.to_site((raw - [0, self.floor, 0]) * self.scale)

    def bigger_head(self, verts, weights):
        grow = 1 + (sk.HEAD - 1) * weights[:, [sk.NAMES.index("head")]]
        return self.joints["head"] + (verts - self.joints["head"]) * grow

    def lower(self, verts, weights, amount):
        """Arms and legs on their way from apart (0) to at ease (1)."""
        turns = {name: part_way(r, amount) for name, r in self.turns.items()}
        return sk.move(verts, weights, self.joints, *sk.place(self.joints, turns))

    def wear(self, path, raw=None):
        """A garment as MakeHuman puts it on him, still with arms and legs apart."""
        raw = self.lifelike if raw is None else raw
        worn = mh.Worn(path)
        near = np.einsum("ijk,ij->ik", self.weights[worn.corners], np.abs(worn.weights))
        near /= near.sum(1, keepdims=True)
        return worn.obj, self.bigger_head(self.fit(worn.on(raw)), near), near


def part_way(rotation, amount):
    angle = np.degrees(np.arccos(np.clip((np.trace(rotation) - 1) / 2, -1, 1)))
    axis = [rotation[2, 1] - rotation[1, 2], rotation[0, 2] - rotation[2, 0], rotation[1, 0] - rotation[0, 1]]
    return sk.turn(axis, angle * amount) if angle > 1e-3 else np.eye(3)


def pieces(obj):
    """Which connected piece every vertex belongs to, biggest first."""
    parent = np.arange(len(obj.verts))

    def root(i):
        while parent[i] != i:
            parent[i] = parent[parent[i]]
            i = parent[i]
        return i

    for face in obj.faces:
        for a, _ in face[1:]:
            parent[root(a)] = root(face[0][0])
    labels = np.array([root(i) for i in range(len(parent))])
    names, counts = np.unique(labels, return_counts=True)
    order = {n: i for i, n in enumerate(names[np.argsort(-counts)])}
    return np.array([order[n] for n in labels])
