# BEACONKEEPER — Relight the Far Reaches

Pilot the **SS Lumen** from **Lantern Station** and relight seven beacon worlds before the eight-minute expedition clock runs out. Scans reveal cache values and add discoveries to the findings log. Docking retrieves crystal, restores a little fuel, and relights the beacon. Bank the crystal at Lantern Station to score and replenish fuel. Asteroids damage the hull, solar flares limit thrust, and Tideglass and the Far Lantern pull the ship off course.

## Play locally

Run `node serve.ts` with Node.js 22.18 or later and open `http://localhost:8080/` in desktop Chrome. The game uses local static files and needs no internet connection.

- **WASD or arrows** thrust. Let go to coast without using fuel. Hold **Shift** to brake.
- **Click** a planet or waypoint to plot a route. The displayed fuel cost is an estimate.
- **Space** scans a world in range. Press **E** at low speed to dock. Dock at Lantern Station to bank cargo, refuel, and repair the hull.
- **P** pauses, **R** restarts the current seed, and **M** mutes. Add `?seed=7` to replay the screenshot system.
- The seventh beacon completes the expedition. If fuel, hull, and time remain, **Bank final haul** lets you fly back to the station and update the score. An S grade requires at least 92% of the system's crystal banked, at least 70% hull, and a finish within three minutes.

## Files

| Path | Purpose |
| --- | --- |
| `game/index.html`, `game/style.css` | Helm layout, flight controls, and HUD |
| `game/src/config.js`, `random.js` | Flight tuning, world descriptions, and seeded generation |
| `game/src/input.js`, `main.js` | Keyboard and mouse controls, game loop |
| `game/src/world.js` | Flight physics, navigation, hazards, survey progression, and scoring |
| `game/src/atlas.js`, `render.js` | Procedural planet art, star chart, ship, and live effects |
| `game/src/cockpit.js` | Instruments, findings log, route readout, and expedition reports |
| `game/src/audio.js` | WebAudio engine hum and flight cues |
| `game/src/shots.js`, `shots.json` | Seeded screenshot scenes and capture URLs |
| `main.ts`, `vendor/makefun-game.ts` | Local output writer and unchanged kit dossier builder |
| `serve.ts`, `LICENSE` | Kit static server and MIT license |

## Screenshots

| File | Scene |
| --- | --- |
| [1-cover.jpg](screenshots/1-cover.jpg) | Full chart with the SS Lumen en route to the Far Lantern |
| [2-scan.jpg](screenshots/2-scan.jpg) | Tideglass scan pulse and tide crystal discovery |
| [3-dock.jpg](screenshots/3-dock.jpg) | Cinderwick docking latch and cache harvest |
| [4-lit.jpg](screenshots/4-lit.jpg) | The Far Lantern transmitting at 86% survey |

All four captures are 1280 × 720 JPEGs and range from 146,461 to 155,228 bytes. Each was inspected at full size. The sandbox blocked the local server port and the full Chromium launch. Playwright loaded the workspace files in Chromium's bundled headless shell through intercepted local requests. The compositor screenshot command stalled, so the captures use Chromium's unmodified, full-page screen rendering through its PDF capture path, rasterized directly to JPEG at 96 dpi. No capture was cropped, composited, or retouched.

## Local checks

- Playwright exercised the page's input handlers with a test-only frame timer. Plotting showed a fuel estimate, thrust used fuel, coasting held fuel steady, and scanning added a Tideglass finding. Docking raised survey from 0% to 14% and restored fuel. The return to Lantern Station banked 13 crystal and refilled the tank. Pause, mute, and restart worked. There were no browser console errors, failed requests, or requests outside the local game files.
- A deterministic flight simulation reached all seven worlds and banked all 144 crystal on seed 7 for an S grade. It also checked solar flare warnings and thrust loss, gravity, asteroid damage, and clock expiry.
- All JavaScript modules passed syntax checks. The kit's dossier vendor file matched byte for byte. Two `main.ts` runs on Node.js 24 produced identical output trees, and an independent dossier rebuild matched all 873,989 bytes. The writer uses Node.js 22-compatible standard-library APIs.

A human desktop play-test remains open for control feel, sound levels, and first-run route difficulty.
