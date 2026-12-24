"""Builds Fredrik's daughter: blender -b --factory-startup -P figure/daughter.py

She has his colours and the same bones, so that the site can move both the same way, and two more for her
pigtails. She is modelled a metre tall. The site makes her smaller, and her head larger, the younger she is.
"""

import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))

import numpy as np

import skeleton as sk

for side in "LR":
    sk.BONES[f"tail.{side}"] = ("head", [], None)
    sk.NAMES.append(f"tail.{side}")

import bpy

import build
import head
import paint
from atlas import Atlas
from clothes import Surface, ease, grid
from gear import curve, follow, tube
from mesh import joined

OUT = HERE / "sources" / "daughter.glb"

LOOK = {
    # Rounder than his, with the eyes lower down and closer to the cheeks
    "skull": ((0.012, 0.858), (0.119, 0.113, 0.117)),
    "jaw": ((0.026, 0.803), (0.1, 0.08, 0.106), 2.1),
    "blend": 0.05,
    "nose": ((0.131, 0.82), (0.015, 0.012, 0.014), 0.012),
    "ear": (0.008, 0.822, 0.023),
    "eye": (0.043, 0.842, 0.021, 0.0205),
    "white": (0.0165, 0.0095, 0.0042),
    "brow": (0.022, 0.064, 0.879, 0.0048, 0.006),
    "smile": (0.028, 0.782, 0.012, 0.0034),
    "hairline": (0.915, 0.046),
    "beanie": (0, 0),
}


def out_of(side):
    return -1 if side == "L" else 1


def joints():
    rest = {"hips": (0, 0.42, 0), "spine": (0, 0.5, 0), "chest": (0, 0.565, 0), "neck": (0.004, 0.7, 0), "head": (0.006, 0.735, 0)}
    for side in "LR":
        s = out_of(side)
        wrist = np.array([0.012, 0.402, s * 0.148])
        rest |= {
            f"clavicle.{side}": (0, 0.672, s * 0.03),
            f"shoulder.{side}": (0, 0.66, s * 0.088),
            f"upper.{side}": (0, 0.66, s * 0.088),
            f"elbow.{side}": (-0.004, 0.525, s * 0.128),
            f"fore.{side}": (-0.004, 0.525, s * 0.128),
            f"twist.{side}": (0.004, 0.46, s * 0.139),
            f"hand.{side}": wrist,
            f"groin.{side}": (0, 0.42, s * 0.046),
            f"thigh.{side}": (0, 0.42, s * 0.046),
            f"knee.{side}": (0.004, 0.235, s * 0.048),
            f"shin.{side}": (0.004, 0.235, s * 0.048),
            f"foot.{side}": (-0.006, 0.048, s * 0.05),
            f"toe.{side}": (0.052, 0.018, s * 0.052),
            f"tail.{side}": tuple(PIGTAIL[0] * [1, 1, s]),
        }
        for finger, (x, y) in enumerate(((0.014, -0.034), (0.005, -0.038), (-0.004, -0.037), (-0.012, -0.033)), 2):
            for k in range(3):
                rest[f"finger{finger}-{k + 1}.{side}"] = wrist + [x, y - 0.012 * k, 0]
        for k, (x, y, z) in enumerate(((0.014, -0.012, -0.004), (0.025, -0.023, -0.008), (0.031, -0.033, -0.01)), 1):
            rest[f"finger1-{k}.{side}"] = wrist + [x, y, s * z]
    return {name: np.array(at, float) for name, at in rest.items()}


# Where a pigtail begins and how it hangs, on her right
PIGTAIL = np.array([(-0.045, 0.892, 0.102), (-0.06, 0.898, 0.136), (-0.068, 0.868, 0.166), (-0.066, 0.815, 0.176), (-0.05, 0.768, 0.168)])


def down(*stops):
    """What follows which bone on the way down: (height, bone) from the top, blended in between."""
    heights = [y for y, _ in stops][::-1]

    def weigh(verts):
        out = np.zeros((len(verts), len(sk.NAMES)))
        for i, (_, name) in enumerate(stops):
            own = np.eye(len(stops))[i][::-1]
            out[:, sk.NAMES.index(name)] += np.interp(verts[:, 1], heights, own)
        return out

    return weigh


FLAT = lambda i, j: (j, i)


