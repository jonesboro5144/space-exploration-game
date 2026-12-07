# BEACONKEEPER — Relight the Far Reaches

[![make.fun](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/jonesboro5144/space-exploration-game/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/jonesboro5144/space-exploration-game/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)

Pilot the survey tender **SS Lumen** from **Lantern Station** and relight
seven dead beacons across one star system before the eight-minute
expedition clock runs out, built for the
[make.fun "Make the best space exploration game" bounty](https://make.fun/bounty/best-space-exploration-game-20261204-1200).
Top-down 2D canvas, no libraries, no network: open `game/index.html` in a
desktop browser and fly.

- **The loop**: thrust (inertia + drift) → fly to a beacon world → scan
  (Space) → dock (E) → harvest the resource cache → the findings log
  records the discovery → return to Lantern Station to bank crystal,
  refuel and repair.
- **The decisions**: fuel burns on thrust only, so drifting is free;
  further worlds are richer but costlier; asteroids damage the hull,
  solar flares limit thrust, and gravity wells pull the ship off course.
- **The feel**: thruster flame and trail, a scan pulse that answers, a
  docking latch that lands, and a synthesised engine hum that follows
  your speed.
- **Controls**: WASD or arrows to thrust, Shift to brake, click a planet
  or waypoint to plot a route, Space to scan, E to dock, P to pause,
  R to restart, M to mute. Add `?seed=7` to replay the screenshot scenes.

## Play it

```sh
node serve.ts
# open http://localhost:8080
```

## Layout

- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to
  `/output` and writes `dossier.json`.
- `game/` — the playable game as static files: `index.html` plus
  `style.css` and `src/config.js` (tuning, world descriptions),
  `src/random.js` (seeded generation), `src/input.js` (keyboard and
  mouse), `src/world.js` (flight physics, navigation, hazards, survey
  progression, scoring), `src/atlas.js` and `src/render.js` (procedural
  planet art, star chart, ship, live effects), `src/cockpit.js`
  (instruments, findings log, route readout, expedition reports),
  `src/audio.js` (WebAudio engine hum and flight cues) and `src/shots.js`
  (seeded screenshot scenes).
- `screenshots/` — 4 real renders of the game's own code.
- `vendor/makefun-game.ts` — the kit's library, unchanged.
