"""
Procedural Painterly + PBR Texture Generator for KAEL (Material-Maker style offline generator).
Generates seamless sRGB color maps, Sobel normal maps, and roughness maps in assets/textures/.
"""
import math
import os
import random
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
OUT_TEX = os.path.join(ROOT, "assets", "textures")
OUT_PUB = os.path.join(ROOT, "public", "assets", "textures")
os.makedirs(OUT_TEX, exist_ok=True)
os.makedirs(OUT_PUB, exist_ok=True)


def save_map(img: Image.Image, name: str):
    p1 = os.path.join(OUT_TEX, name)
    p2 = os.path.join(OUT_PUB, name)
    img.save(p1)
    img.save(p2)


def height_to_normal(height_arr: np.ndarray, strength: float = 2.5) -> Image.Image:
    """Convert 2D float [0..1] heightmap into a tangent-space RGB normal map."""
    dx = np.roll(height_arr, -1, axis=1) - np.roll(height_arr, 1, axis=1)
    dy = np.roll(height_arr, -1, axis=0) - np.roll(height_arr, 1, axis=0)
    nx = -dx * strength
    ny = -dy * strength
    nz = np.ones_like(height_arr)
    norm = np.sqrt(nx * nx + ny * ny + nz * nz) + 1e-8
    rgb = np.stack([(nx / norm * 0.5 + 0.5), (ny / norm * 0.5 + 0.5), (nz / norm * 0.5 + 0.5)], axis=-1)
    return Image.fromarray((np.clip(rgb, 0, 1) * 255).astype(np.uint8), "RGB")