def loft(rows, weigh, columns=36, square=2.0):
    """A closed sheet through ovals lying on top of each other: (height, back, front, half its width)."""
    sheet = []
    for y, back, front, wide in rows:
        a = np.linspace(0, 2 * np.pi, columns, endpoint=False)
        c, s = (np.sign(f(a)) * np.abs(f(a)) ** (2 / square) for f in (np.cos, np.sin))
        sheet.append(np.stack([(back + front) / 2 + c * (front - back) / 2, np.full(columns, y), s * wide], 1))
    heights = [r[0] for r in rows]
    return grid(sheet, FLAT, weigh, closed=True).facing(np.array([0, (min(heights) + max(heights)) / 2, 0]))


def dress():
    rows = [
        (0.7, -0.038, 0.046, 0.04),
        (0.703, -0.045, 0.053, 0.048),
        (0.697, -0.052, 0.06, 0.062),
        (0.684, -0.06, 0.068, 0.082),
        (0.664, -0.066, 0.075, 0.095),
        (0.63, -0.071, 0.081, 0.098),
        (0.58, -0.072, 0.085, 0.096),
        (0.53, -0.073, 0.088, 0.096),
        (0.505, -0.074, 0.09, 0.098),
        (0.48, -0.083, 0.1, 0.109),
        (0.44, -0.097, 0.114, 0.126),
        (0.39, -0.112, 0.128, 0.142),
        (0.35, -0.121, 0.137, 0.152),
        (0.335, -0.123, 0.139, 0.154),
        (0.329, -0.121, 0.137, 0.152),
        (0.332, -0.116, 0.132, 0.147),
        (0.4, -0.1, 0.116, 0.13),
    ]
    return loft(rows, down((0.62, "chest"), (0.56, "spine"), (0.5, "spine"), (0.45, "hips")), 44)


def sleeve(rest, side):
    a, b = rest[f"upper.{side}"], rest[f"fore.{side}"]
    path = [a + (b - a) * t for t in (-0.12, -0.06, 0.03, 0.15, 0.3, 0.45, 0.56, 0.59, 0.58, 0.45)]
    radius = [0.004, 0.026, 0.037, 0.041, 0.042, 0.0435, 0.045, 0.0435, 0.039, 0.036]
    return tube(path, radius, down((0.672, f"shoulder.{side}"), (0.63, f"upper.{side}")), FLAT, 20)


def arm(rest, side):
    a, b, c = (rest[f"{n}.{side}"] for n in ("upper", "fore", "hand"))
    path = curve([a + (b - a) * 0.25, a + (b - a) * 0.6, b, b + (c - b) * 0.5, c, c - [0, 0.012, 0]], 22)
    radius = np.interp(np.linspace(0, 1, 22), [0, 0.45, 0.75, 1], [0.029, 0.0265, 0.0225, 0.0165])
    names = [(0.56, "upper"), (0.525, "elbow"), (0.49, "fore"), (0.47, "fore"), (0.43, "twist"), (0.402, "hand")]
    parts = [tube(path, radius, down(*((y, f"{n}.{side}") for y, n in names)), FLAT, 18)]
    # A palm, four fingers in one, and a thumb
    s, eye = out_of(side), np.eye(3)
    palm = head.ball(c + [0.001, -0.022, 0], np.array([0.026, 0.029, 0.0185]), eye, 12, 18)
    palm.weights = follow(f"hand.{side}")(palm.verts)
    rows = [(c + [0, y, 0], w, d) for y, w, d in ((-0.024, 0.0235, 0.0155), (-0.037, 0.0245, 0.0155), (-0.052, 0.024, 0.015), (-0.065, 0.0205, 0.0135), (-0.074, 0.0125, 0.009), (-0.0765, 0.001, 0.001))]
    around = np.linspace(0, 2 * np.pi, 18, endpoint=False)
    fold = down((c[1] - 0.03, f"hand.{side}"), (c[1] - 0.042, f"finger3-1.{side}"), (c[1] - 0.052, f"finger3-2.{side}"), (c[1] - 0.064, f"finger3-3.{side}"))
    fingers = grid([[at + [np.cos(t) * w, 0, np.sin(t) * d] for t in around] for at, w, d in rows], FLAT, fold, closed=True)
    thumb = [rest[f"finger1-{k}.{side}"] for k in (1, 2, 3)]
    thumb = curve([thumb[0] + [-0.008, 0.004, 0], *thumb, thumb[2] + [0.003, -0.007, 0]], 12)
    ends = np.sqrt(1 - np.clip((np.linspace(0, 1, 12) - 0.7) / 0.3, 0, 0.99) ** 2)
    bend = down((rest[f"finger1-1.{side}"][1], f"finger1-1.{side}"), (rest[f"finger1-2.{side}"][1], f"finger1-2.{side}"), (rest[f"finger1-3.{side}"][1], f"finger1-3.{side}"))
    parts += [palm, fingers.facing(c + [0, -0.045, 0]), tube(thumb, 0.0098 * ends, bend, FLAT, 12)]
    return joined(parts)


