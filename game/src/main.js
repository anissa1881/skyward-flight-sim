// Skyward — 3D Flight Simulator. The game controller: screens (title, hangar, missions,
// pause, summary), the render loop, the three cameras and the ?shot= screenshot mode.

import { AIRCRAFT, AIRCRAFT_ORDER, LOCATIONS, LOCATION_ORDER, WEATHER, WEATHER_ORDER, MISSIONS, MISSION_ORDER, BEST_KEY, STEP, FT } from './config.js';
import { Input } from './input.js';
import { World } from './terrain.js';
import { buildAircraft, Flight } from './aircraft.js';
import { HUD } from './hud.js';
import { Mission } from './missions.js';
import { stageShot } from './shots.js';

const $ = (id) => document.getElementById(id);

class Game {
  constructor() {
    this.canvas = $('game');
    this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(62, 1, 0.5, 30000);
    this.input = new Input();
    this.hud = new HUD();
    this.screen = 'title';
    this.aircraftId = 'falcon';
    this.locationId = 'meridian';
    this.weatherId = 'clear';
    this.missionId = 'takeoff';
    this.cameraMode = 'chase';
    this.cameraIndex = 0;
    this.world = null;
    this.flight = null;
    this.mission = null;
    this.mesh = null;
    this.best = Number(localStorage.getItem(BEST_KEY) || 0);
    this.acc = 0;
    this.last = performance.now();
    this.shotMode = null;
    this.camPos = new THREE.Vector3();
    this.camLook = new THREE.Vector3();
    // Dev probe for the headless play-test: a snapshot of the flight and mission state.
    window.__sky = () => {
      if (!this.flight) return { screen: this.screen, aircraft: this.aircraftId, mission: this.missionId };
      return {
        screen: this.screen, aircraft: this.aircraftId, mission: this.missionId,
        speedKt: Math.round(this.flight.speedKt), altFt: Math.round(this.flight.altFt),
        aglFt: Math.round(this.flight.aglFt), throttle: Math.round(this.flight.throttle * 100),
        throttleTarget: Math.round(this.flight.throttleTarget * 100),
        x: Math.round(this.flight.pos.x), z: Math.round(this.flight.pos.z),
        hdgDeg: Math.round(((this.flight.heading * 180) / Math.PI % 360 + 360) % 360),
        pitchDeg: Math.round((this.flight.pitch * 180) / Math.PI * 10) / 10,
        rollDeg: Math.round((this.flight.roll * 180) / Math.PI * 10) / 10,
        vs: Math.round(this.flight.vs * 10) / 10,
        onGround: this.flight.onGround, stall: this.flight.stall, fuel: Math.round(this.flight.fuel),
        score: this.mission ? this.mission.score : 0,
        rings: this.mission ? `${this.mission.ringIndex}/${this.mission.rings.length}` : '-',
        ringColors: this.mission ? this.mission.rings.map((r) => `#${r.mesh.material.color.getHexString()}`) : [],
        weather: this.weatherId, location: this.locationId,
        vsFpm: Math.round(this.flight.vs * FT * 60),
        state: this.mission ? this.mission.state : '-',
        touchdown: this.flight.touchdown ? JSON.stringify(this.flight.touchdown) : null,
        crashed: this.flight.crashed,
      };
    };
    // Headless autopilot probe: fly the sim forward `seconds` of game time. Modes:
    // 'climb' — full throttle, rotate, climb straight to 300 m; 'ring' — teleport in
    // front of the next ring and fly straight through it; 'land' — teleport to final
    // approach (gear down) and fly the ILS down to touchdown. The main loop is paused
    // while the probe runs so it is the only thing stepping the flight model.
    window.__skyAuto = (seconds, mode = 'climb') => {
      const f = this.flight;
      if (!f) return { error: 'no flight' };
      this.autoPilot = true;
      try {
        if (mode === 'ring' && this.mission && this.mission.ringIndex < this.mission.rings.length) {
          const ring = this.mission.rings[this.mission.ringIndex];
          f.pos.set(ring.pos.x - 300, ring.pos.y, ring.pos.z);
          f.heading = Math.PI / 2;
          f.pitch = 0; f.roll = 0;
          f.speed = 90; f.throttle = 0.7; f.throttleTarget = 0.7;
          f.onGround = false; f.gear = true;
        } else if (mode === 'land') {
          // On the 3 deg path, 3 km out: path alt at x=-4600 is ~169 m.
          f.pos.set(-4600, 170, 0);
          f.heading = Math.PI / 2;
          f.pitch = -0.05; f.roll = 0;
          f.speed = 70; f.throttle = 0.4; f.throttleTarget = 0.4;
          f.onGround = false; f.gear = true; f.flaps = 2;
        }
        const wrapAngle = (a) => { while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; return a; };
        const steps = Math.round(seconds / STEP);
        for (let i = 0; i < steps; i += 1) {
          let pitchCmd = 0;
          let rollCmd = 0;
          let throttleUp = true;
          let throttleDown = false;
          if (mode === 'land') {
            // Gentle ILS with a crab for the crosswind: hold a heading whose ground
            // track stays on the centreline, with a PD loop on bank so the turn never
            // saturates (a P-only roll loop circled helplessly in a 22 kt crosswind).
            const targetSpeed = 135;
            throttleUp = f.speedKt < targetSpeed - 3;
            throttleDown = f.speedKt > targetSpeed + 3;
            const dist = Math.abs(f.pos.x + 1600); // distance to the threshold
            const pathAlt = 12 + Math.tan((3 * Math.PI) / 180) * dist;
            const altErr = pathAlt - f.pos.y;
            // Stay on the path: the path itself descends ~3.6 m/s, so add that.
            const pathVS = -f.speed * Math.tan((3 * Math.PI) / 180);
            const desiredVS = Math.max(-5, Math.min(2, pathVS + altErr * 0.3));
            pitchCmd = Math.max(-1, Math.min(1, -(desiredVS - f.vs) * 0.25));
            // Flare: below 30 m AGL, ease the sink rate to ~1.5 m/s.
            if (f.aglFt < 100) {
              pitchCmd = Math.max(-1, Math.min(1, -(-1.5 - f.vs) * 0.3));
            }
            // Lateral: the wind's cross component pushes the track sideways, so crab
            // into it, plus a correction back to the centreline from lateral speed.
            const vz = (f.pos.z - (this._prevZ ?? f.pos.z)) / STEP;
            this._prevZ = f.pos.z;
            const windCross = this.world.wind.z * this.world.wind.kt * 0.514;
            const crab = Math.asin(Math.max(-0.9, Math.min(0.9, windCross / Math.max(20, f.speed))));
            const desiredHeading = Math.PI / 2 - crab
              - Math.max(-0.15, Math.min(0.15, f.pos.z * 0.0008))
              - Math.max(-0.1, Math.min(0.1, vz * 0.01));
            const headingErr = wrapAngle(desiredHeading - f.heading);
            const rollTarget = Math.max(-0.35, Math.min(0.35, headingErr * 1.5));
            rollCmd = Math.max(-1, Math.min(1, (rollTarget - f.roll) * 3));
            if (f.onGround) { throttleUp = false; throttleDown = true; }
          } else if (mode === 'ring') {
            // Steer at the next ring: bank toward it and hold its altitude with a
            // damped vertical-speed loop, so a crosswind cannot push the probe past.
            const ring = this.mission.rings[this.mission.ringIndex];
            if (ring) {
              const dx = ring.pos.x - f.pos.x;
              const dz = ring.pos.z - f.pos.z;
              const desiredHeading = Math.atan2(dx, -dz);
              const headingErr = wrapAngle(desiredHeading - f.heading);
              const rollTarget = Math.max(-0.35, Math.min(0.35, headingErr * 1.5));
              rollCmd = Math.max(-1, Math.min(1, (rollTarget - f.roll) * 3));
              const desiredVS = Math.max(-5, Math.min(5, (ring.pos.y - f.pos.y) * 0.1));
              pitchCmd = Math.max(-1, Math.min(1, -(desiredVS - f.vs) * 0.25));
            }
          } else {
            // climb: rotate, then hold 300 m with a damped vertical-speed loop.
            if (f.onGround) {
              pitchCmd = f.speedKt > f.def.rotateKt ? -1 : 0;
            } else {
              const desiredVS = Math.max(-5, Math.min(5, (300 - f.pos.y) * 0.05));
              pitchCmd = Math.max(-1, Math.min(1, -(desiredVS - f.vs) * 0.25));
            }
          }
          const fake = {
            any: (codes) => (throttleUp && codes.includes('KeyW')) || (throttleDown && codes.includes('KeyS')),
            stick: () => ({ pitch: pitchCmd, roll: rollCmd }),
            hit: () => false,
            endFrame: () => {},
          };
          f.step(fake, STEP);
          f.syncMesh(this.mesh);
          this.mission.update(STEP);
          if (this.mission.state !== 'active') break;
          if (f.crashed) break;
        }
        return window.__sky();
      } finally {
        this.autoPilot = false;
      }
    };
    window.addEventListener('resize', () => this.resize());
    this.resize();
  }

