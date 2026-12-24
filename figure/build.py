"""Builds Fredrik and writes him to the site: blender -b --factory-startup -P figure/build.py"""

import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))

import bpy
import numpy as np
from mathutils import Matrix, Vector
from mathutils.kdtree import KDTree

import clothes
import gear
import head
import makehuman as mh
import paint
import skeleton as sk
from atlas import Atlas
from clothes import Surface
from mesh import Mesh
from person import SKIN, Person

SIZE = 1024
OUT = HERE / "sources" / "figure.glb"  # Still to be packed, see README.md


def part_of(person, group):
    """One of the groups of MakeHuman's base mesh."""
    base = mh.base()
    return Mesh(person.verts, [f for f, g in zip(base.faces, base.groups) if g == group], base.uvs, person.weights).tidy()


def on_face(low):
    """Whether that is where the texture of MakeHuman's face starts."""
    return low[0] > 0.6 and low[1] > 0.14


def on_head(mesh, skull):
    mesh.weights = skull.weigh(mesh.verts)
    return mesh


def bare(person, skin, sleeves):
    """The skin that can be seen, and a little more."""
    of = lambda *names: skin.weights[:, [sk.NAMES.index(n) for n in names]].sum(1)
    x, y, z = skin.verts.T
    keep = (of("head", "neck") > 0.02) & (y > 1.33) & (np.abs(z) < 0.1)
    keep |= (x > 0) & (np.abs(z) < 0.075) & (y > 1.25)
    for side in "LR":
        a, b = person.rest[f"upper.{side}"], person.rest[f"fore.{side}"]
        along = (skin.verts - a) @ (b - a) / np.linalg.norm(b - a)
        arm = [n for n in sk.NAMES if n.endswith(side) and n[:4] in ("uppe", "elbo", "fore", "twis", "hand", "fing")]
        keep |= (of(*arm) > 0.5) & (along > sleeves[side] - 0.06)
    keep |= (y > 0.035) & (y < 0.22) & (x < 0.045)  # Painted as socks
    return keep


def tucked(skin, over, deep=0.004):
    """Skin under cloth goes in a little, so that it cannot come through when he moves."""
    under = Surface(over)
    normals = skin.normals()
    covered = np.array([under.hit(v + n * 0.0005, n, 0.03) is not None for v, n in zip(skin.verts, normals)], float)
    near = skin.neighbours()
    covered = np.array([min(covered[i], *(covered[j] for j in near[i])) if near[i] else covered[i] for i in range(len(covered))])
    skin.verts = skin.verts - normals * (covered * deep)[:, None]


def openness(mesh, around, reach=0.05, rays=28):
    """How much of the light gets to every vertex, from 0 to 1."""
    up = (np.arange(rays) + 0.5) / rays
    turn = np.pi * (1 + 5**0.5) * np.arange(rays)
    ways = np.stack([np.cos(turn) * np.sqrt(1 - up**2), np.sin(turn) * np.sqrt(1 - up**2), up], 1)
    out, normals = np.ones(len(mesh.verts)), mesh.normals()
    for i, (v, n) in enumerate(zip(mesh.verts, normals)):
        side = np.cross(n, [0, 1, 0] if abs(n[1]) < 0.9 else [1, 0, 0])
        side /= max(np.linalg.norm(side), 1e-9)
        dark = 0
        for w, a in zip(ways @ np.stack([side, np.cross(n, side), n]), up):
            *_, far = around.tree.ray_cast(Vector(v + n * 0.0006), Vector(w), reach)
            dark += 0 if far is None else a * (1 - far / reach)
        out[i] = max(0, 1 - dark / up.sum())
    return out


def hem_distance(shirt):
    """How far every vertex is from the edge of its own part of the shirt: a sleeve or the body."""
    sleeve = shirt.weights[:, [i for i, n in enumerate(sk.NAMES) if n[:5] in ("upper", "elbow", "shoul")]].sum(1) > 0.5
    out = np.ones(len(shirt.verts))
    for part in (sleeve, ~sleeve):
        edge = [v for r in clothes_hems(shirt) for v in r if part[v]]
        tree = KDTree(len(edge))
        for v in edge:
            tree.insert(shirt.verts[v], v)
        tree.balance()
        out[part] = [tree.find(v)[2] for v in shirt.verts[part]]
    return out


