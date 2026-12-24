"""The bones, which part of the skin follows which, and moving a mesh by them.

Everything from here on is in the axes of the site: metres, y up, facing +x, his right hand at +z.
"""

import json
from functools import lru_cache

import numpy as np

import makehuman as mh

HEIGHT = 1.665  # Barefoot, without hair
HEAD = 1.17  # The world is a toy box and he is small in it: a slightly larger head keeps his face readable

FINGERS = [f"finger{f}-{k}" for f in range(1, 6) for k in range(1, 4)]

# name: (parent, MakeHuman's bones it takes the skin of, whose head it turns around)
SPINE = {
    "hips": (None, ["root", "spine05", "pelvis.L", "pelvis.R"], None),
    "spine": ("hips", ["spine04", "spine03"], "spine04"),
    "chest": ("spine", ["spine02", "spine01", "breast.L", "breast.R"], "spine02"),
    "neck": ("chest", ["neck01", "neck02"], "neck01"),
    "head": ("neck", ["neck03", "head"], "neck03"),
}
SIDE = {
    "clavicle": ("chest", ["clavicle"], "clavicle"),
    "shoulder": ("clavicle", ["shoulder01"], "upperarm01"),
    "upper": ("clavicle", ["upperarm01", "upperarm02"], "upperarm01"),
    "elbow": ("upper", [], "lowerarm01"),
    "fore": ("upper", ["lowerarm01"], "lowerarm01"),
    "twist": ("fore", ["lowerarm02"], "lowerarm02"),
    "hand": ("twist", ["wrist"] + [f"metacarpal{k}" for k in range(1, 5)], "wrist"),
    "groin": ("hips", [], "upperleg01"),
    "thigh": ("hips", ["upperleg01", "upperleg02"], "upperleg01"),
    "knee": ("thigh", [], "lowerleg01"),
    "shin": ("thigh", ["lowerleg01", "lowerleg02"], "lowerleg01"),
    "foot": ("shin", ["foot"], "foot"),
    "toe": ("foot", ["toe"], "toe3-1"),
}
for finger in FINGERS:
    f, k = finger[6], int(finger[8])
    SIDE[finger] = ("hand" if k == 1 else f"finger{f}-{k - 1}", [finger], finger)

BONES = dict(SPINE)
for side in "LR":
    for name, (parent, sources, joint) in SIDE.items():
        parent = parent if parent in SPINE else f"{parent}.{side}"
        BONES[f"{name}.{side}"] = (parent, [f"{s}.{side}" for s in sources], f"{joint}.{side}")

# Joints that turn half way between two bones, which keeps elbows and knees from folding flat
HALVES = {}
for side in "LR":
    for half, before, after in [("elbow", "upper", "fore"), ("groin", "hips", "thigh"), ("knee", "thigh", "shin")]:
        before = before if before in SPINE else f"{before}.{side}"
        HALVES[f"{half}.{side}"] = (before, f"{after}.{side}")

NAMES = list(BONES)


def to_site(verts):
    return np.stack([verts[:, 2], verts[:, 1], -verts[:, 0]], 1)


@lru_cache
def rig():
    return json.loads((mh.DATA / "rigs" / "default.mhskel").read_text())


def joints(verts):
    """Where every bone turns, from the little cubes that MakeHuman keeps in its mesh."""
    rigged = rig()
    at = lambda bone: verts[rigged["joints"][rigged["bones"][bone]["head"]]].mean(0)
    found = {name: at(joint) for name, (_, _, joint) in BONES.items() if joint}
    found["hips"] = (found["thigh.L"] + found["thigh.R"]) / 2
    return found


def skin_weights(count):
    """One row per vertex of the base mesh, one column per bone."""
    known = json.loads((mh.DATA / "rigs" / "default_weights.mhw").read_text())["weights"]
    bones, weights = rig()["bones"], np.zeros((count, len(NAMES)))

    def owner(bone):
        while bone:
            for i, (_, sources, _) in enumerate(BONES.values()):
                if bone in sources or any(s[:-2] == "toe" and bone[:3] == "toe" and bone[-1] == s[-1] for s in sources):
                    return i
            bone = bones[bone]["parent"]
        return 0

    for bone, pairs in known.items():
        pairs = np.array(pairs)
        weights[pairs[:, 0].astype(int), owner(bone)] += pairs[:, 1]
    weights /= np.maximum(weights.sum(1, keepdims=True), 1e-9)
    return share_halves(weights)


