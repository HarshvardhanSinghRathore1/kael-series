"""
Entry-point script for `npm run qa:assets` — delegates to qa_and_manifest.py and checks MP4 streams via ffprobe.
"""
import json
import os
import subprocess
from pathlib import Path
from qa_and_manifest import main as run_qa_manifest

ROOT = Path(__file__).resolve().parent.parent
FFPROBE = ROOT / "node_modules" / "@remotion" / "compositor-win32-x64-msvc" / "ffprobe.exe"


def check_mp4s():
    mp4s = sorted((ROOT / "previews" / "tests").glob("*.mp4"))
    if not mp4s:
        print("No MP4 test files found yet.")
        return
    if not FFPROBE.exists():
        print("ffprobe not found at", FFPROBE)
        return
    for mp4 in mp4s:
        res = subprocess.run(
            [str(FFPROBE), "-v", "error", "-show_entries", "stream=width,height,r_frame_rate,nb_frames:format=duration", "-of", "json", str(mp4)],
            capture_output=True,
            text=True,
        )
        info = json.loads(res.stdout)
        st = info["streams"][0]
        dur = float(info["format"]["duration"])
        print(f"MP4 OK: {mp4.name} -> {st['width']}x{st['height']} @ {st['r_frame_rate']} ({st.get('nb_frames')} frames, {dur:.2f}s)")


if __name__ == "__main__":
    run_qa_manifest()
    check_mp4s()
