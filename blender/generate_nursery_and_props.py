"""
Blender 4.5 Python Script — Phase 0.5 Ornate Royal Nursery & Sculpted Core Props.
Upgrades:
  - Lathe-turned sculpted silhouettes (Royal Cradle, Poison Bottle, Flower Vase, Ceramic Cup, Chandelier)
  - Ornate Gothic arched tracery window + Sun Kingdom 12-ray crest inlaid properly on cradle headboard
  - Beveled limestone architectural wainscoting, columns with capitals & plinths, and rich material contrast
"""
import math
import os
import bpy
import bmesh
from mathutils import Vector

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
TEX_DIR = os.path.join(ROOT, "assets", "textures")
ENV_DIR = os.path.join(ROOT, "assets", "environments")
PROP_DIR = os.path.join(ROOT, "assets", "props")
PUB_ENV_DIR = os.path.join(ROOT, "public", "assets", "environments")
PUB_PROP_DIR = os.path.join(ROOT, "public", "assets", "props")

for d in (ENV_DIR, PROP_DIR, PUB_ENV_DIR, PUB_PROP_DIR):
    os.makedirs(d, exist_ok=True)


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def load_img(filename: str):
    path = os.path.join(TEX_DIR, filename)
    for img in bpy.data.images:
        if img.filepath == path:
            return img
    return bpy.data.images.load(path)


def make_mat(name: str, color=(0.8, 0.8, 0.8, 1.0), tex_file: str = None, metallic=0.0, roughness=0.72, emission=None, emission_strength=0.0):
    if name in bpy.data.materials:
        return bpy.data.materials[name]
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    nt = mat.node_tree
    bsdf = nt.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = color
    bsdf.inputs["Metallic"].default_value = metallic
    bsdf.inputs["Roughness"].default_value = roughness
    if emission is not None:
        bsdf.inputs["Emission Color"].default_value = emission
        bsdf.inputs["Emission Strength"].default_value = emission_strength
    if tex_file:
        tex_node = nt.nodes.new("ShaderNodeTexImage")
        tex_node.image = load_img(tex_file)
        nt.links.new(tex_node.outputs["Color"], bsdf.inputs["Base Color"])
    return mat


def fresh_mats():
    return {
        "limestone": make_mat("Limestone", (0.92, 0.88, 0.80, 1), "limestone_royal.png", roughness=0.80),
        "marble": make_mat("MarbleFloor", (0.92, 0.88, 0.82, 1), "marble_sun_floor.png", roughness=0.42),
        "mosaic": make_mat("SunMosaic", (1, 1, 1, 1), "sun_mosaic_medallion.png", roughness=0.40),
        "oak": make_mat("RoyalOak", (0.48, 0.32, 0.21, 1), "dark_oak_wood.png", roughness=0.62),
        "crimson": make_mat("CrimsonVelvet", (0.57, 0.18, 0.22, 1), "crimson_velvet.png", roughness=0.86),
        "burgundy": make_mat("DeepBurgundy", (0.28, 0.11, 0.16, 1), roughness=0.84),
        "gold": make_mat("RoyalGold", (0.85, 0.68, 0.31, 1), metallic=0.84, roughness=0.26),
        "ivory": make_mat("WarmIvory", (0.95, 0.90, 0.80, 1), roughness=0.76),
        "iron": make_mat("WroughtIron", (0.14, 0.14, 0.18, 1), metallic=0.75, roughness=0.42),
        "glass_poison": make_mat("PoisonGlass", (0.12, 0.44, 0.30, 1), metallic=0.12, roughness=0.10, emission=(0.10, 0.52, 0.30, 1), emission_strength=0.45),
        "candle_wax": make_mat("Beeswax", (0.96, 0.91, 0.78, 1), roughness=0.52),
        "flame": make_mat("CandleFlame", (1.0, 0.74, 0.28, 1), emission=(1.0, 0.70, 0.22, 1), emission_strength=3.4),
        "banner": make_mat("SunBanner", (1, 1, 1, 1), "sun_banner_cloth.png", roughness=0.84),
        "window_glow": make_mat("WindowLight", (0.98, 0.94, 0.82, 1), emission=(1.0, 0.92, 0.78, 1), emission_strength=1.2),
        "leaf": make_mat("LilyLeaf", (0.18, 0.44, 0.26, 1), roughness=0.68),
        "petal": make_mat("LilyPetal", (0.97, 0.94, 0.88, 1), roughness=0.60),
    }


