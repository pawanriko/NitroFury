<p align="center">
  <img src="https://capsule-render.vercel.app/api?type=waving&color=gradient&height=150&section=header&text=NitroFury&fontSize=56&fontColor=ffffff&animation=fadeIn&fontAlignY=36" width="100%"/>
</p>

<p align="center">
  <img src="https://readme-typing-svg.demolab.com?font=Fira+Code&size=17&pause=900&color=FF643E&center=true&vCenter=true&width=560&lines=20+cars.+3+circuits.+1+champion.;Coins,+garage,+career+%26+nitro;Smooth+60+FPS+on+integrated+graphics" alt="NitroFury highlights"/>
</p>

<p align="center">
  <img src="docs/anim/dots.gif" alt="Animated loading dots" height="28"/>
</p>

A browser arcade racer that runs entirely in code — every car, circuit, texture and sound is generated procedurally at runtime. No asset files, no network requests, no installs. Race 20 cars across three circuits, earn coins, build your garage, climb the career ladder.

**▶ Play live: [nitrofury.vercel.app](https://nitrofury.vercel.app)**

![NitroFury gameplay at Neon Bay](docs/anim/hero.gif)

<p align="center"><b>🏁 Main screenshot</b> — Neon Bay night race with nitro flames (animated)</p>

[![Live Demo](https://img.shields.io/website?url=https%3A%2F%2Fnitrofury.vercel.app&label=Live%20Demo)](#)
[![Three.js](https://img.shields.io/badge/Three.js-0.187.0-black?logo=three.js)](https://threejs.org/)
[![Vite](https://img.shields.io/badge/Vite-8.4.2-646CFF?logo=vite)]()
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

---

## Table of Contents

- [✨ Features](#-features)
- [🎞️ Gameplay Workflow](#️-gameplay-workflow)
- [📸 Screenshots](#-screenshots)
- [🛠 Tech Stack](#-tech-stack)
- [📋 Prerequisites](#-prerequisites)
- [🚀 Run Locally](#-run-locally)
- [🏁 Tracks & Modes](#-tracks--modes)
- [🎮 Controls](#-controls)
- [⚡ Performance](#-performance)
- [📁 Project Structure](#-project-structure)
- [🧪 Testing](#-testing)
- [📝 License](#-license)

---

## ✨ Features

- **20-car grid racing:** 19 AI opponents with precomputed racing lines, braking zones, overtaking and contact — plus guided pit stops with tyre changes.
- **Coins, XP & levels:** Finish position, first-clear bonuses, close passes and drift chains all pay out. Level-ups grant bonus coins.
- **Garage with 9 cars:** Class D/C/B/A racers (Apex Spark → Solar ApexOne), 10 paints, locked silhouettes, and stat bars for Speed / Acceleration / Handling / Nitro.
- **Upgrades:** Every car levels 1–10 with scaling coin costs. Upgrades measurably change acceleration, top speed, grip and nitro capacity.
- **Nitro system:** Perfect launch for an instant boost, hold `R` to burn nitro with an FOV kick and exhaust flames. Nitro refills from speed, drifting, braking and close passes.
- **Career ladder:** 12 events across all circuits and classes. Earn up to 3 stars per event (Top 3 · Speed target · No reset) — 36 stars to fully clear the season.
- **Time Trial:** Solo laps against your saved best, with delta popups and a translucent ghost of your best run on track and minimap.
- **Three living circuits:** Desert sunset at Red Mesa, alpine morning at Pine Ridge, and a neon night street race at Neon Bay — each with its own skyline, kerbs and DRS zones.
- **Fully procedural:** Cars, circuits, grandstands, trees, city skylines, liveries and even the engine audio are generated in code. Zero asset downloads.
- **Built to run anywhere:** Dynamic resolution governor, LOD cars, chunk-culled scenery and 4 graphics presets keep it smooth on weak integrated GPUs.

---

## 🎞️ Gameplay Workflow

![NitroFury flow: menu, garage, race, cockpit](docs/anim/workflow.gif)

1. **Pick your circuit** — Red Mesa, Pine Ridge or Neon Bay from the menu cards.
2. **Build your ride** — Open the Garage, buy a car, pick a paint, spend coins on upgrades.
3. **Race** — Perfect-launch at lights-out, chain drifts and close passes for nitro and coins, pit when tyres fade.
4. **Live the cockpit** — Switch cameras mid-race (`C`), chase rivals in first person.

---

## 📸 Screenshots

| | |
|---|---|
| <img src="docs/menu.png" width="100%"><br><b>🏠 Main Menu</b> — pick a circuit, jump into Garage, Career or Time Trial | <img src="docs/garage.png" width="100%"><br><b>🔧 Garage</b> — 9 cars across Class D–A, paints and Level 1–10 upgrades |
| <img src="docs/cockpit.png" width="100%"><br><b>🎥 Cockpit View</b> — onboard halo camera with the full racing line ahead | <img src="docs/chase.png" width="100%"><br><b>🏎️ Chase View</b> — live HUD: position tower, minimap, nitro meter and tyre life |
| <img src="docs/bay.png" width="100%"><br><b>🌃 Neon Bay</b> — night street circuit with skyscrapers and neon barriers | <img src="docs/pine.png" width="100%"><br><b>🌲 Pine Ridge</b> — alpine circuit under pine forests and mountain peaks |
| <img src="docs/wide.png" width="100%"><br><b>📷 Wide Camera</b> — Red Mesa sweeper with grandstands and racing-line arrows | <img src="docs/anim/workflow.gif" width="100%"><br><b>🎞️ Animated Workflow</b> — menu → garage → race → cockpit in motion |

---

## 🛠 Tech Stack

| Layer | Technology |
|---|---|
| **Language** | Plain JavaScript (ES modules, no TypeScript) |
| **3D Engine** | Three.js 0.187.0 (pinned) |
| **Build Tool** | Vite 8.4.2 (pinned) |
| **Simulation** | Fixed 120 Hz timestep, `(s, d)` track coordinates, SI units |
| **Audio** | WebAudio synthesized engine / wind / skid / grid beeps — no audio files |
| **Persistence** | `localStorage` — settings, profile, coins, cars, stars, best laps |
| **Deployment** | Vercel (static), auto-deploys on every GitHub push |

---

## 📋 Prerequisites

Before you start, make sure you have:

1. **Node.js** 20.19+ (developed on Node 26) — [nodejs.org](https://nodejs.org/)
2. A modern browser with **WebGL2** enabled
3. That's it — no environment variables, no accounts, no backend

---

## 🚀 Run Locally

### Step 1: Clone the repository

```bash
git clone https://github.com/pawanriko/nitrofury.git
cd nitrofury
```

### Step 2: Install dependencies

```bash
npm install
```

> **Windows/PowerShell note:** if `npm.ps1` is blocked by execution policy, use `npm.cmd` instead.

### Step 3: Start the dev server

```bash
npm run dev
```

Open the printed URL (usually `http://localhost:5173`) and hit **START RACE**.

### Production build & preview

```bash
npm run build    # outputs dist/
npm run preview  # serves the production build locally
```

### Useful URL parameters

| Parameter | Values | Purpose |
|---|---|---|
| `?track=` | `mesa` \| `pine` \| `bay` | Pick a circuit |
| `?quality=` | `fast` \| `low` \| `med` \| `high` | Graphics preset (Performance / Balanced / Medium / High) |
| `?shot=chase\|cockpit\|wide\|grid\|hud` | — | Pose the camera/car for stills (add `&at=<metres>&paused=1`) |
| `?seed=` | uint32 | Deterministic simulation |

---

## 🏁 Tracks & Modes

| Circuit | Setting | Length |
|---|---|---|
| **Red Mesa** | Desert sunset | 4.73 km |
| **Pine Ridge** | Alpine morning | 5.02 km |
| **Neon Bay** | City after dark | 4.77 km |

| Mode | Description |
|---|---|
| **Quick Race** | 3–24 laps vs 19 AI, your grid slot, pace and tyre compounds |
| **Career** | 12-event ladder with star objectives and class gates |
| **Time Trial** | Solo laps vs your ghost; best lap saved per circuit |

Kerbs and runoff keep full grip — no warnings, no slowdowns, no penalties. Only the barrier wall stops you.

---

## 🎮 Controls

| Key | Action |
|---|---|
| `W` / `↑` | Accelerate |
| `S` / `↓` | Brake, then reverse |
| `A` `D` / `←` `→` | Steer |
| `R` (hold) | Nitro boost |
| `Space` (hold) | Drift while steering |
| `F` | DRS (when the HUD shows `F · DRS`) |
| `B` | Request / cancel pit stop |
| `Q` / `E` | Manual downshift / upshift |
| `C` | Camera: chase → cockpit → T-cam |
| `V` (hold) | Look back |
| `[` `]` | Steering sensitivity (0.5×–1.5×, saved) |
| `L` | Racing line assist |
| `X` (hold) | Reset to track, restore auto gearbox |
| `Esc` / `P` | Pause |
| `M` | Mute |
| `Tab` (hold) | FPS / draw-call debug overlay |

Touch devices get on-screen buttons, and **Auto-accelerate** can be enabled in Settings.

---

## ⚡ Performance

Developed and measured on a modest machine — the game is tuned to stay playable there:

| Item | Value |
|---|---|
| CPU | Intel Core i5, 3rd generation |
| GPU | Integrated Intel HD Graphics 4000 |
| RAM | 6 GB DDR3 |
| Display | 1920 × 1080, 60 Hz |

20-car moving race samples (4.5 s after launch; numbers vary with machine load):

| Preset | 3D buffer | FPS |
|---|---|---:|
| Balanced (default) | 1600 × 900 | 52–58 |
| Performance | 1280 × 720 | 57–59 |

The lighter presets scale the 3D scene only — the HUD stays native resolution. Medium/High enable shadows. On Balanced, a governor automatically steps the render scale down if frame time stays high, and back up when it recovers.

---

## 📁 Project Structure

```
src/
  core/       engine, input, settings, seeded RNG
  track/      circuit catalog + sampling, sky/road, scenery, racing-line guide
  physics/    vehicle simulation (gearbox, grip, nitro, barriers)
  ai/         speed profiles + opponent driving
  car/        procedural chassis, liveries, LOD tiers
  camera/     chase / cockpit / T-cam / menu cameras
  game/       race state machine, timing, pits, DRS
  meta/       economy, cars, upgrades, career, scoring, time-trial ghost
  hud/        DOM HUD, minimap, garage, touch controls, track picker
  audio/      fully synthesized engine & effects
  fx/         impact sparks
test/         node:test suites (lap, timing, economy, career, upgrades)
docs/         contract, upgrade plan, captures
```

---

## 🧪 Testing

```bash
node --test
```

The suite covers a complete digital-input lap, runoff grip parity, sector timing, mid-lap spawn handling, the full 20-car five-lap race simulation (DRS overtake + exactly one pit stop per car), economy payouts, garage purchases, upgrade effects, career completion and steering sensitivity.

---

## 📝 License

This project is open-source and available under the [MIT License](LICENSE).

<p align="center">
  <img src="https://capsule-render.vercel.app/api?type=waving&color=gradient&height=80&section=footer" width="100%"/>
</p>
