"""
Blender 4.5 Python Script — Stage 8: Full Modular 3D Environment & Prop Library for KAEL.
Generates all remaining environments (Sun Kingdom City, Throne Room, Celebration Courtyard,
Royal Bedroom, Palace Corridor, Balcony & Staircase, Secret Passage, Battlefield & Forest,
Escape Road & Skyline) and remaining props (Crown, Throne, Wooden Cart, Royal Carriage,
Stylized Horse, Stone Fountain, Royal Statue) as optimized UV-mapped GLBs.
"""
import math
import os
import bpy
import bmesh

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
        "limestone": make_mat("Limestone", (0.9, 0.85, 0.76, 1), "limestone_royal.png", roughness=0.82),
        "marble": make_mat("MarbleFloor", (0.9, 0.86, 0.8, 1), "marble_sun_floor.png", roughness=0.45),
        "mosaic": make_mat("SunMosaic", (1, 1, 1, 1), "sun_mosaic_medallion.png", roughness=0.42),
        "oak": make_mat("RoyalOak", (0.55, 0.38, 0.26, 1), "dark_oak_wood.png", roughness=0.65),
        "crimson": make_mat("CrimsonVelvet", (0.57, 0.18, 0.22, 1), "crimson_velvet.png", roughness=0.88),
        "burgundy": make_mat("DeepBurgundy", (0.28, 0.11, 0.16, 1), roughness=0.85),
        "gold": make_mat("RoyalGold", (0.85, 0.68, 0.31, 1), metallic=0.82, roughness=0.28),
        "ivory": make_mat("WarmIvory", (0.94, 0.89, 0.79, 1), roughness=0.78),
        "iron": make_mat("WroughtIron", (0.15, 0.16, 0.20, 1), metallic=0.75, roughness=0.45),
        "cobble": make_mat("MedievalCobble", (0.7, 0.66, 0.6, 1), "medieval_cobble.png", roughness=0.86),
        "plaster": make_mat("TownPlaster", (0.9, 0.85, 0.75, 1), "plaster_town_wall.png", roughness=0.82),
        "slate": make_mat("SlateRoof", (0.22, 0.25, 0.34, 1), "slate_roof_tiles.png", roughness=0.68),
        "grass": make_mat("ForestGrass", (0.35, 0.52, 0.32, 1), "forest_ground.png", roughness=0.92),
        "earth": make_mat("BattlefieldEarth", (0.4, 0.32, 0.28, 1), "battlefield_earth.png", roughness=0.95),
        "foliage": make_mat("TreeCanopy", (0.20, 0.36, 0.24, 1), roughness=0.85),
        "foliage_dark": make_mat("PineCanopy", (0.14, 0.26, 0.20, 1), roughness=0.85),
        "mountain": make_mat("DistantMountain", (0.20, 0.22, 0.34, 1), roughness=0.95),
        "water": make_mat("RoyalWater", (0.18, 0.44, 0.62, 1), roughness=0.18),
        "banner": make_mat("SunBanner", (1, 1, 1, 1), "sun_banner_cloth.png", roughness=0.85),
        "window_glow": make_mat("WindowLight", (0.98, 0.92, 0.78, 1), emission=(1.0, 0.90, 0.72, 1), emission_strength=1.4),
        "flame": make_mat("CandleFlame", (1.0, 0.72, 0.25, 1), emission=(1.0, 0.68, 0.20, 1), emission_strength=3.6),
        "horse_coat": make_mat("SteedCoat", (0.22, 0.16, 0.14, 1), roughness=0.65),
        "horse_mane": make_mat("SteedMane", (0.10, 0.08, 0.10, 1), roughness=0.78),
        "candle_wax": make_mat("Beeswax", (0.95, 0.90, 0.75, 1), roughness=0.55),
        "glass_poison": make_mat("PoisonGlass", (0.14, 0.42, 0.28, 1), roughness=0.12, emission=(0.12, 0.55, 0.32, 1), emission_strength=0.6),
    }


def auto_box_uv(obj, scale=0.35):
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


def fix_banner_uv(obj, w, h):
    bm = bmesh.new()
    bm.from_mesh(obj.data)
    uv_l = bm.loops.layers.uv.verify()
    for f in bm.faces:
        for loop in f.loops:
            co = loop.vert.co
            loop[uv_l].uv = ((co.x + w / 2) / w, (co.z + h / 2) / h)
    bm.to_mesh(obj.data)
    bm.free()


def add_box(name, size, loc, mat, rot=(0, 0, 0), uv_scale=0.32):
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=loc, rotation=rot)
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = size
    bpy.ops.object.transform_apply(scale=True)
    auto_box_uv(obj, uv_scale)
    obj.data.materials.append(mat)
    return obj