  resize() {
    const w = window.innerWidth; const h = window.innerHeight;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  selectAircraft(id) {
    this.aircraftId = id;
    if (this.mesh) { this.scene.remove(this.mesh); this.mesh = null; }
    this.mesh = buildAircraft(id);
    this.scene.add(this.mesh);
    if (this.flight) this.flight.def = AIRCRAFT[id];
    this.updateHangar();
  }

  selectLocation(id) {
    this.locationId = id;
    this.rebuildWorld();
    this.updateMissions();
  }

  selectWeather(id) {
    this.weatherId = id;
    this.rebuildWorld();
    this.updateMissions();
  }

  rebuildWorld() {
    if (this.world) {
      // Drop the old terrain group wholesale by clearing the scene except the aircraft.
      const keep = this.mesh;
      while (this.scene.children.length) this.scene.remove(this.scene.children[0]);
      if (keep) this.scene.add(keep);
    }
    this.world = new World(this.scene, this.locationId, this.weatherId);
    if (this.flight) this.flight.world = this.world;
  }

  setCameraMode(mode) {
    this.cameraMode = mode;
    this.cameraIndex = ['chase', 'cockpit', 'tower'].indexOf(mode);
    $('cockpit-frame').style.display = mode === 'cockpit' ? 'block' : 'none';
  }

  startMission(id) {
    this.missionId = id;
    const def = MISSIONS[id];
    if (def.location !== this.locationId) this.selectLocation(def.location);
    if (def.weather !== this.weatherId) this.selectWeather(def.weather);
    if (!this.world) this.rebuildWorld();
    if (this.mission) this.mission.dispose();
    this.flight = new Flight(this.aircraftId, this.world);
    if (def.startFuel) this.flight.fuel = def.startFuel;
    this.mission = new Mission(id, this.flight, this.world, this.scene);
    this.setCameraMode('chase');
    this.showScreen('playing');
    this.hud.setVisible(true);
  }

  showScreen(name) {
    this.screen = name;
    for (const s of ['title', 'hangar', 'missions', 'pause', 'summary']) {
      $(`screen-${s}`).style.display = s === name ? 'flex' : 'none';
    }
    this.hud.setVisible(name === 'playing');
    if (name === 'playing') this.input.pressed.clear();
    $('cockpit-frame').style.display = (name === 'playing' && this.cameraMode === 'cockpit') ? 'block' : 'none';
    if (name === 'summary') this.fillSummary();
    if (name === 'title') $('best-line').textContent = this.best > 0 ? `Best score: ${this.best}` : 'No flights logged yet — take off, pilot.';
  }

  fillSummary() {
    const m = this.mission;
    const f = this.flight;
    $('sum-title').textContent = m.state === 'complete' ? 'MISSION COMPLETE' : 'MISSION FAILED';
    $('sum-title').style.color = m.state === 'complete' ? '#7dffb0' : '#ff5a5a';
    $('sum-mission').textContent = m.def.name;
    $('sum-result').textContent = m.result || '';
    const lines = [
      `Score: ${m.score}`,
      `Time left: ${Math.max(0, Math.round(m.timer))} s`,
      `Fuel left: ${Math.round(f.fuel)}%`,
      `Top speed: ${Math.round(f.speedKt)} kt`,
    ];
    if (f.touchdown) {
      const r = m.landingRating(f.touchdown);
      lines.push(`Landing: ${r.grade} — sink ${f.touchdown.sinkFpm} fpm, centreline ${f.touchdown.centreline} m, heading ${f.touchdown.headingErr}°`);
    }
    $('sum-lines').innerHTML = lines.map((l) => `<div>${l}</div>`).join('');
    if (m.state === 'complete' && m.score > this.best) {
      this.best = m.score;
      localStorage.setItem(BEST_KEY, String(this.best));
      $('sum-best').textContent = `New best score: ${this.best}`;
    } else {
      $('sum-best').textContent = `Best score: ${this.best}`;
    }
  }

  // --- Hangar and mission screens (built from the config) ---
  statBar(label, value) {
    const pct = Math.round(value * 100);
    return `<div class="stat"><span>${label}</span><div class="bar"><i style="width:${pct}%"></i></div><b>${pct}</b></div>`;
  }

  updateHangar() {
    const wrap = $('hangar-cards');
    wrap.innerHTML = AIRCRAFT_ORDER.map((id) => {
      const a = AIRCRAFT[id];
      return `<button class="card ${id === this.aircraftId ? 'sel' : ''}" data-aircraft="${id}">
        <h3>${a.name}</h3><div class="role">${a.role} • ${a.rangeNm} nm range</div>
        <p>${a.desc}</p>
        ${this.statBar('SPEED', a.stats.speed)}${this.statBar('AGILITY', a.stats.agility)}
        ${this.statBar('STALL MARGIN', a.stats.stall)}${this.statBar('RANGE', a.stats.range)}${this.statBar('STOL', a.stats.stol)}
        <div class="specs">Stall ${a.stallKt} kt • Max ${a.maxSpeedKt} kt • Climb ${a.climbRateFpm} fpm • G limit ${a.gLimit} • Fuel burn ${a.fuelBurn}x</div>
      </button>`;
    }).join('');
    wrap.querySelectorAll('[data-aircraft]').forEach((b) => b.addEventListener('click', () => this.selectAircraft(b.dataset.aircraft)));
    // Hangar overview strip: the whole product in one frame — all missions, the
    // locations, the weather presets and the controls, under the aircraft cards.
    const ov = $('hangar-overview');
    ov.innerHTML = `<div class="ov-col"><h4>7 MISSIONS</h4><ul>${MISSION_ORDER.map((id) => {
      const m = MISSIONS[id];
      return `<li><b>${m.name.split(' — ')[0]}</b> · ${LOCATIONS[m.location].name} · ${WEATHER[m.weather].name}</li>`;
    }).join('')}</ul></div>`
      + `<div class="ov-col"><h4>3 LOCATIONS · 5 SKIES</h4><ul>`
      + `${LOCATION_ORDER.map((id) => `<li><b>${LOCATIONS[id].name}</b></li>`).join('')}`
      + `<li style="margin-top:4px">${WEATHER_ORDER.map((id) => WEATHER[id].name).join(' · ')}</li></ul></div>`
      + `<div class="ov-col"><h4>CONTROLS</h4><div class="ov-note">`
      + `Throttle <b>W/S</b> · Pitch &amp; roll <b>arrows / mouse</b><br>`
      + `Rudder <b>Q/E</b> · Gear <b>G</b> · Flaps <b>F</b> · Brakes <b>B</b><br>`
      + `Camera <b>V/C</b> · SAS <b>X</b> · HUD <b>H</b> · Pause <b>P</b><br>`
      + `ILS + PAPI on every approach · Best score saved</div></div>`;
    $('hangar-next').onclick = () => { this.updateMissions(); this.showScreen('missions'); };
  }

  updateMissions() {
    const wrap = $('mission-cards');
    wrap.innerHTML = MISSION_ORDER.map((id) => {
      const m = MISSIONS[id];
      const loc = LOCATIONS[m.location];
      const w = WEATHER[m.weather];
      return `<button class="card ${id === this.missionId ? 'sel' : ''}" data-mission="${id}">
        <h3>${m.name}</h3><div class="role">${loc.name} • ${w.name} • ${AIRCRAFT[m.aircraft].name}</div>
        <p>${m.desc}</p><div class="specs">Time limit ${Math.round(m.timeLimit / 60)}:00</div>
      </button>`;
    }).join('');
    wrap.querySelectorAll('[data-mission]').forEach((b) => b.addEventListener('click', () => { this.missionId = b.dataset.mission; this.updateMissions(); }));
    const mkSel = (el, list, current, fn) => {
      el.innerHTML = list.map((id) => `<button class="${id === current ? 'sel' : ''}" data-v="${id}">${list === LOCATION_ORDER ? LOCATIONS[id].name : WEATHER[id].name}</button>`).join('');
      el.querySelectorAll('button').forEach((b) => b.addEventListener('click', () => fn(b.dataset.v)));
    };
    mkSel($('loc-sel'), LOCATION_ORDER, this.locationId, (v) => this.selectLocation(v));
    mkSel($('wx-sel'), WEATHER_ORDER, this.weatherId, (v) => this.selectWeather(v));
    $('mission-fly').onclick = () => this.startMission(this.missionId);
    $('mission-back').onclick = () => this.showScreen('hangar');
  }

  // --- Cameras ---
  updateCamera(dt) {
    const f = this.flight;
    if (!f) return;
    const forward = new THREE.Vector3(Math.sin(f.heading), 0, -Math.cos(f.heading));
    const up = new THREE.Vector3(0, 1, 0);
    const right = new THREE.Vector3().crossVectors(forward, up).normalize();
    if (this.cameraMode === 'cockpit') {
      const eye = f.pos.clone().addScaledVector(forward, 3.2).addScaledVector(up, 1.35);
      const look = eye.clone().addScaledVector(forward, 60)
        .addScaledVector(up, Math.sin(f.pitch) * 30)
        .addScaledVector(right, -Math.sin(f.roll) * 12);
      this.camPos.lerp(eye, 0.6);
      this.camLook.lerp(look, 0.6);
      this.camera.position.copy(this.camPos);
      this.camera.lookAt(this.camLook);
      this.camera.rotation.z += -f.roll * 0.55;
    } else if (this.cameraMode === 'tower') {
      this.camera.position.set(-900, 78, -140);
      this.camera.lookAt(f.pos);
    } else {
      // Chase: behind and above the aircraft, looking ahead. A staged shot may
      // pull the camera further back / higher (runway final) via shotCamBack/Up,
      // or tilt the view up (money shot) via shotLookUp so the horizon drops and
      // the empty ground band shrinks.
      const back = this.shotCamBack ?? 26;
      const camUp = this.shotCamUp ?? 8.5;
      const want = f.pos.clone().addScaledVector(forward, -back).addScaledVector(up, camUp)
        .addScaledVector(right, -Math.sin(f.roll) * 4);
      this.camPos.lerp(want, Math.min(1, 6 * dt));
      const look = f.pos.clone().addScaledVector(forward, 42).addScaledVector(up, this.shotLookUp ?? 2);
      this.camLook.lerp(look, Math.min(1, 8 * dt));
      this.camera.position.copy(this.camPos);
      this.camera.lookAt(this.camLook);
    }
  }

  // --- Main loop ---
  loop(now) {
    requestAnimationFrame((t) => this.loop(t));
    let dt = Math.min(0.1, (now - this.last) / 1000);
    this.last = now;
    if (this.shotMode) {
      this.renderer.render(this.scene, this.camera);
      return;
    }
    if (this.autoPilot) {
      // The headless probe is stepping the sim itself; just render.
      this.renderer.render(this.scene, this.camera);
      return;
    }
    if (this.screen === 'playing') {
      this.acc += dt;
      while (this.acc >= STEP) {
        this.step(STEP);
        this.acc -= STEP;
      }
      this.world.update(dt);
      if (this.world.rain) this.world.setRainFocus(this.flight.pos.x, this.flight.pos.z);
      this.updateCamera(dt);
      this.hud.update(this.flight, this.mission, this.world, dt, this.cameraMode);
      this.input.endFrame(dt);
    }
    this.renderer.render(this.scene, this.camera);
  }

  step(dt) {
    const inp = this.input;
    if (inp.hit(['KeyG'])) { this.flight.gear = !this.flight.gear; }
    if (inp.hit(['KeyF'])) { this.flight.flaps = (this.flight.flaps + 1) % 3; }
    if (inp.hit(['KeyX'])) { this.flight.sas = !this.flight.sas; }
    if (inp.hit(['KeyV', 'KeyC'])) {
      this.cameraIndex = (this.cameraIndex + 1) % 3;
      this.setCameraMode(['chase', 'cockpit', 'tower'][this.cameraIndex]);
    }
    if (inp.hit(['KeyH'])) this.hud.toggle();
    if (inp.hit(['KeyP', 'Escape'])) { this.showScreen('pause'); return; }
    this.flight.step(inp, dt);
    this.flight.syncMesh(this.mesh);
    this.mission.update(dt);
    if (this.mission.state !== 'active') this.showScreen('summary');
  }

  wire() {
    $('title-hangar').onclick = () => { this.updateHangar(); this.showScreen('hangar'); };
    $('title-how').onclick = () => { $('howto').style.display = $('howto').style.display === 'block' ? 'none' : 'block'; };
    $('pause-resume').onclick = () => this.showScreen('playing');
    $('pause-restart').onclick = () => this.startMission(this.missionId);
    $('pause-quit').onclick = () => { this.updateMissions(); this.showScreen('missions'); };
    $('sum-again').onclick = () => this.startMission(this.missionId);
    $('sum-missions').onclick = () => { this.updateMissions(); this.showScreen('missions'); };
    $('sum-hangar').onclick = () => { this.updateHangar(); this.showScreen('hangar'); };
    this.updateHangar();
    this.updateMissions();
    this.showScreen('title');
  }

  boot() {
    this.rebuildWorld();
    this.selectAircraft(this.aircraftId);
    this.wire();
    const params = new URLSearchParams(location.search);
    const shot = params.get('shot');
    if (shot) {
      this.shotMode = shot;
      const mode = stageShot(shot, this);
      // A staged shot may widen the lens (rings: 72) so more of the course fits.
      if (this.shotFov) {
        this.camera.fov = this.shotFov;
        this.camera.updateProjectionMatrix();
      }
      if (mode === 'hangar') {
        // Hangar shot: the hangar screen over the staged 3D scene. The overlay is
        // made translucent and the cards compacted for this shot only, so the
        // sunset city behind the cards reads in the frame.
        const style = document.createElement('style');
        style.textContent = '#screen-hangar{background:linear-gradient(180deg, rgba(6,14,22,0.55), rgba(6,14,22,0.68));padding:10px} '
          + '#screen-hangar .cards{max-width:1260px;flex-wrap:nowrap;gap:10px} '
          + '#screen-hangar .card{width:164px;padding:8px} #screen-hangar .card h3{font-size:13px} '
          + '#screen-hangar .card .role{font-size:11px} #screen-hangar .card p{min-height:44px;font-size:11px;margin:4px 0 6px} '
          + '#screen-hangar .card .specs{font-size:10px} #screen-hangar .stat{font-size:10px;margin:2px 0} '
          + '#screen-hangar .stat span{width:70px} #screen-hangar .stat b{width:22px} '
          + '#screen-hangar #hangar-overview{max-width:1260px;gap:10px;margin:2px 0 8px} '
          + '#screen-hangar #hangar-overview .ov-col{padding:7px 10px} '
          + '#screen-hangar #hangar-overview h4{font-size:10px;margin-bottom:4px} '
          + '#screen-hangar #hangar-overview ul{font-size:10.5px;line-height:1.5} '
          + '#screen-hangar #hangar-overview .ov-note{font-size:10.5px;line-height:1.5} '
          + '#screen-hangar h2{font-size:22px} #screen-hangar .sub{margin-bottom:8px;font-size:14px} '
          + '#screen-hangar .btn{padding:9px 22px;font-size:14px}';
        document.head.appendChild(style);
        this.setCameraMode('chase');
        this.showScreen('hangar');
        this.hud.setVisible(false);
      } else {
        this.setCameraMode(mode);
        this.showScreen('playing');
        this.hud.setVisible(true);
        // Flying shots: hide the centre artificial-horizon disc so the aircraft and
        // the view ahead read cleanly; the tapes, compass and ILS stay lit.
        const style = document.createElement('style');
        style.textContent = '#horizon{display:none}';
        document.head.appendChild(style);
      }
      this.flight.syncMesh(this.mesh);
      this.updateCamera(1);
      if (mode !== 'hangar') this.hud.update(this.flight, this.mission, this.world, 0, this.cameraMode);
      this.renderer.render(this.scene, this.camera);
      window.__shotReady = true;
      return;
    }
    this.showScreen('title');
    requestAnimationFrame((t) => this.loop(t));
  }
}

const game = new Game();
game.boot();
