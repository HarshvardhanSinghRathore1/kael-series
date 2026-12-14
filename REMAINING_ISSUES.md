# KAEL — Phase 0.6 Known Limitations & Remaining Issues

1. **AI Image-Generation Backend Unavailable Locally**
   - Python 3.13 uses CPU-only PyTorch (`2.14.0+cpu`, `cuda: False`, `diffusers: False`), and `Krita AI Diffusion`, `ComfyUI`, and `Material Maker` are not installed on the target machine.
   - As a result, characters remain crisp procedurally/manually authored Bézier SVG layered rigs rather than painterly diffusion-generated raster illustration sheets. Future episode polish can swap PNG card sets per view cleanly through the existing `characterRig3D.ts` asset architecture if a local CUDA Diffusion workflow is installed later.

2. **Two-Frame SVG Card Depth vs True 3D Cloth Self-Intersection**
   - Foreground hand occlusion during baby holding uses a clean dual-plane split (`mainMesh` body + closer `overlayMesh` forearm/cupped-hand slice) computed from `computeArmFK()`. Extreme oblique camera angles (`> 65°` from card normal) near two interacting characters still require careful camera staging and authored view switching (`selectViewForCamera`) to keep the 2D planes visually seamless.

3. **Minor Static Prop Cleanup in Legacy `sun_kingdom_city` Gate Staging**
   - While `Test05` (`test05_sun_kingdom.mp4`) and updated Blender street architecture show populated articulated villagers, guards, market barrels, and lamps cleanly, the legacy single-frame gallery preset of `sun_kingdom_city` (`previews/phase-0.6/environments/sun_kingdom_city.png`) keeps a closer courtyard framing where two older symmetrical red/blue gate markers sit near the mid-background pillars. They do not obstruct characters and can be removed or dressed into full banner stands in Episode pre-production if needed.

4. **Dynamic SVG Rasterization Cost on Rapidly Interpolating Frames**
   - During rapid continuous motion (such as `Test04` dual-character handover at `~947.8 ms/frame`), quantized pose cache misses trigger SVG `Image` decoding and `CanvasTexture` uploads inside Chromium. Production episode rendering can further trim frame time by batch-prewarming recurring quantized pose keys before long sequence renders.
