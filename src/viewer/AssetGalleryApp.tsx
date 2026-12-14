import React, { useEffect, useMemo, useRef, useState } from "react";
import { KaelSceneCanvas, type SceneActorConfig } from "./KaelSceneCanvas";
import { CHARACTER_SPECS } from "../characters/bible";
import { ALL_EXPRESSIONS, ALL_VIEWS, type CharacterId, type ExpressionId, type ViewAngle } from "../characters/types";
import { ALL_ACTIONS, type ActionId } from "../animation/actionLibrary";
import { ENVIRONMENT_IDS, ENVIRONMENT_SPECS, type EnvironmentId, type SceneVariant } from "../environments/registry";
import { LIGHTING_PRESET_IDS, LIGHTING_PRESETS, type LightingPresetId } from "../lighting/presets";
import type { VfxType } from "../effects/vfxSystem";

const CHARACTER_IDS = Object.keys(CHARACTER_SPECS) as CharacterId[];

const PROP_ITEMS = [
  { id: "prop_royal_cradle", label: "Royal Cradle (12-Ray Crest)", url: "/assets/props/prop_royal_cradle.glb" },
  { id: "prop_royal_crown", label: "Sovereign Sun Crown", url: "/assets/props/prop_royal_crown.glb" },
  { id: "prop_throne", label: "Sunburst Royal Throne", url: "/assets/props/prop_throne.glb" },
  { id: "prop_medicine_bottle", label: "Poison / Medicine Vial", url: "/assets/props/prop_medicine_bottle.glb" },
  { id: "prop_ceramic_cup", label: "Royal Ceramic Cup & Saucer", url: "/assets/props/prop_ceramic_cup.glb" },
  { id: "prop_royal_blanket", label: "Folded Royal Blanket", url: "/assets/props/prop_royal_blanket.glb" },
  { id: "prop_table_royal", label: "Carved Oak Royal Table", url: "/assets/props/prop_table_royal.glb" },
  { id: "prop_chair_royal", label: "Crimson Royal Chair", url: "/assets/props/prop_chair_royal.glb" },
  { id: "prop_curtain_drape", label: "Crimson Velvet Curtain", url: "/assets/props/prop_curtain_drape.glb" },
  { id: "prop_chandelier", label: "Wrought-Iron & Gold Chandelier", url: "/assets/props/prop_chandelier.glb" },
  { id: "prop_candle_stand", label: "Golden Candelabrum", url: "/assets/props/prop_candle_stand.glb" },
  { id: "prop_carpet_royal", label: "Royal Crimson Carpet", url: "/assets/props/prop_carpet_royal.glb" },
  { id: "prop_book_stack", label: "Leather & Gold Tomes", url: "/assets/props/prop_book_stack.glb" },
  { id: "prop_flower_vase", label: "Gilded Lily Amphora", url: "/assets/props/prop_flower_vase.glb" },
  { id: "prop_sun_banner", label: "12-Ray Sun Kingdom Banner", url: "/assets/props/prop_sun_banner.glb" },
  { id: "prop_wooden_cart", label: "Medieval Wooden Cart", url: "/assets/props/prop_wooden_cart.glb" },
  { id: "prop_royal_carriage", label: "Royal Sun Carriage", url: "/assets/props/prop_royal_carriage.glb" },
  { id: "prop_horse", label: "Armoured Warhorse Steed", url: "/assets/props/prop_horse.glb" },
  { id: "prop_stone_fountain", label: "Carved Stone Fountain", url: "/assets/props/prop_stone_fountain.glb" },
  { id: "prop_royal_statue", label: "Sovereign Stone Statue", url: "/assets/props/prop_royal_statue.glb" },
];

const ALL_VARIANTS: SceneVariant[] = ["day", "sunset", "night", "celebration", "under_attack", "burning", "abandoned"];
const ALL_VFX: VfxType[] = [
  "golden_sunlight",
  "divine_energy",
  "living_shadows",
  "magical_glowing_eyes",
  "floating_dust",
  "flower_petals",
  "rain",
  "fire",
  "smoke",
  "embers",
  "fog",
  "candle_flicker",
  "wind",
  "tears",
  "magical_particles",
];

const panelStyle: React.CSSProperties = {
  background: "rgba(23, 33, 57, 0.88)",
  border: "1px solid rgba(216, 174, 80, 0.32)",
  borderRadius: 10,
  padding: "10px 12px",
  marginBottom: 10,
};

const labelStyle: React.CSSProperties = {
  display: "block",
  fontSize: 11,
  letterSpacing: "0.08em",
  textTransform: "uppercase",
  color: "#D8AE50",
  marginBottom: 4,
  fontWeight: 600,
};

