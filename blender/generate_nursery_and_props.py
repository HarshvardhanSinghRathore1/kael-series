"""
Blender 4.5 Python Script — Stage 4: Royal Nursery Modular Environment & Core Props.
Generates UV-mapped, textured, multi-material GLB assets via Khronos glTF-Blender-IO.
Run with:
  blender --background --python blender/generate_nursery_and_props.py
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


def auto_box_uv(obj, scale=0.45):
    """Apply clean box projection UVs in bmesh without requiring UI context."""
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


def planar_uv(obj, bounds_x=(-1, 1), bounds_y=(-1, 1)):
    me = obj.data
    bm = bmesh.new()
    bm.from_mesh(me)
    uv_layer = bm.loops.layers.uv.verify()
    dx = max(1e-5, bounds_x[1] - bounds_x[0])
    dy = max(1e-5, bounds_y[1] - bounds_y[0])
    for f in bm.faces:
        for loop in f.loops:
            co = loop.vert.co
            loop[uv_layer].uv = ((co.x - bounds_x[0]) / dx, (co.y - bounds_y[0]) / dy)
    bm.to_mesh(me)
    bm.free()


def add_box(name, size, loc, mat, rot=(0, 0, 0), uv_scale=0.35, parent=None):
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=loc, rotation=rot)
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = size
    bpy.ops.object.transform_apply(scale=True)
    auto_box_uv(obj, uv_scale)
    obj.data.materials.append(mat)
    if parent:
        obj.parent = parent
    return obj


def add_cyl(name, radius, depth, loc, mat, rot=(0, 0, 0), segs=20, parent=None):
    bpy.ops.mesh.primitive_cylinder_add(vertices=segs, radius=radius, depth=depth, location=loc, rotation=rot)
    obj = bpy.context.active_object
    obj.name = name
    auto_box_uv(obj, 0.5)
    obj.data.materials.append(mat)
    if parent:
        obj.parent = parent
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


def build_royal_cradle(mats, parent=None):
    objs = []
    # Rocker rails (curved oak runners)
    for sx in (-0.42, 0.42):
        for i in range(-4, 5):
            t = i / 4.0
            y = t * 0.56
            z = 0.04 + (t * t) * 0.06
            objs.append(add_box(f"cradle_rocker_{sx}_{i}", (0.06, 0.16, 0.055), (sx, y, z), mats["oak"], rot=(t * 0.22, 0, 0), parent=parent))
    # Corner posts + golden finials
    for sx in (-0.42, 0.42):
        for sy in (-0.54, 0.54):
            h = 0.88 if sy > 0 else 0.72
            objs.append(add_cyl(f"cradle_post_{sx}_{sy}", 0.036, h, (sx, sy, 0.08 + h / 2), mats["oak"], segs=12, parent=parent))
            objs.append(add_cyl(f"cradle_finial_{sx}_{sy}", 0.046, 0.08, (sx, sy, 0.08 + h + 0.04), mats["gold"], segs=14, parent=parent))
    # Base & side panels
    objs.append(add_box("cradle_base", (0.82, 1.06, 0.07), (0, 0, 0.34), mats["oak"], parent=parent))
    for sx in (-0.40, 0.40):
        objs.append(add_box(f"cradle_rail_top_{sx}", (0.05, 1.08, 0.06), (sx, 0, 0.76), mats["oak"], parent=parent))
        for k in range(-3, 4):
            objs.append(add_cyl(f"cradle_spindle_{sx}_{k}", 0.015, 0.40, (sx, k * 0.13, 0.55), mats["gold"], segs=8, parent=parent))
    # Headboard (+Y) with 12-ray golden sun crest disc
    objs.append(add_box("cradle_headboard", (0.84, 0.06, 0.56), (0, 0.54, 0.62), mats["oak"], parent=parent))
    objs.append(add_cyl("cradle_sun_crest", 0.17, 0.04, (0, 0.51, 0.72), mats["gold"], rot=(math.pi / 2, 0, 0), segs=24, parent=parent))
    objs.append(add_box("cradle_footboard", (0.84, 0.06, 0.40), (0, -0.54, 0.54), mats["oak"], parent=parent))
    # Plush ivory mattress + crimson velvet blanket fold
    objs.append(add_box("cradle_mattress", (0.74, 0.98, 0.14), (0, 0, 0.44), mats["ivory"], parent=parent))
    objs.append(add_box("cradle_blanket", (0.76, 0.64, 0.16), (0, -0.16, 0.46), mats["crimson"], parent=parent))
    objs.append(add_box("cradle_pillow", (0.52, 0.24, 0.10), (0, 0.34, 0.53), mats["ivory"], parent=parent))
    return objs


def build_royal_props():
    clear_scene()
    mats = {
        "limestone": make_mat("Limestone", (0.9, 0.85, 0.76, 1), "limestone_royal.png", roughness=0.82),
        "marble": make_mat("MarbleFloor", (0.9, 0.86, 0.8, 1), "marble_sun_floor.png", roughness=0.45),
        "mosaic": make_mat("SunMosaic", (1, 1, 1, 1), "sun_mosaic_medallion.png", roughness=0.42),
        "oak": make_mat("RoyalOak", (0.55, 0.38, 0.26, 1), "dark_oak_wood.png", roughness=0.65),
        "crimson": make_mat("CrimsonVelvet", (0.57, 0.18, 0.22, 1), "crimson_velvet.png", roughness=0.88),
        "gold": make_mat("RoyalGold", (0.85, 0.68, 0.31, 1), metallic=0.82, roughness=0.28),
        "ivory": make_mat("WarmIvory", (0.94, 0.89, 0.79, 1), roughness=0.78),
        "iron": make_mat("WroughtIron", (0.14, 0.14, 0.18, 1), metallic=0.75, roughness=0.45),
        "glass_poison": make_mat("PoisonGlass", (0.14, 0.42, 0.28, 1), metallic=0.1, roughness=0.12, emission=(0.12, 0.55, 0.32, 1), emission_strength=0.6),
        "candle_wax": make_mat("Beeswax", (0.95, 0.90, 0.75, 1), roughness=0.55),
        "flame": make_mat("CandleFlame", (1.0, 0.72, 0.25, 1), emission=(1.0, 0.68, 0.20, 1), emission_strength=3.6),
        "banner": make_mat("SunBanner", (1, 1, 1, 1), "sun_banner_cloth.png", roughness=0.85),
        "window_glow": make_mat("WindowLight", (0.98, 0.92, 0.78, 1), emission=(1.0, 0.90, 0.72, 1), emission_strength=1.4),
        "leaf": make_mat("LilyLeaf", (0.20, 0.42, 0.25, 1), roughness=0.72),
    }

    # 1. Royal Cradle
    cradle_objs = build_royal_cradle(mats)
    export_glb(cradle_objs, "prop_royal_cradle.glb")
    clear_scene()
    # Rebuild mats cleanly per export batch to keep GLBs small and self-contained

    def fresh_mats():
        return {
            "limestone": make_mat("Limestone", (0.9, 0.85, 0.76, 1), "limestone_royal.png", roughness=0.82),
            "marble": make_mat("MarbleFloor", (0.9, 0.86, 0.8, 1), "marble_sun_floor.png", roughness=0.45),
            "mosaic": make_mat("SunMosaic", (1, 1, 1, 1), "sun_mosaic_medallion.png", roughness=0.42),
            "oak": make_mat("RoyalOak", (0.55, 0.38, 0.26, 1), "dark_oak_wood.png", roughness=0.65),
            "crimson": make_mat("CrimsonVelvet", (0.57, 0.18, 0.22, 1), "crimson_velvet.png", roughness=0.88),
            "gold": make_mat("RoyalGold", (0.85, 0.68, 0.31, 1), metallic=0.82, roughness=0.28),
            "ivory": make_mat("WarmIvory", (0.94, 0.89, 0.79, 1), roughness=0.78),
            "iron": make_mat("WroughtIron", (0.14, 0.14, 0.18, 1), metallic=0.75, roughness=0.45),
            "glass_poison": make_mat("PoisonGlass", (0.14, 0.42, 0.28, 1), metallic=0.1, roughness=0.12, emission=(0.12, 0.55, 0.32, 1), emission_strength=0.6),
            "candle_wax": make_mat("Beeswax", (0.95, 0.90, 0.75, 1), roughness=0.55),
            "flame": make_mat("CandleFlame", (1.0, 0.72, 0.25, 1), emission=(1.0, 0.68, 0.20, 1), emission_strength=3.6),
            "banner": make_mat("SunBanner", (1, 1, 1, 1), "sun_banner_cloth.png", roughness=0.85),
            "window_glow": make_mat("WindowLight", (0.98, 0.92, 0.78, 1), emission=(1.0, 0.90, 0.72, 1), emission_strength=1.4),
            "leaf": make_mat("LilyLeaf", (0.20, 0.42, 0.25, 1), roughness=0.72),
            "burgundy": make_mat("DeepBurgundy", (0.28, 0.11, 0.16, 1), roughness=0.85),
        }

    # 2. Medicine Bottle (Poison Vial)
    m = fresh_mats()
    bottle = [
        add_cyl("vial_body", 0.055, 0.14, (0, 0, 0.07), m["glass_poison"], segs=16),
        add_cyl("vial_shoulder", 0.036, 0.05, (0, 0, 0.16), m["glass_poison"], segs=16),
        add_cyl("vial_neck", 0.022, 0.05, (0, 0, 0.20), m["gold"], segs=14),
        add_cyl("vial_cork", 0.018, 0.035, (0, 0, 0.235), m["oak"], segs=12),
    ]
    export_glb(bottle, "prop_medicine_bottle.glb")
    clear_scene()

    # 3. Ceramic Cup + Saucer
    m = fresh_mats()
    cup = [
        add_cyl("saucer", 0.095, 0.016, (0, 0, 0.008), m["ivory"], segs=20),
        add_cyl("cup_base", 0.038, 0.02, (0, 0, 0.024), m["gold"], segs=18),
        add_cyl("cup_body", 0.055, 0.09, (0, 0, 0.075), m["ivory"], segs=20),
        add_cyl("cup_rim", 0.057, 0.012, (0, 0, 0.118), m["gold"], segs=20),
        add_box("cup_handle", (0.014, 0.045, 0.055), (0.062, 0, 0.075), m["gold"]),
    ]
    export_glb(cup, "prop_ceramic_cup.glb")
    clear_scene()

    # 4. Royal Table
    m = fresh_mats()
    tbl = [
        add_box("table_top", (1.25, 0.78, 0.06), (0, 0, 0.75), m["oak"]),
        add_box("table_trim", (1.28, 0.81, 0.03), (0, 0, 0.72), m["gold"]),
        add_box("table_runner", (0.45, 0.80, 0.012), (0, 0, 0.785), m["crimson"]),
    ]
    for sx in (-0.52, 0.52):
        for sy in (-0.30, 0.30):
            tbl.append(add_cyl(f"table_leg_{sx}_{sy}", 0.042, 0.72, (sx, sy, 0.36), m["oak"], segs=10))
    export_glb(tbl, "prop_table_royal.glb")
    clear_scene()

    # 5. Royal Chair
    m = fresh_mats()
    chr_objs = [
        add_box("chair_seat", (0.48, 0.46, 0.07), (0, 0, 0.46), m["crimson"]),
        add_box("chair_frame", (0.50, 0.48, 0.05), (0, 0, 0.43), m["oak"]),
        add_box("chair_back", (0.46, 0.06, 0.58), (0, 0.21, 0.76), m["crimson"]),
        add_box("chair_crown", (0.50, 0.07, 0.07), (0, 0.21, 1.07), m["gold"]),
    ]
    for sx in (-0.21, 0.21):
        for sy in (-0.20, 0.20):
            chr_objs.append(add_cyl(f"chair_leg_{sx}_{sy}", 0.028, 0.44, (sx, sy, 0.22), m["oak"], segs=10))
    export_glb(chr_objs, "prop_chair_royal.glb")
    clear_scene()

    # 6. Chandelier
    m = fresh_mats()
    chan = [
        add_cyl("chain_rod", 0.025, 0.85, (0, 0, 0.55), m["iron"], segs=10),
        add_cyl("ring_hub", 0.14, 0.09, (0, 0, 0.14), m["gold"], segs=16),
    ]
    for i in range(8):
        a = i * math.pi / 4
        x, y = math.cos(a) * 0.55, math.sin(a) * 0.55
        chan.append(add_box(f"arm_{i}", (0.56, 0.035, 0.035), (x * 0.5, y * 0.5, 0.12), m["iron"], rot=(0, 0, a)))
        chan.append(add_cyl(f"dish_{i}", 0.06, 0.025, (x, y, 0.15), m["gold"], segs=12))
        chan.append(add_cyl(f"candle_{i}", 0.022, 0.14, (x, y, 0.23), m["candle_wax"], segs=10))
        chan.append(add_cyl(f"flame_{i}", 0.016, 0.045, (x, y, 0.32), m["flame"], segs=8))
    export_glb(chan, "prop_chandelier.glb")
    clear_scene()

    # 7. Candle Stand + Sun Banner + Carpet + Blanket + Books + Vase + Curtain
    m = fresh_mats()
    cstand = [
        add_cyl("stand_base", 0.18, 0.05, (0, 0, 0.025), m["gold"], segs=16),
        add_cyl("stand_shaft", 0.03, 1.05, (0, 0, 0.55), m["gold"], segs=12),
        add_box("stand_cross", (0.38, 0.04, 0.04), (0, 0, 1.06), m["gold"]),
    ]
    for sx in (-0.16, 0.0, 0.16):
        cstand.append(add_cyl(f"cs_c_{sx}", 0.022, 0.16, (sx, 0, 1.15), m["candle_wax"], segs=10))
        cstand.append(add_cyl(f"cs_f_{sx}", 0.016, 0.045, (sx, 0, 1.25), m["flame"], segs=8))
    export_glb(cstand, "prop_candle_stand.glb")
    clear_scene()

    m = fresh_mats()
    banner = [
        add_cyl("banner_rod", 0.03, 1.25, (0, 0, 2.35), m["gold"], rot=(0, math.pi / 2, 0), segs=12),
        add_box("banner_cloth", (1.05, 0.025, 2.15), (0, 0, 1.25), m["banner"]),
    ]
    planar_uv(banner[1], (-0.525, 0.525), (-0.02, 0.02))
    # Fix banner front planar UV cleanly along X and Z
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
    carpet = [
        add_box("carpet_main", (2.6, 3.8, 0.02), (0, 0, 0.01), m["crimson"]),
        add_box("carpet_border", (2.72, 3.92, 0.015), (0, 0, 0.008), m["gold"]),
    ]
    export_glb(carpet, "prop_carpet_royal.glb")
    clear_scene()

    m = fresh_mats()
    blanket = [
        add_box("blanket_fold1", (0.58, 0.42, 0.08), (0, 0, 0.04), m["crimson"]),
        add_box("blanket_trim", (0.60, 0.12, 0.085), (0, -0.14, 0.045), m["gold"]),
    ]
    export_glb(blanket, "prop_royal_blanket.glb")
    clear_scene()

    m = fresh_mats()
    books = [
        add_box("book_1", (0.26, 0.34, 0.06), (0, 0, 0.03), m["burgundy"]),
        add_box("book_2", (0.24, 0.32, 0.055), (0.01, 0.01, 0.088), m["crimson"], rot=(0, 0, 0.18)),
        add_box("book_3", (0.22, 0.29, 0.05), (-0.01, -0.01, 0.14), m["gold"], rot=(0, 0, -0.14)),
    ]
    export_glb(books, "prop_book_stack.glb")
    clear_scene()

    m = fresh_mats()
    vase = [
        add_cyl("vase_base", 0.08, 0.04, (0, 0, 0.02), m["gold"], segs=16),
        add_cyl("vase_body", 0.12, 0.22, (0, 0, 0.15), m["ivory"], segs=18),
        add_cyl("vase_neck", 0.06, 0.10, (0, 0, 0.30), m["gold"], segs=16),
        add_cyl("leaf_1", 0.14, 0.02, (0.05, 0, 0.38), m["leaf"], rot=(0.4, 0.5, 0), segs=8),
        add_cyl("leaf_2", 0.14, 0.02, (-0.06, 0.04, 0.39), m["leaf"], rot=(-0.4, -0.4, 0.5), segs=8),
        add_cyl("bloom_1", 0.05, 0.08, (0.03, 0.02, 0.45), m["ivory"], rot=(0.2, 0.2, 0), segs=10),
        add_cyl("bloom_2", 0.045, 0.07, (-0.04, -0.02, 0.43), m["gold"], rot=(-0.2, -0.2, 0), segs=10),
    ]
    export_glb(vase, "prop_flower_vase.glb")
    clear_scene()

    m = fresh_mats()
    curtain = []
    for i in range(5):
        curtain.append(add_cyl(f"pleat_{i}", 0.09, 3.2, (-0.28 + i * 0.14, 0, 1.6), m["crimson"], segs=10))
    curtain.append(add_box("curtain_tie", (0.72, 0.20, 0.08), (0, 0, 1.15), m["gold"]))
    export_glb(curtain, "prop_curtain_drape.glb")
    clear_scene()

    # ============================================================
    # 8. ROYAL NURSERY MODULAR 3D ENVIRONMENT (royal_nursery.glb)
    # ============================================================
    m = fresh_mats()
    env = []
    # Floor (10 m x 10 m) + Central Sun Kingdom 12-Ray Mosaic Medallion
    env.append(add_box("nursery_floor", (10.0, 10.0, 0.2), (0, 0, -0.1), m["marble"], uv_scale=0.35))
    mosaic_disc = add_cyl("nursery_sun_mosaic", 2.05, 0.03, (0, 0.0, 0.005), m["mosaic"], segs=40)
    # Map top circle UVs [0..1] cleanly
    bm = bmesh.new()
    bm.from_mesh(mosaic_disc.data)
    uv_l = bm.loops.layers.uv.verify()
    for f in bm.faces:
        for loop in f.loops:
            co = loop.vert.co
            loop[uv_l].uv = (co.x / 4.1 + 0.5, co.y / 4.1 + 0.5)
    bm.to_mesh(mosaic_disc.data)
    bm.free()
    env.append(mosaic_disc)

    # Back Wall (North, y = +4.8) with recessed tall royal arched window + glowing panes
    env.append(add_box("wall_north_left", (3.2, 0.5, 5.2), (-3.4, 4.8, 2.6), m["limestone"], uv_scale=0.3))
    env.append(add_box("wall_north_right", (3.2, 0.5, 5.2), (3.4, 4.8, 2.6), m["limestone"], uv_scale=0.3))
    env.append(add_box("wall_north_sill", (3.6, 0.65, 1.1), (0, 4.75, 0.55), m["limestone"], uv_scale=0.35))
    env.append(add_box("wall_north_lintel", (3.6, 0.6, 0.9), (0, 4.8, 4.75), m["limestone"], uv_scale=0.35))
    env.append(add_box("window_glass", (3.4, 0.08, 3.3), (0, 4.92, 2.75), m["window_glow"]))
    # Window stone mullions
    for mx in (-0.85, 0.0, 0.85):
        env.append(add_box(f"mullion_v_{mx}", (0.10, 0.18, 3.3), (mx, 4.82, 2.75), m["gold"]))
    for mz in (2.1, 3.2):
        env.append(add_box(f"mullion_h_{mz}", (3.4, 0.18, 0.10), (0, 4.82, mz), m["gold"]))

    # Side Walls (East x=+5.0, West x=-5.0)
    env.append(add_box("wall_west", (0.5, 10.0, 5.2), (-5.0, 0, 2.6), m["limestone"], uv_scale=0.3))
    env.append(add_box("wall_east", (0.5, 10.0, 5.2), (5.0, 0, 2.6), m["limestone"], uv_scale=0.3))

    # Wainscoting dark oak panelling + gold trim rails
    env.append(add_box("wainscot_north_l", (3.2, 0.12, 1.25), (-3.4, 4.5, 0.625), m["oak"]))
    env.append(add_box("wainscot_north_r", (3.2, 0.12, 1.25), (3.4, 4.5, 0.625), m["oak"]))
    env.append(add_box("wainscot_west", (0.12, 9.6, 1.25), (-4.7, 0, 0.625), m["oak"]))
    env.append(add_box("wainscot_east", (0.12, 9.6, 1.25), (4.7, 0, 0.625), m["oak"]))

    # 4 Fluted Royal Pillars with golden capitals
    for px, py in [(-3.6, 3.6), (3.6, 3.6), (-3.6, -2.6), (3.6, -2.6)]:
        env.append(add_box(f"plinth_{px}_{py}", (0.72, 0.72, 0.45), (px, py, 0.225), m["limestone"]))
        env.append(add_cyl(f"pillar_{px}_{py}", 0.28, 4.3, (px, py, 2.6), m["limestone"], segs=16))
        env.append(add_box(f"cap_{px}_{py}", (0.72, 0.72, 0.26), (px, py, 4.85), m["gold"]))

    # Exposed timber roof trusses & ceiling beams
    for by in (-3.0, -0.5, 2.0, 4.2):
        env.append(add_box(f"beam_{by}", (9.8, 0.34, 0.42), (0, by, 5.15), m["oak"]))
    env.append(add_box("ceiling_slab", (10.4, 10.4, 0.25), (0, 0, 5.45), m["oak"]))

    # Royal Nursery Cradle centerpiece + carpet + flanking curtains + side table + poison vial + chandelier
    nursery_root = bpy.data.objects.new("NurseryPropsGroup", None)
    bpy.context.scene.collection.objects.link(nursery_root)
    env.append(nursery_root)

    # Carpet beneath cradle
    env.append(add_box("nursery_carpet", (2.8, 3.6, 0.022), (0, 0.4, 0.014), m["crimson"]))
    env.append(add_box("nursery_carpet_trim", (2.94, 3.74, 0.018), (0, 0.4, 0.011), m["gold"]))

    # Place royal cradle centered at (0, 1.55, 0) facing camera (-Y)
    cradle_inst = build_royal_cradle(m)
    for o in cradle_inst:
        o.location.y += 1.55
        env.append(o)

    # Flanking window crimson curtains
    for sx in (-1.85, 1.85):
        for i in range(4):
            env.append(add_cyl(f"drape_{sx}_{i}", 0.11, 3.6, (sx - 0.18 + i * 0.12, 4.48, 2.7), m["crimson"], segs=10))
        env.append(add_box(f"drape_tie_{sx}", (0.55, 0.24, 0.09), (sx, 4.46, 1.95), m["gold"]))

    # Side table with poison vial, ceramic cup, and golden candelabrum
    tx, ty = 2.45, 2.2
    env.append(add_box("side_table_top", (1.1, 0.72, 0.06), (tx, ty, 0.76), m["oak"]))
    for lx in (-0.42, 0.42):
        for ly in (-0.26, 0.26):
            env.append(add_cyl(f"st_leg_{lx}_{ly}", 0.036, 0.74, (tx + lx, ty + ly, 0.37), m["oak"], segs=10))
    env.append(add_cyl("nursery_vial_body", 0.055, 0.14, (tx - 0.22, ty - 0.08, 0.86), m["glass_poison"], segs=14))
    env.append(add_cyl("nursery_vial_cork", 0.02, 0.04, (tx - 0.22, ty - 0.08, 0.96), m["gold"], segs=10))
    env.append(add_cyl("nursery_cup", 0.055, 0.09, (tx + 0.05, ty + 0.06, 0.835), m["ivory"], segs=16))
    env.append(add_cyl("nursery_candle_base", 0.11, 0.04, (tx + 0.32, ty - 0.05, 0.81), m["gold"], segs=14))
    env.append(add_cyl("nursery_candle_wax", 0.025, 0.22, (tx + 0.32, ty - 0.05, 0.94), m["candle_wax"], segs=10))
    env.append(add_cyl("nursery_candle_flame", 0.018, 0.05, (tx + 0.32, ty - 0.05, 1.07), m["flame"], segs=8))

    # Hanging palace sun banners on side walls
    for sx, rot_z in [(-4.68, math.pi / 2), (4.68, -math.pi / 2)]:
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
    env.append(add_cyl("nursery_chan_rod", 0.03, 1.0, (0, 0.5, 4.75), m["iron"], segs=10))
    env.append(add_cyl("nursery_chan_ring", 0.65, 0.06, (0, 0.5, 4.18), m["gold"], segs=24))
    for i in range(6):
        a = i * math.pi / 3
        cx, cy = math.cos(a) * 0.62, 0.5 + math.sin(a) * 0.62
        env.append(add_cyl(f"nc_c_{i}", 0.025, 0.16, (cx, cy, 4.29), m["candle_wax"], segs=10))
        env.append(add_cyl(f"nc_f_{i}", 0.018, 0.05, (cx, cy, 4.39), m["flame"], segs=8))

    export_glb(env, "royal_nursery.glb", is_env=True)


if __name__ == "__main__":
    build_royal_props()
    print("Stage 4 Blender nursery & core props export complete.")
