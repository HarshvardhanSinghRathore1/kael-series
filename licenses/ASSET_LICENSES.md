# KAEL — Asset & Open-Source Tool Licenses (Phase 0)

## 1. Original Project Assets
All characters, SVGs, layered rigs, Blender Python geometry scripts, exported GLB models, procedural textures, shaders, lighting presets, VFX, and animations created under `kael-series/` are **100% original studio-authored assets** created for the KAEL series. No copyrighted third-party characters or proprietary models are included.

## 2. Open-Source Pipeline & Referenced Tools Audit
| Repository / Tool | Status on Local Host | License | Usage in KAEL Phase 0 |
| :--- | :--- | :--- | :--- |
| `mromidev/claude-animated-shorts` | Present locally (`D:\New series\claude-animated-shorts`) | MIT (`LICENSE`) | Reference architecture for Three.js + Remotion post-processing (`InkPass`, `LensBlur`, `GradeEffect`, `twoTone` shading, `short_qa.py`). Preserved intact; KAEL built separately. |
| `Blender 4.5.5 LTS` + `KhronosGroup/glTF-Blender-IO` | Installed (`C:\Program Files\Blender Foundation\Blender 4.5\blender.exe`) | GPL-3.0 (Blender) / Apache-2.0 (`glTF-Blender-IO`) | Used headless via Python (`kael-series/blender/*.py`) to generate UV-mapped, modular medieval 3D environments & props exported to `.glb`. |
| `ahujasid/mcp-for-blender` | MCP server not configured | MIT | Per Stage 2 fallback rule, local Blender 4.5 Python scripts generate all modular 3D geometry directly without external MCP dependency. |
| `Acly/krita-ai-diffusion` | Krita & local SD/ComfyUI backend not installed | GPL-3.0 | Per Stage 2 fallback rule, original multi-layered SVG Bezier artwork + high-res transparent PNG exports are generated deterministically for every character and view. |
| `RodZill4/material-maker` | Material Maker not installed | MIT | Procedural tileable PBR + painterly texture generator implemented in Python (`scripts/generate_textures.py` using Pillow/NumPy) producing sRGB color, normal, roughness, and AO maps. |
| `Three.js 0.175.0` / `@react-three/fiber` / `postprocessing` / `Remotion 4.0.290` / `Vite` | Installed via npm in `kael-series/` | MIT (Three/R3F/postprocessing/Vite), Remotion License (source-available) | Core 2.5D rendering engine, interactive asset viewer, and deterministic 30 fps frame-by-frame QA renderer. |

## 3. Hardware Verified
- **CPU**: 13th Gen Intel Core i5-13450HX (10 cores / 16 threads)
- **RAM**: ~24 GB (25.46 GB physical)
- **GPU**: NVIDIA GeForce RTX 3050 6GB Laptop GPU (6144 MiB total, ~5585 MiB free VRAM)
- **Disk**: `D:` ~58.9 GB free, `C:` ~46.5 GB free