def fbm_noise(size: int, seed: int, octaves: int = 4) -> np.ndarray:
    rng = np.random.default_rng(seed)
    acc = np.zeros((size, size), dtype=np.float32)
    amp = 1.0
    total = 0.0
    for o in range(octaves):
        grid = max(4, size // (2 ** (octaves - o + 1)))
        base = rng.random((grid, grid)).astype(np.float32)
        im = Image.fromarray((base * 255).astype(np.uint8), "L").resize((size, size), Image.BICUBIC)
        acc += (np.asarray(im, dtype=np.float32) / 255.0) * amp
        total += amp
        amp *= 0.5
    return acc / total


def make_limestone():
    N = 512
    im = Image.new("RGB", (N, N), "#6F6458")
    d = ImageDraw.Draw(im)
    h = np.zeros((N, N), dtype=np.float32)
    rng = random.Random(101)
    cols = ["#E6DAC1", "#DDD0B5", "#EFE3CA", "#D2C4A8"]
    rows = 8
    rh = N // rows
    for r in range(rows):
        x = -(r % 2) * 56
        while x < N:
            w = rng.randint(96, 156)
            c = rng.choice(cols)
            x0, y0, x1, y1 = x + 3, r * rh + 3, x + w - 3, (r + 1) * rh - 3
            d.rectangle([x0, y0, x1, y1], fill=c)
            d.line([x0, y0, x1, y0], fill="#F7EEDB", width=2)
            d.line([x0, y1, x1, y1], fill="#A89A82", width=2)
            h[max(0, y0):min(N, y1), max(0, x0):min(N, x1)] = 0.78 + rng.uniform(-0.08, 0.08)
            x += w
    noise = fbm_noise(N, 102, 4)
    arr = np.asarray(im, dtype=np.float32)
    arr = np.clip(arr * (0.90 + 0.18 * noise[..., None]), 0, 255).astype(np.uint8)
    save_map(Image.fromarray(arr), "limestone_royal.png")
    save_map(height_to_normal(np.clip(h + noise * 0.14, 0, 1), 3.0), "limestone_royal_normal.png")
    rough = ((1.0 - h * 0.35 + noise * 0.15) * 255).clip(80, 230).astype(np.uint8)
    save_map(Image.fromarray(rough, "L"), "limestone_royal_rough.png")


def make_sun_marble_floor():
    N = 512
    im = Image.new("RGB", (N, N), "#30234D")
    d = ImageDraw.Draw(im)
    h = np.full((N, N), 0.25, dtype=np.float32)
    tile = 128
    rng = random.Random(202)
    for ty in range(4):
        for tx in range(4):
            x0, y0 = tx * tile, ty * tile
            is_dark = (tx + ty) % 2 == 0
            fill = rng.choice(["#EAE0CA", "#E3D6BC"]) if not is_dark else rng.choice(["#481B29", "#3B1927"])
            d.rectangle([x0 + 3, y0 + 3, x0 + tile - 3, y0 + tile - 3], fill=fill)
            d.rectangle([x0 + 8, y0 + 8, x0 + tile - 8, y0 + tile - 8], outline="#D8AE50", width=2)
            h[y0 + 3:y0 + tile - 3, x0 + 3:x0 + tile - 3] = 0.85
    noise = fbm_noise(N, 203, 4)
    arr = np.asarray(im, dtype=np.float32)
    arr = np.clip(arr * (0.93 + 0.12 * noise[..., None]), 0, 255).astype(np.uint8)
    save_map(Image.fromarray(arr), "marble_sun_floor.png")
    save_map(height_to_normal(h + noise * 0.05, 2.2), "marble_sun_floor_normal.png")


def make_sun_mosaic():
    N = 1024
    im = Image.new("RGB", (N, N), "#F1E5CB")
    d = ImageDraw.Draw(im)
    cx, cy = N // 2, N // 2
    d.ellipse([24, 24, N - 24, N - 24], fill="#172139", outline="#D8AE50", width=16)
    d.ellipse([64, 64, N - 64, N - 64], fill="#481B29", outline="#D8AE50", width=10)
    # 12 radiating golden rays
    for i in range(12):
        ang = math.radians(i * 30 - 90)
        r_outer = 420 if i % 2 == 0 else 335
        r_inner = 165
        spread = 0.11 if i % 2 == 0 else 0.075
        pts = [
            (cx + math.cos(ang) * r_outer, cy + math.sin(ang) * r_outer),
            (cx + math.cos(ang + spread) * r_inner, cy + math.sin(ang + spread) * r_inner),
            (cx + math.cos(ang - spread) * r_inner, cy + math.sin(ang - spread) * r_inner),
        ]
        d.polygon(pts, fill="#D8AE50" if i % 2 == 0 else "#C4953A", outline="#20212A")
    d.ellipse([cx - 175, cy - 175, cx + 175, cy + 175], fill="#922D39", outline="#D8AE50", width=12)
    d.ellipse([cx - 132, cy - 132, cx + 132, cy + 132], fill="#D8AE50", outline="#20212A", width=6)
    d.polygon([
        (cx, cy - 92), (cx + 24, cy - 24), (cx + 92, cy), (cx + 24, cy + 24),
        (cx, cy + 92), (cx - 24, cy + 24), (cx - 92, cy), (cx - 24, cy - 24),
    ], fill="#FFF4D4", outline="#481B29")
    d.ellipse([cx - 24, cy - 24, cx + 24, cy + 24], fill="#922D39", outline="#20212A", width=4)
    noise = fbm_noise(N, 301, 4)
    arr = np.asarray(im, dtype=np.float32)
    arr = np.clip(arr * (0.93 + 0.11 * noise[..., None]), 0, 255).astype(np.uint8)
    save_map(Image.fromarray(arr), "sun_mosaic_medallion.png")


def make_dark_oak():
    N = 512
    im = Image.new("RGB", (N, N), "#301E17")
    d = ImageDraw.Draw(im)
    h = np.full((N, N), 0.3, dtype=np.float32)
    rng = random.Random(404)
    planks = 8
    pw = N // planks
    cols = ["#6E4932", "#7A533A", "#5F3E2A", "#68442F"]
    for i in range(planks):
        y0, y1 = i * pw + 2, (i + 1) * pw - 2
        d.rectangle([0, y0, N, y1], fill=rng.choice(cols))
        for _ in range(10):
            yy = rng.randint(y0 + 4, y1 - 4)
            d.line([0, yy, N, yy + rng.randint(-3, 3)], fill="#4A2E1E", width=2)
        h[y0:y1, :] = 0.8 + rng.uniform(-0.06, 0.06)
        cut = rng.randint(60, N - 60)
        d.line([cut, y0, cut, y1], fill="#241610", width=3)
        h[y0:y1, max(0, cut - 1):min(N, cut + 2)] = 0.2
    noise = fbm_noise(N, 405, 4)
    arr = np.clip(np.asarray(im, dtype=np.float32) * (0.9 + 0.18 * noise[..., None]), 0, 255).astype(np.uint8)
    save_map(Image.fromarray(arr), "dark_oak_wood.png")
    save_map(height_to_normal(h + noise * 0.1, 2.8), "dark_oak_wood_normal.png")


def make_crimson_velvet():
    N = 512
    noise = fbm_noise(N, 505, 5)
    base = np.zeros((N, N, 3), dtype=np.float32)
    base[..., 0] = 146 * (0.78 + 0.35 * noise)
    base[..., 1] = 45 * (0.75 + 0.30 * noise)
    base[..., 2] = 57 * (0.78 + 0.32 * noise)
    im = Image.fromarray(np.clip(base, 0, 255).astype(np.uint8), "RGB")
    d = ImageDraw.Draw(im)
    # Subtle damask diamond border weave
    for y in range(0, N, 64):
        for x in range(0, N, 64):
            d.polygon([(x + 32, y + 10), (x + 54, y + 32), (x + 32, y + 54), (x + 10, y + 32)], outline="#6E202B")
    save_map(im, "crimson_velvet.png")


def make_sun_banner():
    W, H = 512, 1024
    im = Image.new("RGB", (W, H), "#922D39")
    d = ImageDraw.Draw(im)
    # Gold border
    d.rectangle([18, 18, W - 18, H - 18], outline="#D8AE50", width=14)
    d.rectangle([38, 38, W - 38, H - 38], outline="#481B29", width=6)
    cx, cy = W // 2, 390
    for i in range(12):
        ang = math.radians(i * 30 - 90)
        r_out = 178 if i % 2 == 0 else 135
        r_in = 68
        sp = 0.13 if i % 2 == 0 else 0.09
        pts = [
            (cx + math.cos(ang) * r_out, cy + math.sin(ang) * r_out),
            (cx + math.cos(ang + sp) * r_in, cy + math.sin(ang + sp) * r_in),
            (cx + math.cos(ang - sp) * r_in, cy + math.sin(ang - sp) * r_in),
        ]
        d.polygon(pts, fill="#D8AE50", outline="#20212A")
    d.ellipse([cx - 72, cy - 72, cx + 72, cy + 72], fill="#481B29", outline="#D8AE50", width=8)
    d.ellipse([cx - 48, cy - 48, cx + 48, cy + 48], fill="#D8AE50", outline="#20212A", width=3)
    d.polygon([(cx, cy - 34), (cx + 10, cy - 10), (cx + 34, cy), (cx + 10, cy + 10), (cx, cy + 34), (cx - 10, cy + 10), (cx - 34, cy), (cx - 10, cy - 10)], fill="#FFF4D4")
    noise = fbm_noise(W, 606, 4)
    noise_full = np.vstack([noise, noise])
    arr = np.clip(np.asarray(im, dtype=np.float32) * (0.92 + 0.14 * noise_full[..., None]), 0, 255).astype(np.uint8)
    save_map(Image.fromarray(arr), "sun_banner_cloth.png")


def make_cobble_and_town_and_roof():
    N = 512
    # Cobble
    im = Image.new("RGB", (N, N), "#494346")
    d = ImageDraw.Draw(im)
    h = np.full((N, N), 0.25, dtype=np.float32)
    rng = random.Random(707)
    for row in range(12):
        for col in range(12):
            cx = col * 42 + 21 + (row % 2) * 21 + rng.randint(-4, 4)
            cy = row * 42 + 21 + rng.randint(-4, 4)
            rx, ry = rng.randint(15, 19), rng.randint(13, 17)
            c = rng.choice(["#9E9180", "#8B7F70", "#AFA392", "#7E7469"])
            d.ellipse([cx % N - rx, cy - ry, cx % N + rx, cy + ry], fill=c, outline="#2D282C", width=2)
            h[max(0, cy - ry):min(N, cy + ry), max(0, (cx % N) - rx):min(N, (cx % N) + rx)] = 0.8
    noise = fbm_noise(N, 708, 4)
    arr = np.clip(np.asarray(im, dtype=np.float32) * (0.9 + 0.16 * noise[..., None]), 0, 255).astype(np.uint8)
    save_map(Image.fromarray(arr), "medieval_cobble.png")
    save_map(height_to_normal(h + noise * 0.1, 2.6), "medieval_cobble_normal.png")

    # Plaster town facade
    im_p = Image.new("RGB", (N, N), "#E6D7BA")
    dp = ImageDraw.Draw(im_p)
    dp.rectangle([0, 0, N - 1, N - 1], outline="#4E3427", width=28)
    dp.line([0, N // 2, N, N // 2], fill="#4E3427", width=24)
    dp.line([N // 2, 0, N // 2, N], fill="#4E3427", width=24)
    dp.line([0, 0, N // 2, N // 2], fill="#4E3427", width=16)
    dp.line([N, 0, N // 2, N // 2], fill="#4E3427", width=16)
    arr_p = np.clip(np.asarray(im_p, dtype=np.float32) * (0.92 + 0.14 * noise[..., None]), 0, 255).astype(np.uint8)
    save_map(Image.fromarray(arr_p), "plaster_town_wall.png")

    # Slate roof tiles
    im_r = Image.new("RGB", (N, N), "#171C2B")
    dr = ImageDraw.Draw(im_r)
    for row in range(16):
        y = row * 32
        off = (row % 2) * 32
        for col in range(-1, 9):
            x = col * 64 + off
            c = rng.choice(["#252D42", "#2C354D", "#1E2538", "#323B54"])
            dr.pieslice([x + 2, y - 16, x + 62, y + 36], 0, 180, fill=c, outline="#0D0B12", width=2)
    arr_r = np.clip(np.asarray(im_r, dtype=np.float32) * (0.90 + 0.16 * noise[..., None]), 0, 255).astype(np.uint8)
    save_map(Image.fromarray(arr_r), "slate_roof_tiles.png")

    # Forest grass & battlefield earth
    base_g = np.zeros((N, N, 3), dtype=np.float32)
    base_g[..., 0] = 54 * (0.75 + 0.45 * noise)
    base_g[..., 1] = 88 * (0.75 + 0.45 * noise)
    base_g[..., 2] = 48 * (0.75 + 0.40 * noise)
    save_map(Image.fromarray(np.clip(base_g, 0, 255).astype(np.uint8)), "forest_ground.png")

    base_b = np.zeros((N, N, 3), dtype=np.float32)
    base_b[..., 0] = 74 * (0.7 + 0.5 * noise)
    base_b[..., 1] = 56 * (0.7 + 0.45 * noise)
    base_b[..., 2] = 48 * (0.7 + 0.4 * noise)
    save_map(Image.fromarray(np.clip(base_b, 0, 255).astype(np.uint8)), "battlefield_earth.png")


if __name__ == "__main__":
    make_limestone()
    make_sun_marble_floor()
    make_sun_mosaic()
    make_dark_oak()
    make_crimson_velvet()
    make_sun_banner()
    make_cobble_and_town_and_roof()
    print("Generated all procedural textures in", OUT_TEX)