const selectStyle: React.CSSProperties = {
  width: "100%",
  padding: "6px 8px",
  background: "#141824",
  color: "#F1E5CB",
  border: "1px solid rgba(216, 174, 80, 0.4)",
  borderRadius: 6,
  fontSize: 13,
  marginBottom: 8,
};

export const AssetGalleryApp: React.FC = () => {
  const qp = typeof window !== "undefined" ? new URLSearchParams(window.location.search) : null;
  const initMode = (qp?.get("mode") as "environment" | "character" | "prop") || "environment";
  const initEnv = (qp?.get("env") as EnvironmentId) || "royal_nursery";
  const initChar = (qp?.get("char") as CharacterId) || "queen";
  const initProp = qp?.get("prop") || PROP_ITEMS[0].url;
  const initLighting =
    (qp?.get("preset") as LightingPresetId) ||
    (initMode === "environment" && ENVIRONMENT_SPECS[initEnv] ? ENVIRONMENT_SPECS[initEnv].defaultLighting : "soft_royal_interior");
  const stageOnly = qp?.get("stageOnly") === "1";

  const [mode, setMode] = useState<"environment" | "character" | "prop">(initMode);
  const [charId, setCharId] = useState<CharacterId>(initChar);
  const [includeBaby, setIncludeBaby] = useState(true);
  const [expression, setExpression] = useState<ExpressionId>("neutral");
  const [action, setAction] = useState<ActionId>("comforting_baby");
  const [viewMode, setViewMode] = useState<"auto" | ViewAngle>("auto");

  const [environmentId, setEnvironmentId] = useState<EnvironmentId>(initEnv);
  const [sceneVariant, setSceneVariant] = useState<SceneVariant | "custom">("custom");
  const [lightingPreset, setLightingPreset] = useState<LightingPresetId>(initLighting);
  const [propUrl, setPropUrl] = useState(initProp);

  const [playing, setPlaying] = useState(!stageOnly);
  const [timeSec, setTimeSec] = useState(0);
  const [transparentBg, setTransparentBg] = useState(qp?.get("transparent") === "1");
  const [aspect9x16, setAspect9x16] = useState(true);
  const [activeVfx, setActiveVfx] = useState<VfxType | "none">(stageOnly ? "none" : "floating_dust");

  const [shadowIntensity, setShadowIntensity] = useState(1.0);
  const [inkStrength, setInkStrength] = useState(1.0);
  const [dofStrength, setDofStrength] = useState(6.0);
  const [gradeStrength, setGradeStrength] = useState(0.95);
  const [exposure, setExposure] = useState(1.0);
  const [showRefSheets, setShowRefSheets] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Animation playback timer
  useEffect(() => {
    if (!playing) return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = (now - last) / 1000;
      last = now;
      setTimeSec((t) => (t + dt) % 12);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing]);

  const actors: SceneActorConfig[] = useMemo(() => {
    if (mode === "prop") return [];
    const main: SceneActorConfig = {
      id: charId,
      position: mode === "environment" ? [0, 0, 0.35] : [0, 0, 0],
      action,
      expression,
      forcedView: viewMode === "auto" ? undefined : viewMode,
      poseOverrides: {
        eyeGlow: charId === "kael_baby" && activeVfx === "magical_glowing_eyes" ? 0.9 : 0,
        shadowAura: charId === "kael_baby" && activeVfx === "living_shadows" ? 0.9 : 0,
      },
    };
    if (includeBaby && (charId === "queen" || charId === "royal_maid") && (action === "holding_baby" || action === "comforting_baby")) {
      return [
        main,
        {
          id: "kael_baby",
          position: [0.02, 0.14, 0.08],
          action: "idle_breathing",
          expression: "happiness",
          attachToActorIndex: 0,
          poseOverrides: { torsoTiltDeg: -38, view: "three_quarter" },
        },
      ];
    }
    return [main];
  }, [mode, charId, includeBaby, action, expression, viewMode, activeVfx]);

  const vfxConfigs = useMemo(() => {
    if (activeVfx === "none") return [];
    return [
      {
        type: activeVfx,
        enabled: true,
        origin: [0, 1.35, 0.35] as [number, number, number],
        spread: [4.2, 2.8, 3.6] as [number, number, number],
        color:
          activeVfx === "living_shadows"
            ? "#30234D"
            : activeVfx === "fire" || activeVfx === "embers"
            ? "#FF7830"
            : activeVfx === "rain"
            ? "#A4C4F0"
            : "#FFE28A",
        intensity: 0.9,
      },
    ];
  }, [activeVfx]);

  const handleScreenshot = () => {
    const cv = canvasRef.current;
    if (!cv) return;
    const link = document.createElement("a");
    link.download = `kael_${mode}_${mode === "character" ? charId : mode === "prop" ? "prop" : environmentId}_${lightingPreset}.png`;
    link.href = cv.toDataURL("image/png");
    link.click();
  };

  const toggleDayNight = () => {
    const isNight = LIGHTING_PRESETS[lightingPreset].isNight;
    setSceneVariant("custom");
    setLightingPreset(isNight ? "royal_golden_morning" : "cold_moonlight");
  };

  const spec = CHARACTER_SPECS[charId];
  const envSpec = ENVIRONMENT_SPECS[environmentId];

  return (
    <div style={{ display: "flex", width: "100vw", height: "100vh", background: "#12131A" }}>
      {/* LEFT CONTROL SIDEBAR */}
      {!stageOnly && <aside
        style={{
          width: 340,
          minWidth: 340,
          height: "100vh",
          overflowY: "auto",
          padding: 14,
          background: "#161924",
          borderRight: "1px solid rgba(216, 174, 80, 0.35)",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 12 }}>
          <img src="/assets/sun_emblem.png" alt="Sun Kingdom Emblem" style={{ width: 38, height: 38 }} />
          <div>
            <div style={{ fontFamily: "Georgia, serif", fontSize: 17, fontWeight: 700, color: "#D8AE50", letterSpacing: 1.4 }}>
              KAEL ASSET GALLERY
            </div>
            <div style={{ fontSize: 11, color: "#C9B79A" }}>Phase 0 — 2.5D Production Library</div>
          </div>
        </div>

        {/* Mode Tabs */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 6, marginBottom: 10 }}>
          {(["environment", "character", "prop"] as const).map((m) => (
            <button
              key={m}
              onClick={() => {
                setMode(m);
                if (m !== "character") setTransparentBg(false);
              }}
              style={{
                padding: "7px 4px",
                borderRadius: 6,
                border: mode === m ? "1px solid #D8AE50" : "1px solid rgba(255,255,255,0.14)",
                background: mode === m ? "#922D39" : "#20212A",
                color: "#F1E5CB",
                fontWeight: 600,
                fontSize: 12,
                textTransform: "capitalize",
                cursor: "pointer",
              }}
            >
              {m}
            </button>
          ))}
        </div>

        {/* Character Controls */}
        {mode !== "prop" && (
          <div style={panelStyle}>
            <span style={labelStyle}>Character Rig ({spec.assetCode})</span>
            <select value={charId} onChange={(e) => setCharId(e.target.value as CharacterId)} style={selectStyle}>
              {CHARACTER_IDS.map((id) => (
                <option key={id} value={id}>
                  {CHARACTER_SPECS[id].name} ({CHARACTER_SPECS[id].heightMeters}m)
                </option>
              ))}
            </select>

            <span style={labelStyle}>Expression (11)</span>
            <select value={expression} onChange={(e) => setExpression(e.target.value as ExpressionId)} style={selectStyle}>
              {ALL_EXPRESSIONS.map((ex) => (
                <option key={ex} value={ex}>
                  {ex.replace("_", " ").toUpperCase()}
                </option>
              ))}
            </select>

            <span style={labelStyle}>Animation Action (18)</span>
            <select value={action} onChange={(e) => setAction(e.target.value as ActionId)} style={selectStyle}>
              {ALL_ACTIONS.map((a) => (
                <option key={a} value={a}>
                  {a.replace(/_/g, " ").toUpperCase()}
                </option>
              ))}
            </select>

            <span style={labelStyle}>Authored View Angle</span>
            <select value={viewMode} onChange={(e) => setViewMode(e.target.value as "auto" | ViewAngle)} style={selectStyle}>
              <option value="auto">AUTO (Orbit Camera-Relative)</option>
              {ALL_VIEWS.map((v) => (
                <option key={v} value={v}>
                  {v.replace("_", " ").toUpperCase()}
                </option>
              ))}
            </select>

            {(charId === "queen" || charId === "royal_maid") && (
              <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 12, cursor: "pointer", marginBottom: 6 }}>
                <input type="checkbox" checked={includeBaby} onChange={(e) => setIncludeBaby(e.target.checked)} />
                Cradle Prince Kael (when holding/comforting)
              </label>
            )}

            <button
              onClick={() => setShowRefSheets((s) => !s)}
              style={{
                width: "100%",
                padding: "6px 8px",
                borderRadius: 6,
                background: "#30234D",
                border: "1px solid #D8AE50",
                color: "#F1E5CB",
                fontSize: 12,
                cursor: "pointer",
                marginTop: 4,
              }}
            >
              {showRefSheets ? "Back to 3D Stage" : "View Turnaround & Expression Sheets"}
            </button>
          </div>
        )}

        {/* Environment / Prop Controls */}
        {mode === "environment" && (
          <div style={panelStyle}>
            <span style={labelStyle}>Modular 3D Environment ({envSpec.assetCode})</span>
            <select
              value={environmentId}
              onChange={(e) => {
                const next = e.target.value as EnvironmentId;
                setEnvironmentId(next);
                setSceneVariant("custom");
                setLightingPreset(ENVIRONMENT_SPECS[next].defaultLighting);
              }}
              style={selectStyle}
            >
              {ENVIRONMENT_IDS.map((id) => (
                <option key={id} value={id}>
                  {ENVIRONMENT_SPECS[id].name}
                </option>
              ))}
            </select>

            <span style={labelStyle}>Scene Variant</span>
            <select
              value={sceneVariant}
              onChange={(e) => setSceneVariant(e.target.value as SceneVariant | "custom")}
              style={selectStyle}
            >
              <option value="custom">Custom Lighting Preset</option>
              {ALL_VARIANTS.map((v) => (
                <option key={v} value={v}>
                  {v.replace("_", " ").toUpperCase()}
                </option>
              ))}
            </select>
          </div>
        )}

        {mode === "prop" && (
          <div style={panelStyle}>
            <span style={labelStyle}>3D Prop Turntable (20 Props)</span>
            <select value={propUrl} onChange={(e) => setPropUrl(e.target.value)} style={selectStyle}>
              {PROP_ITEMS.map((p) => (
                <option key={p.id} value={p.url}>
                  {p.label}
                </option>
              ))}
            </select>
          </div>
        )}

        {/* Lighting, VFX & Post Grading */}
        <div style={panelStyle}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
            <span style={{ ...labelStyle, marginBottom: 0 }}>Lighting Preset (8)</span>
            <button
              onClick={toggleDayNight}
              style={{
                padding: "3px 8px",
                borderRadius: 5,
                background: LIGHTING_PRESETS[lightingPreset].isNight ? "#D8AE50" : "#172139",
                color: LIGHTING_PRESETS[lightingPreset].isNight ? "#20212A" : "#F1E5CB",
                border: "1px solid #D8AE50",
                fontSize: 11,
                fontWeight: 700,
                cursor: "pointer",
              }}
            >
              {LIGHTING_PRESETS[lightingPreset].isNight ? "Switch to Day" : "Switch to Night"}
            </button>
          </div>

          <select
            value={lightingPreset}
            onChange={(e) => {
              setSceneVariant("custom");
              setLightingPreset(e.target.value as LightingPresetId);
            }}
            style={selectStyle}
          >
            {LIGHTING_PRESET_IDS.map((id) => (
              <option key={id} value={id}>
                {LIGHTING_PRESETS[id].label}
              </option>
            ))}
          </select>

          <span style={labelStyle}>Deterministic VFX (15)</span>
          <select value={activeVfx} onChange={(e) => setActiveVfx(e.target.value as VfxType | "none")} style={selectStyle}>
            <option value="none">None</option>
            {ALL_VFX.map((v) => (
              <option key={v} value={v}>
                {v.replace(/_/g, " ").toUpperCase()}
              </option>
            ))}
          </select>

          <label style={{ display: "flex", justifyContent: "space-between", fontSize: 11, marginTop: 4 }}>
            <span>Shadow Intensity</span>
            <span>{shadowIntensity.toFixed(2)}</span>
          </label>
          <input type="range" min={0} max={1.5} step={0.05} value={shadowIntensity} onChange={(e) => setShadowIntensity(Number(e.target.value))} style={{ width: "100%" }} />

          <label style={{ display: "flex", justifyContent: "space-between", fontSize: 11 }}>
            <span>World Ink Outlines</span>
            <span>{inkStrength.toFixed(2)}</span>
          </label>
          <input type="range" min={0} max={1.5} step={0.05} value={inkStrength} onChange={(e) => setInkStrength(Number(e.target.value))} style={{ width: "100%" }} />

          <label style={{ display: "flex", justifyContent: "space-between", fontSize: 11 }}>
            <span>Depth of Field (CoC px)</span>
            <span>{dofStrength.toFixed(1)}</span>
          </label>
          <input type="range" min={0} max={16} step={0.5} value={dofStrength} onChange={(e) => setDofStrength(Number(e.target.value))} style={{ width: "100%" }} />

          <label style={{ display: "flex", justifyContent: "space-between", fontSize: 11 }}>
            <span>Colour Grade Strength</span>
            <span>{gradeStrength.toFixed(2)}</span>
          </label>
          <input type="range" min={0} max={1.4} step={0.05} value={gradeStrength} onChange={(e) => setGradeStrength(Number(e.target.value))} style={{ width: "100%" }} />

          <label style={{ display: "flex", justifyContent: "space-between", fontSize: 11 }}>
            <span>Exposure</span>
            <span>{exposure.toFixed(2)}</span>
          </label>
          <input type="range" min={0.6} max={1.5} step={0.05} value={exposure} onChange={(e) => setExposure(Number(e.target.value))} style={{ width: "100%" }} />
        </div>

        {/* Playback, Transparent BG & Screenshot */}
        <div style={panelStyle}>
          <div style={{ display: "flex", gap: 6, marginBottom: 8 }}>
            <button
              onClick={() => setPlaying((p) => !p)}
              style={{ flex: 1, padding: "6px", borderRadius: 6, background: "#481B29", color: "#F1E5CB", border: "1px solid #D8AE50", cursor: "pointer", fontWeight: 600 }}
            >
              {playing ? "Pause Anim" : "Play Anim"}
            </button>
            <button
              onClick={handleScreenshot}
              style={{ flex: 1, padding: "6px", borderRadius: 6, background: "#D8AE50", color: "#20212A", border: "none", cursor: "pointer", fontWeight: 700 }}
            >
              Export PNG
            </button>
          </div>
          <input type="range" min={0} max={12} step={0.033} value={timeSec} onChange={(e) => { setPlaying(false); setTimeSec(Number(e.target.value)); }} style={{ width: "100%", marginBottom: 6 }} />
          <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 12, marginBottom: 4, cursor: "pointer" }}>
            <input type="checkbox" checked={aspect9x16} onChange={(e) => setAspect9x16(e.target.checked)} />
            9:16 Vertical Framing (720×1280 target)
          </label>
          <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 12, cursor: "pointer" }}>
            <input
              type="checkbox"
              checked={transparentBg}
              onChange={(e) => {
                setTransparentBg(e.target.checked);
                if (e.target.checked && mode === "environment") setMode("character");
              }}
            />
            Transparent Background Preview
          </label>
        </div>
      </aside>}

      {/* MAIN VIEWPORT */}
      <main
        style={{
          flex: 1,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          position: "relative",
          background: transparentBg
            ? "repeating-conic-gradient(#2c2e38 0% 25%, #22242c 0% 50%) 50% / 28px 28px"
            : "#0E1017",
          padding: 18,
        }}
      >
        {showRefSheets && mode !== "prop" ? (
          <div style={{ width: "100%", height: "100%", overflowY: "auto", display: "flex", flexDirection: "column", gap: 14, alignItems: "center" }}>
            <img
              src={`/assets/characters/${charId}/turnaround_sheet.svg`}
              alt={`${charId} turnaround`}
              style={{ maxWidth: "95%", borderRadius: 10, border: "1px solid rgba(216,174,80,0.45)" }}
            />
            <img
              src={`/assets/characters/${charId}/expression_sheet.svg`}
              alt={`${charId} expressions`}
              style={{ maxWidth: "95%", borderRadius: 10, border: "1px solid rgba(216,174,80,0.45)" }}
            />
          </div>
        ) : (
          <div
            style={{
              width: aspect9x16 ? "min(52vh, 540px)" : "100%",
              height: aspect9x16 ? "min(92vh, 960px)" : "100%",
              border: "1px solid rgba(216, 174, 80, 0.4)",
              borderRadius: 12,
              overflow: "hidden",
              boxShadow: "0 18px 50px rgba(0,0,0,0.65)",
            }}
          >
            <KaelSceneCanvas
              mode={mode}
              environmentId={environmentId}
              sceneVariant={sceneVariant === "custom" ? undefined : sceneVariant}
              propGlbUrl={propUrl}
              actors={actors}
              lightingPreset={lightingPreset}
              timeSec={timeSec}
              interactiveOrbit={true}
              transparentBg={transparentBg}
              inkStrength={inkStrength}
              shadowIntensity={shadowIntensity}
              dofStrength={dofStrength}
              gradeStrength={gradeStrength}
              exposure={exposure}
              vfxConfigs={vfxConfigs}
              canvasRefOut={canvasRef}
            />
          </div>
        )}
      </main>
    </div>
  );
};
