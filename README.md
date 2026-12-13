# NitroFury — browser racing game

**▶ Play live: https://nitrofury.vercel.app**

A procedural 3D Formula-style racing game in the browser (Three.js + Vite).
Every car, circuit, texture and sound is generated in code — no asset files,
no network requests at runtime.

**Three circuits, 20 cars, career progression.** Select Red Mesa (desert sunset, 4.73 km),
[Pine Ridge](docs/pine.png) (alpine morning, 5.02 km) or
[Neon Bay](docs/bay.png) (city after dark, 4.77 km) from the main menu.
Kerbs and runoff retain normal grip with no warnings or penalties. Barriers still stop the car.
Choose 3, 5, 10 or 24 laps,
your grid position, opponents' pace and two tyre compounds in Race setup.
The default is a five-lap race from P10. Try Rookie pace for learning the circuit.
See [the contract](docs/CONTRACT.md) for coordinate and simulation conventions.

Earn coins and XP from finishes, close passes and drifts. Spend them in the
[garage](docs/garage.png) on 9 cars (Class D/C/B/A), paints and level 1–10
upgrades; progress through the 12-event Career ladder for stars; set best
laps in Time Trial with a translucent ghost of your best run. Launch with a
perfect start for instant nitro, hold **R** to boost, hold **Space** to drift.

![Racing at Neon Bay](docs/chase.png)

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

20 moving cars, 4.5-second samples after lights out in the windowed browser.
Not full-race averages; numbers vary with machine load.

| Preset | 3D buffer | Average FPS |
|---|---|---:|
| Original Low (before update) | 1920 × 1080 | 38.5 |
| Balanced (default) | 1600 × 900 | 48–60 |
| Performance | 1280 × 720 | 46–60 |

The two lighter presets scale the 3D scene only. Medium and High enable
shadows. On Balanced, a governor steps the render scale down automatically
if frame time stays above 22 ms, and back up when it recovers.
Captures: [menu](docs/menu.png), [chase](docs/chase.png), [cockpit](docs/cockpit.png),
[garage](docs/garage.png), [wide](docs/wide.png), [grid](docs/hud.png).

## Controls

- W/↑ accelerate, S/↓ brake then reverse, A/D or ←/→ steer. Wait for lights out.
- Q/E downshift/upshift and engage manual. Hold X for half a second to
  recenter, stop and restore automatic shifting. This invalidates the best-lap attempt.
- F toggles DRS above 100 km/h if within one second at a detection line.
  Brake to close. Hold R for nitro boost. Braking, drifting and close
  passes refill nitro; hold Space while steering to drift for style coins.
- B requests or cancels a pit stop. Request before the final 220 m of a lap.
  The car automatically enters the pit lane, changes tyres in 2.5 s and rejoins.
- C cycles chase, cockpit and T-cam. Hold V to look back. L toggles the
  racing line (green: clear, yellow: near target speed, red: brake).
- `[` / `]` adjust steering sensitivity (0.5×–1.5×, saved). Settings also
  offer auto-accelerate and on-screen touch buttons on mobile.
- P or Esc pauses, M mutes, hold Tab for frame and simulation stats.

For stills use `?shot=wide&at=200&paused=1` (also chase, cockpit, hud, grid;
`at` is metres along the lap). Run `node --test` for the digital-input lap,
sector timing, economy/upgrades/career rules and the simulated five-lap race
with DRS and pit stops.

## Milestones

M0 skeleton+greybox → M1 circuit+timing → M2 car+physics → M3 AI (9→19 gate) →
M4 race systems → M5 environment → M6 audio+cameras → M7 polish/ship →
A1 economy → A2 garage/cars → A3 upgrades → A4 nitro/scoring → A5 career →
A6 touch/sensitivity → A7 time trial/ghost → A8 ship. See
[docs/ASPHALT_PLAN.md](docs/ASPHALT_PLAN.md). Weather, damage and multiplayer
are outside this build.