def add_cyl(name, radius, depth, loc, mat, rot=(0, 0, 0), segs=16, uv_scale=0.4):
    bpy.ops.mesh.primitive_cylinder_add(vertices=segs, radius=radius, depth=depth, location=loc, rotation=rot)
    obj = bpy.context.active_object
    obj.name = name
    auto_box_uv(obj, uv_scale)
    obj.data.materials.append(mat)
    return obj


def add_cone(name, r1, r2, depth, loc, mat, rot=(0, 0, 0), segs=12):
    bpy.ops.mesh.primitive_cone_add(vertices=segs, radius1=r1, radius2=r2, depth=depth, location=loc, rotation=rot)
    obj = bpy.context.active_object
    obj.name = name
    auto_box_uv(obj, 0.35)
    obj.data.materials.append(mat)
    return obj


def add_sphere(name, radius, loc, mat, scale=(1, 1, 1), segs=14):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=segs, ring_count=10, radius=radius, location=loc)
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = scale
    bpy.ops.object.transform_apply(scale=True)
    auto_box_uv(obj, 0.4)
    obj.data.materials.append(mat)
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


def add_stylized_tree(objs, prefix, x, y, z, scale, mats, is_pine=False):
    objs.append(add_cyl(f"{prefix}_trunk", 0.22 * scale, 2.2 * scale, (x, y, z + 1.1 * scale), mats["oak"], segs=8))
    if is_pine:
        objs.append(add_cone(f"{prefix}_c1", 1.3 * scale, 0.1 * scale, 2.2 * scale, (x, y, z + 2.6 * scale), mats["foliage_dark"], segs=9))
        objs.append(add_cone(f"{prefix}_c2", 0.95 * scale, 0.05 * scale, 1.9 * scale, (x, y, z + 3.8 * scale), mats["foliage_dark"], segs=9))
    else:
        objs.append(add_sphere(f"{prefix}_f1", 1.25 * scale, (x, y, z + 2.7 * scale), mats["foliage"], (1.1, 1.0, 0.85)))
        objs.append(add_sphere(f"{prefix}_f2", 0.9 * scale, (x + 0.6 * scale, y - 0.3 * scale, z + 2.3 * scale), mats["foliage"], (1.0, 1.0, 0.85)))


def add_medieval_house(objs, prefix, x, y, z, w, d, h, rot_z, mats):
    objs.append(add_box(f"{prefix}_plinth", (w + 0.2, d + 0.2, 0.8), (x, y, z + 0.4), mats["limestone"], rot=(0, 0, rot_z)))
    objs.append(add_box(f"{prefix}_body", (w, d, h), (x, y, z + 0.8 + h / 2), mats["plaster"], rot=(0, 0, rot_z)))
    # Pitched gable roof using stretched prism/cone
    objs.append(add_cone(f"{prefix}_roof", max(w, d) * 0.78, 0.05, 2.4, (x, y, z + 0.8 + h + 1.15), mats["slate"], rot=(0, 0, rot_z + math.pi / 4), segs=4))


def add_banner(objs, prefix, x, y, z, rot_z, mats, scale=1.0):
    w, h = 1.05 * scale, 2.2 * scale
    objs.append(add_cyl(f"{prefix}_rod", 0.03 * scale, w * 1.15, (x, y, z + h * 0.52), mats["gold"], rot=(0, math.pi / 2, rot_z), segs=10))
    b = add_box(f"{prefix}_cloth", (w, 0.03, h), (x, y, z), mats["banner"], rot=(0, 0, rot_z))
    fix_banner_uv(b, w, h)
    objs.append(b)


