# CONTRACT — NitroFury binding interfaces

**Status:** v1 approved for M0. Written before any track/vehicle code (plan §0/§17 M0 gate).
**Source spec:** `C:\Users\zecxo\.opencode\plan\f1-racing-game-plan.md` (v2, §16A expanded here).

This document is binding. Units, signs, and module interfaces below are the single
source of truth. Changing any of §2–§5 requires amending this file *and* grepping
every caller (plan §16A) — never silently "fix" a sign in one module.

Mermaid diagrams live in §9. Architecture Decision Records live in §10.

---

## 1. Scope of this contract

- §2 Units and sign conventions (world, car, track, controls, time)
- §3 Track coordinate system `(s, d)` and the circuit sampling API
- §4 Simulation step, vehicle state/control interfaces, AI interface
- §5 Race state machine and race-input/output surface
- §6 Rendering constraints that are contractual (draw calls, exposure, shared assets)
- §7 HUD/audio update rules that are contractual (throttling, gesture init)
- §8 URL parameters, settings storage, screenshot poses
- §9 C4/sequence diagrams · §10 ADRs · §11 Acceptance sign tests

Out of scope here: internal physics formulae (plan §7 gives starting tuning numbers;
the *interface and signs* in §4 are contractual, the tuning constants are not),
visual polish details (M5), and v1.1 features (weather/damage/gamepad ghost — §3 plan).

---

## 2. Units and sign conventions (FIXED — do not improvise)

### 2.1 Scalars

