# KAEL — Phase 0.6 Performance & Optimization Report

## 1. Audited Target Hardware
- **CPU**: Intel Core i5-13450HX
- **GPU**: NVIDIA GeForce RTX 3050 6GB Laptop GPU (`6144 MiB` VRAM total, `5241 MiB` VRAM free during clean baseline audit)
- **OS & Pipeline**: Windows + Chromium WebGL2 (`ANGLE D3D11`) + Remotion 4 + Three.js (`dpr={[1, 1.5]}`)

## 2. Real Scene Telemetry (`previews/phase-0.6/performance/webgl_scene_stats.json`)
Measured on the production build (`npm run viewer:build` -> `vite preview` via `scripts/measure_perf.mjs`, viewport `720x1280`):

| Scene Configuration | Visible Meshes | Scene Triangles | Active Geometries | WebGL Textures | Char LRU Cache (`count / max`) | JS Heap Used / Total (MB) | Browser Errors |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| `royal_nursery_queen` | 154 | 11,740 | 7 | 20 | 8 / 96 | 15.5 / 21.8 | 0 |
| `palace_corridor_commander` | 55 | 4,190 | 47 | 27 | 5 / 96 | 22.9 / 35.6 | 0 |
| `sun_kingdom_city` | 163 | 15,116 | 127 | 29 | 8 / 96 | 24.3 / 46.6 | 0 |
| `throne_room_queen` | 57 | 4,816 | 41 | 29 | 8 / 96 | 34.7 / 53.7 | 0 |

*(Note: `renderer.info.memory.geometries` reflects live distinct GPU buffers after shared material/geometry caching; `royal_nursery_queen` shows intense shared buffer reuse across modular furnishings.)*

## 3. Mandatory MP4 Render Throughput (`previews/phase-0.6/performance/phase06_performance.json`)
All 8 tests rendered at `720x1280 @ 30 FPS`, H.264, `0` browser console/page errors:

| Test ID | Duration (Frames) | Render Time (s) | Avg Frame Time (ms) | Effective FPS | Output Size (MB) |
| :--- | :---: | :---: | :---: | :---: | :---: |
| `Phase06-Test01-QueenAndKael` | 6.06s (180f) | 169.08s | 939.3 ms | 1.06 fps | 3.60 MB |
| `Phase06-Test02-MaidEmotionalActing` | 6.06s (180f) | 142.35s | 790.9 ms | 1.26 fps | 2.29 MB |
| `Phase06-Test03-CommanderWalking` | 6.06s (180f) | 150.78s | 837.7 ms | 1.19 fps | 2.36 MB |
| `Phase06-Test04-CharacterHandover` | 8.04s (240f) | 227.46s | 947.8 ms | 1.06 fps | 3.51 MB |
| `Phase06-Test05-SunKingdom` | 8.04s (240f) | 200.18s | 834.1 ms | 1.20 fps | 6.53 MB |
| `Phase06-Test06-CinematicLighting` | 8.04s (240f) | 177.97s | 741.5 ms | 1.35 fps | 2.54 MB |
| `Phase06-Test07-SupernaturalAwakening` | 6.06s (180f) | 128.18s | 712.1 ms | 1.40 fps | 2.94 MB |
| `Phase06-Test08-CharacterTurnaround` | 8.04s (240f) | 132.03s | 550.1 ms | 1.82 fps | 6.41 MB |

## 4. Key Optimizations Retained & Applied
1. **Bounded Character Texture LRU Cache (`96` slots, `characterRig3D.ts`)**: Quantizes continuous pose parameters (`q(step)`) into stable cache keys so multi-second holds, slow pans, and static turns hit warm textures rather than re-rasterizing `896x1493` SVGs per frame, and cleanly disposes evicted `THREE.CanvasTexture` resources to keep WebGL texture count steady (`20–29` textures across full scenes).
2. **Single-Environment Mounting**: `KaelSceneCanvas.tsx` only loads and mounts the active environment GLB and disposes unused prior environment hierarchies on change.
3. **Lightweight 3D Meshes**: Stylized modular Blender environments keep total rendered scene triangles between **4.19k and 15.1k triangles**, comfortably well within a 6 GB RTX 3050 laptop GPU budget alongside the `2048x2048` directional shadow map and 6-pass EffectComposer chain.
4. **Offline Remotion Overhead**: Remotion headless Chromium screenshot serialization (~550–948 ms/frame including React commit, dynamic SVG Canvas2D rasterization on pose change, WebGL composer pass, and Chromium PNG readback) accounts for the ~1.0–1.8 fps batch encode rate compared to real-time interactive viewport playback.