def auto_box_uv(obj, scale=0.40):
    me = obj.data
    bm = bmesh.new()
    bm.from_mesh(me)
    uv_layer = bm.loops.layers.uv.verify()
    for f in bm.faces:
        n = f.normal
        ax, ay, az = abs(n.x), abs(n.y), abs(n.z)
        for loop in f.loops:
            co = loop.vert.co
            if az >= ax and az >= ay:
                u, v = co.x * scale, co.y * scale
            elif ax >= ay and ax >= az:
                u, v = co.y * scale, co.z * scale
            else:
                u, v = co.x * scale, co.z * scale
            loop[uv_layer].uv = (u + 0.5, v + 0.5)
    bm.to_mesh(me)
    bm.free()


def make_lathe(name, profile_rz, loc, mat, segs=24, smooth=True):
    """Build a sculpted lathe-turned mesh from [(radius, z), ...] points."""
    me = bpy.data.meshes.new(name)
    bm = bmesh.new()
    rings = []
    for r, z in profile_rz:
        ring = []
        for s in range(segs):
            a = 2 * math.pi * s / segs
            ring.append(bm.verts.new((math.cos(a) * r, math.sin(a) * r, z)))
        rings.append(ring)
    for i in range(len(rings) - 1):
        r0, r1 = rings[i], rings[i + 1]
        for s in range(segs):
            ns = (s + 1) % segs
            f = bm.faces.new((r0[s], r0[ns], r1[ns], r1[s]))
            f.smooth = smooth
    # Cap top and bottom if non-zero
    if profile_rz[0][0] > 0.002:
        bm.faces.new(list(reversed(rings[0])))
    if profile_rz[-1][0] > 0.002:
        bm.faces.new(rings[-1])
    bm.normal_update()
    bm.to_mesh(me)
    bm.free()
    obj = bpy.data.objects.new(name, me)
    obj.location = loc
    bpy.context.scene.collection.objects.link(obj)
    auto_box_uv(obj, 0.5)
    obj.data.materials.append(mat)
    return obj


def add_box(name, size, loc, mat, rot=(0, 0, 0), uv_scale=0.35, bevel=0.0):
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=loc, rotation=rot)
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = size
    bpy.ops.object.transform_apply(scale=True)
    if bevel > 0.0:
        bm = bmesh.new()
        bm.from_mesh(obj.data)
        bmesh.ops.bevel(bm, geom=bm.edges[:], offset=bevel, segments=2, affect="EDGES")
        bm.to_mesh(obj.data)
        bm.free()
    auto_box_uv(obj, uv_scale)
    obj.data.materials.append(mat)
    return obj


def add_cyl(name, radius, depth, loc, mat, rot=(0, 0, 0), segs=20):
    bpy.ops.mesh.primitive_cylinder_add(vertices=segs, radius=radius, depth=depth, location=loc, rotation=rot)
    obj = bpy.context.active_object
    obj.name = name
    auto_box_uv(obj, 0.5)
    obj.data.materials.append(mat)
    return obj


def make_sun_disc_medallion(name, radius, thickness, loc, mat, rot=(0, 0, 0)):
    """Cylinder with guaranteed planar [0..1] circular UV on its flat caps BEFORE rotation."""
    obj = add_cyl(name, radius, thickness, loc, mat, rot=rot, segs=32)
    bm = bmesh.new()
    bm.from_mesh(obj.data)
    uv_l = bm.loops.layers.uv.verify()
    for f in bm.faces:
        for loop in f.loops:
            co = loop.vert.co
            loop[uv_l].uv = (co.x / (2 * radius) + 0.5, co.y / (2 * radius) + 0.5)
    bm.to_mesh(obj.data)
    bm.free()
    return obj


