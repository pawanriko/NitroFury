# APEX GP (working title) — F1-style browser racing game

A procedural 3D Formula-style racing game in the browser (Three.js + Vite).
Every car, circuit, texture and sound is generated in code — no asset files,
no network requests at runtime.

**Status: M0 — Red Mesa, 1.44 km closed practice loop.** Keyboard handling prototype.
See `docs/CONTRACT.md` for the approved coordinate and simulation conventions and
`C:\Users\zecxo\.opencode\plan\f1-racing-game-plan.md` (v2) for the full spec.

## Run (once dependencies are installed)

Requires Node `^20.19.0 || >=22.12.0` (developed on Node 26) and WebGL2.

```powershell
npm.cmd install   # Windows/PowerShell note: use npm.cmd if npm.ps1 is blocked by execution policy
npm.cmd run dev   # prints a localhost URL, usually http://localhost:5173
npm.cmd run build
npm.cmd run preview
```

## Test machine

| Item | Value |
|---|---|
| CPU | Intel Core i5, 3rd generation |
| GPU | Integrated Intel HD Graphics 4000 |
| RAM | 6 GB DDR3 |
| Display | 1920 × 1080, 60 Hz |

Low is the default: pixel ratio 1, no post-processing or shadow maps.
M0 chase check: 60 FPS over 4.5 s at a 1920 × 1080 drawing buffer in the
windowed in-app browser, 10 calls and 14,052 triangles. No console errors.
Single-car sample only. Captures: [chase](docs/chase.png), [cockpit](docs/cockpit.png),
[wide](docs/wide.png), [HUD](docs/hud.png).

## M0 controls

W/↑ accelerate, S/↓ brake then reverse, A/D or ←/→ steer, C switches chase and
cockpit, X recenters at rest, hold Tab for frame and simulation stats.
For stills use `?shot=wide&at=200&paused=1` (also chase, cockpit, hud, grid;
`at` is metres along the lap). Run `node --test` for the lap check.

## Milestones

M0 skeleton+greybox → M1 circuit+timing → M2 car+physics → M3 AI (9→19 gate) →
M4 race systems → M5 environment → M6 audio+cameras → M7 polish/ship → M8 stretch.
Each milestone ends with screenshots + fps/draw-call numbers + clean console + a commit.
