# APEX GP (working title) — F1-style browser racing game

A procedural 3D Formula-style racing game in the browser (Three.js + Vite).
Every car, circuit, texture and sound is generated in code — no asset files,
no network requests at runtime.

**Three circuits, 20 cars.** Select Red Mesa (desert sunset, 4.73 km),
[Pine Ridge](docs/pine.png) (alpine morning, 5.02 km) or
[Neon Bay](docs/bay.png) (city after dark, 4.77 km) from the main menu.
Kerbs and runoff retain normal grip with no warnings or penalties. Barriers still stop the car.
Choose 3, 5, 10 or 24 laps,
your grid position, opponents' pace and two tyre compounds in Race setup.
The default is a five-lap race from P10. Try Rookie pace for learning the circuit.
See [the contract](docs/CONTRACT.md) for coordinate and simulation conventions.

![Racing at Red Mesa](docs/chase.png)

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

Red Mesa, 20 moving cars, 4.5 seconds from one second after lights out,
windowed browser with simulated 1920 × 1080 sizing. Not full-race averages.

| Preset | 3D buffer | Average FPS |
|---|---|---:|
| Original Low (before update) | 1920 × 1080 | 38.5 |
| Balanced (default) | 1600 × 900 | 55.8 |
| Performance | 1280 × 720 | 59.5 |

The two lighter presets scale the 3D scene only. Medium and High enable shadows.
Captures: [menu](docs/menu.png), [chase](docs/chase.png), [cockpit](docs/cockpit.png),
[wide](docs/wide.png), [grid](docs/hud.png).

## Controls

- W/↑ accelerate, S/↓ brake then reverse, A/D or ←/→ steer. Wait for lights out.
- Q/E downshift/upshift and engage manual. Hold X for half a second to
  recenter, stop and restore automatic shifting. This invalidates the best-lap attempt.
- F toggles DRS above 100 km/h if within one second at a detection line.
  Brake to close. Hold R for battery boost. Braking recovers energy.
- B requests or cancels a pit stop. Request before the final 220 m of a lap.
  The car automatically enters the pit lane, changes tyres in 2.5 s and rejoins.
- C cycles chase, cockpit and T-cam. Hold V to look back. L toggles the
  racing line (green: clear, yellow: near target speed, red: brake).
- P or Esc pauses, M mutes, hold Tab for frame and simulation stats.

For stills use `?shot=wide&at=200&paused=1` (also chase, cockpit, hud, grid;
`at` is metres along the lap). Run `node --test` for the digital-input lap,
sector timing and simulated five-lap race with DRS and pit stops.

## Milestones

M0 skeleton+greybox → M1 circuit+timing → M2 car+physics → M3 AI (9→19 gate) →
M4 race systems → M5 environment → M6 audio+cameras → M7 polish/ship → M8 stretch.
M7 is the single-player release. Weather, damage, ghosts and multiplayer are outside this build.
