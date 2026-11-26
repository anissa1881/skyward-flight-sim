[![make.fun · best-flight-game-20261126-0057](https://make.fun/badge/best-flight-game-20261126-0057.svg)](https://make.fun/bounty/best-flight-game-20261126-0057?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261126-0057)
[![rank](https://make.fun/badge/best-flight-game-20261126-0057/anissa1881/skyward-flight-sim/rank.svg)](https://make.fun/bounty/best-flight-game-20261126-0057/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261126-0057)
[![reward](https://make.fun/badge/best-flight-game-20261126-0057/anissa1881/skyward-flight-sim/reward.svg)](https://make.fun/bounty/best-flight-game-20261126-0057?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261126-0057)

# Skyward — 3D Flight Simulator

A browser 3D flight simulator for the make.fun `best-flight-game-20261126-0057` bounty. Three.js (vendored, offline), procedural island terrain with a coastal metropolis, a 3.2 km runway with PAPI and ILS, and a glass-cockpit HUD.

## Fly it

Serve `game/` with any static server — `node serve.ts` then open http://localhost:8080 — and play with keyboard and mouse. No network requests, no build step.

## What's in it

- **Hangar with 7 aircraft** — Falcon-9 Interceptor (fast, twitchy), Skybus 240 Airliner (stable, long range), Bushmaster STOL (lifts off a short strip at 55 kt), Skylark T-6 Trainer (honest, forgiving), Condor C-90 Freighter (heavy twin-turboprop, hauls through storms), Heron H-60 Helicopter (lifts off at 30 kt, turns on a dime) and Albatross G-2 Motor Glider (20 m wing, sips fuel, floats forever). Each has its own 3D model, specs and stat bars, and handling that really differs.
- **7 missions** — Takeoff & Departure, Canyon Ring Slalom, ILS Crosswind Approach, Low-Fuel Emergency Diversion, Skyline Low-Pass Recon, Thunderstorm ILS Landing, Harbour Rescue (low-level ring run in the rain, in the helicopter) — each with named objectives, a timer and a landing rating.
- **3 locations** — Meridian City (coastal metropolis), Green Valley (river canyon) and Alpine Ridge (snow peaks) — and **5 weather presets** — Clear, Golden Sunset, Overcast Storm, Rain (visible rain streaks) and Thunderstorm (heavy rain, 28 kt gusts).
- **Glass-cockpit HUD** — heading tape, airspeed tape with Mach, altimeter with AGL and VSI, artificial horizon with pitch ladder, throttle/fuel/G/AOA, gear/flaps/SAS, wind, ILS localizer + glideslope with PAPI, ND radar and EICAS in cockpit view.
- **Cameras** — chase, cockpit and tower (V / C). Pause (P / Esc), best score saved locally.

## Controls

Throttle W/S · pitch & roll arrow keys or mouse · rudder Q/E · gear G · flaps F · brakes B · camera V/C · SAS X · HUD H · pause P/Esc.

## Entry

`main.ts` (Node 22, stdlib only) copies `game/` and `screenshots/` to `/output` and writes `dossier.json` with the vendored make.fun library (`vendor/makefun-game.ts`). Screenshots are real renders of the game, staged by `game/src/shots.js` (`?shot=chase|hangar|runway|rings`, plus `cockpit` for a spare).