def export_glb(objs, out_name: str, is_env=False):
    bpy.ops.object.select_all(action="DESELECT")
    for o in objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    for dst_dir in (ENV_DIR, PUB_ENV_DIR) if is_env else (PROP_DIR, PUB_PROP_DIR):
        out_path = os.path.join(dst_dir, out_name)
        bpy.ops.export_scene.gltf(
            filepath=out_path,
            use_selection=True,
            export_format="GLB",
            export_yup=True,
            export_apply=True,
            export_materials="EXPORT",
            export_image_format="AUTO",
        )
    print("Exported", out_name)


def build_ornate_cradle(m, offset=(0, 0, 0)):
    ox, oy, oz = offset
    objs = []
    # Smooth curved rocker arches built via segment sweep
    for sx in (-0.42, 0.42):
        for i in range(-6, 7):
            t = i / 6.0
            y = oy + t * 0.58
            z = oz + 0.032 + (t * t) * 0.072
            objs.append(add_box(f"cr_rock_{sx}_{i}", (0.055, 0.11, 0.052), (ox + sx, y, z), m["oak"], rot=(t * 0.24, 0, 0), bevel=0.008))

    # Turned lathe corner posts + gold finials
    post_prof = [(0.042, 0.0), (0.032, 0.12), (0.044, 0.22), (0.030, 0.52), (0.042, 0.68), (0.028, 0.74)]
    fin_prof = [(0.036, 0.0), (0.046, 0.04), (0.020, 0.09), (0.004, 0.14)]
    for sx in (-0.42, 0.42):
        for sy in (-0.54, 0.54):
            h_scale = 1.15 if sy > 0 else 1.0
            p = make_lathe(f"cr_post_{sx}_{sy}", [(r, z * h_scale) for r, z in post_prof], (ox + sx, oy + sy, oz + 0.09), m["oak"], segs=16)
            f = make_lathe(f"cr_fin_{sx}_{sy}", fin_prof, (ox + sx, oy + sy, oz + 0.09 + 0.74 * h_scale), m["gold"], segs=16)
            objs.extend([p, f])

    # Beveled base frame & golden side rails + turned spindles
    objs.append(add_box("cr_base", (0.82, 1.08, 0.08), (ox, oy, oz + 0.34), m["oak"], bevel=0.015))
    objs.append(add_box("cr_gold_trim", (0.85, 1.11, 0.03), (ox, oy, oz + 0.35), m["gold"], bevel=0.006))
    for sx in (-0.41, 0.41):
        objs.append(add_box(f"cr_rail_{sx}", (0.055, 1.08, 0.06), (ox + sx, oy, oz + 0.76), m["oak"], bevel=0.01))
        for k in range(-3, 4):
            objs.append(make_lathe(f"cr_sp_{sx}_{k}", [(0.018, 0), (0.012, 0.15), (0.020, 0.22), (0.014, 0.38)], (ox + sx, oy + k * 0.135, oz + 0.38), m["gold"], segs=10))

    # Scalloped headboard (+Y) with 12-ray Sun Mosaic inlay medallion
    objs.append(add_box("cr_headboard", (0.84, 0.06, 0.56), (ox, oy + 0.54, oz + 0.64), m["oak"], bevel=0.015))
    objs.append(add_cyl("cr_head_arch", 0.38, 0.06, (ox, oy + 0.54, oz + 0.88), m["oak"], rot=(math.pi / 2, 0, 0), segs=24))
    objs.append(make_sun_disc_medallion("cr_sun_crest", 0.19, 0.035, (ox, oy + 0.505, oz + 0.76), m["mosaic"], rot=(math.pi / 2, 0, 0)))
    objs.append(add_box("cr_footboard", (0.84, 0.06, 0.42), (ox, oy - 0.54, oz + 0.55), m["oak"], bevel=0.012))

    # Plush sculpted mattress, embroidered crimson blanket & pillows
    objs.append(add_box("cr_mattress", (0.74, 0.98, 0.14), (ox, oy, oz + 0.45), m["ivory"], bevel=0.035))
    objs.append(add_box("cr_blanket", (0.76, 0.62, 0.16), (ox, oy - 0.17, oz + 0.47), m["crimson"], bevel=0.035))
    objs.append(add_box("cr_blanket_hem", (0.77, 0.07, 0.165), (ox, oy + 0.12, oz + 0.472), m["gold"], bevel=0.015))
    objs.append(add_box("cr_pillow", (0.50, 0.24, 0.10), (ox, oy + 0.34, oz + 0.54), m["ivory"], bevel=0.03))
    return objs


