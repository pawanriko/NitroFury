# NitroFury — arcade career upgrade plan (A1–A8)

Goal: evolve the single-race prototype into an arcade career racer in the
spirit of Asphalt Legends — garage, coins, car classes, upgrades, career
ladder — while keeping every hard constraint from `docs/CONTRACT.md`:
procedural code-generated assets only, no CDN/logos, ≤7 meshes/car,
<450 draw calls, fixed 120 Hz sim in `(s,d)`, Intel HD 4000 / 6 GB target,
Low/Balanced must stay ≥55 FPS in a 20-car moving race at 900p.

Existing systems to build ON (do not rewrite): 3 circuits with catalog,
20-car AI + passing + DRS, ERS, tyre wear/pits, synthesized audio,
quick-settings persistence (`src/core/settings.js`), results flow.

## New meta layer

### Profile & currency (localStorage `apex-gp.profile.v1`)
- `coins` (soft currency), `xp` + player `level`, `ownedCars[]`,
  `carLevels{}` (upgrade level per car), `careerStars{eventId}`,
  `bestByTrack{}` (best lap per circuit), `claimedLevelRewards[]`.
- Earned: race finish coins by position, near-miss +5, drift meter payout,
  first-finish bonuses, level-up grants. No premium currency in v1
  (a `tokens` field may be stubbed for UI parity but stays 0/unbuyable).
- All economy numbers live in ONE module `src/meta/economy.js` so tuning
  is a single edit; unit-test payout math.

### Cars & classes (src/meta/cars.js)
9 procedural cars in 3 classes, each = chassis variant params
(length, wing size, body style flags) + stat block + paint set:
- **Class D** (starter): Apex Spark (free), Vortex GT, Pulse Mini
- **Class C**: Nimbus S, Orbit RS, Zenit R
- **Class B/A**: Vega Hyperion, Ion Phantom, Solar ApexOne (top)
Stats: `topSpeed, accel, handling, nitro` (Asphalt-style bars, 0–100 scale
mapped onto existing vehicle physics constants, never breaking the
(120 Hz) sim contract; AI uses the same tables scaled by skill).
Each car references existing `createCar` geometry with variant params —
no new meshes per car beyond current ≤7 budget. Locked cars show as
silhouettes in the garage; owned cars get paint picker (existing paint
atlas colors + unlockable finishes).

### Upgrades
Per-car level 1–10; each level raises stats by fixed % steps, costs coins
(scaling curve in economy.js). Stat bars in garage animate to new values.
Upgrade effects are pure multipliers consumed by vehicle step.

### Career mode (src/meta/career.js)
Season ladder of ~12 events across the 3 circuits (laps 1–5, rival pace
ramps, required class gates), each with 3 objectives (finish ≤3rd,
top speed, no-reset) awarding stars. Stars unlock the next tier/event.
Quick Race stays as-is. Time Trial mode: solo, live delta vs best lap,
no AI traffic (ghost replay = recorded `(t,s,d)` samples of personal
best, played back as a translucent car — only if perf gate passes).

### Nitro (replaces ERS presentation, same meter underneath)
- Meter fills from driving fast, drifting (slip > threshold), near-misses.
- **R** deploys: boost torque already exists (`car.boost`); add FOV kick
  (+6° ease), CSS speed-lines overlay, exhaust flame sprites (2 quads),
  wind audio already scales with speed. Perfect-start window (throttle
  within 0.3 s of lights-out) grants instant 30% nitro + launch boost.
- HUD: renamed NITRO bar with two-segment ticks.

### Arcade scoring juice (src/meta/scoring.js)
Near-miss detection (pass within 1.2 m lateral at Δv>15 m/s): +coins,
popup text, whoosh. Drift: sustained slip builds chain multiplier,
payout on clean exit. These feed the HUD ticker + results breakdown.

### Touch controls (src/hud/touch.js)
On-screen left/right halves + gas/brake buttons shown only on touch
devices (pointer: coarse), plus **Auto-accelerate** setting (Touch Drive
style) and steering sensitivity. Must not regress keyboard path.

### Steering sensitivity (explicit requirement)
A dedicated **Steering Sensitivity** slider in Settings (0.5×–1.5×,
default 1.0×), applied as a multiplier on the steering lock in
`src/physics/vehicle.js` (`lock` curve) so it affects keyboard digital
steering immediately, and also scales the touch-steer rate in A6.
Persisted in settings like everything else; HUD/controls screen shows
the shortcut hint (e.g. `[` / `]` live-adjust during a race, saved on
release). Gate: at 0.5× the car turns measurably slower at 150 km/h in
the node sim; at 1.5× faster; default 1.0× reproduces today's feel
exactly (existing lap test must pass unchanged).

### Settings expansion
Persist volume/mute, graphics preset, default camera, racing-line assist
(existing) + steering sensitivity (above), auto-accelerate, touch
buttons on/off, camera shake amount. All sliders functional;
MSAA-tier reload rule kept.

### Graphics upgrades within budget
- Headlight cones (2 additive quads/car, only player + near rivals;
  Neon Bay default-on) replaces nothing, drawn in existing car budget.
- Brake-light glow intensity, nitro flames, wheel LC
  D detail already LOD'd — keep.
- Sky/crowd polish per circuit already done; add trackside
  distance-marker glow at night. **No post-processing chain** (HD 4000).
- Dynamic quality: if frame-time EMA > 22 ms for 4 s on Balanced,
  auto-step pixel scale down one notch (toast in settings), step back
  up after 20 s clean. Guardrailed by the 55 FPS gate.

## Milestones (each ends: tests + build + browser screenshots +
FPS/draw-call numbers + console clean + one commit + push)

- **A1 Economy & profile** — economy.js + profile store + unit tests;
  coins HUD chip; race-end payout wired to results. Gate: payouts correct
  in sim test (finish P1 > P10 > P20).
- **A2 Garage & car select** — garage screen (car cards, stats bars,
  locked silhouettes), buy Spark-out set with coins, selected car used in
  Quick Race/Career; A/S/B/D class gates in setup. Gate: 9 cars render,
  ≤7 meshes/car preserved, draw calls unchanged.
- **A3 Upgrades** — per-car levels 1–10, coin costs, stat recompute
  feeds physics; garage shows before/after. Gate: upgraded car measurably
  faster over 0–200 km/h in node sim.
- **A4 Nitro & scoring** — nitro meter/FX/perfect start, near-miss and
  drift payouts, HUD popups. Gate: sim test shows meter gain/loss;
  60 FPS solo unchanged.
- **A5 Career ladder** — events, stars, tier unlocks, results stars UI.
  Gate: full ladder completable in sim (auto-driver), save survives reload.
- **A6 Touch controls + sensitivity** — buttons + auto-accelerate +
  steering sensitivity slider (keyboard lock multiplier + touch rate,
  `[`/`]` live adjust); portrait layout verified (real small viewport).
  Gate: keyboard path untouched at 1.0×, 0 console errors.
- **A7 Time Trial + ghost** — solo mode, best-lap persistence per track,
  ghost playback if draw-call budget allows (else delta-only fallback).
- **A8 Ship** — dynamic quality governor, settings completion, README +
  captures refreshed, final perf table (all 3 tracks × presets),
  full test + build + preview pass.

## Out of scope

Multiplayer, real-car brands/logos, monetization, weather, damage model,
open-world hub (menu stays a stylized garage backdrop, not a city).