def fredrik():
    """All parts of him: name → (mesh, texels per metre or size of its picture, painter, which of the models)."""
    person = Person()
    whole = part_of(person, "body")
    skull = head.Skull(whole, person)
    jeans = clothes.jeans(person)
    polo = clothes.polo(person, whole, jeans)
    shoes, _ = clothes.shoes(person)
    cloth = [polo["shirt"], polo["collar"], polo["bandL"], polo["bandR"], polo["placket"], jeans]
    worn = head.joined(cloth)

    sleeves = {}
    rims = [r for r in polo["shirt"].rims()]
    hems = sorted(clothes_hems(polo["shirt"]), key=lambda r: polo["shirt"].verts[r][:, 2].mean())
    for side, rim in (("L", hems[0]), ("R", hems[-1])):
        a, b = person.rest[f"upper.{side}"], person.rest[f"fore.{side}"]
        sleeves[side] = ((polo["shirt"].verts[rim] - a) @ (b - a) / np.linalg.norm(b - a)).mean()

    keep = bare(person, whole, sleeves)
    skin = whole.only(lambda f: keep[f].all())
    tucked(skin, head.joined([*cloth, shoes]))
    coat = head.short_sides(skull, whole)

    obj, verts, weights = person.wear("eyes/low-poly/low-poly.mhclo", person.raw)
    eyes = on_head(Mesh(verts, obj.faces, obj.uvs, weights).tidy(), skull)
    obj, verts, weights = person.wear("eyebrows/eyebrow009/eyebrow009.mhclo", person.raw)
    brows = Surface(Mesh(verts, obj.faces, obj.uvs, weights))
    teeth = on_head(part_of(person, "helper-upper-teeth"), skull)
    teeth.verts += [0.003, -0.007, 0]  # So that his smile shows them, and no dark gap

    face = paint.Face(person, skull, skin, brows)
    face.ball = np.median(np.linalg.norm(eyes.verts[eyes.verts[:, 2] > 0] - person.eyes[np.argmax(person.eyes[:, 2])], axis=1))

    lay = Surface(worn)
    parts = {
        "skin": (skin, lambda low: 1000 if on_face(low) else 260 if low[1] < 0.2 else 200, paint.skin, "body"),
        "eyes": (eyes, 900, paint.eyes, "body"),
        "teeth": (teeth, 500, paint.teeth, "body"),
        "shirt": (polo["shirt"], 300, paint.polo, "body"),
        "collar": (polo["collar"], 300, lambda t, f: paint.polo(t, f, 0.45), "body"),
        "bandL": (polo["bandL"], 300, lambda t, f: paint.polo(t, f, 0.45), "body"),
        "bandR": (polo["bandR"], 300, lambda t, f: paint.polo(t, f, 0.45), "body"),
        "placket": (polo["placket"], 300, lambda t, f: paint.polo(t, f, 0.45), "body"),
        "buttons": (head.joined(polo["buttons"]), 300, paint.buttons, "body"),
        "jeans": (jeans, 300, paint.Denim(), "body"),
        "shoes": (shoes, 420, paint.shoes, "body"),
        "hair": (head.joined(head.swept_back(skull)), (200, 260), paint.hair, "hair"),
        "backpack": (gear.backpack(lay), (170, 170), paint.backpack, "backpack"),
        "bag": (gear.shoulder_bag(lay), (170, 170), paint.shoulder_bag, "bag"),
        "beanie": (gear.beanie(skull), (64, 170), paint.beanie, "winter"),
        "scarf": (gear.scarf(Surface(head.joined([worn, skin]))), (150, 170), paint.scarf, "winter"),
    }
    return person, skull, face, parts, coat


def clothes_hems(shirt):
    """The edges of the shirt after hemming: two sleeves and the bottom."""
    return [r for r in shirt.rims() if shirt.verts[r][:, 1].mean() < shirt.verts[:, 1].max() - 0.12]


def painted(face, parts):
    atlas = Atlas(SIZE, {name: (mesh, density) for name, (mesh, density, *_) in parts.items()})
    body = {n: m for n, (m, _, _, model) in parts.items() if model == "body"}
    hands = body["skin"].weights[:, [i for i, n in enumerate(sk.NAMES) if n[:4] in ("hand", "fing", "twis", "fore")]].sum(1) > 0.4
    still = body["skin"].only(lambda f: not hands[f].any())
    around = Surface(head.joined([still, *(m for n, m in body.items() if n != "skin")]))
    alone = Surface(body["skin"])
    for name, (mesh, _, painter, model) in parts.items():
        if model == "body":
            carried = {"open": openness(mesh, around)}
            if name == "skin":
                carried["open"][hands] = openness(mesh, alone, 0.03)[hands]
            if name == "shirt":
                # What it touches moves away from it when he does
                carried = {"open": np.maximum(openness(mesh, Surface(mesh), 0.03), 0.6), "hem": hem_distance(mesh)}
            t = atlas.texels(name, **carried)
            atlas.put(t, *painter(t, face))
        else:
            p = atlas.picture(name)
            metres = 0.6 / p.shape[0]
            colour, rough, height = painter(p)
            atlas.fill(p.spot, colour, rough, height, 0.0, metres)
    return atlas


def picture(name, pixels, data):
    h, w = pixels.shape[:2]
    image = bpy.data.images.new(name, w, h, alpha=False, is_data=data)
    full = np.ones((h, w, 4), np.float32)
    full[..., :3] = pixels
    image.pixels.foreach_set(full[::-1].ravel())
    image.filepath_raw, image.file_format = f"{bpy.app.tempdir}{name}.png", "PNG"
    image.save()
    return image