def build_nursery_and_core_props():
    # 1. Ornate Royal Cradle
    clear_scene()
    m = fresh_mats()
    export_glb(build_ornate_cradle(m), "prop_royal_cradle.glb")

    # 2. Sculpted Poison / Medicine Bottle
    clear_scene()
    m = fresh_mats()
    bottle = [
        make_lathe("vial_glass", [(0.035, 0.0), (0.062, 0.02), (0.065, 0.08), (0.052, 0.13), (0.022, 0.17), (0.020, 0.21), (0.028, 0.225)], (0, 0, 0), m["glass_poison"], segs=24),
        make_lathe("vial_collar", [(0.024, 0.205), (0.026, 0.225), (0.022, 0.23)], (0, 0, 0), m["gold"], segs=20),
        make_lathe("vial_cork", [(0.017, 0.22), (0.021, 0.265)], (0, 0, 0), m["oak"], segs=16),
    ]
    export_glb(bottle, "prop_medicine_bottle.glb")

    # 3. Sculpted Royal Ceramic Cup & Saucer
    clear_scene()
    m = fresh_mats()
    cup = [
        make_lathe("saucer", [(0.04, 0.0), (0.07, 0.006), (0.105, 0.024), (0.102, 0.028)], (0, 0, 0), m["ivory"], segs=28),
        make_lathe("chalice_cup", [(0.036, 0.018), (0.026, 0.032), (0.054, 0.068), (0.062, 0.125), (0.058, 0.128)], (0, 0, 0), m["ivory"], segs=28),
        make_lathe("cup_gold_rim", [(0.060, 0.120), (0.064, 0.128)], (0, 0, 0), m["gold"], segs=28),
        add_box("cup_handle", (0.014, 0.042, 0.052), (0.068, 0, 0.084), m["gold"], bevel=0.005),
    ]
    export_glb(cup, "prop_ceramic_cup.glb")

    # 4. Sculpted Flower Vase with Lilies
    clear_scene()
    m = fresh_mats()
    vase = [
        make_lathe("amphora_vase", [(0.075, 0.0), (0.088, 0.025), (0.055, 0.06), (0.125, 0.16), (0.115, 0.24), (0.052, 0.30), (0.072, 0.35)], (0, 0, 0), m["ivory"], segs=28),
        make_lathe("vase_gold_band", [(0.127, 0.155), (0.127, 0.18)], (0, 0, 0), m["gold"], segs=28),
    ]
    for idx, (ax, ay, az, rot) in enumerate([
        (0.05, 0.02, 0.43, (0.35, 0.35, 0.2)),
        (-0.06, -0.02, 0.41, (-0.35, -0.30, 0.8)),
        (0.01, -0.05, 0.45, (0.25, -0.40, 1.5)),
    ]):
        vase.append(add_cyl(f"stem_{idx}", 0.008, 0.16, (ax * 0.5, ay * 0.5, 0.36), m["leaf"], rot=(rot[0] * 0.5, rot[1] * 0.5, 0), segs=8))
        vase.append(make_lathe(f"lily_{idx}", [(0.004, 0.0), (0.042, 0.03), (0.055, 0.065), (0.020, 0.072)], (ax, ay, az), m["petal"], segs=10))
        vase.append(add_box(f"leaf_{idx}", (0.09, 0.025, 0.008), (ax * 1.4, ay * 1.4, 0.37), m["leaf"], rot=rot, bevel=0.003))
    export_glb(vase, "prop_flower_vase.glb")

    # 5. Chandelier, Candle Stand, Table, Chair, Carpet, Blanket, Books, Curtains, Sun Banner
    clear_scene()
    m = fresh_mats()
    chan = [
        add_cyl("chan_chain", 0.022, 0.85, (0, 0, 0.55), m["iron"], segs=12),
        make_lathe("chan_hub", [(0.06, 0.02), (0.13, 0.10), (0.10, 0.18), (0.04, 0.24)], (0, 0, 0.04), m["gold"], segs=20),
        make_lathe("chan_ring", [(0.54, 0.10), (0.58, 0.12), (0.58, 0.16), (0.54, 0.17)], (0, 0, 0), m["iron"], segs=32),
    ]
    for i in range(8):
        a = i * math.pi / 4
        x, y = math.cos(a) * 0.56, math.sin(a) * 0.56
        chan.append(add_box(f"arm_{i}", (0.52, 0.03, 0.03), (x * 0.5, y * 0.5, 0.13), m["gold"], rot=(0, 0, a), bevel=0.006))
        chan.append(make_lathe(f"dish_{i}", [(0.025, 0.14), (0.065, 0.165)], (x, y, 0), m["gold"], segs=14))
        chan.append(add_cyl(f"candle_{i}", 0.021, 0.14, (x, y, 0.23), m["candle_wax"], segs=12))
        chan.append(make_lathe(f"flame_{i}", [(0.004, 0.30), (0.017, 0.315), (0.002, 0.355)], (x, y, 0), m["flame"], segs=10))
    export_glb(chan, "prop_chandelier.glb")

    clear_scene()
    m = fresh_mats()
    cstand = [
        make_lathe("cs_base", [(0.19, 0.0), (0.16, 0.03), (0.06, 0.08), (0.035, 0.55), (0.05, 0.60), (0.03, 1.05)], (0, 0, 0), m["gold"], segs=20),
        add_box("cs_arm", (0.40, 0.035, 0.035), (0, 0, 1.05), m["gold"], bevel=0.008),
    ]
    for sx in (-0.17, 0.0, 0.17):
        cstand.append(add_cyl(f"cs_c_{sx}", 0.022, 0.16, (sx, 0, 1.15), m["candle_wax"], segs=12))
        cstand.append(make_lathe(f"cs_f_{sx}", [(0.004, 1.23), (0.016, 1.25), (0.002, 1.29)], (sx, 0, 0), m["flame"], segs=10))
    export_glb(cstand, "prop_candle_stand.glb")

    clear_scene()
    m = fresh_mats()
    tbl = [
        add_box("table_top", (1.26, 0.78, 0.06), (0, 0, 0.75), m["oak"], bevel=0.012),
        add_box("table_apron", (1.14, 0.66, 0.07), (0, 0, 0.69), m["gold"], bevel=0.008),
        add_box("table_runner", (0.44, 0.80, 0.014), (0, 0, 0.785), m["crimson"], bevel=0.004),
    ]
    for sx in (-0.52, 0.52):
        for sy in (-0.30, 0.30):
            tbl.append(make_lathe(f"tleg_{sx}_{sy}", [(0.032, 0.0), (0.045, 0.18), (0.034, 0.48), (0.048, 0.72)], (sx, sy, 0), m["oak"], segs=14))
    export_glb(tbl, "prop_table_royal.glb")

    clear_scene()
    m = fresh_mats()
    chr_objs = [
        add_box("chair_seat", (0.48, 0.46, 0.07), (0, 0, 0.46), m["crimson"], bevel=0.02),
        add_box("chair_frame", (0.50, 0.48, 0.05), (0, 0, 0.42), m["oak"], bevel=0.01),
        add_box("chair_back", (0.46, 0.06, 0.60), (0, 0.21, 0.76), m["crimson"], bevel=0.015),
        add_box("chair_crown", (0.50, 0.07, 0.07), (0, 0.21, 1.08), m["gold"], bevel=0.015),
    ]
    for sx in (-0.21, 0.21):
        for sy in (-0.20, 0.20):
            chr_objs.append(make_lathe(f"cleg_{sx}_{sy}", [(0.024, 0), (0.032, 0.43)], (sx, sy, 0), m["oak"], segs=12))
    export_glb(chr_objs, "prop_chair_royal.glb")

    clear_scene()
    m = fresh_mats()
    banner = [
        add_cyl("banner_rod", 0.03, 1.25, (0, 0, 2.35), m["gold"], rot=(0, math.pi / 2, 0), segs=14),
        add_box("banner_cloth", (1.05, 0.025, 2.15), (0, 0, 1.25), m["banner"], bevel=0.005),
    ]
    bm = bmesh.new()
    bm.from_mesh(banner[1].data)
    uv_l = bm.loops.layers.uv.verify()
    for f in bm.faces:
        for loop in f.loops:
            co = loop.vert.co
            loop[uv_l].uv = ((co.x + 0.525) / 1.05, (co.z + 1.075) / 2.15)
    bm.to_mesh(banner[1].data)
    bm.free()
    export_glb(banner, "prop_sun_banner.glb")

    clear_scene()
    m = fresh_mats()
    export_glb([add_box("carpet_main", (2.6, 3.8, 0.02), (0, 0, 0.01), m["crimson"], bevel=0.005),
                add_box("carpet_border", (2.72, 3.92, 0.015), (0, 0, 0.008), m["gold"], bevel=0.004)], "prop_carpet_royal.glb")

    clear_scene()
    m = fresh_mats()
    export_glb([add_box("blanket_fold1", (0.58, 0.42, 0.08), (0, 0, 0.04), m["crimson"], bevel=0.025),
                add_box("blanket_trim", (0.60, 0.12, 0.085), (0, -0.14, 0.045), m["gold"], bevel=0.015)], "prop_royal_blanket.glb")

    clear_scene()
    m = fresh_mats()
    export_glb([
        add_box("book_1", (0.26, 0.34, 0.06), (0, 0, 0.03), m["burgundy"], bevel=0.008),
        add_box("book_2", (0.24, 0.32, 0.055), (0.01, 0.01, 0.088), m["crimson"], rot=(0, 0, 0.18), bevel=0.008),
        add_box("book_3", (0.22, 0.29, 0.05), (-0.01, -0.01, 0.14), m["gold"], rot=(0, 0, -0.14), bevel=0.008),
    ], "prop_book_stack.glb")

    clear_scene()
    m = fresh_mats()
    curtain = [add_cyl(f"pleat_{i}", 0.09, 3.2, (-0.28 + i * 0.14, 0, 1.6), m["crimson"], segs=12) for i in range(5)]
    curtain.append(add_box("curtain_tie", (0.72, 0.20, 0.08), (0, 0, 1.15), m["gold"], bevel=0.015))
    export_glb(curtain, "prop_curtain_drape.glb")

    # ============================================================
    # ORNATE ROYAL NURSERY (royal_nursery.glb)
    # ============================================================
    clear_scene()
    m = fresh_mats()
    env = [
        add_box("nursery_floor", (10.5, 10.5, 0.2), (0, 0, -0.1), m["marble"], uv_scale=0.35),
        make_sun_disc_medallion("nursery_sun_mosaic", 2.1, 0.025, (0, 0.0, 0.006), m["mosaic"]),
    ]

    # North wall with recessed tall Gothic arched lancet window + carved stone archivolts
    env.append(add_box("wall_n_l", (3.2, 0.55, 5.4), (-3.5, 4.8, 2.7), m["limestone"], uv_scale=0.3))
    env.append(add_box("wall_n_r", (3.2, 0.55, 5.4), (3.5, 4.8, 2.7), m["limestone"], uv_scale=0.3))
    env.append(add_box("wall_n_sill", (3.8, 0.72, 1.05), (0, 4.72, 0.525), m["limestone"], uv_scale=0.35, bevel=0.03))
    env.append(add_box("wall_n_top", (3.8, 0.55, 1.0), (0, 4.8, 4.9), m["limestone"], uv_scale=0.3))
    env.append(add_box("window_glow_pane", (3.6, 0.08, 3.5), (0, 4.94, 2.8), m["window_glow"]))

    # Ornate arched stone & gold tracery mullions
    for mx in (-0.90, 0.0, 0.90):
        env.append(add_cyl(f"win_col_{mx}", 0.055, 3.4, (mx, 4.80, 2.75), m["gold"], segs=12))
    for mz in (2.05, 3.15):
        env.append(add_box(f"win_bar_{mz}", (3.6, 0.16, 0.09), (0, 4.80, mz), m["gold"], bevel=0.015))
    # Rose tracery ring at top of window
    env.append(make_lathe("win_rose_ring", [(0.42, 0.0), (0.48, 0.05), (0.48, 0.12), (0.42, 0.14)], (0, 4.74, 3.82), m["gold"], segs=24))
    env[-1].rotation_euler = (math.pi / 2, 0, 0)

    # Side walls + Oak wainscoting + Gold cornice trim
    env.append(add_box("wall_west", (0.55, 10.5, 5.4), (-5.0, 0, 2.7), m["limestone"], uv_scale=0.3))
    env.append(add_box("wall_east", (0.55, 10.5, 5.4), (5.0, 0, 2.7), m["limestone"], uv_scale=0.3))
    env.append(add_box("cornice_n", (10.0, 0.24, 0.22), (0, 4.52, 4.98), m["gold"], bevel=0.02))
    env.append(add_box("cornice_w", (0.24, 9.8, 0.22), (-4.66, 0, 4.98), m["gold"], bevel=0.02))
    env.append(add_box("cornice_e", (0.24, 9.8, 0.22), (4.66, 0, 4.98), m["gold"], bevel=0.02))
    env.append(add_box("wainscot_n_l", (3.2, 0.14, 1.15), (-3.5, 4.48, 0.575), m["oak"], bevel=0.015))
    env.append(add_box("wainscot_n_r", (3.2, 0.14, 1.15), (3.5, 4.48, 0.575), m["oak"], bevel=0.015))
    env.append(add_box("wainscot_w", (0.14, 9.8, 1.15), (-4.68, 0, 0.575), m["oak"], bevel=0.015))
    env.append(add_box("wainscot_e", (0.14, 9.8, 1.15), (4.68, 0, 0.575), m["oak"], bevel=0.015))

    # Carved Royal Chest on left + Lily Vase Pedestal framing foreground edges cleanly
    env.append(add_box("nur_chest_body", (1.25, 0.62, 0.54), (-2.35, 2.45, 0.27), m["oak"], bevel=0.02))
    env.append(add_box("nur_chest_lid", (1.30, 0.66, 0.12), (-2.35, 2.45, 0.58), m["gold"], bevel=0.02))
    env.append(add_box("nur_fg_ped", (0.48, 0.48, 0.72), (-2.65, -2.0, 0.36), m["limestone"], bevel=0.02))
    env.append(make_lathe("nur_fg_vase", [(0.09, 0.72), (0.16, 0.88), (0.07, 1.04), (0.10, 1.10)], (-2.65, -2.0, 0), m["ivory"], segs=20))

    # 4 Fluted Columns with sculpted bases & gold capitals
    for px, py in [(-3.6, 3.6), (3.6, 3.6), (-3.6, -2.6), (3.6, -2.6)]:
        env.append(add_box(f"plinth_{px}_{py}", (0.76, 0.76, 0.44), (px, py, 0.22), m["limestone"], bevel=0.03))
        env.append(make_lathe(f"col_{px}_{py}", [(0.34, 0.44), (0.28, 0.65), (0.26, 4.55), (0.34, 4.80)], (px, py, 0), m["limestone"], segs=20))
        env.append(add_box(f"cap_{px}_{py}", (0.76, 0.76, 0.26), (px, py, 4.92), m["gold"], bevel=0.02))

    # Timber ceiling beams
    for by in (-3.0, -0.5, 2.0, 4.2):
        env.append(add_box(f"beam_{by}", (9.8, 0.34, 0.42), (0, by, 5.20), m["oak"], bevel=0.02))
    env.append(add_box("ceiling_slab", (10.6, 10.6, 0.25), (0, 0, 5.50), m["oak"]))

    # Carpet + Ornate Royal Cradle centerpiece
    env.append(add_box("nursery_carpet", (2.8, 3.6, 0.022), (0, 0.4, 0.014), m["crimson"], bevel=0.005))
    env.append(add_box("nursery_carpet_trim", (2.94, 3.74, 0.018), (0, 0.4, 0.011), m["gold"], bevel=0.004))
    env.extend(build_ornate_cradle(m, offset=(0, 1.55, 0)))

    # Flanking draped crimson velvet curtains
    for sx in (-1.92, 1.92):
        for i in range(4):
            env.append(add_cyl(f"drape_{sx}_{i}", 0.11, 3.7, (sx - 0.18 + i * 0.12, 4.46, 2.75), m["crimson"], segs=12))
        env.append(add_box(f"drape_tie_{sx}", (0.58, 0.24, 0.09), (sx, 4.44, 1.95), m["gold"], bevel=0.02))

    # Side table with sculpted poison vial, ceramic cup & candle stand
    tx, ty = 2.45, 2.2
    env.append(add_box("st_top", (1.1, 0.72, 0.06), (tx, ty, 0.76), m["oak"], bevel=0.012))
    for lx in (-0.42, 0.42):
        for ly in (-0.26, 0.26):
            env.append(make_lathe(f"st_leg_{lx}_{ly}", [(0.028, 0), (0.04, 0.4), (0.034, 0.74)], (tx + lx, ty + ly, 0), m["oak"], segs=12))
    env.append(make_lathe("nur_vial", [(0.032, 0.79), (0.056, 0.85), (0.020, 0.94), (0.025, 0.97)], (tx - 0.22, ty - 0.08, 0), m["glass_poison"], segs=18))
    env.append(make_lathe("nur_cup", [(0.032, 0.79), (0.055, 0.86), (0.058, 0.90)], (tx + 0.05, ty + 0.06, 0), m["ivory"], segs=18))
    env.append(make_lathe("nur_cstick", [(0.11, 0.79), (0.035, 0.85), (0.045, 0.88)], (tx + 0.32, ty - 0.05, 0), m["gold"], segs=14))
    env.append(add_cyl("nur_cwax", 0.024, 0.22, (tx + 0.32, ty - 0.05, 0.98), m["candle_wax"], segs=12))
    env.append(make_lathe("nur_cflame", [(0.004, 1.09), (0.018, 1.11), (0.002, 1.15)], (tx + 0.32, ty - 0.05, 0), m["flame"], segs=10))

    # Hanging palace Sun Kingdom banners
    for sx, rot_z in [(-4.65, math.pi / 2), (4.65, -math.pi / 2)]:
        b = add_box(f"wall_banner_{sx}", (1.1, 0.03, 2.2), (sx, 1.2, 2.95), m["banner"], rot=(0, 0, rot_z))
        bm = bmesh.new()
        bm.from_mesh(b.data)
        uv_l = bm.loops.layers.uv.verify()
        for f in bm.faces:
            for loop in f.loops:
                co = loop.vert.co
                loop[uv_l].uv = ((co.x + 0.55) / 1.1, (co.z + 1.1) / 2.2)
        bm.to_mesh(b.data)
        bm.free()
        env.append(b)

    # Overhead Chandelier
    env.append(add_cyl("nc_rod", 0.028, 1.0, (0, 0.5, 4.78), m["iron"], segs=12))
    env.append(make_lathe("nc_ring", [(0.62, 4.16), (0.66, 4.18), (0.66, 4.22), (0.62, 4.23)], (0, 0.5, 0), m["gold"], segs=28))
    for i in range(6):
        a = i * math.pi / 3
        cx, cy = math.cos(a) * 0.64, 0.5 + math.sin(a) * 0.64
        env.append(add_cyl(f"nc_c_{i}", 0.024, 0.16, (cx, cy, 4.30), m["candle_wax"], segs=10))
        env.append(make_lathe(f"nc_f_{i}", [(0.004, 4.38), (0.018, 4.40), (0.002, 4.44)], (cx, cy, 0), m["flame"], segs=8))

    export_glb(env, "royal_nursery.glb", is_env=True)


if __name__ == "__main__":
    build_nursery_and_core_props()
    print("Phase 0.5 Blender ornate nursery & core props export complete.")
