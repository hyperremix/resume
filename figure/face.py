"""Draws his face simpler than life, as in an animated film: big eyes, a broad smile and no creases.

This works on MakeHuman's own mesh, before it is made to his size, so everything that is tied to the skin follows.
"""

import numpy as np

import makehuman as mh

EYES = 1.42  # How much bigger the eyes are
SMILE = 0.045  # How far the corners of his mouth go up
# Instead of those in likeness.json: open eyes, higher brows, full temples, a plain nose and a round lower lip
SLIDERS = {
    "expression/units/caucasian/eye-left-slit": 0,
    "expression/units/caucasian/eye-right-slit": 0,
    "expression/units/caucasian/eyebrows-left-down": 0,
    "expression/units/caucasian/eyebrows-right-down": 0,
    "eyebrows/eyebrows-trans-down": 0.2,
    "eyes/l-eye-height1-decr": 0,
    "eyes/r-eye-height1-decr": 0,
    "eyes/l-eye-height2-incr": 0.7,
    "eyes/r-eye-height2-incr": 0.7,
    "forehead/forehead-temple-decr": 0,
    "forehead/forehead-temple-incr": 0.6,
    "mouth/mouth-lowerlip-ext-down": 0.6,
    "mouth/mouth-upperlip-volume-incr": 0.5,
    "nose/nose-base-down": 0,
    "nose/nose-nostrils-width-incr": 0,
    "nose/nose-width3-incr": 0.35,
}


def close(verts, spot, full, none):
    """1 up to `full` from a spot, 0 from `none` on."""
    t = np.clip((none - np.linalg.norm(verts - spot, axis=1)) / (none - full), 0, 1)
    return t * t * (3 - 2 * t)


def part(verts, group):
    base = mh.base()
    return verts[sorted({v for f, g in zip(base.faces, base.groups) if g == group for v, _ in f})]


def smooth(verts, amount, times):
    """Lets every vertex go towards its neighbours, by an amount of its own."""
    sides = {(p[0], q[0]) for f in mh.base().faces for p, q in zip(f, f[1:] + f[:1])}
    a, b = np.array(sorted(sides | {(q, p) for p, q in sides})).T
    count = np.maximum(np.bincount(a, minlength=len(verts)), 1)[:, None]
    for _ in range(times):
        mean = np.stack([np.bincount(a, verts[b, k], len(verts)) for k in range(3)], 1) / count
        verts = verts + (mean - verts) * amount[:, None]
    return verts


def simpler(verts, skin):
    """`skin` is how many of the vertices are his skin; the others are MakeHuman's helpers."""
    balls = [part(verts, f"helper-{side}-eye") for side in "lr"]
    eyes = [(b.min(0) + b.max(0)) / 2 for b in balls]
    ball = np.ptp(balls[0][:, 1]) / 2
    teeth = part(verts, "helper-upper-teeth")
    mouth = np.array([0, teeth[:, 1].min(), teeth[:, 2].max()])

    # The corners of the mouth go up
    side = np.clip(np.abs(verts[:, 0]) / 0.3, 0, 1.3)
    verts[:, 1] += SMILE * (side**2 - 0.35) * close(verts, mouth, 0.3, 0.6)

    # Bigger eyes, not further out
    moved = np.zeros_like(verts)
    for eye in eyes:
        way = verts - eye
        way[:, 2] = np.minimum(way[:, 2], ball * 1.15) - ball * 0.8
        moved += way * ((EYES - 1) * close(verts, eye, ball * 1.35, ball * 3.4))[:, None]
    verts = verts + moved

    # No creases: the skin goes smooth, the lips a little, the lids and the ears not at all
    face = close(verts, (eyes[0] + eyes[1] + mouth) / 3, 0.85, 1.25) * np.clip((verts[:, 2] - 0.45) / 0.2, 0, 1)
    lids = [close(verts, eye - [0, 0, ball * 0.3], ball * EYES * 1.15, ball * EYES * 1.4) for eye in eyes]
    lips = np.hypot(verts[:, 0] / 1.75, verts[:, 1] - mouth[1])
    keep = np.maximum.reduce([*lids, 0.82 * np.clip((0.24 - lips) / 0.08, 0, 1)])
    return smooth(verts, 0.5 * face * (1 - keep) * (np.arange(len(verts)) < skin), 16)