def share_halves(weights):
    weights = weights.copy()
    for half, (before, after) in HALVES.items():
        h, a, b = NAMES.index(half), NAMES.index(before), NAMES.index(after)
        both = weights[:, a] + weights[:, b]
        t = np.divide(weights[:, b], both, out=np.zeros_like(both), where=both > 1e-6)
        weights[:, a] = both * np.maximum(0, 1 - 2 * t)
        weights[:, b] = both * np.maximum(0, 2 * t - 1)
        weights[:, h] = both - weights[:, a] - weights[:, b]
    return weights


def turn(axis, degrees):
    axis = np.array(axis, float) / np.linalg.norm(axis)
    a = np.radians(degrees)
    k = np.array([[0, -axis[2], axis[1]], [axis[2], 0, -axis[0]], [-axis[1], axis[0], 0]])
    return np.eye(3) + np.sin(a) * k + (1 - np.cos(a)) * k @ k


def half_way(a, b):
    """The rotation in the middle of two."""
    r = a.T @ b
    angle = np.arccos(np.clip((np.trace(r) - 1) / 2, -1, 1))
    if angle < 1e-6:
        return a
    axis = np.array([r[2, 1] - r[1, 2], r[0, 2] - r[2, 0], r[1, 0] - r[0, 1]])
    return a @ turn(axis, np.degrees(angle) / 2)


def place(rest, turns, root=np.zeros(3)):
    """Turns are rotations away from the rest pose, seen from outside. Returns joints and rotations."""
    at, rotation = {}, {}
    for name, (parent, *_) in BONES.items():
        if parent is None:
            at[name], rotation[name] = rest[name] + root, turns.get(name, np.eye(3))
            continue
        rotation[name] = turns.get(name, rotation[parent])
        at[name] = at[parent] + rotation[parent] @ (rest[name] - rest[parent])
    for half, (before, after) in HALVES.items():
        rotation[half] = half_way(rotation[before], rotation[after])
    for side in "LR":
        rotation[f"shoulder.{side}"] = half_way(rotation[f"clavicle.{side}"], rotation[f"upper.{side}"])
    return at, rotation


def move(verts, weights, rest, at, rotation):
    out = np.zeros_like(verts)
    for i, name in enumerate(NAMES):
        w = weights[:, i : i + 1]
        if w.any():
            out += w * ((verts - rest[name]) @ rotation[name].T + at[name])
    return out


def towards(a, b):
    """The shortest rotation from one direction to another."""
    a, b = a / np.linalg.norm(a), b / np.linalg.norm(b)
    axis = np.cross(a, b)
    if np.linalg.norm(axis) < 1e-9:
        return np.eye(3)
    return turn(axis, np.degrees(np.arctan2(np.linalg.norm(axis), a @ b)))


def at_ease(rest):
    """MakeHuman stands with arms and legs apart. This brings them down to how he stands and walks."""
    turns = {}
    for side, out in (("L", -1), ("R", 1)):
        arm = np.array([0.02, -1, out * 0.2])
        raw = rest[f"fore.{side}"] - rest[f"upper.{side}"]
        upper = towards(raw, arm)
        # The palm comes to lie against the thigh, thumb forwards
        fore = towards(upper @ (rest[f"hand.{side}"] - rest[f"fore.{side}"]), np.array([0.2, -1, out * 0.09])) @ upper
        across = fore @ (rest[f"finger2-1.{side}"] - rest[f"finger5-1.{side}"])
        along = fore @ (rest[f"finger3-1.{side}"] - rest[f"hand.{side}"])
        along /= np.linalg.norm(along)
        flat = lambda v: v - along * (v @ along)
        spin = towards(flat(across), flat(np.array([1.0, 0, 0])))
        half = half_way(np.eye(3), spin)
        turns |= {f"upper.{side}": upper, f"fore.{side}": fore, f"twist.{side}": half @ fore, f"hand.{side}": spin @ fore}
        turns[f"clavicle.{side}"] = turn([1, 0, 0], out * 4)

        leg = towards(rest[f"foot.{side}"] - rest[f"thigh.{side}"], np.array([0, -1, out * 0.012]))
        turns |= {f"thigh.{side}": leg, f"shin.{side}": leg}
        turns[f"foot.{side}"] = turns[f"toe.{side}"] = turn([0, 1, 0], out * 0)
    return turns