| Quantity | Unit | Notes |
|---|---|---|
| distance, position, speed, acceleration, mass | metres (m), seconds (s), m/s, m/s², kg | **SI everywhere in sim.** |
| angles (yaw, heading, steering) | radians in code | Degrees only in UI text/helpers. |
| speed display | km/h | HUD only: `km/h = m/s × 3.6`. Never store km/h in sim state. |
| race/lap/sector time | seconds (float) in sim | Millisecond formatting is display-only. |
| curvature κ | 1/m, signed | See §2.3. Radius `R = 1/|κ|`. |
| throttle, brake | 0..1 | 0 = released. |
| steering input | −1..+1 | **−1 = full left, +1 = full right** (see §2.4 — the #1 sign trap). |

### 2.2 World space (Three.js)

- Right-handed coordinate system, **+Y up**. Ground plane is XZ. (`three@0.187.0` pinned; `Object3D.rotation.y` semantics as documented for that version.)
- A car's **model is built facing local +Z** (nose at +Z). Car group `rotation.y = yaw (ψ)`.
- Car forward vector on the ground plane: `forward = (sin ψ, 0, cos ψ)`.
- Car **left** vector: `left = up × forward = (cos ψ, 0, −sin ψ)`. For a +Z-facing model in a right-handed Y-up frame, local +X (which rotation about +Y by ψ maps to exactly that vector) is the car's **left** side. Use this formula everywhere; do not hand-derive signs per call site.
- **Positive yaw rate = turning left** (nose rotates toward the car's left). Increasing ψ turns left.
- Track heading at distance `s`: `ψ_track(s) = atan2(T.x, T.z)` where `T` is the unit tangent (§3). Heading error `Δψ = wrapToPi(ψ − ψ_track)`, positive = nose left of track direction.

Sanity check that must hold in code review: facing +Z (ψ=0), pressing steer-right must decrease ψ over time and move the car toward its right-hand side of the road.

### 2.3 Track frame at distance s

- `T(s)` — unit tangent in travel direction, normalised, ground-plane projected then renormalised for (s,d) maths (slope handled by §3 height rule, not by 3D tangents).
- `N_left(s) = up × T(s) = (T.z, 0, −T.x)` — unit vector pointing to the **left of travel**.
- Signed lateral offset: `d = dot(worldPos − centre(s), N_left(s))`. **+d = left of centreline, −d = right of centreline.** Every consumer (walls, pits, AI offsets, minimap) uses this one definition.
- Signed curvature: `κ(s) ≈ dot(dT/ds, N_left(s))`, sampled from the resampled centreline. **κ > 0 = corner turning left.**

### 2.4 Controls (external meaning; modules convert internally)

```text
control = {
  throttle: 0..1,        // W / ↑            (>0 = accelerate)
  brake:    0..1,        // S / ↓            (>0 = brake; held at standstill = reverse, M2+ behaviour)
  steer:    -1..+1,      // A/D or ←/→       (-1 = left, +1 = right)
  shiftUp:   bool pulse, // E / RightShift   (edge: true for exactly the frame it is pressed)
  shiftDown: bool pulse, // Q / LeftShift    (edge)
  drs:       bool pulse, // F                (edge: toggle request; race/vehicle decides if allowed)
  ersDeploy: bool held,  // R                (true while held)
  pitLimiter:bool,       // B toggle; auto-on inside pit lane (M4)
  lookBack:  bool held,  // V
}
```

Internal conversion rule (vehicle module owns this, documents it in code):
steering angle `δ` (road wheels, + = right) is derived from `control.steer`;
yaw response must satisfy §2.2: right input ⇒ yaw rate negative (turning right).
The classic bicycle relation `yawRate ≈ −(v / wheelbase) · tan(δ)` has exactly
that sign — if an arcade model replaces it, the §11 sign tests still bind.

### 2.5 Time

- Sim time advances only in fixed steps (§4). Race clock = accumulated sim time, never `performance.now()`.
- `dt` fixed = `1/120 s` (ADR-003). Rendering uses the latest sim state (no interpolation in v1; add only if judder is observed on 144 Hz, as an ADR amendment).

---

## 3. Track coordinates `(s, d)` and circuit API

### 3.1 Definitions

- Centreline: closed Catmull-Rom spline through author-defined control points, resampled by arc length.
- `trackLength L` (m). `s ∈ [0, L)`, wraps modulo L. Sample spacing **5 m** → `N = ceil(L/5)` samples.
- Per-sample arrays (built once at boot in `track/circuit.js`): centre position `C[i]` (Vector3, incl. Y), tangent `T[i]`, left normal `N[i]`, signed curvature `κ[i]`, half-width `halfW[i]`.
- **Height rule (DECIDED, plan §5's "decide ONE"): a car's ground Y is `centreY(s_nearest)`** — from the spline — for every `|d|` the barrier clamp allows. No separate heightfield governs cars in v1. Terrain *mesh* height is a rendering concern (M5 blends terrain toward spline Y near the track); it never drives physics. Car pitch visual = centreline slope at `s`.
- Per-car progress (for timing/positions, in `race.js`): unwrapped race distance derived from crossing detection on wrapped `s` (forward crossing of 0 ⇒ lap++). Consumers never infer laps from raw wrapped `s` alone.
- Sectors: fixed `s` boundaries (3 sectors, defined in circuit data at M1, exported as constants).

### 3.2 Circuit API (signatures contractual; `out` params avoid allocation)

```js
// All s inputs are metres, wrapped internally. Angles per §2.
// getCentre(s, outVec3Target)        -> out  (interpolated between 5 m samples)
// getTangent(s, outVec3Target)       -> out  (unit, ground-plane)
// getNormalLeft(s, outVec3Target)    -> out  (unit, §2.3)
// getCurvature(s)                    -> number (1/m, + = left corner)
// getHalfWidth(s)                    -> number (m)
// getCentreY(s)                      -> number (m)  [height rule above]
// project(worldPos, hintS, out)      -> out { s, d }  nearest-sample search in a
//                                  local window around hintS (wrap-aware), then
//                                  d = dot(worldPos-centre, N_left). hintS is the
//                                  car's previous s (null only at spawn).
// headingAt(s)                       -> number (radians, atan2(T.x, T.z))
// Exports: SAMPLE_STEP_M = 5, trackLength, sampleCount, sectorBoundaries[]
```

Rules: circuit.js must not import race/ai/hud. It may import core/rng and three math
types only. No per-call allocations in get*/project (caller-owned `out` objects).

### 3.3 Surfaces by d (starting definitions, M1/M2 tune — boundaries contractual)

| Region | Condition | Surface tag |
|---|---|---|
| Asphalt | `|d| ≤ halfW(s)` | `asphalt` (grip ×1.0 plan §7) |
| Kerb and runoff | outside edge line, inside barrier | `asphalt` (normal grip, no penalty) |
| Barrier | `|d| ≥ barrierD(s) = halfW + margin` (margin authored, ≳3 m) | wall clamp (§4.3) |
| Pit lane | within pit s-range and pit d-range (M4, plan §9) | `pitlane` (limiter zone) |

Surface determination is a circuit/race query (`surfaceAt(s, d)`), consumed by vehicle physics — physics never computes `|d| ≤ halfW` itself.

---

## 4. Simulation step, vehicle and AI interfaces

Career extension: optional `car.tune` contains dimensionless speed, acceleration,
handling and nitro multipliers (identity for starter). `control.sensitivity`
scales player steering lock only, default 1. `ers` powers the Nitro HUD.
Race may own scoring and solo trial samples. Storage keys remain v1 with
additive fields and backwards-compatible defaults.

### 4.1 Fixed-step loop (ADR-003, binding)

```text
per rendered frame:
  sample input once -> control struct (pulses consumed this frame)
  accumulator += min(frameDt, 0.1)          // spiral-of-death guard: excess time is DROPPED
  while accumulator >= DT (1/120):
     step(input-for-this-frame, DT)         // order: AI controls -> vehicle steps -> race events
     accumulator -= DT
  render latest sim state; HUD per §7; audio params per frame (not per substep)
```

Step order inside one tick: (1) compute AI controls for all AI cars from pre-step
snapshot, (2) step player + AI vehicles, (3) project all cars to (s,d), apply
surface/wall rules (§4.3), (4) race module consumes crossings (sectors/laps/pits/DRS lines).

### 4.2 Vehicle state and control (shared by player and AI — same physics, plan §8)

Mandatory state fields (names indicative; units/signs binding):

```text
pos: Vector3 (world, metres)     yaw: number (rad, §2.2)
vel: Vector3 (world m/s, XZ used; Y derived from §3 height rule)
speed: number (signed m/s along forward)    // display km/h = |speed|*3.6 at HUD only
s, d: numbers (from project(), §3)          hintS for next project()
gear: int 1..8 (0 = reverse, -1? documented in vehicle.js at M2 — pick 0=rev and stick to it)
rpm, engineOn, manualGearbox: bool latched on first manual shift; auto resumes on reset-to-auto command
steerVisual: number (road-wheel angle for rendering front wheels)
wheelAngle: number (accumulated, radians; render spin = wheelAngle)
drsAvailable: bool (entitlement, race-owned)   drsOpen: bool (actual wing state, vehicle-owned)
ers: 0..100 (%)                                 compound: 'S'|'M'|'H'
tyreWear: Float32Array(4) 0..1                 surface: tag from §3.3
ghostUntil: sim-time (post-reset car-car immunity, plan §7)
```

`stepVehicle(state, control, env, dt)` where `env` is the read-only query surface
(circuit §3.2 + surfaceAt + constants) injected by main.js — vehicle.js does not
import circuit.js directly (dependency rule §4.5). Gearbox: auto until first
shift pulse latches manual (plan §7); DRS request only opens wing if
`drsAvailable && speed > 100 km/h && brake == 0 && inZone` — entitlement is
computed by race.js, actuation by vehicle.js, HUD reads both (§5, §7).

### 4.3 Track-relative collision rule (tunneling-proof, ADR-002)

Every tick after motion integration: `project(pos, hintS)` → if `|d| > barrierD(s)`:
clamp `d` to the barrier, remove the outward normal velocity component, apply
speed loss + impact event (sparks/thud downstream of M2), set `pos` back from
`s,d`. At 330 km/h and dt=1/120 a car moves ≈0.76 m/step, so a per-step clamp
cannot tunnel. Car-car collision (M2+): oriented-rectangle approx in XZ using
pos/yaw, push-apart along the separator, exchange normal velocity component ×
restitution <1, yaw nudge ∝ impact; skipped while either car is in ghost time.

### 4.4 AI interface (plan §8)

```text
precompute (per grip state, in ai/opponents.js at M3):
  speedProfile[i]  // m/s at sample i: vCurve = sqrt(ayMax/max(|κ|,eps)) capped,
                   // then BACKWARD braking pass, then forward accel pass (§8)
  racingLineD[i]   // lateral offset (m, §2.3 signs), apex-biased + smoothed
computeControl(aiState, track, raceSnapshot, outControl)  // pure pursuit:
  target = line point at s + clamp(|speed|*0.9, 15, 120) + personality offset
  steer from heading error to target; throttle/brake vs speedProfile lookahead
```

AI must emit the same `control` struct as §2.4. No rubber-banding (plan §8).
Stuck recovery: `|speed| < 2 m/s` for 3 s sim-time while throttle > 0.5 ⇒
reset-to-line via the shared reset path (§4.2 ghost applies).

### 4.5 Module dependency rules (no cycles)

```text
core (rng, input, settings, engine)  <-  track/circuit  <-  physics/vehicle
track/circuit  <-  ai/opponents  <-  game/race  <-  main (wiring only)
car/*, track/environment, camera/*, hud/*, audio/*  <-  rendered by main/loop, read state, never write sim state
```

- `track/circuit.js` imports only core + three math. `physics/vehicle.js` imports core only (env injected). `ai/` imports track query types + core. `game/race.js` imports track queries + core. HUD/audio/camera are read-only consumers of state.
- `Math.random` is **banned in all of `src/`** (grep-auditable). All randomness via `core/rng.js` (mulberry32, `createRng(seedUint32)` → `{ next(), range(min,max), int(min,max) }`); separate instances for sim vs cosmetic so replays/captures stay deterministic where it matters.

---

## 5. Race state machine and surface

Global states owned by `game/race.js` (plan §4): `MENU → GRID → LIGHTS → RACING → PAUSED → FINISHED`.
`PAUSED` stores the previous state and resumes into it. `PITSTOP` is a per-car flag on vehicle state, never a global state. Attract mode (MENU): player car driven by AI control (§4.4) until any player input pulse/held control appears; audio stays silent until first gesture anyway (§7).

Race owns and exposes (HUD/AI read-only): `state`, per-car `drsAvailable` (zone +
1 s entitlement evaluated at detection s-lines), lap/sector timing results,
standings order + gaps (seconds, from race-distance deltas ÷ speed — never
Euclidean distance), pit state per car. Vehicles/AI never compute laps or
entitlement themselves.

---

## 6. Rendering constraints (contractual, plan §6/§13/§14)

- **Exposure path, exactly once** (in `core/engine.js`): `renderer.toneMapping = THREE.ACESFilmicToneMapping`, `renderer.outputColorSpace = THREE.SRGBColorSpace` (names verified against pinned `three@0.187.0` at M2 coding time), `toneMappingExposure` set once. No other file touches these.
- Renderer creation wrapped in try/catch at boot → `#webgl-error` overlay (index.html) with hardware-acceleration guidance. Never a silent black canvas.
- **Draw-call budget:** total < 450 at grid start (`renderer.info.render.calls`, Tab overlay). Cars ≤ 7 meshes each (merged body 1–2 + 4 shared-geometry wheels + 1 DRS flap) ⇒ ≤140 for 20 cars; shared geometries/materials; environment instanced/merged (§14 plan). Shadow casting: player car + cars within ~100 m only.
- **No post-processing in the core path** (ADR-005). ACES + fog + one shadow-casting directional light (frustum follows player, ~120 m) is the v1 look.
- Procedural CanvasTextures only, generated at boot through one textures helper (road anisotropy ≥4). No external assets, no CDN, no network fetches at runtime.
- No per-frame allocations in the sim loop (reuse Vector3/control/state scratch objects). Render loop may allocate only at load/config changes.

## 7. HUD and audio update rules (contractual, plan §11/§12)

- HUD is DOM+CSS; minimap is a 2D canvas fed from (s,d) of all cars (outline path precomputed from samples at boot).
- Throttling: speed/gear/RPM text writes only when the rounded displayed value changes; timing tower + tyre bars ≤ 5 Hz or on order change; popups event-driven from race.js. If it writes DOM every frame unconditionally, it's a bug (§14).
- HUD speed = `|speed| × 3.6` rounded; gear shows `R` for reverse gear value (§4.2 document choice), `N` only if vehicle docs define it — no hidden states.
- Audio: `AudioContext` created/resumed only inside a user-gesture handler. `audio.setEngine(rpm, load01)` called per rendered frame with `setTargetAtTime` smoothing (plan §12 chain). Mute/volume persist via settings (§8).

## 8. URL parameters, settings, screenshot poses

Defined now so M0's `?shot=` hook doesn't get reinvented later:

```text
?shot=chase|cockpit|wide|grid|hud   pose camera + place player car for a still
?at=<metres>                        s-position for ?shot= (default: start straight)
?paused=1                           freeze sim after posing (screenshot stills)
?quality=high|med|low               override preset for the session
?seed=<uint32>                      sim RNG seed (deterministic captures)
```

Screenshot pose definitions (implemented M0, refined per milestone): `chase` =
default chase cam behind player at `at`; `cockpit` = driver head position;
`wide` = elevated trackside framing player at `at`; `grid` = main-straight
grid view (meaningful from M1/M3); `hud` = chase + full HUD visible (default
viewport, never zoomed screenshots of HUD).

Settings storage: `localStorage` key `apex-gp.settings.v1`, fields
`{ quality: 'high'|'med'|'low', volume: 0..1, muted: bool, defaultCamera: string, racingLineAssist: bool }`, read at boot in `core/settings.js`, defaults per plan §21, versioned key — bump suffix on schema change.

---

## 9. Diagrams (C4 + frame sequence, from architecture-designer skill)

```mermaid
flowchart LR
  Player["Player (keyboard/gamepad)"]
  Browser["Browser (WebGL2, WebAudio)"]
  Game["F1 Game (Three.js + Vite)"]
  Player -->|"input"| Browser
  Browser --> Game
  Game -->|"render + HUD + audio"| Browser
```

```mermaid
flowchart TB
  subgraph Game["f1-game (single-page app)"]
    Input["core/input.js"]
    Sim["physics/vehicle.js + ai/opponents.js (fixed 120Hz)"]
    Race["game/race.js (state, timing, pits)"]
    Track["track/circuit.js ((s,d) API)"]
    Render["car/ + track/environment.js + camera/ (Three.js)"]
    HUD["hud/ (DOM) + minimap (2D canvas)"]
    Audio["audio/engine-audio.js (WebAudio)"]
  end
  Input --> Sim
  Track --> Sim
  Race --> Sim
  Sim --> Render
  Race --> HUD
  Sim --> Audio
```

```mermaid
sequenceDiagram
  participant In as Input
  participant Sim as Fixed-step sim (120Hz)
  participant Race as Race state
  participant Ren as Renderer
  participant HUD as DOM HUD
  In->>Sim: sampled controls
  Sim->>Sim: vehicle + AI steps (accumulator)
  Sim->>Race: (s,d) crossings: sectors, laps, pits, DRS lines
  Race->>HUD: tower 4Hz, popups on event
  Ren->>Ren: draw (merged/instanced scene)
  Sim->>HUD: speed/gear/minimap
```

## 10. Architecture Decision Records

### ADR-001: Three.js + Vite + plain JS, npm-pinned, no CDN/TypeScript
- **Status:** Accepted (v2 plan, 2026-12-13).
- **Context:** Must run offline from source, be reproducible on Windows, and use APIs the coding model knows. Three r150+ changed colour/output APIs; CDN/import-map setups drift.
- **Decision:** `three@0.187.0` + `vite@8.4.2` exact-pinned in `package.json`, `base: './'` in `vite.config.js`, plain ES modules, no TypeScript in v1.
- **Consequences:** (+) Deterministic tooling, works under any subpath. (−) API must be checked against the pinned version's docs at coding time; engine requirement Node ≥20.19 (Vite 8).

### ADR-002: (s,d) track coordinates are primary for gameplay
- **Status:** Accepted.
- **Context:** Walls, pits, timing, AI and minimap all need track-relative logic; world-only physics at 330 km/h (≈92 m/s, 0.76 m per 120 Hz step, ≈1.5 m per 60 fps frame) tunnels through barriers.
- **Decision:** Project every car to (s,d) every tick (§3/§4.3); world transform is for rendering/collision pairs only.
- **Consequences:** (+) Robust clamps, timing and AI by construction. (−) "Free driving" is always interpreted track-relative; off-track freedom is bounded by barrierD — acceptable for a circuit game.

### ADR-003: Fixed 120 Hz simulation, seeded RNG
- **Status:** Accepted.
- **Context:** Variable dt makes physics frame-rate dependent and captures non-reproducible; AI/lights need controlled randomness.
- **Decision:** dt = 1/120 accumulator with 0.1 s clamp (§4.1); mulberry32 via `core/rng.js`; `Math.random` banned in `src/`.
- **Consequences:** (+) Stable handling at all refresh rates, deterministic screenshot poses with `?seed=`. (−) No render interpolation in v1 — possible judder on 144 Hz+ panels, revisit only with evidence.

### ADR-004: DOM HUD + 2D-canvas minimap, throttled updates
- **Status:** Accepted.
- **Context:** Broadcast HUD needs crisp tabular text; per-frame DOM writes for 20 tower rows are a real perf cost.
- **Decision:** DOM+CSS HUD, canvas minimap, update rules §7.
- **Consequences:** (+) Cheap, legible, easy to restyle. (−) HUD layout is CSS work; keep panels flat/simple per plan §11.

### ADR-005: No post-processing in the core path; merged/instanced geometry
- **Status:** Accepted.
- **Context:** Reference build's raymarched sky alone cost ~4 ms/frame at 1080p; 20 naively-cloned cars would exceed the whole draw-call budget (plan §23 finding 1).
- **Decision:** v1 look = ACES + fog + one shadow light; geometry merged/instanced (§6); any post pass must be measured and earn its milliseconds on High only.
- **Consequences:** (+) FPS headroom where it matters (chase cam). (−) Less cinematic glow until M5/M7 proves budget headroom.

## 11. Acceptance sign tests (run at M1/M2, record results in README)

1. **Steer sign:** from standstill heading +Z, hold D (right) while moving: yaw decreases, car drifts to −d side. Hold A: mirror image.
2. **Track frame:** place car at centre(s)+left 3 m (world offset along `N_left`): `project()` returns `d ≈ +3`. Right 3 m ⇒ `d ≈ −3`.
3. **Curvature sign:** on an authored left-hand corner, samples report κ > 0; right-hand corner κ < 0.
4. **Lap wrap:** crossing s = L→0 forward increments lap exactly once; reversing across the line decrements/errors explicitly (race.js documents behaviour; no double-count).
5. **Wall clamp:** drive sideways into barrier at speed: car stays |d| ≤ barrierD, loses speed, no NaN positions over 10 s of grinding.
6. **HUD units:** at speed 27.78 m/s the HUD reads 100 km/h.

## 12. Change process

To change anything in §2–§8: edit this file first, add/amend an ADR in §10 if the
decision itself changes, grep all call sites of the changed symbol, re-run §11 tests,
and note the change in the commit message. Code that contradicts this file is a bug
in the code, not in the contract — fix the code (or amend the contract deliberately).