def leg(rest, side):
    a, b, c = (rest[f"{n}.{side}"] for n in ("thigh", "shin", "foot"))
    path = curve([a + [0, 0.02, 0], a + (b - a) * 0.5, b, b + (c - b) * 0.5, c + [0, 0.004, 0]], 24)
    radius = np.interp(np.linspace(0, 1, 24), [0, 0.3, 0.52, 0.72, 1], [0.05, 0.048, 0.041, 0.039, 0.031])
    names = [(0.42, "groin"), (0.37, "thigh"), (0.265, "thigh"), (0.235, "knee"), (0.205, "shin"), (0.07, "shin"), (0.045, "foot")]
    return tube(path, radius, down(*((y, f"{n}.{side}") for y, n in names)), FLAT, 22)


def shoe(rest, side):
    foot, toe = sk.NAMES.index(f"foot.{side}"), sk.NAMES.index(f"toe.{side}")

    def weigh(verts):
        out = np.zeros((len(verts), len(sk.NAMES)))
        out[:, toe] = ease(verts[:, 0], 0.035, 0.065)
        out[:, foot] = 1 - out[:, toe]
        return out

    rows = [
        (0.0005, 0.02, 0.03, 0.003),
        (0.0, -0.036, 0.094, 0.031),
        (0.002, -0.044, 0.102, 0.037),
        (0.012, -0.046, 0.104, 0.039),
        (0.0135, -0.043, 0.101, 0.0365),
        (0.026, -0.043, 0.099, 0.036),
        (0.038, -0.042, 0.088, 0.0345),
        (0.048, -0.041, 0.066, 0.034),
        (0.058, -0.041, 0.042, 0.034),
        (0.07, -0.042, 0.032, 0.034),
        (0.0725, -0.039, 0.029, 0.031),
        (0.06, -0.036, 0.026, 0.028),
    ]
    out = loft(rows, weigh, 32, 2.3)
    out.verts = out.verts + [0, 0, rest[f"foot.{side}"][2]]
    return out


def locks(skull, forehead, crown, front, back, volume):
    """Hair combed from the parting on her crown down to where it ends: fringe and sides."""
    out = []
    across = np.sin(np.linspace(-np.pi / 2, np.pi / 2, 11))
    ts = np.r_[0, 0.03, 0.08, np.linspace(0.16, 0.84, 9), 0.91, 0.96, 0.985, 1]
    for k in range(len(forehead) - 1):
        rows = []
        for t in ts:
            row = []
            for c in across:
                f, bulge = (c + 1) / 2, np.sqrt(1 - c * c)
                aside = np.interp(ease(t, 0, 0.9), [0, 1], [crown[k] + (crown[k + 1] - crown[k]) * f, forehead[k] + (forehead[k + 1] - forehead[k]) * f])
                end = front[k] + (front[k + 1] - front[k]) * f + 5 * (1 - bulge)
                full = np.sqrt(1 - max(0, (t - 0.86) / 0.14) ** 2) * ease(t, 0, 0.5)
                row.append(skull.at(back + (end - back) * t, aside, 0.009 + 0.003 * ease(t, 0, 0.1) + volume * full * (0.55 + 0.45 * bulge)))
            rows.append([head.under(skull, row[0]), *row, head.under(skull, row[-1])])
        out.append(grid(rows, FLAT, skull.weigh).facing(skull.centre))
    return joined(out)


def pigtail(side):
    s = out_of(side)
    path = curve(PIGTAIL * [1, 1, s], 26)
    radius = np.interp(np.linspace(0, 1, 26), [0, 0.1, 0.35, 0.65, 0.88, 0.97, 1], [0.012, 0.018, 0.032, 0.031, 0.018, 0.008, 0.001])
    return tube(path, radius, follow(f"tail.{side}"), FLAT, 18)


def band(side):
    s = out_of(side)
    a, b = PIGTAIL[0] * [1, 1, s], PIGTAIL[1] * [1, 1, s]
    out = head.ball(a + (b - a) * 0.3, np.array([0.019, 0.019, 0.019]), np.eye(3), 12, 18)
    out.weights = follow(f"tail.{side}")(out.verts)
    return out


def buttons():
    out = []
    for y in (0.655, 0.625):
        out.append(head.ball([np.interp(y, [0.63, 0.664], [0.082, 0.076]), y, 0], np.array([0.004, 0.0065, 0.0065]), np.eye(3), 8, 14))
        out[-1].weights = follow("chest")(out[-1].verts)
    return joined(out)