def material(colour, normal, rough):
    out = bpy.data.materials.new("figure")
    out.use_nodes = True
    nodes, links = out.node_tree.nodes, out.node_tree.links
    shader = next(n for n in nodes if n.type == "BSDF_PRINCIPLED")

    def image(pixels, name, data):
        node = nodes.new("ShaderNodeTexImage")
        node.image = picture(name, pixels, data)
        if data:
            node.image.colorspace_settings.name = "Non-Color"
        return node.outputs["Color"]

    links.new(image(colour, "colour", False), shader.inputs["Base Color"])
    bump = nodes.new("ShaderNodeNormalMap")
    links.new(image(normal, "normal", True), bump.inputs["Color"])
    links.new(bump.outputs["Normal"], shader.inputs["Normal"])
    split = nodes.new("ShaderNodeSeparateColor")
    grey = np.stack([np.ones_like(rough), rough, np.zeros_like(rough)], 2)
    links.new(image(grey, "rough", True), split.inputs["Color"])
    links.new(split.outputs["Green"], shader.inputs["Roughness"])
    links.new(split.outputs["Blue"], shader.inputs["Metallic"])
    return out


def shrunk(pixels, by):
    h, w = pixels.shape[:2]
    return pixels.reshape(h // by, by, w // by, by, *pixels.shape[2:]).mean((1, 3))


SOLE = 0.02  # MakeHuman's shoes go this far below the bare feet; here they stand on the road


def to_blender(v):
    return Vector((v[0], -v[2], v[1] + SOLE))


def rig(person):
    """Every bone points up and is not turned, so that the site can turn them in its own axes."""
    data = bpy.data.armatures.new("bones")
    out = bpy.data.objects.new("bones", data)
    bpy.context.scene.collection.objects.link(out)
    bpy.context.view_layer.objects.active = out
    bpy.ops.object.mode_set(mode="EDIT")
    for name, (parent, *_) in sk.BONES.items():
        bone = data.edit_bones.new(name)
        bone.head = to_blender(person.rest[name])
        bone.tail = bone.head + Vector((0, 0, 0.05))
        bone.align_roll(Vector((0, -1, 0)))
        if parent:
            bone.parent = data.edit_bones[parent]
    bpy.ops.object.mode_set(mode="OBJECT")
    return out


def model(name, mesh, look, bones):
    data = bpy.data.meshes.new(name)
    data.from_pydata([to_blender(v) for v in mesh.verts], [], [[v for v, _ in f] for f in mesh.faces])
    layer = data.uv_layers.new(name="UVMap")
    layer.data.foreach_set("uv", mesh.uvs[[t for f in mesh.faces for _, t in f]].astype(np.float32).ravel())
    data.polygons.foreach_set("use_smooth", np.ones(len(mesh.faces), bool))
    data.materials.append(look)
    data.validate()
    out = bpy.data.objects.new(name, data)
    bpy.context.scene.collection.objects.link(out)
    # Four bones per vertex at most
    weights = mesh.weights * (mesh.weights >= np.sort(mesh.weights, 1)[:, [-4]])
    weights[weights < 0.02] = 0
    weights /= weights.sum(1, keepdims=True)
    for i, bone in enumerate(sk.NAMES):
        group = out.vertex_groups.new(name=bone)
        for v in np.nonzero(weights[:, i])[0]:
            group.add([int(v)], float(weights[v, i]), "REPLACE")
    out.parent = bones
    out.modifiers.new("bones", "ARMATURE").object = bones
    return out


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    person, skull, face, parts, coat = fredrik()
    atlas = painted(face, parts)
    colour, normal, rough = atlas.finished()
    look = material(colour, shrunk(normal, 2), shrunk(rough, 4))
    bones = rig(person)

    hidden = skull.inside(parts["skin"][0].verts) > 0.014
    high = parts["skin"][0].verts[:, 1] > 1.45
    models = {}
    for name, (mesh, _, _, belongs) in parts.items():
        mesh = atlas.place(name, mesh)
        if name == "skin":
            # The short hair lies on the same piece of the texture as his face
            face_island = next(k for k, (low, *_) in enumerate(atlas.places[name]) if on_face(low))
            coat = atlas.place(name, coat, np.full(len(coat.uvs), face_island))
            mesh = mesh.only(lambda f: not (hidden & high)[f].all())
            models.setdefault(belongs, []).append(coat)
        models.setdefault(belongs, []).append(mesh)
    for name, meshes in models.items():
        whole = head.joined(meshes)
        model(name, whole, look, bones)
        print("MODEL", name, len(whole.verts), "vertices", sum(len(f) - 2 for f in whole.faces), "triangles")
        print("TOP", (whole.verts[:, 1].max() + SOLE).round(3))
    print("ATLAS", round(atlas.grow, 3), "of the asked density,", round(atlas.filled.mean(), 3), "filled")

    out = sys.argv[sys.argv.index("--") + 1] if "--" in sys.argv else str(OUT)
    bpy.ops.export_scene.gltf(
        filepath=out,
        export_format="GLB",
        export_image_format="WEBP",
        export_image_quality=80,
        export_skins=True,
        export_animations=False,
        export_meshopt_compression_enable=True,
        export_meshopt_extension="EXT_meshopt_compression",
    )
    print("SIZE", Path(out).stat().st_size)


main()
