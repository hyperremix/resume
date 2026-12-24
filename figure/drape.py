"""Lets the shirt fall over him while he lowers his arms, so that it hangs in folds."""

import bpy
import numpy as np

STEPS = 6


def to_blender(verts):
    return np.stack([verts[:, 0], -verts[:, 2], verts[:, 1]], 1)


def from_blender(verts):
    return np.stack([verts[:, 0], verts[:, 2], -verts[:, 1]], 1)


def mesh_object(name, verts, faces):
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(to_blender(verts).tolist(), [], faces)
    mesh.shade_smooth()
    thing = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(thing)
    return thing


def evaluated(thing):
    deps = bpy.context.evaluated_depsgraph_get()
    mesh = thing.evaluated_get(deps).to_mesh()
    out = np.empty(len(mesh.vertices) * 3)
    mesh.vertices.foreach_get("co", out)
    return from_blender(out.reshape(-1, 3))


def animate(thing, poses, first, last):
    thing.shape_key_add(name="Basis")
    for i, verts in enumerate(poses[1:], 1):
        key = thing.shape_key_add(name=f"pose{i}")
        key.data.foreach_set("co", to_blender(verts).ravel())
    keys = thing.data.shape_keys
    keys.use_relative = False
    frames = [k.frame for k in keys.key_blocks]
    keys.eval_time = frames[0]
    keys.keyframe_insert("eval_time", frame=first)
    keys.eval_time = frames[-1]
    keys.keyframe_insert("eval_time", frame=last)


def drape(body, body_faces, shirt, shirt_faces, pinned, frames=(1, 40, 66), stiff=1.0):
    """`body` and `shirt` are lists of vertices on the way from arms apart to arms down."""
    start, down, end = frames
    skin = mesh_object("skin", body[0], body_faces)
    animate(skin, body, start + 3, down)
    hit = skin.modifiers.new("hit", "COLLISION")
    skin.collision.thickness_outer = 0.004
    skin.collision.cloth_friction = 6
    cloth = mesh_object("shirt", shirt[0], shirt_faces)
    animate(cloth, shirt, start + 3, down)
    group = cloth.vertex_groups.new(name="pin")
    for i, w in enumerate(pinned):
        if w > 0:
            group.add([i], float(w), "REPLACE")
    sim = cloth.modifiers.new("cloth", "CLOTH")
    s = sim.settings
    s.vertex_group_mass = "pin"
    s.quality = 8
    s.mass = 0.2
    s.tension_stiffness = s.compression_stiffness = 25
    s.shear_stiffness = 12
    s.bending_stiffness = 2.5 * stiff
    s.air_damping = 2
    sim.collision_settings.distance_min = 0.004
    sim.collision_settings.collision_quality = 3
    sim.point_cache.frame_start, sim.point_cache.frame_end = start, end
    for frame in range(start, end + 1):
        bpy.context.scene.frame_set(frame)
    out = evaluated(cloth)
    for thing in (skin, cloth):
        bpy.data.objects.remove(thing)
    return out
