"""
Phase 0.6 Visual Contact Sheets, Before/After (Phase 0.5 vs Phase 0.6) Comparisons,
MP4 Stream Integrity & Performance Audit.
"""
import json
import subprocess
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent
P06 = ROOT / "previews" / "phase-0.6"
FFMPEG = ROOT / "node_modules" / "@remotion" / "compositor-win32-x64-msvc" / "ffmpeg.exe"
FFPROBE = ROOT / "node_modules" / "@remotion" / "compositor-win32-x64-msvc" / "ffprobe.exe"

TESTS = [
    ("Phase06-Test01-QueenAndKael", "test01_queen_and_kael.mp4"),
    ("Phase06-Test02-MaidEmotionalActing", "test02_maid_emotional_acting.mp4"),
    ("Phase06-Test03-CommanderWalking", "test03_commander_walking.mp4"),
    ("Phase06-Test04-CharacterHandover", "test04_character_handover.mp4"),
    ("Phase06-Test05-SunKingdom", "test05_sun_kingdom.mp4"),
    ("Phase06-Test06-CinematicLighting", "test06_cinematic_lighting.mp4"),
    ("Phase06-Test07-SupernaturalAwakening", "test07_supernatural_awakening.mp4"),
    ("Phase06-Test08-CharacterTurnaround", "test08_character_turnaround.mp4"),
]


def make_grid(items, out_path: Path, cols: int, cell_w: int, cell_h: int, title: str):
    valid = [(lbl, p) for (lbl, p) in items if p.exists()]
    if not valid:
        return
    rows = (len(valid) + cols - 1) // cols
    pad = 12
    header_h = 46
    W = cols * cell_w + (cols + 1) * pad
    H = header_h + rows * (cell_h + 28) + pad
    sheet = Image.new("RGB", (W, H), "#141620")
    draw = ImageDraw.Draw(sheet)
    draw.rectangle([6, 6, W - 6, H - 6], outline="#D8AE50", width=2)
    draw.text((18, 14), title, fill="#D8AE50")
    for idx, (label, img_path) in enumerate(valid):
        r, c = idx // cols, idx % cols
        x = pad + c * (cell_w + pad)
        y = header_h + r * (cell_h + 28)
        im = Image.open(img_path).convert("RGB")
        im.thumbnail((cell_w, cell_h), Image.Resampling.LANCZOS)
        px = x + (cell_w - im.width) // 2
        py = y + (cell_h - im.height) // 2
        draw.rectangle([x - 1, y - 1, x + cell_w + 1, y + cell_h + 1], fill="#0E1017", outline="#481B29", width=1)
        sheet.paste(im, (px, py))
        draw.text((x + 3, y + cell_h + 5), label, fill="#F1E5CB")
    out_path.parent.mkdir(parents=True, exist_ok=True)
    sheet.save(out_path, quality=92)
    print("Saved grid:", out_path)


def make_before_after(pairs, out_path: Path, cell_w: int, cell_h: int, title: str):
    valid = [(lbl, b, a) for (lbl, b, a) in pairs if b.exists() and a.exists()]
    if not valid:
        return
    pad, gap, header_h = 14, 10, 48
    W = cell_w * 2 + gap + pad * 2
    H = header_h + len(valid) * (cell_h + 30) + pad
    sheet = Image.new("RGB", (W, H), "#141620")
    draw = ImageDraw.Draw(sheet)
    draw.rectangle([6, 6, W - 6, H - 6], outline="#D8AE50", width=2)
    draw.text((18, 15), title, fill="#D8AE50")
    for idx, (label, bp, ap) in enumerate(valid):
        y = header_h + idx * (cell_h + 30)
        for side_idx, (tag, p) in enumerate([("BEFORE (Phase 0.5)", bp), ("AFTER (Phase 0.6)", ap)]):
            x = pad + side_idx * (cell_w + gap)
            im = Image.open(p).convert("RGB")
            im.thumbnail((cell_w, cell_h), Image.Resampling.LANCZOS)
            px = x + (cell_w - im.width) // 2
            py = y + (cell_h - im.height) // 2
            border = "#693545" if side_idx == 0 else "#D8AE50"
            draw.rectangle([x - 1, y - 1, x + cell_w + 1, y + cell_h + 1], fill="#0E1017", outline=border, width=2)
            sheet.paste(im, (px, py))
            draw.text((x + 4, y + cell_h + 5), f"{label} - {tag}", fill="#F1E5CB")
    out_path.parent.mkdir(parents=True, exist_ok=True)
    sheet.save(out_path, quality=92)
    print("Saved comparison:", out_path)