# ============================================================
# REMAINING PROPS (Section 8)
# ============================================================
def build_remaining_props():
    # 1. Royal Crown (12-ray sunburst crown)
    clear_scene()
    m = fresh_mats()
    crown = [
        add_cyl("crown_band", 0.14, 0.07, (0, 0, 0.035), m["gold"], segs=24),
        add_cyl("crown_cap", 0.125, 0.06, (0, 0, 0.05), m["crimson"], segs=24),
    ]
    for i in range(12):
        a = i * math.pi / 6
        h = 0.11 if i % 2 == 0 else 0.07
        crown.append(add_cone(f"crown_ray_{i}", 0.022, 0.004, h, (math.cos(a) * 0.135, math.sin(a) * 0.135, 0.07 + h / 2), m["gold"], segs=6))
    crown.append(add_sphere("crown_gem", 0.024, (0, -0.145, 0.045), m["crimson"], (1, 0.5, 1.2)))
    export_glb(crown, "prop_royal_crown.glb")

    # 2. Sunburst Royal Throne
    clear_scene()
    m = fresh_mats()
    throne = [
        add_box("throne_plinth", (1.25, 1.05, 0.16), (0, 0, 0.08), m["oak"]),
        add_box("throne_seat", (0.86, 0.76, 0.18), (0, -0.05, 0.54), m["crimson"]),
        add_box("throne_frame", (0.94, 0.82, 0.34), (0, -0.05, 0.32), m["oak"]),
        add_box("throne_back", (0.92, 0.14, 1.45), (0, 0.34, 1.28), m["crimson"]),
        add_box("throne_frame_back", (1.02, 0.16, 1.54), (0, 0.36, 1.28), m["gold"]),
        add_cyl("throne_sun_halo", 0.46, 0.06, (0, 0.32, 2.02), m["gold"], rot=(math.pi / 2, 0, 0), segs=24),
        add_cyl("throne_sun_core", 0.24, 0.08, (0, 0.30, 2.02), m["crimson"], rot=(math.pi / 2, 0, 0), segs=20),
    ]
    for sx in (-0.46, 0.46):
        throne.append(add_box(f"throne_arm_{sx}", (0.14, 0.78, 0.12), (sx, -0.02, 0.78), m["gold"]))
        throne.append(add_box(f"throne_armpost_{sx}", (0.12, 0.12, 0.32), (sx, -0.35, 0.58), m["oak"]))
    export_glb(throne, "prop_throne.glb")

    # 3. Wooden Cart
    clear_scene()
    m = fresh_mats()
    cart = [
        add_box("cart_bed", (1.35, 2.1, 0.12), (0, 0, 0.56), m["oak"]),
        add_box("cart_side_l", (0.08, 2.1, 0.52), (-0.64, 0, 0.86), m["oak"]),
        add_box("cart_side_r", (0.08, 2.1, 0.52), (0.64, 0, 0.86), m["oak"]),
        add_box("cart_front", (1.35, 0.08, 0.52), (0, 1.02, 0.86), m["oak"]),
        add_box("cart_shaft_l", (0.08, 1.2, 0.08), (-0.42, -1.55, 0.54), m["oak"], rot=(0.12, 0, 0)),
        add_box("cart_shaft_r", (0.08, 1.2, 0.08), (0.42, -1.55, 0.54), m["oak"], rot=(0.12, 0, 0)),
        add_cyl("cart_axle", 0.05, 1.65, (0, 0.1, 0.44), m["iron"], rot=(0, math.pi / 2, 0), segs=12),
    ]
    for sx in (-0.78, 0.78):
        cart.append(add_cyl(f"wheel_rim_{sx}", 0.44, 0.10, (sx, 0.1, 0.44), m["oak"], rot=(0, math.pi / 2, 0), segs=18))
        cart.append(add_cyl(f"wheel_hub_{sx}", 0.12, 0.14, (sx, 0.1, 0.44), m["iron"], rot=(0, math.pi / 2, 0), segs=12))
    export_glb(cart, "prop_wooden_cart.glb")

    # 4. Royal Carriage
    clear_scene()
    m = fresh_mats()
    carr = [
        add_box("carr_chassis", (1.4, 2.6, 0.14), (0, 0, 0.62), m["oak"]),
        add_box("carr_cabin", (1.48, 1.85, 1.32), (0, 0.1, 1.36), m["crimson"]),
        add_box("carr_roof", (1.56, 1.96, 0.18), (0, 0.1, 2.08), m["gold"]),
        add_box("carr_win_l", (0.06, 0.75, 0.55), (-0.74, 0.1, 1.56), m["window_glow"]),
        add_box("carr_win_r", (0.06, 0.75, 0.55), (0.74, 0.1, 1.56), m["window_glow"]),
        add_cyl("carr_emblem_l", 0.24, 0.04, (-0.75, 0.1, 1.05), m["gold"], rot=(0, math.pi / 2, 0), segs=20),
        add_cyl("carr_emblem_r", 0.24, 0.04, (0.75, 0.1, 1.05), m["gold"], rot=(0, math.pi / 2, 0), segs=20),
        add_box("carr_driver_seat", (1.2, 0.45, 0.35), (0, -1.05, 1.05), m["oak"]),
    ]
    for wy, r in [(-0.85, 0.44), (0.85, 0.56)]:
        for sx in (-0.84, 0.84):
            carr.append(add_cyl(f"cw_{wy}_{sx}", r, 0.10, (sx, wy, r), m["oak"], rot=(0, math.pi / 2, 0), segs=20))
            carr.append(add_cyl(f"cwh_{wy}_{sx}", 0.11, 0.14, (sx, wy, r), m["gold"], rot=(0, math.pi / 2, 0), segs=12))
    export_glb(carr, "prop_royal_carriage.glb")

    # 5. Stylized Horse (Warhorse / Steed)
    clear_scene()
    m = fresh_mats()
    horse = [
        add_sphere("horse_barrel", 0.38, (0, 0, 1.18), m["horse_coat"], (0.85, 1.65, 0.92)),
        add_box("horse_neck", (0.24, 0.58, 0.32), (0, -0.66, 1.48), m["horse_coat"], rot=(0.68, 0, 0)),
        add_box("horse_head", (0.20, 0.48, 0.22), (0, -0.96, 1.64), m["horse_coat"], rot=(-0.45, 0, 0)),
        add_box("horse_mane", (0.08, 0.56, 0.12), (0, -0.62, 1.62), m["horse_mane"], rot=(0.68, 0, 0)),
        add_cone("horse_tail", 0.10, 0.02, 0.72, (0, 0.76, 0.96), m["horse_mane"], rot=(-0.35, 0, 0), segs=8),
        add_box("horse_saddle", (0.58, 0.52, 0.12), (0, 0.02, 1.48), m["crimson"]),
        add_box("horse_caparison", (0.66, 0.98, 0.38), (0, 0.06, 1.24), m["gold"]),
    ]
    for sx in (-0.18, 0.18):
        for sy in (-0.42, 0.42):
            horse.append(add_cyl(f"hleg_{sx}_{sy}", 0.065, 0.96, (sx, sy, 0.48), m["horse_coat"], segs=10))
            horse.append(add_cyl(f"hhoof_{sx}_{sy}", 0.075, 0.10, (sx, sy, 0.05), m["horse_mane"], segs=10))
    export_glb(horse, "prop_horse.glb")

    # 6. Stone Fountain
    clear_scene()
    m = fresh_mats()
    fountain = [
        add_cyl("f_base_rim", 1.85, 0.42, (0, 0, 0.21), m["limestone"], segs=24),
        add_cyl("f_pool_water", 1.65, 0.32, (0, 0, 0.24), m["water"], segs=24),
        add_cyl("f_pedestal", 0.38, 1.15, (0, 0, 0.85), m["limestone"], segs=16),
        add_cyl("f_mid_basin", 0.95, 0.22, (0, 0, 1.38), m["limestone"], segs=20),
        add_cyl("f_top_spire", 0.20, 0.75, (0, 0, 1.78), m["gold"], segs=14),
    ]
    export_glb(fountain, "prop_stone_fountain.glb")

    # 7. Royal Statue
    clear_scene()
    m = fresh_mats()
    statue = [
        add_box("st_plinth", (0.95, 0.95, 0.85), (0, 0, 0.425), m["limestone"]),
        add_box("st_trim", (1.02, 1.02, 0.12), (0, 0, 0.88), m["gold"]),
        add_cyl("st_robes", 0.32, 1.15, (0, 0, 1.50), m["limestone"], segs=14),
        add_box("st_torso", (0.48, 0.28, 0.56), (0, 0, 2.28), m["limestone"]),
        add_sphere("st_head", 0.17, (0, 0, 2.74), m["limestone"]),
        add_cyl("st_crown", 0.16, 0.14, (0, 0, 2.90), m["gold"], segs=12),
    ]
    export_glb(statue, "prop_royal_statue.glb")


