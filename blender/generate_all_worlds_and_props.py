"""
Blender 4.5 Python Script — Phase 0.5 Full Modular 3D Environment & Sculpted Prop Library.
Upgrades:
  - Sculpted organic horse (contoured barrel, arched neck, sculpted muzzle/ears, spoked wheels on carts/carriages)
  - Ornate Royal Carriage, Sunburst Throne, Sovereign Crown, Royal Statue, Stone Fountain
  - Sun Kingdom City with OPEN vaulted castle gate revealing courtyard & golden-domed citadel + correct 12-ray keystone UV
  - Vaulted Throne Room, Palace Corridor with doors/paintings/arches, unobstructed Courtyard & Balcony cameras, varied Battlefield terrain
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
        "limestone": make_mat("Limestone", (0.92, 0.88, 0.80, 1), "limestone_royal.png", roughness=0.80),
        "marble": make_mat("MarbleFloor", (0.92, 0.88, 0.82, 1), "marble_sun_floor.png", roughness=0.42),
        "mosaic": make_mat("SunMosaic", (1, 1, 1, 1), "sun_mosaic_medallion.png", roughness=0.40),
        "oak": make_mat("RoyalOak", (0.48, 0.32, 0.21, 1), "dark_oak_wood.png", roughness=0.62),
        "crimson": make_mat("CrimsonVelvet", (0.57, 0.18, 0.22, 1), "crimson_velvet.png", roughness=0.86),
        "burgundy": make_mat("DeepBurgundy", (0.28, 0.11, 0.16, 1), roughness=0.84),
        "gold": make_mat("RoyalGold", (0.85, 0.68, 0.31, 1), metallic=0.84, roughness=0.26),
        "ivory": make_mat("WarmIvory", (0.95, 0.90, 0.80, 1), roughness=0.76),
        "iron": make_mat("WroughtIron", (0.16, 0.17, 0.21, 1), metallic=0.76, roughness=0.42),
        "cobble": make_mat("MedievalCobble", (0.76, 0.72, 0.66, 1), "medieval_cobble.png", roughness=0.84),
        "plaster": make_mat("TownPlaster", (0.92, 0.87, 0.77, 1), "plaster_town_wall.png", roughness=0.82),
        "slate": make_mat("SlateRoof", (0.24, 0.27, 0.36, 1), "slate_roof_tiles.png", roughness=0.66),
        "grass": make_mat("ForestGrass", (0.36, 0.54, 0.32, 1), "forest_ground.png", roughness=0.90),
        "earth": make_mat("BattlefieldEarth", (0.42, 0.34, 0.29, 1), "battlefield_earth.png", roughness=0.94),
        "foliage": make_mat("TreeCanopy", (0.22, 0.40, 0.25, 1), roughness=0.82),
        "foliage_dark": make_mat("PineCanopy", (0.15, 0.28, 0.20, 1), roughness=0.84),
        "rock": make_mat("FieldRock", (0.42, 0.41, 0.44, 1), roughness=0.88),
        "mountain": make_mat("DistantMountain", (0.24, 0.28, 0.38, 1), roughness=0.95),
        "water": make_mat("RoyalWater", (0.18, 0.46, 0.66, 1), roughness=0.16),
        "banner": make_mat("SunBanner", (1, 1, 1, 1), "sun_banner_cloth.png", roughness=0.84),
        "window_glow": make_mat("WindowLight", (0.98, 0.94, 0.82, 1), emission=(1.0, 0.92, 0.78, 1), emission_strength=1.25),
        "flame": make_mat("CandleFlame", (1.0, 0.74, 0.28, 1), emission=(1.0, 0.70, 0.22, 1), emission_strength=3.4),
        "horse_coat": make_mat("SteedCoat", (0.26, 0.17, 0.14, 1), roughness=0.58),
        "horse_mane": make_mat("SteedMane", (0.10, 0.08, 0.10, 1), roughness=0.76),
        "candle_wax": make_mat("Beeswax", (0.96, 0.91, 0.78, 1), roughness=0.52),
        "glass_poison": make_mat("PoisonGlass", (0.12, 0.44, 0.30, 1), roughness=0.10, emission=(0.10, 0.52, 0.30, 1), emission_strength=0.45),
        "painting": make_mat("RoyalPainting", (0.58, 0.42, 0.32, 1), "sun_banner_cloth.png", roughness=0.75),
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


def make_lathe(name, profile_rz, loc, mat, segs=24, smooth=True):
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


def add_box(name, size, loc, mat, rot=(0, 0, 0), uv_scale=0.32, bevel=0.0):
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


def add_cyl(name, radius, depth, loc, mat, rot=(0, 0, 0), segs=18, uv_scale=0.4):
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


def add_sphere(name, radius, loc, mat, scale=(1, 1, 1), segs=16):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=segs, ring_count=12, radius=radius, location=loc)
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = scale
    bpy.ops.object.transform_apply(scale=True)
    auto_box_uv(obj, 0.4)
    obj.data.materials.append(mat)
    return obj


def make_sun_disc_medallion(name, radius, thickness, loc, mat, rot=(0, 0, 0)):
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


def make_spoked_wheel(prefix, radius, loc, m):
    """Build genuine medieval spoked wheel (rim ring + hub + 8 radial spokes)."""
    objs = []
    # Outer rim built as ring of 16 segments so center stays open
    segs = 16
    for i in range(segs):
        a = (i + 0.5) * 2 * math.pi / segs
        seg_len = 2 * radius * math.sin(math.pi / segs) + 0.02
        wy = math.cos(a) * radius
        wz = math.sin(a) * radius
        objs.append(add_box(f"{prefix}_rim_{i}", (0.09, seg_len, 0.08), (loc[0], loc[1] + wy, loc[2] + wz), m["oak"], rot=(a + math.pi / 2, 0, 0), bevel=0.008))
    objs.append(add_cyl(f"{prefix}_hub", radius * 0.22, 0.14, loc, m["gold"], rot=(0, math.pi / 2, 0), segs=14))
    for k in range(8):
        a = k * math.pi / 4
        sy = math.cos(a) * radius * 0.48
        sz = math.sin(a) * radius * 0.48
        objs.append(add_cyl(f"{prefix}_sp_{k}", 0.018, radius * 0.92, (loc[0], loc[1] + sy, loc[2] + sz), m["oak"], rot=(a + math.pi / 2, 0, 0), segs=8))
    return objs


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
    objs.append(make_lathe(f"{prefix}_trunk", [(0.28 * scale, 0), (0.18 * scale, 0.9 * scale), (0.14 * scale, 2.3 * scale)], (x, y, z), mats["oak"], segs=10))
    if is_pine:
        objs.append(add_cone(f"{prefix}_c1", 1.35 * scale, 0.15 * scale, 2.1 * scale, (x, y, z + 2.5 * scale), mats["foliage_dark"], segs=10))
        objs.append(add_cone(f"{prefix}_c2", 1.05 * scale, 0.10 * scale, 1.9 * scale, (x, y, z + 3.6 * scale), mats["foliage_dark"], segs=10))
        objs.append(add_cone(f"{prefix}_c3", 0.72 * scale, 0.04 * scale, 1.6 * scale, (x, y, z + 4.6 * scale), mats["foliage_dark"], segs=10))
    else:
        objs.append(add_sphere(f"{prefix}_f1", 1.25 * scale, (x, y, z + 2.8 * scale), mats["foliage"], (1.15, 1.05, 0.85)))
        objs.append(add_sphere(f"{prefix}_f2", 0.92 * scale, (x + 0.65 * scale, y - 0.3 * scale, z + 2.35 * scale), mats["foliage"], (1.0, 1.0, 0.85)))
        objs.append(add_sphere(f"{prefix}_f3", 0.82 * scale, (x - 0.58 * scale, y + 0.35 * scale, z + 2.45 * scale), mats["foliage"], (1.0, 1.0, 0.85)))


def add_medieval_house(objs, prefix, x, y, z, w, d, h, rot_z, mats):
    objs.append(add_box(f"{prefix}_plinth", (w + 0.25, d + 0.25, 0.9), (x, y, z + 0.45), mats["limestone"], rot=(0, 0, rot_z), bevel=0.04))
    objs.append(add_box(f"{prefix}_ground_fl", (w, d, h * 0.55), (x, y, z + 0.9 + h * 0.275), mats["plaster"], rot=(0, 0, rot_z)))
    # Overhanging upper timbered story + warm glowing windows
    objs.append(add_box(f"{prefix}_upper_fl", (w + 0.45, d + 0.45, h * 0.48), (x, y, z + 0.9 + h * 0.78), mats["plaster"], rot=(0, 0, rot_z), bevel=0.03))
    objs.append(add_box(f"{prefix}_win_1", (0.7, 0.14, 0.9), (x - w * 0.25, y - d * 0.52, z + 0.9 + h * 0.75), mats["window_glow"], rot=(0, 0, rot_z)))
    objs.append(add_box(f"{prefix}_win_2", (0.7, 0.14, 0.9), (x + w * 0.25, y - d * 0.52, z + 0.9 + h * 0.75), mats["window_glow"], rot=(0, 0, rot_z)))
    objs.append(add_cone(f"{prefix}_roof", max(w, d) * 0.84, 0.08, 2.7, (x, y, z + 0.9 + h + 1.35), mats["slate"], rot=(0, 0, rot_z + math.pi / 4), segs=4))
    objs.append(add_box(f"{prefix}_chimney", (0.55, 0.55, 1.8), (x + w * 0.28, y + d * 0.15, z + 0.9 + h + 1.4), mats["limestone"], rot=(0, 0, rot_z)))


def add_banner(objs, prefix, x, y, z, rot_z, mats, scale=1.0):
    w, h = 1.05 * scale, 2.2 * scale
    objs.append(add_cyl(f"{prefix}_rod", 0.03 * scale, w * 1.18, (x, y, z + h * 0.52), mats["gold"], rot=(0, math.pi / 2, rot_z), segs=12))
    b = add_box(f"{prefix}_cloth", (w, 0.03, h), (x, y, z), mats["banner"], rot=(0, 0, rot_z))
    fix_banner_uv(b, w, h)
    objs.append(b)


# ============================================================
# UPGRADED SCULPTED PROPS (Section 7)
# ============================================================
def build_remaining_props():
    # 1. Sovereign Sun Crown (sculpted lathe ring + 12 alternating lance/flame rays + ruby bezel)
    clear_scene()
    m = fresh_mats()
    crown = [
        make_lathe("crown_circlet", [(0.132, 0.0), (0.142, 0.015), (0.138, 0.068), (0.148, 0.078), (0.136, 0.084)], (0, 0, 0), m["gold"], segs=32),
        make_lathe("crown_velvet", [(0.128, 0.01), (0.128, 0.085), (0.06, 0.125), (0.0, 0.135)], (0, 0, 0), m["crimson"], segs=24),
    ]
    for i in range(12):
        a = i * math.pi / 6
        h = 0.125 if i % 2 == 0 else 0.075
        rx, ry = math.cos(a) * 0.138, math.sin(a) * 0.138
        crown.append(add_cone(f"crown_ray_{i}", 0.021, 0.003, h, (rx, ry, 0.078 + h / 2), m["gold"], segs=6))
        if i % 2 == 0:
            crown.append(add_sphere(f"crown_gem_{i}", 0.013, (math.cos(a) * 0.144, math.sin(a) * 0.144, 0.044), m["crimson"], (1, 1, 1.2), segs=10))
    export_glb(crown, "prop_royal_crown.glb")

    # 2. Ornate Sunburst Royal Throne
    clear_scene()
    m = fresh_mats()
    throne = [
        add_box("th_plinth", (1.32, 1.12, 0.16), (0, 0, 0.08), m["oak"], bevel=0.02),
        add_box("th_frame", (0.96, 0.84, 0.36), (0, -0.04, 0.34), m["oak"], bevel=0.02),
        add_box("th_cushion", (0.86, 0.76, 0.16), (0, -0.05, 0.56), m["crimson"], bevel=0.04),
        add_box("th_back_frame", (1.06, 0.16, 1.56), (0, 0.36, 1.32), m["gold"], bevel=0.025),
        add_box("th_back_velvet", (0.88, 0.16, 1.42), (0, 0.33, 1.30), m["crimson"], bevel=0.03),
        make_sun_disc_medallion("th_sun_medallion", 0.48, 0.06, (0, 0.32, 2.08), m["mosaic"], rot=(math.pi / 2, 0, 0)),
    ]
    for sx in (-0.48, 0.48):
        throne.append(add_box(f"th_arm_{sx}", (0.14, 0.82, 0.11), (sx, -0.02, 0.80), m["gold"], bevel=0.025))
        throne.append(make_lathe(f"th_post_{sx}", [(0.055, 0.48), (0.042, 0.62), (0.058, 0.78)], (sx, -0.36, 0), m["oak"], segs=14))
        throne.append(make_lathe(f"th_fin_{sx}", [(0.06, 2.06), (0.07, 2.14), (0.01, 2.28)], (sx, 0.36, 0), m["gold"], segs=14))
    export_glb(throne, "prop_throne.glb")

    # 3. Medieval Wooden Cart (with spoked wheels!)
    clear_scene()
    m = fresh_mats()
    cart = [
        add_box("cart_bed", (1.35, 2.1, 0.12), (0, 0, 0.56), m["oak"], bevel=0.015),
        add_box("cart_side_l", (0.08, 2.1, 0.52), (-0.64, 0, 0.86), m["oak"], bevel=0.012),
        add_box("cart_side_r", (0.08, 2.1, 0.52), (0.64, 0, 0.86), m["oak"], bevel=0.012),
        add_box("cart_front", (1.35, 0.08, 0.52), (0, 1.02, 0.86), m["oak"], bevel=0.012),
        add_box("cart_shaft_l", (0.07, 1.2, 0.07), (-0.42, -1.55, 0.52), m["oak"], rot=(0.12, 0, 0), bevel=0.01),
        add_box("cart_shaft_r", (0.07, 1.2, 0.07), (0.42, -1.55, 0.52), m["oak"], rot=(0.12, 0, 0), bevel=0.01),
        add_cyl("cart_axle", 0.045, 1.68, (0, 0.1, 0.44), m["iron"], rot=(0, math.pi / 2, 0), segs=12),
    ]
    for sx in (-0.78, 0.78):
        cart.extend(make_spoked_wheel(f"cw_{sx}", 0.44, (sx, 0.1, 0.44), m))
    export_glb(cart, "prop_wooden_cart.glb")

    # 4. Ornate Royal Carriage (domed roof, beveled cabin, Sun Kingdom crest doors, spoked wheels!)
    clear_scene()
    m = fresh_mats()
    carr = [
        add_box("carr_chassis", (1.42, 2.7, 0.14), (0, 0, 0.62), m["oak"], bevel=0.02),
        add_box("carr_cabin", (1.48, 1.88, 1.32), (0, 0.1, 1.38), m["crimson"], bevel=0.06),
        add_box("carr_trim_bot", (1.54, 1.94, 0.10), (0, 0.1, 0.78), m["gold"], bevel=0.02),
        add_box("carr_roof", (1.58, 2.02, 0.18), (0, 0.1, 2.08), m["gold"], bevel=0.04),
        add_sphere("carr_dome", 0.55, (0, 0.1, 2.18), m["crimson"], (1.2, 1.4, 0.35)),
        add_box("carr_win_l", (0.06, 0.72, 0.54), (-0.74, 0.1, 1.58), m["window_glow"], bevel=0.01),
        add_box("carr_win_r", (0.06, 0.72, 0.54), (0.74, 0.1, 1.58), m["window_glow"], bevel=0.01),
        make_sun_disc_medallion("carr_emblem_l", 0.25, 0.04, (-0.76, 0.1, 1.05), m["mosaic"], rot=(0, math.pi / 2, 0)),
        make_sun_disc_medallion("carr_emblem_r", 0.25, 0.04, (0.76, 0.1, 1.05), m["mosaic"], rot=(0, math.pi / 2, 0)),
        add_box("carr_driver_seat", (1.22, 0.48, 0.34), (0, -1.08, 1.04), m["oak"], bevel=0.03),
    ]
    for wy, r in [(-0.88, 0.45), (0.88, 0.58)]:
        for sx in (-0.84, 0.84):
            carr.extend(make_spoked_wheel(f"rcw_{wy}_{sx}", r, (sx, wy, r), m))
    export_glb(carr, "prop_royal_carriage.glb")

    # 5. Sculpted Medieval Warhorse Steed (contoured barrel, arched neck, sculpted muzzle, ears, flowing mane & tail, jointed legs!)
    clear_scene()
    m = fresh_mats()
    horse = [
        # Contoured chest & hindquarters
        add_sphere("h_chest", 0.36, (0, -0.32, 1.22), m["horse_coat"], (0.88, 1.08, 0.96)),
        add_sphere("h_mid", 0.33, (0, 0.04, 1.18), m["horse_coat"], (0.84, 1.15, 0.90)),
        add_sphere("h_rump", 0.37, (0, 0.42, 1.23), m["horse_coat"], (0.90, 1.08, 0.96)),
        # Sculpted arched neck & head/muzzle/ears
        add_sphere("h_neck_base", 0.23, (0, -0.58, 1.42), m["horse_coat"], (0.72, 1.15, 1.35)),
        add_sphere("h_neck_top", 0.17, (0, -0.78, 1.66), m["horse_coat"], (0.68, 1.05, 1.15)),
        add_sphere("h_cranium", 0.16, (0, -0.90, 1.78), m["horse_coat"], (0.72, 1.10, 0.85)),
        add_cone("h_muzzle", 0.13, 0.075, 0.36, (0, -1.10, 1.64), m["horse_coat"], rot=(1.92, 0, 0), segs=12),
        add_cone("h_ear_l", 0.04, 0.008, 0.14, (-0.08, -0.84, 1.94), m["horse_coat"], rot=(0.2, -0.15, 0), segs=8),
        add_cone("h_ear_r", 0.04, 0.008, 0.14, (0.08, -0.84, 1.94), m["horse_coat"], rot=(0.2, 0.15, 0), segs=8),
        # Flowing mane & swept tail
        add_sphere("h_mane_1", 0.10, (0, -0.66, 1.62), m["horse_mane"], (0.45, 1.8, 1.4)),
        add_sphere("h_mane_2", 0.09, (0, -0.48, 1.46), m["horse_mane"], (0.45, 1.6, 1.2)),
        add_cone("h_tail_top", 0.09, 0.03, 0.72, (0, 0.84, 1.02), m["horse_mane"], rot=(-0.38, 0, 0), segs=10),
        # Royal crimson & gold saddle/caparison
        add_sphere("h_caparison", 0.39, (0, 0.06, 1.24), m["crimson"], (0.92, 1.48, 0.82)),
        add_box("h_saddle", (0.50, 0.48, 0.11), (0, 0.02, 1.49), m["gold"], bevel=0.03),
    ]
    # Jointed upper/lower legs + hooves
    for sx in (-0.19, 0.19):
        for sy, ang_u, ang_l in [(-0.42, 0.08, -0.06), (0.44, -0.10, 0.12)]:
            horse.append(make_lathe(f"hl_u_{sx}_{sy}", [(0.085, 0.50), (0.065, 0.96)], (sx, sy, 0), m["horse_coat"], segs=12))
            horse[-1].rotation_euler = (ang_u, 0, 0)
            horse.append(make_lathe(f"hl_l_{sx}_{sy}", [(0.048, 0.10), (0.062, 0.52)], (sx, sy, 0), m["horse_coat"], segs=12))
            horse[-1].rotation_euler = (ang_l, 0, 0)
            horse.append(make_lathe(f"hhoof_{sx}_{sy}", [(0.068, 0.0), (0.055, 0.10)], (sx, sy, 0), m["horse_mane"], segs=12))
    export_glb(horse, "prop_horse.glb")

    # 6. Ornate Stone Fountain (molded lathe basin + glowing water + golden sun spire)
    clear_scene()
    m = fresh_mats()
    fountain = [
        make_lathe("f_basin", [(1.92, 0.0), (1.96, 0.44), (1.84, 0.48), (1.72, 0.44), (1.68, 0.12), (0.0, 0.12)], (0, 0, 0), m["limestone"], segs=32),
        add_cyl("f_water", 1.70, 0.24, (0, 0, 0.24), m["water"], segs=32),
        make_lathe("f_ped", [(0.48, 0.12), (0.34, 0.35), (0.30, 1.05), (0.98, 1.24), (1.02, 1.42), (0.88, 1.42), (0.28, 1.26), (0.22, 1.72)], (0, 0, 0), m["limestone"], segs=28),
        make_lathe("f_spire", [(0.22, 1.70), (0.14, 1.92), (0.04, 2.15)], (0, 0, 0), m["gold"], segs=20),
    ]
    export_glb(fountain, "prop_stone_fountain.glb")

    # 7. Sculpted Royal Sovereign Statue (beveled plinth + robed figure + cape + golden sun crown)
    clear_scene()
    m = fresh_mats()
    statue = [
        add_box("st_plinth", (1.05, 1.05, 0.85), (0, 0, 0.425), m["limestone"], bevel=0.04),
        add_box("st_trim", (1.12, 1.12, 0.14), (0, 0, 0.90), m["gold"], bevel=0.02),
        make_lathe("st_robes", [(0.40, 0.96), (0.34, 1.50), (0.26, 1.92), (0.32, 2.38), (0.14, 2.52)], (0, 0, 0), m["limestone"], segs=20),
        add_sphere("st_shoulders", 0.32, (0, 0, 2.32), m["limestone"], (1.15, 0.65, 0.55)),
        add_sphere("st_head", 0.16, (0, 0, 2.70), m["limestone"], (0.90, 0.96, 1.12)),
        make_lathe("st_crown", [(0.14, 2.82), (0.16, 2.94), (0.12, 2.94)], (0, 0, 0), m["gold"], segs=16),
    ]
    export_glb(statue, "prop_royal_statue.glb")


# ============================================================
# UPGRADED MODULAR 3D ENVIRONMENTS (Section 4)
# ============================================================
def build_remaining_environments():
    # 1. SUN KINGDOM CITY (sun_kingdom_city.glb) — Open Castle Gate Arch + Correct 12-Ray Keystone + Layered Town
    clear_scene()
    m = fresh_mats()
    city = []
    city.append(add_box("city_cobble_street", (12.0, 56.0, 0.2), (0, 4.0, -0.1), m["cobble"], uv_scale=0.25))
    city.append(add_box("city_ground_l", (24.0, 62.0, 0.18), (-18.0, 4.0, -0.12), m["grass"], uv_scale=0.18))
    city.append(add_box("city_ground_r", (24.0, 62.0, 0.18), (18.0, 4.0, -0.12), m["grass"], uv_scale=0.18))

    # Canal & Arched Stone Bridge at y = -10
    city.append(add_box("canal_water", (54.0, 5.5, 0.1), (0, -10.0, -0.22), m["water"]))
    city.append(add_box("stone_bridge_deck", (8.0, 6.6, 0.40), (0, -10.0, 0.08), m["limestone"], bevel=0.04))
    for sx in (-3.8, 3.8):
        city.append(add_box(f"bridge_rail_{sx}", (0.36, 6.6, 0.95), (sx, -10.0, 0.65), m["limestone"], bevel=0.03))

    # OPEN Fortified Castle Gate & City Walls at y = +4 (clear 5.2m archway opening looking through to courtyard & palace!)
    city.append(add_box("wall_left", (18.0, 1.8, 7.6), (-13.6, 4.0, 3.8), m["limestone"], uv_scale=0.2, bevel=0.04))
    city.append(add_box("wall_right", (18.0, 1.8, 7.6), (13.6, 4.0, 3.8), m["limestone"], uv_scale=0.2, bevel=0.04))
    city.append(add_box("gate_lintel", (7.6, 2.2, 2.8), (0, 4.0, 7.3), m["limestone"], uv_scale=0.2, bevel=0.04))
    city.append(make_sun_disc_medallion("gate_sun_keystone", 1.15, 0.22, (0, 2.86, 7.3), m["mosaic"], rot=(math.pi / 2, 0, 0)))

    for sx in (-4.0, 4.0):
        city.append(make_lathe(f"gate_tower_{sx}", [(1.85, 0), (1.72, 11.2), (1.95, 11.6)], (sx, 4.0, 0), m["limestone"], segs=18))
        city.append(add_cone(f"gate_spire_{sx}", 2.15, 0.08, 4.2, (sx, 4.0, 13.7), m["slate"], segs=18))
        add_banner(city, f"gate_banner_{sx}", sx, 2.12, 6.4, 0, m, scale=1.08)

    # Layered Medieval Town Houses & Market Stalls framed tighter to the avenue for 9:16 composition
    for idx, (hx, hy, rot) in enumerate([
        (-6.2, -2.5, 0.08), (6.2, -2.0, -0.08),
        (-6.8, -14.5, 0.04), (6.8, -14.0, -0.04),
        (-7.6, 13.5, 0.0), (7.6, 13.5, 0.0),
    ]):
        add_medieval_house(city, f"house_{idx}", hx, hy, 0, 4.4, 4.8, 4.6 + (idx % 2) * 1.1, rot, m)

    for sx in (-3.6, 3.6):
        city.append(add_box(f"stall_base_{sx}", (2.0, 1.2, 0.9), (sx, -4.5, 0.45), m["oak"], bevel=0.02))
        city.append(add_box(f"stall_awning_{sx}", (2.2, 1.5, 0.14), (sx, -4.5, 2.3), m["crimson"], rot=(0.25, 0, 0), bevel=0.02))

    # Open Royal Courtyard + Towering Golden-Domed Palace Citadel at y = +28 (layered cathedral wings & golden secondary domes!)
    city.append(make_sun_disc_medallion("city_plaza_mosaic", 3.4, 0.03, (0, 15.0, 0.01), m["mosaic"]))
    city.append(add_box("palace_citadel_base", (24.0, 10.0, 11.5), (0, 28.0, 5.75), m["limestone"], uv_scale=0.18, bevel=0.06))
    city.append(add_box("palace_wing_l", (9.0, 8.0, 8.6), (-14.5, 29.0, 4.3), m["limestone"], uv_scale=0.18, bevel=0.05))
    city.append(add_box("palace_wing_r", (9.0, 8.0, 8.6), (14.5, 29.0, 4.3), m["limestone"], uv_scale=0.18, bevel=0.05))
    city.append(add_sphere("palace_wing_dome_l", 2.2, (-14.5, 29.0, 9.0), m["gold"], (1.0, 1.0, 1.1)))
    city.append(add_sphere("palace_wing_dome_r", 2.2, (14.5, 29.0, 9.0), m["gold"], (1.0, 1.0, 1.1)))
    city.append(add_box("palace_gate_l", (1.1, 1.4, 6.2), (-2.1, 22.8, 3.1), m["gold"], bevel=0.04))
    city.append(add_box("palace_gate_r", (1.1, 1.4, 6.2), (2.1, 22.8, 3.1), m["gold"], bevel=0.04))
    city.append(add_box("palace_gate_lintel", (5.4, 1.4, 1.4), (0, 22.8, 6.5), m["gold"], bevel=0.04))
    city.append(add_box("palace_crimson_doors", (3.2, 0.35, 5.6), (0, 23.0, 2.8), m["crimson"], bevel=0.02))
    city.append(make_sun_disc_medallion("palace_arch_crest", 0.72, 0.12, (0, 22.05, 6.5), m["mosaic"], rot=(math.pi / 2, 0, 0)))
    city.append(add_sphere("palace_central_dome", 4.2, (0, 28.0, 12.2), m["gold"], (1.0, 1.0, 1.15)))
    city.append(add_cone("palace_central_spire", 1.2, 0.04, 6.5, (0, 28.0, 19.5), m["gold"], segs=16))
    for sx in (-8.5, 8.5):
        city.append(make_lathe(f"palace_keep_{sx}", [(2.3, 0), (2.1, 15.0), (2.35, 15.5)], (sx, 26.0, 0), m["limestone"], segs=16))
        city.append(add_cone(f"palace_keep_roof_{sx}", 2.6, 0.05, 5.2, (sx, 26.0, 18.1), m["slate"], segs=16))

    # Crenellated Battlements along walls + Street Lamp Standards + Market Barrels
    for cx_cren in range(-22, 23, 3):
        if abs(cx_cren) < 5:
            continue
        city.append(add_box(f"cren_{cx_cren}", (1.4, 0.9, 1.1), (cx_cren, 3.8, 8.15), m["limestone"], bevel=0.02))
    for lx in (-4.4, 4.4):
        for ly in (-12.5, -1.5, 11.5):
            city.append(add_cyl(f"lamp_post_{lx}_{ly}", 0.08, 3.2, (lx, ly, 1.6), m["iron"], segs=10))
            city.append(add_box(f"lamp_head_{lx}_{ly}", (0.28, 0.28, 0.36), (lx, ly, 3.32), m["window_glow"], bevel=0.02))
    for bx, by in [(-3.2, -5.8), (-3.8, -6.2), (3.4, -5.6), (3.9, -6.1)]:
        city.append(add_cyl(f"barrel_{bx}_{by}", 0.28, 0.72, (bx, by, 0.36), m["oak"], segs=12))

    # Sculpted Sun Kingdom Obelisks & Festival Banner Standards flanking courtyard (real 2D KaelCharacterRig3D actors populate scenes!)
    for idx, (px, py) in enumerate([(-4.2, 11.5), (4.2, 11.5)]):
        city.append(add_box(f"plaza_ped_{idx}", (0.72, 0.72, 1.35), (px, py, 0.675), m["limestone"], bevel=0.04))
        city.append(add_cyl(f"plaza_urn_{idx}", 0.24, 0.52, (px, py, 1.58), m["gold"], segs=14))

    # Wheeling Distant Birds above the Kingdom spires (animated via KaelSceneCanvas)
    for bidx, (bx, by, bz) in enumerate([(-4.5, 16.0, 17.5), (3.2, 20.0, 19.2), (-1.4, 24.0, 21.0), (5.8, 14.0, 16.5)]):
        city.append(add_box(f"sky_bird_{bidx}_l", (0.75, 0.14, 0.04), (bx - 0.35, by, bz), m["iron"], rot=(0, 0.25, 0.2)))
        city.append(add_box(f"sky_bird_{bidx}_r", (0.75, 0.14, 0.04), (bx + 0.35, by, bz), m["iron"], rot=(0, -0.25, -0.2)))

    # Distant Mountain Silhouettes & Stylized Trees
    for mx, mz, r in [(-26, 44, 14), (-8, 48, 17), (16, 46, 15), (34, 42, 12)]:
        city.append(add_cone(f"mtn_{mx}", r, 1.8, r * 1.4, (mx, mz, r * 0.65), m["mountain"], segs=7))
    for tx, ty in [(-14, -12), (14, -12), (-15, -22), (15, -22), (-14, 10), (14, 10)]:
        add_stylized_tree(city, f"city_tree_{tx}_{ty}", tx, ty, 0, 1.25, m)

    export_glb(city, "sun_kingdom_city.glb", is_env=True)

    # 2. ROYAL THRONE ROOM (throne_room.glb)
    clear_scene()
    m = fresh_mats()
    tr = [
        add_box("tr_floor", (14.0, 20.0, 0.2), (0, 0, -0.1), m["marble"], uv_scale=0.3),
        make_sun_disc_medallion("tr_floor_mosaic", 2.8, 0.025, (0, -0.5, 0.008), m["mosaic"]),
        add_box("tr_runner", (2.8, 15.0, 0.022), (0, -1.2, 0.015), m["crimson"], bevel=0.005),
        add_box("tr_dais_1", (6.8, 4.6, 0.28), (0, 6.5, 0.14), m["limestone"], bevel=0.03),
        add_box("tr_dais_2", (5.0, 3.3, 0.28), (0, 7.0, 0.42), m["limestone"], bevel=0.03),
        add_box("tr_seat", (1.0, 0.85, 0.48), (0, 7.2, 0.80), m["crimson"], bevel=0.04),
        add_box("tr_back", (1.1, 0.18, 1.65), (0, 7.6, 1.45), m["gold"], bevel=0.03),
        make_sun_disc_medallion("tr_sun_disc", 0.58, 0.06, (0, 7.52, 2.35), m["mosaic"], rot=(math.pi / 2, 0, 0)),
        add_box("tr_wall_n", (14.0, 0.6, 8.4), (0, 9.8, 4.2), m["limestone"], uv_scale=0.22),
        add_box("tr_wall_w", (0.6, 20.0, 8.4), (-7.0, 0, 4.2), m["limestone"], uv_scale=0.22),
        add_box("tr_wall_e", (0.6, 20.0, 8.4), (7.0, 0, 4.2), m["limestone"], uv_scale=0.22),
        add_box("tr_ceiling", (14.5, 20.5, 0.3), (0, 0, 8.4), m["oak"]),
    ]
    for py in (-6, -2, 2, 6):
        for px in (-4.4, 4.4):
            tr.append(make_lathe(f"tr_pil_{px}_{py}", [(0.48, 0), (0.38, 0.5), (0.36, 7.4), (0.48, 7.8)], (px, py, 0), m["limestone"], segs=18))
            tr.append(add_box(f"tr_cap_{px}_{py}", (1.15, 1.15, 0.35), (px, py, 7.95), m["gold"], bevel=0.03))
        tr.append(add_box(f"tr_arch_{py}", (9.4, 0.35, 0.48), (0, py, 8.05), m["oak"], bevel=0.02))
        for sx in (-6.6, 6.6):
            tr.append(add_box(f"tr_win_{sx}_{py}", (0.14, 1.8, 4.6), (sx, py, 4.3), m["window_glow"]))
    add_banner(tr, "tr_ban_l", -3.2, 9.4, 4.6, 0, m, scale=1.3)
    add_banner(tr, "tr_ban_r", 3.2, 9.4, 4.6, 0, m, scale=1.3)
    export_glb(tr, "throne_room.glb", is_env=True)

    # 3. CELEBRATION COURTYARD (celebration_courtyard.glb) — Fountain placed as centerpiece behind characters (y = +4.0), unobstructed foreground!
    clear_scene()
    m = fresh_mats()
    cy = [
        add_box("cc_floor", (24.0, 24.0, 0.2), (0, 0, -0.1), m["cobble"], uv_scale=0.25),
        make_sun_disc_medallion("cc_mosaic", 3.4, 0.025, (0, -0.5, 0.008), m["mosaic"]),
        # Fountain at y = +4.2 (visible behind characters, zero camera obstruction!)
        make_lathe("cc_f_basin", [(1.85, 0), (1.88, 0.42), (1.72, 0.46), (1.62, 0.14), (0, 0.14)], (0, 4.2, 0), m["limestone"], segs=28),
        add_cyl("cc_f_water", 1.64, 0.22, (0, 4.2, 0.24), m["water"], segs=28),
        make_lathe("cc_f_tier", [(0.42, 0.14), (0.30, 1.1), (0.95, 1.32), (0.98, 1.48), (0.24, 1.48), (0.16, 1.95)], (0, 4.2, 0), m["limestone"], segs=24),
        add_box("cc_wall_n", (24.0, 0.8, 6.8), (0, 11.4, 3.4), m["limestone"], uv_scale=0.22),
        add_box("cc_wall_w", (0.8, 24.0, 6.8), (-11.4, 0, 3.4), m["limestone"], uv_scale=0.22),
        add_box("cc_wall_e", (0.8, 24.0, 6.8), (11.4, 0, 3.4), m["limestone"], uv_scale=0.22),
    ]
    for bx in (-6.5, -2.2, 2.2, 6.5):
        add_banner(cy, f"cc_ban_{bx}", bx, 10.9, 4.0, 0, m, scale=1.15)
    for tx, ty in [(-7.5, -5.5), (7.5, -5.5), (-7.5, 6.5), (7.5, 6.5)]:
        add_stylized_tree(cy, f"cc_tree_{tx}_{ty}", tx, ty, 0, 1.05, m)
    export_glb(cy, "celebration_courtyard.glb", is_env=True)

    # 4. ROYAL BEDROOM (royal_bedroom.glb)
    clear_scene()
    m = fresh_mats()
    rb = [
        add_box("rb_floor", (10.5, 10.5, 0.2), (0, 0, -0.1), m["marble"], uv_scale=0.35),
        add_box("rb_carpet", (3.2, 4.0, 0.02), (0, 0.2, 0.01), m["crimson"], bevel=0.005),
        add_box("rb_wall_n", (10.5, 0.55, 5.2), (0, 4.8, 2.6), m["limestone"]),
        add_box("rb_wall_w", (0.55, 10.5, 5.2), (-4.8, 0, 2.6), m["limestone"]),
        add_box("rb_wall_e", (0.55, 10.5, 5.2), (4.8, 0, 2.6), m["limestone"]),
        add_box("rb_ceiling", (10.6, 10.6, 0.25), (0, 0, 5.2), m["oak"]),
        add_box("rb_bed_base", (2.1, 2.4, 0.45), (0, 2.8, 0.35), m["oak"], bevel=0.025),
        add_box("rb_mattress", (1.95, 2.25, 0.22), (0, 2.8, 0.68), m["ivory"], bevel=0.04),
        add_box("rb_duvet", (2.0, 1.55, 0.24), (0, 2.45, 0.72), m["crimson"], bevel=0.04),
        add_box("rb_canopy", (2.24, 2.54, 0.16), (0, 2.8, 2.85), m["crimson"], bevel=0.03),
        add_box("rb_table", (0.85, 0.65, 0.72), (1.7, 2.7, 0.36), m["oak"], bevel=0.015),
        make_lathe("rb_vial", [(0.032, 0.72), (0.055, 0.78), (0.020, 0.87), (0.024, 0.90)], (1.58, 2.6, 0), m["glass_poison"], segs=16),
        add_cyl("rb_candle", 0.028, 0.20, (1.82, 2.7, 0.82), m["candle_wax"], segs=12),
        make_lathe("rb_flame", [(0.004, 0.92), (0.018, 0.94), (0.002, 0.98)], (1.82, 2.7, 0), m["flame"], segs=10),
    ]
    for px in (-1.0, 1.0):
        for py in (1.65, 3.95):
            rb.append(make_lathe(f"rb_post_{px}_{py}", [(0.065, 0), (0.05, 1.4), (0.062, 2.8)], (px, py, 0), m["oak"], segs=14))
    export_glb(rb, "royal_bedroom.glb", is_env=True)

    # 5. PALACE CORRIDOR (palace_corridor.glb) — Vaulted pillars, doors, royal wall paintings, sconces, glowing lancets!
    clear_scene()
    m = fresh_mats()
    pc = [
        add_box("pc_floor", (5.4, 22.0, 0.2), (0, 0, -0.1), m["marble"], uv_scale=0.35),
        add_box("pc_runner", (1.9, 21.0, 0.02), (0, 0, 0.012), m["crimson"], bevel=0.004),
        add_box("pc_wall_w", (0.55, 22.0, 5.4), (-2.7, 0, 2.7), m["limestone"], uv_scale=0.28),
        add_box("pc_wall_e", (0.55, 22.0, 5.4), (2.7, 0, 2.7), m["limestone"], uv_scale=0.28),
        add_box("pc_wall_end", (5.6, 0.55, 5.4), (0, 10.8, 2.7), m["limestone"], uv_scale=0.28),
        add_box("pc_end_door", (2.0, 0.16, 3.2), (0, 10.48, 1.6), m["oak"], bevel=0.03),
        add_box("pc_ceil", (5.8, 22.0, 0.25), (0, 0, 5.4), m["oak"]),
    ]
    for y in (-8, -4, 0, 4, 8):
        for sx in (-2.32, 2.32):
            pc.append(make_lathe(f"pc_pil_{sx}_{y}", [(0.26, 0), (0.20, 0.4), (0.19, 4.6), (0.26, 4.9)], (sx, y, 0), m["limestone"], segs=14))
        pc.append(add_box(f"pc_beam_{y}", (4.9, 0.34, 0.44), (0, y, 5.02), m["oak"], bevel=0.02))
        pc.append(add_box(f"pc_win_{y}", (0.14, 1.4, 2.9), (-2.42, y + 2.0, 2.85), m["window_glow"]))
        # Framed royal painting on East wall opposite each window
        pc.append(add_box(f"pc_pframe_{y}", (0.10, 1.35, 1.75), (2.40, y + 2.0, 2.55), m["gold"], bevel=0.02))
        pc.append(add_box(f"pc_paint_{y}", (0.12, 1.15, 1.55), (2.39, y + 2.0, 2.55), m["painting"]))
        # Wall torch sconce
        pc.append(add_box(f"pc_sc_{y}", (0.16, 0.08, 0.35), (2.34, y, 2.1), m["gold"], bevel=0.01))
        pc.append(make_lathe(f"pc_fl_{y}", [(0.005, 2.28), (0.045, 2.34), (0.004, 2.48)], (2.26, y, 0), m["flame"], segs=8))
    export_glb(pc, "palace_corridor.glb", is_env=True)

    # 6. PALACE BALCONY & STAIRCASE (palace_balcony_stair.glb) — Clear foreground hall at y <= +1.4, sweeping stairs BEHIND characters!
    clear_scene()
    m = fresh_mats()
    pb = [
        add_box("pb_floor", (14.0, 18.0, 0.2), (0, 0, -0.1), m["marble"], uv_scale=0.3),
        make_sun_disc_medallion("pb_floor_mosaic", 2.2, 0.02, (0, -0.5, 0.008), m["mosaic"]),
        add_box("pb_upper_landing", (14.0, 4.5, 0.35), (0, 8.0, 2.9), m["limestone"], bevel=0.03),
        add_box("pb_balustrade", (14.0, 0.28, 1.02), (0, 5.9, 3.55), m["gold"], bevel=0.02),
        add_box("pb_wall_w", (0.6, 18.0, 8.0), (-6.8, 0, 4.0), m["limestone"]),
        add_box("pb_wall_e", (0.6, 18.0, 8.0), (6.8, 0, 4.0), m["limestone"]),
        add_box("pb_wall_n", (14.0, 0.6, 8.0), (0, 9.8, 4.0), m["limestone"]),
    ]
    for s in range(10):
        pb.append(add_box(f"pb_step_{s}", (4.6, 0.56, 0.30), (0, 1.8 + s * 0.46, s * 0.29 + 0.15), m["limestone"], bevel=0.02))
    add_banner(pb, "pb_ban_l", -4.5, 5.8, 4.6, 0, m)
    add_banner(pb, "pb_ban_r", 4.5, 5.8, 4.6, 0, m)
    export_glb(pb, "palace_balcony_stair.glb", is_env=True)

    # 7. SECRET PASSAGE (secret_passage.glb)
    clear_scene()
    m = fresh_mats()
    sp = [
        add_box("sp_floor", (3.4, 18.0, 0.2), (0, 0, -0.1), m["cobble"], uv_scale=0.4),
        add_box("sp_wall_w", (0.55, 18.0, 3.5), (-1.7, 0, 1.75), m["limestone"], uv_scale=0.35),
        add_box("sp_wall_e", (0.55, 18.0, 3.5), (1.7, 0, 1.75), m["limestone"], uv_scale=0.35),
        add_box("sp_ceil", (3.8, 18.0, 0.4), (0, 0, 3.5), m["limestone"], uv_scale=0.35),
    ]
    for y in (-6, -2, 2, 6):
        sp.append(add_box(f"sp_post_l_{y}", (0.22, 0.22, 3.3), (-1.36, y, 1.65), m["oak"], bevel=0.02))
        sp.append(add_box(f"sp_post_r_{y}", (0.22, 0.22, 3.3), (1.36, y, 1.65), m["oak"], bevel=0.02))
        sp.append(add_box(f"sp_beam_{y}", (2.9, 0.24, 0.24), (0, y, 3.2), m["oak"], bevel=0.02))
        sp.append(make_lathe(f"sp_lantern_{y}", [(0.01, 2.1), (0.08, 2.2), (0.01, 2.34)], (-1.22, y, 0), m["flame"], segs=10))
    export_glb(sp, "secret_passage.glb", is_env=True)

    # 8. BATTLEFIELD & FOREST (battlefield_forest.glb) — Varied terrain elevation, rocks, dense trees, unobstructed foreground!
    clear_scene()
    m = fresh_mats()
    bf = [
        add_box("bf_ground", (42.0, 42.0, 0.3), (0, 0, -0.15), m["earth"], uv_scale=0.18),
        add_box("bf_grass_edge", (42.0, 16.0, 0.28), (0, -14.0, -0.12), m["grass"], uv_scale=0.18),
    ]
    # Undulating battlefield mounds & craggy rocks
    for mx, my, mr in [(-9, 6, 4.5), (10, 5, 5.2), (-14, 14, 7.0), (14, 15, 6.5)]:
        bf.append(add_sphere(f"bf_mound_{mx}_{my}", mr, (mx, my, -mr * 0.58), m["earth"], (1.4, 1.2, 0.45)))
    for rx, ry, rs in [(-3.5, 3.5, 0.7), (4.2, 2.8, 0.9), (-5.5, 8.2, 1.2), (6.0, 7.5, 1.0)]:
        bf.append(add_sphere(f"bf_rock_{rx}_{ry}", rs, (rx, ry, rs * 0.4), m["rock"], (1.3, 1.0, 0.75), segs=7))
    # Siege barricades placed mid-ground flanking center (leaving center ground clear for characters!)
    for bx, rot_z in [(-3.4, 0.35), (3.6, -0.32)]:
        bf.append(add_box(f"barricade_{bx}", (2.4, 0.28, 1.05), (bx, 2.2, 0.52), m["oak"], rot=(0.25, 0, rot_z), bevel=0.02))
    bf.append(add_box("wreck_cart", (1.3, 2.0, 0.35), (-3.8, 6.5, 0.35), m["oak"], rot=(0.15, 0.25, 0.6)))
    for tx, ty, sc, pine in [(-9, -4, 1.3, True), (-12, 4, 1.5, False), (9, -3, 1.4, True), (12, 5, 1.25, False), (-6.5, 14, 1.5, True), (6.8, 14, 1.4, True), (-11, 18, 1.6, True)]:
        add_stylized_tree(bf, f"bf_tree_{tx}_{ty}", tx, ty, 0, sc, m, is_pine=pine)
    export_glb(bf, "battlefield_forest.glb", is_env=True)

    # 9. ESCAPE ROAD & DISTANT KINGDOM SKYLINE (escape_road_skyline.glb)
    clear_scene()
    m = fresh_mats()
    er = [
        add_box("er_meadow", (46.0, 62.0, 0.3), (0, 8.0, -0.15), m["grass"], uv_scale=0.15),
        add_box("er_road", (3.8, 56.0, 0.08), (0, 6.0, 0.02), m["earth"], uv_scale=0.25),
    ]
    for hx, hy, r in [(-14, 8, 6), (15, 12, 7), (-18, 26, 9), (19, 24, 8)]:
        er.append(add_sphere(f"hill_{hx}_{hy}", r, (hx, hy, -r * 0.45), m["grass"], (1.4, 1.2, 0.55)))
    for tx, ty in [(-5.0, -2), (5.5, 3), (-5.8, 12), (5.6, 16), (-6.2, 24), (6.2, 25)]:
        add_stylized_tree(er, f"er_tree_{tx}_{ty}", tx, ty, 0, 1.15, m, is_pine=True)
    # Distant fortified Sun Kingdom skyline silhouette on far horizon (y = +40 -> -Z in Three.js)
    er.append(add_box("skyline_wall", (26.0, 2.2, 4.4), (0, 40.0, 2.2), m["mountain"]))
    er.append(add_box("skyline_citadel", (9.0, 4.0, 7.2), (0, 41.0, 3.6), m["mountain"]))
    er.append(add_cone("skyline_spire_mid", 2.2, 0.08, 5.2, (0, 41.0, 9.8), m["mountain"], segs=14))
    for sx in (-6.5, 6.5):
        er.append(add_cyl(f"skyline_twr_{sx}", 1.4, 9.0, (sx, 40.0, 4.5), m["mountain"], segs=12))
        er.append(add_cone(f"skyline_roof_{sx}", 1.7, 0.06, 3.2, (sx, 40.0, 10.6), m["mountain"], segs=12))
        er.append(add_box(f"skyline_glow_{sx}", (0.4, 0.15, 0.65), (sx * 0.45, 38.9, 4.6), m["flame"]))
    export_glb(er, "escape_road_skyline.glb", is_env=True)


if __name__ == "__main__":
    build_remaining_props()
    build_remaining_environments()
    print("Phase 0.5 full Blender GLB library export complete.")
