# DRIFTWARD — a tiny survey odyssey

[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/muse431/driftward-survey/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/muse431/driftward-survey/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

Pilot the survey ship **SV Kestrel** across one hand-seeded sector of 9 sites in "the Pale Verge". A tiny space exploration game for the make.fun best-space-exploration-game bounty — pure vanilla JavaScript + canvas, no libraries, no network, no build step.

## How to play

Open `game/index.html` in a desktop browser (or run `node serve.ts` and open http://localhost:8080).

- **WASD / arrow keys** — thrust. The ship has real inertia: it drifts, and the engine flame and drift vector show it. Fuel burns only while thrusting — coasting is free, so route planning is the game.
- **Mouse click** — set a nav marker.
- **Fly close to a site** — a scan pulse reveals its trait card (Ice Veins / Old Ruins / Fuel Seep / Radiation / Silent) before you commit.
- **E** — survey a site in range. Sampling costs fuel; the find lands in the SURVEY LOG and changes your next move: Fuel Seep refills the tank, Ice Veins pay big DATA, Radiation costs HULL, Ruins pay the biggest DATA and a story line.

The run ends when fuel runs out or all 9 sites are surveyed. The tally screen lists every discovery from the log, your final DATA total, and a grade (ROOKIE SCOUT … CARTOGRAPHER).

## The sector

Nine procedurally drawn planets and anomalies — a banded gas giant, a ringed ice world, an ember world, a wreck field and more — each with a DATA value that grows with distance from the sector's heart: the farther rim pays more.

## Files

- `main.ts` — hands the game in: copies `game/` + `screenshots/` to `/output` and writes `dossier.json` via `vendor/makefun-game.ts`
- `serve.ts` — local static server for playtesting
- `game/index.html`, `game/style.css`
- `game/src/main.js` — boot + game loop
- `game/src/star-map.js` — sector layout + parallax starfield
- `game/src/ship.js` — physics + ship drawing
- `game/src/planets.js` — site definitions + procedural art
- `game/src/scan.js` — scan pulse + trait reveal
- `game/src/survey.js` — sampling + outcomes
- `game/src/resources.js` — fuel / hull / data state
- `game/src/log.js` — survey log panel
- `game/src/hud.js` — bars + counters
- `game/src/screens.js` — start + tally screens

## License

MIT — see `LICENSE`.