# ============================================================
# REMAINING ENVIRONMENTS (Section 7)
# ============================================================
def build_remaining_environments():
    # 1. SUN KINGDOM CITY (sun_kingdom_city.glb)
    clear_scene()
    m = fresh_mats()
    city = []
    # Cobble main avenue + flanking meadows + river channel + arched stone bridge
    city.append(add_box("city_cobble_street", (12.0, 44.0, 0.2), (0, -2.0, -0.1), m["cobble"], uv_scale=0.25))
    city.append(add_box("city_ground_l", (22.0, 50.0, 0.18), (-17.0, -2.0, -0.12), m["grass"], uv_scale=0.18))
    city.append(add_box("city_ground_r", (22.0, 50.0, 0.18), (17.0, -2.0, -0.12), m["grass"], uv_scale=0.18))
    # Bridge crossing canal at y = -10
    city.append(add_box("canal_water", (52.0, 5.5, 0.1), (0, -10.0, -0.22), m["water"]))
    city.append(add_box("stone_bridge_deck", (7.5, 6.4, 0.38), (0, -10.0, 0.08), m["limestone"]))
    for sx in (-3.6, 3.6):
        city.append(add_box(f"bridge_rail_{sx}", (0.35, 6.4, 0.95), (sx, -10.0, 0.65), m["limestone"]))

    # Fortified Castle Gate & City Walls at y = +4
    city.append(add_box("wall_left", (18.0, 1.8, 7.5), (-14.0, 4.0, 3.75), m["limestone"], uv_scale=0.2))
    city.append(add_box("wall_right", (18.0, 1.8, 7.5), (14.0, 4.0, 3.75), m["limestone"], uv_scale=0.2))
    city.append(add_box("gate_arch_top", (7.6, 2.2, 3.2), (0, 4.0, 6.8), m["limestone"], uv_scale=0.2))
    for sx in (-4.8, 4.8):
        city.append(add_cyl(f"gate_tower_{sx}", 1.9, 11.5, (sx, 4.0, 5.75), m["limestone"], segs=16, uv_scale=0.2))
        city.append(add_cone(f"gate_spire_{sx}", 2.2, 0.08, 4.0, (sx, 4.0, 13.5), m["slate"], segs=16))
        add_banner(city, f"gate_banner_{sx}", sx, 2.85, 6.5, 0, m, scale=1.2)
    keystone = add_cyl("gate_sun_keystone", 1.25, 0.22, (0, 2.86, 6.8), m["mosaic"], rot=(math.pi / 2, 0, 0), segs=28)
    bm = bmesh.new()
    bm.from_mesh(keystone.data)
    uv_l = bm.loops.layers.uv.verify()
    for f in bm.faces:
        for loop in f.loops:
            co = loop.vert.co
            loop[uv_l].uv = (co.x / 2.5 + 0.5, co.z / 2.5 + 0.5)
    bm.to_mesh(keystone.data)
    bm.free()
    city.append(keystone)

    # Medieval Houses + Market Stalls lining street
    for idx, (hx, hy, rot) in enumerate([(-8.5, -2.5, 0.1), (8.5, -2.0, -0.1), (-9.2, -16.5, 0.05), (9.2, -16.0, -0.05), (-11.0, 12.0, 0.0), (11.0, 12.0, 0.0)]):
        add_medieval_house(city, f"house_{idx}", hx, hy, 0, 4.6, 5.0, 4.2 + (idx % 2) * 1.1, rot, m)
    for sx in (-4.5, 4.5):
        city.append(add_box(f"stall_base_{sx}", (2.2, 1.2, 0.9), (sx, -4.0, 0.45), m["oak"]))
        city.append(add_box(f"stall_awning_{sx}", (2.4, 1.5, 0.14), (sx, -4.0, 2.3), m["crimson"], rot=(0.25, 0, 0)))

    # Palace Exterior Citadel in distance (y = +28) with open courtyard vista behind gate
    city.append(add_box("palace_citadel_base", (24.0, 10.0, 12.0), (0, 28.0, 6.0), m["limestone"], uv_scale=0.18))
    city.append(add_cyl("palace_central_dome", 3.8, 6.0, (0, 28.0, 14.5), m["gold"], segs=20))
    city.append(add_cone("palace_central_spire", 1.9, 0.05, 7.0, (0, 28.0, 20.5), m["gold"], segs=16))
    for sx in (-9.0, 9.0):
        city.append(add_cyl(f"palace_keep_{sx}", 2.3, 15.5, (sx, 26.0, 7.75), m["limestone"], segs=16))
        city.append(add_cone(f"palace_keep_roof_{sx}", 2.6, 0.05, 5.2, (sx, 26.0, 18.0), m["slate"], segs=16))

    # Distant mountain range & stylized trees
    for mx, mz, r in [(-24, 38, 12), (-6, 42, 15), (18, 40, 14), (32, 36, 11)]:
        city.append(add_cone(f"mtn_{mx}", r, 1.5, r * 1.3, (mx, mz, r * 0.6), m["mountain"], segs=7))
    for tx, ty in [(-14, -12), (14, -12), (-15, -22), (15, -22)]:
        add_stylized_tree(city, f"city_tree_{tx}_{ty}", tx, ty, 0, 1.2, m)

    export_glb(city, "sun_kingdom_city.glb", is_env=True)

    # 2. ROYAL THRONE ROOM (throne_room.glb)
    clear_scene()
    m = fresh_mats()
    tr = [
        add_box("tr_floor", (14.0, 20.0, 0.2), (0, 0, -0.1), m["marble"], uv_scale=0.3),
        add_box("tr_runner", (3.0, 16.0, 0.025), (0, -1.0, 0.015), m["crimson"]),
        add_box("tr_dais_1", (6.5, 4.5, 0.28), (0, 6.5, 0.14), m["limestone"]),
        add_box("tr_dais_2", (4.8, 3.2, 0.28), (0, 7.0, 0.42), m["limestone"]),
        # Sunburst Throne on Dais
        add_box("tr_seat", (1.0, 0.85, 0.48), (0, 7.2, 0.80), m["crimson"]),
        add_box("tr_back", (1.1, 0.18, 1.65), (0, 7.6, 1.45), m["gold"]),
        add_cyl("tr_sun_disc", 0.55, 0.08, (0, 7.55, 2.35), m["gold"], rot=(math.pi / 2, 0, 0), segs=24),
        # Back & side walls
        add_box("tr_wall_n", (14.0, 0.6, 8.2), (0, 9.8, 4.1), m["limestone"], uv_scale=0.22),
        add_box("tr_wall_w", (0.6, 20.0, 8.2), (-7.0, 0, 4.1), m["limestone"], uv_scale=0.22),
        add_box("tr_wall_e", (0.6, 20.0, 8.2), (7.0, 0, 4.1), m["limestone"], uv_scale=0.22),
        add_box("tr_ceiling", (14.5, 20.5, 0.3), (0, 0, 8.2), m["oak"]),
    ]
    for py in (-6, -2, 2, 6):
        for px in (-4.4, 4.4):
            tr.append(add_cyl(f"tr_pil_{px}_{py}", 0.42, 7.6, (px, py, 3.9), m["limestone"], segs=16))
            tr.append(add_box(f"tr_cap_{px}_{py}", (1.1, 1.1, 0.35), (px, py, 7.8), m["gold"]))
        for sx in (-6.6, 6.6):
            tr.append(add_box(f"tr_win_{sx}_{py}", (0.12, 1.8, 4.5), (sx, py, 4.2), m["window_glow"]))
    add_banner(tr, "tr_ban_l", -3.2, 9.4, 4.5, 0, m, scale=1.3)
    add_banner(tr, "tr_ban_r", 3.2, 9.4, 4.5, 0, m, scale=1.3)
    export_glb(tr, "throne_room.glb", is_env=True)

    # 3. CELEBRATION COURTYARD (celebration_courtyard.glb)
    clear_scene()
    m = fresh_mats()
    cy = [
        add_box("cc_floor", (22.0, 22.0, 0.2), (0, 0, -0.1), m["cobble"], uv_scale=0.25),
        add_cyl("cc_mosaic", 3.6, 0.03, (0, 0, 0.01), m["mosaic"], segs=36),
        add_cyl("cc_fountain_rim", 1.75, 0.45, (0, -2.5, 0.225), m["limestone"], segs=24),
        add_cyl("cc_fountain_water", 1.55, 0.35, (0, -2.5, 0.26), m["water"], segs=24),
        add_cyl("cc_fountain_tier", 0.75, 0.25, (0, -2.5, 1.35), m["gold"], segs=18),
        add_cyl("cc_fountain_col", 0.32, 1.25, (0, -2.5, 0.8), m["limestone"], segs=14),
        add_box("cc_wall_n", (22.0, 0.8, 6.5), (0, 10.6, 3.25), m["limestone"], uv_scale=0.22),
        add_box("cc_wall_w", (0.8, 22.0, 6.5), (-10.6, 0, 3.25), m["limestone"], uv_scale=0.22),
        add_box("cc_wall_e", (0.8, 22.0, 6.5), (10.6, 0, 3.25), m["limestone"], uv_scale=0.22),
    ]
    for bx in (-6.5, -2.2, 2.2, 6.5):
        add_banner(cy, f"cc_ban_{bx}", bx, 10.1, 3.8, 0, m, scale=1.15)
    for tx, ty in [(-7.5, -6.5), (7.5, -6.5), (-7.5, 6.5), (7.5, 6.5)]:
        add_stylized_tree(cy, f"cc_tree_{tx}_{ty}", tx, ty, 0, 1.0, m)
    export_glb(cy, "celebration_courtyard.glb", is_env=True)

    # 4. ROYAL BEDROOM (royal_bedroom.glb)
    clear_scene()
    m = fresh_mats()
    rb = [
        add_box("rb_floor", (10.0, 10.0, 0.2), (0, 0, -0.1), m["marble"], uv_scale=0.35),
        add_box("rb_carpet", (3.2, 4.0, 0.02), (0, 0.2, 0.01), m["crimson"]),
        add_box("rb_wall_n", (10.0, 0.5, 5.0), (0, 4.8, 2.5), m["limestone"]),
        add_box("rb_wall_w", (0.5, 10.0, 5.0), (-4.8, 0, 2.5), m["limestone"]),
        add_box("rb_wall_e", (0.5, 10.0, 5.0), (4.8, 0, 2.5), m["limestone"]),
        add_box("rb_ceiling", (10.2, 10.2, 0.25), (0, 0, 5.1), m["oak"]),
        # Four-poster canopy bed
        add_box("rb_bed_base", (2.1, 2.4, 0.45), (0, 2.8, 0.35), m["oak"]),
        add_box("rb_mattress", (1.95, 2.25, 0.22), (0, 2.8, 0.68), m["ivory"]),
        add_box("rb_duvet", (2.0, 1.55, 0.24), (0, 2.45, 0.72), m["crimson"]),
        add_box("rb_canopy", (2.2, 2.5, 0.14), (0, 2.8, 2.85), m["crimson"]),
        # Bedside table + poison bottle + candle
        add_box("rb_table", (0.85, 0.65, 0.72), (1.7, 2.7, 0.36), m["oak"]),
        add_cyl("rb_vial", 0.055, 0.16, (1.58, 2.6, 0.80), m["glass_poison"], segs=12),
        add_cyl("rb_candle", 0.03, 0.20, (1.82, 2.7, 0.82), m["candle_wax"], segs=10),
        add_cyl("rb_flame", 0.02, 0.05, (1.82, 2.7, 0.94), m["flame"], segs=8),
    ]
    for px in (-1.0, 1.0):
        for py in (1.65, 3.95):
            rb.append(add_cyl(f"rb_post_{px}_{py}", 0.06, 2.8, (px, py, 1.4), m["oak"], segs=10))
    export_glb(rb, "royal_bedroom.glb", is_env=True)

    # 5. PALACE CORRIDOR (palace_corridor.glb)
    clear_scene()
    m = fresh_mats()
    pc = [
        add_box("pc_floor", (5.2, 22.0, 0.2), (0, 0, -0.1), m["marble"], uv_scale=0.35),
        add_box("pc_runner", (1.9, 21.0, 0.02), (0, 0, 0.01), m["crimson"]),
        add_box("pc_wall_w", (0.5, 22.0, 5.2), (-2.6, 0, 2.6), m["limestone"], uv_scale=0.28),
        add_box("pc_wall_e", (0.5, 22.0, 5.2), (2.6, 0, 2.6), m["limestone"], uv_scale=0.28),
        add_box("pc_wall_end", (5.4, 0.5, 5.2), (0, -10.8, 2.6), m["limestone"], uv_scale=0.28),
        add_box("pc_ceil", (5.6, 22.0, 0.25), (0, 0, 5.2), m["oak"]),
    ]
    for y in (-8, -4, 0, 4, 8):
        for sx in (-2.25, 2.25):
            pc.append(add_cyl(f"pc_pil_{sx}_{y}", 0.22, 4.9, (sx, y, 2.45), m["limestone"], segs=12))
        pc.append(add_box(f"pc_beam_{y}", (4.8, 0.35, 0.45), (0, y, 4.85), m["oak"]))
        pc.append(add_box(f"pc_win_{y}", (0.12, 1.4, 2.8), (-2.34, y + 2.0, 2.8), m["window_glow"]))
        pc.append(add_cyl(f"pc_torch_{y}", 0.05, 0.14, (2.28, y + 2.0, 2.3), m["flame"], segs=8))
    export_glb(pc, "palace_corridor.glb", is_env=True)

    # 6. PALACE BALCONY & STAIRCASE (palace_balcony_stair.glb)
    clear_scene()
    m = fresh_mats()
    pb = [
        add_box("pb_floor", (14.0, 14.0, 0.2), (0, 0, -0.1), m["marble"], uv_scale=0.3),
        add_box("pb_balcony", (14.0, 4.2, 0.35), (0, -4.5, 3.0), m["limestone"]),
        add_box("pb_balustrade", (14.0, 0.28, 1.05), (0, -6.4, 3.65), m["gold"]),
        add_box("pb_wall_w", (0.6, 14.0, 8.0), (-6.8, 0, 4.0), m["limestone"]),
        add_box("pb_wall_e", (0.6, 14.0, 8.0), (6.8, 0, 4.0), m["limestone"]),
    ]
    for s in range(10):
        t = s / 10.0
        pb.append(add_box(f"pb_step_{s}", (4.4, 0.55, 0.30), (0, 2.5 - s * 0.52, s * 0.29 + 0.15), m["limestone"]))
    add_banner(pb, "pb_ban_l", -4.5, -6.2, 4.8, 0, m)
    add_banner(pb, "pb_ban_r", 4.5, -6.2, 4.8, 0, m)
    export_glb(pb, "palace_balcony_stair.glb", is_env=True)

    # 7. SECRET PASSAGE (secret_passage.glb)
    clear_scene()
    m = fresh_mats()
    sp = [
        add_box("sp_floor", (3.2, 18.0, 0.2), (0, 0, -0.1), m["cobble"], uv_scale=0.4),
        add_box("sp_wall_w", (0.5, 18.0, 3.4), (-1.6, 0, 1.7), m["limestone"], uv_scale=0.35),
        add_box("sp_wall_e", (0.5, 18.0, 3.4), (1.6, 0, 1.7), m["limestone"], uv_scale=0.35),
        add_box("sp_ceil", (3.6, 18.0, 0.4), (0, 0, 3.4), m["limestone"], uv_scale=0.35),
    ]
    for y in (-6, -2, 2, 6):
        sp.append(add_box(f"sp_post_l_{y}", (0.22, 0.22, 3.2), (-1.28, y, 1.6), m["oak"]))
        sp.append(add_box(f"sp_post_r_{y}", (0.22, 0.22, 3.2), (1.28, y, 1.6), m["oak"]))
        sp.append(add_box(f"sp_beam_{y}", (2.8, 0.24, 0.24), (0, y, 3.12), m["oak"]))
        sp.append(add_cyl(f"sp_lantern_{y}", 0.08, 0.20, (-1.15, y, 2.2), m["flame"], segs=8))
    export_glb(sp, "secret_passage.glb", is_env=True)

    # 8. BATTLEFIELD & FOREST (battlefield_forest.glb)
    clear_scene()
    m = fresh_mats()
    bf = [
        add_box("bf_ground", (36.0, 36.0, 0.3), (0, 0, -0.15), m["earth"], uv_scale=0.18),
        add_box("bf_grass_edge", (36.0, 14.0, 0.28), (0, -14.0, -0.12), m["grass"], uv_scale=0.18),
    ]
    # Siege barricades + scorched cart
    for bx in (-4.5, 0.5, 5.2):
        bf.append(add_box(f"barricade_{bx}", (2.6, 0.3, 1.2), (bx, -2.5, 0.6), m["oak"], rot=(0.25, 0, 0.2)))
    bf.append(add_box("wreck_cart", (1.3, 2.0, 0.35), (-2.5, 1.5, 0.35), m["oak"], rot=(0.15, 0.25, 0.6)))
    for tx, ty, sc, pine in [(-9, -6, 1.3, True), (-12, 2, 1.5, False), (10, -5, 1.4, True), (12, 4, 1.2, False), (-7, 9, 1.5, True), (8, 10, 1.3, True)]:
        add_stylized_tree(bf, f"bf_tree_{tx}_{ty}", tx, ty, 0, sc, m, is_pine=pine)
    export_glb(bf, "battlefield_forest.glb", is_env=True)

    # 9. ESCAPE ROAD & DISTANT KINGDOM SKYLINE (escape_road_skyline.glb)
    clear_scene()
    m = fresh_mats()
    er = [
        add_box("er_meadow", (44.0, 56.0, 0.3), (0, -4.0, -0.15), m["grass"], uv_scale=0.15),
        add_box("er_road", (4.2, 48.0, 0.08), (0, -2.0, 0.02), m["earth"], uv_scale=0.25),
    ]
    # Rolling hills + trees along escape road
    for hx, hy, r in [(-14, -10, 6), (15, -14, 7), (-18, -28, 9), (19, -26, 8)]:
        er.append(add_sphere(f"hill_{hx}_{hy}", r, (hx, hy, -r * 0.45), m["grass"], (1.4, 1.2, 0.55)))
    for tx, ty in [(-5.5, 4), (6.0, -2), (-6.2, -10), (5.8, -16)]:
        add_stylized_tree(er, f"er_tree_{tx}_{ty}", tx, ty, 0, 1.15, m, is_pine=True)
    # Distant fortified Sun Kingdom skyline silhouette on horizon (y = -32)
    er.append(add_box("skyline_wall", (26.0, 2.5, 5.5), (0, -32.0, 2.75), m["mountain"]))
    er.append(add_cyl("skyline_dome", 3.2, 6.0, (0, -33.0, 7.5), m["mountain"], segs=16))
    for sx in (-7.5, 7.5):
        er.append(add_cyl(f"skyline_twr_{sx}", 1.8, 10.5, (sx, -32.0, 5.25), m["mountain"], segs=12))
    export_glb(er, "escape_road_skyline.glb", is_env=True)


if __name__ == "__main__":
    build_remaining_props()
    build_remaining_environments()
    print("Stage 8 full Blender GLB library export complete.")