def collar():
    a = np.linspace(0, 2 * np.pi, 41)
    path = np.stack([0.004 + 0.05 * np.cos(a), 0.703 - 0.006 * np.cos(a), 0.051 * np.sin(a)], 1)
    return tube(path, 0.011, follow("chest"), FLAT, 12)


PINK, PINKER, WHITE = paint.rgb("#f08fb4"), paint.rgb("#d65f8f"), paint.rgb("#fdfbf8")


def cloth(t, skull):
    """Pink, with a seam around her waist and one above the hem."""
    weave, y = paint.noise(t.at * 260, 5), t.at[:, 1]
    seam = np.maximum(np.exp(-(((y - 0.505) / 0.003) ** 2)), np.exp(-(((y - 0.35) / 0.002) ** 2)))
    colour = paint.mix(PINK * (1 + 0.03 * weave[:, None]), PINKER, 0.6 * seam)
    return colour * paint.shut(t.open, 0.35), np.full(len(t.at), 0.86), 0.0002 * weave


def shoes(t, skull):
    sole = ease(0.0135 - t.at[:, 1], -0.0008, 0.0008)
    return paint.mix(PINKER, WHITE, sole) * paint.shut(t.open, 0.5), 0.55 + 0.25 * sole, 0.0


def daughter():
    rest, skull = joints(), head.Skull(LOOK)
    both = lambda part: joined([part(rest, side) for side in "LR"])
    bald = skull.inside(skull.form.verts) < 0.012
    neck = tube([(0.004, y, 0) for y in (0.68, 0.7, 0.72, 0.76)], 0.036, down((0.7, "neck"), (0.73, "head")), FLAT, 18)
    hair = joined(
        [
            locks(skull, (-50, -30, -9, 12, 31, 50), (-30, -18, -4, 10, 20, 30), (47, 37, 33, 33, 37, 47), 96, 0.014),
            *(pigtail(side) for side in "LR"),
        ]
    )
    parts = {
        "skin": (joined([neck, both(arm)]), 300, paint.flat(paint.SKIN, 0.55)),
        "face": (skull.form.only(lambda f: bald[f].any()), 330, lambda t, s: (cheeks(t.at) * paint.shut(t.open, 0.3), np.full(len(t.at), 0.55), 0.0)),
        "ears": (head.ears(skull), 250, paint.flat(paint.SKIN, 0.55)),
        **{name: (mesh, 300, getattr(paint, name)) for name, mesh in head.eyes(skull).items()},
        "brows": (head.brows(skull), 200, paint.flat(paint.SHADE, 0.6, 0.2)),
        "smile": (head.smile(skull), 200, paint.smile),
        "coat": (head.short_sides(skull, 0.012), 200, paint.flat(paint.BLOND, 0.5, 0.4)),
        "hair": (hair, 200, paint.hair),
        "bands": (joined([band(side) for side in "LR"]), 200, paint.flat(PINKER, 0.5)),
        "dress": (joined([dress(), both(sleeve)]), 260, cloth),
        "collar": (collar(), 260, paint.flat(WHITE, 0.8)),
        "buttons": (buttons(), 260, paint.buttons),
        "trousers": (both(leg), 220, paint.flat(WHITE, 0.85, 0.4)),
        "shoes": (both(shoe), 300, shoes),
    }
    return rest, skull, parts


def cheeks(at):
    """A little redder than the rest of her face."""
    far = np.linalg.norm((at - [0.105, 0.806, 0]) * [1, 1, 0] + [0, 0, 1] * (np.abs(at[:, 2:]) - 0.068), axis=1)
    return paint.mix(paint.SKIN, paint.rgb("#e2897a"), 0.55 * (1 - ease(far, 0.008, 0.036)))


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    rest, skull, parts = daughter()
    atlas = Atlas(512, {name: (mesh, density) for name, (mesh, density, _) in parts.items()})
    drawn = ("whites", "iris", "pupil", "light", "brows", "smile")
    around = Surface(joined([mesh for name, (mesh, *_) in parts.items() if name not in drawn]))
    for name, (mesh, _, painter) in parts.items():
        t = atlas.texels(name, open=build.openness(mesh, around))
        atlas.put(t, *painter(t, skull))
    # The bones and the skin of her father are raised by the soles of his shoes; hers already stand on them
    low = lambda at: at - np.array([0, build.SOLE, 0])
    for mesh, *_ in parts.values():
        mesh.verts = low(mesh.verts)
    build.export({name: low(at) for name, at in rest.items()}, {name: (*part, "body") for name, part in parts.items()}, atlas, OUT)


main()