def check_frame_luma(png: Path):
    arr = np.asarray(Image.open(png).convert("RGB"), dtype=np.float32) / 255.0
    luma = arr @ np.array([0.2126, 0.7152, 0.0722], dtype=np.float32)
    return {
        "file": str(png.relative_to(ROOT)).replace("\\", "/"),
        "mean_luma": round(float(luma.mean()), 3),
        "std_luma": round(float(luma.std()), 3),
        "ok": bool(luma.std() > 0.02 and 0.02 < luma.mean() < 0.96),
    }


def main():
    frames_dir = P06 / "contact-sheets" / "frames"
    mp4_reports = []
    all_overview = []

    for comp_id, mp4_name in TESTS:
        mp4_path = P06 / "animations" / mp4_name
        assert mp4_path.exists(), f"Missing MP4: {mp4_path}"
        raw = subprocess.check_output(
            [str(FFPROBE), "-v", "error", "-show_entries", "stream=width,height,r_frame_rate,nb_frames:format=duration", "-of", "json", str(mp4_path)],
            text=True,
        )
        info = json.loads(raw)
        st = info["streams"][0]
        dur = float(info["format"]["duration"])
        assert int(st["width"]) == 720 and int(st["height"]) == 1280, f"Unexpected resolution {st}"
        mp4_reports.append({
            "file": mp4_name,
            "resolution": f"{st['width']}x{st['height']}",
            "fps": st["r_frame_rate"],
            "frames": int(st.get("nb_frames", 0)),
            "duration_sec": round(dur, 2),
        })

        # Build per-test 5-frame contact sheet from captured Remotion QA stills
        test_frames = sorted(frames_dir.glob(f"{comp_id}_f*.png"))
        items = [(p.stem.replace(f"{comp_id}_", ""), p) for p in test_frames]
        make_grid(items, P06 / "contact-sheets" / f"{mp4_path.stem}_sheet.png", 5, 220, 391,
                  f"KAEL PHASE 0.6 - {comp_id} (START TO END QA FRAMES)")
        if test_frames:
            all_overview.append((mp4_path.stem, test_frames[len(test_frames) // 2]))

    make_grid(all_overview, P06 / "contact-sheets" / "all_8_tests_overview_sheet.png", 4, 270, 480,
              "KAEL PHASE 0.6 - ALL 8 MANDATORY TECHNICAL TESTS OVERVIEW (1080x1920 MID FRAMES)")

    # Extract & assemble 6 cinematic lighting frames from test06
    t6_mp4 = P06 / "animations" / "test06_cinematic_lighting.mp4"
    light_labels = [
        ("1. Celebration Daylight", 20),
        ("2. Candlelit Bedroom", 60),
        ("3. Dramatic Sunset", 100),
        ("4. Cold Moonlight", 140),
        ("5. Burning Kingdom", 180),
        ("6. Dark Supernatural", 220),
    ]
    light_items = []
    for idx, (lbl, fnum) in enumerate(light_labels):
        out_p = P06 / "lighting" / f"light_{idx+1}.png"
        subprocess.run([str(FFMPEG), "-y", "-loglevel", "error", "-ss", f"{fnum/30.0:.3f}", "-i", str(t6_mp4), "-frames:v", "1", str(out_p)])
        light_items.append((lbl, out_p))
    make_grid(light_items, P06 / "lighting" / "lighting_6_presets_sheet.png", 3, 270, 480,
              "KAEL PHASE 0.6 - TEST 06 CINEMATIC LIGHTING PRESETS COMPARISON")

    # Build Before (Phase 0.5) vs After (Phase 0.6) Comparison Sheets
    b05 = P06 / "comparisons" / "baseline_phase0.5"
    b05_sheets = b05 / "sheets"
    make_before_after([
        ("Queen Seraphina Sheet", b05_sheets / "queen_turnaround.png", P06 / "characters/queen_turnaround.png"),
        ("Maid Elena Sheet", b05_sheets / "royal_maid_turnaround.png", P06 / "characters/royal_maid_turnaround.png"),
        ("Commander Vaelen Sheet", b05_sheets / "royal_commander_turnaround.png", P06 / "characters/royal_commander_turnaround.png"),
        ("Baby Kael Sheet", b05_sheets / "kael_baby_turnaround.png", P06 / "characters/kael_baby_turnaround.png"),
    ], P06 / "comparisons/before_after_characters.png", 640, 360,
    "KAEL - BEFORE (PHASE 0.5) VS AFTER (PHASE 0.6) CHARACTER ART OVERHAUL")

    make_before_after([
        ("Royal Nursery", b05_sheets / "royal_nursery.png", P06 / "environments/royal_nursery.png"),
        ("Sun Kingdom City", b05_sheets / "sun_kingdom_city.png", P06 / "environments/sun_kingdom_city.png"),
        ("Palace Balcony & Stairs", b05_sheets / "palace_balcony_stair.png", P06 / "environments/palace_balcony_stair.png"),
        ("Celebration Courtyard", b05_sheets / "celebration_courtyard.png", P06 / "environments/celebration_courtyard.png"),
    ], P06 / "comparisons/before_after_environments.png", 360, 560,
    "KAEL - BEFORE (PHASE 0.5) VS AFTER (PHASE 0.6) ENVIRONMENTS")

    make_before_after([
        ("Commander Walk Stride (No Scissor Legs)", b05 / "test3_commander_corridor/f3.png", frames_dir / "Phase06-Test03-CommanderWalking_f090_1080p.png"),
        ("Maid Progressive Tear Grief Acting", b05 / "test2_maid_happiness_to_fear/f5.png", frames_dir / "Phase06-Test02-MaidEmotionalActing_f179.png"),
        ("Supernatural Awakening (Crisp Face & Shadow Wisps)", b05 / "test6_kael_supernatural_shadow/f5.png", frames_dir / "Phase06-Test07-SupernaturalAwakening_f179.png"),
        ("Sun Kingdom Populated Establisher", b05 / "test4_sun_kingdom_flythrough/f0.png", frames_dir / "Phase06-Test05-SunKingdom_f000.png"),
    ], P06 / "comparisons/before_after_phase05_vs_06_animations.png", 360, 560,
    "KAEL - PHASE 0.5 BASELINE VS PHASE 0.6 ANIMATION, WALKING & VFX")

    # Verify all extracted PNG frames pass non-blank/luma checks
    qa_frames = [check_frame_luma(p) for p in sorted(frames_dir.glob("*.png"))]
    failures = [x for x in qa_frames if not x["ok"]]

    audit = {
        "mp4_streams": mp4_reports,
        "qa_frames_checked": len(qa_frames),
        "qa_failures": len(failures),
        "failures": failures,
    }
    (P06 / "performance" / "phase06_qa_audit.json").write_text(json.dumps(audit, indent=2), encoding="utf-8")
    print(f"Phase 0.6 QA complete: {len(mp4_reports)}/8 MP4s verified, {len(qa_frames) - len(failures)}/{len(qa_frames)} frames passed.")


if __name__ == "__main__":
    main()
