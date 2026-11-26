// The five aircraft, each built from Three.js primitives with its own silhouette, plus the
// arcade flight model: throttle, lift, drag, stall, banked turns, gear, flaps, fuel and G.

import { AIRCRAFT, KT, FT } from './config.js';

const G = 9.81;

/** Build the 3D model for an aircraft kind. Nose points at -Z, wings span X. */
export function buildAircraft(kind) {
  const def = AIRCRAFT[kind];
  const g = new THREE.Group();
  const body = new THREE.MeshLambertMaterial({ color: def.color });
  const accent = new THREE.MeshLambertMaterial({ color: def.accent });
  const dark = new THREE.MeshLambertMaterial({ color: 0x1d2530 });
  const glass = new THREE.MeshLambertMaterial({ color: 0x0e2a3a, emissive: 0x1a4a5a, emissiveIntensity: 0.5 });

  const add = (mesh, x, y, z) => { mesh.position.set(x, y, z); g.add(mesh); return mesh; };

  if (kind === 'falcon') {
    const fus = add(new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.1, 13, 10), body), 0, 0, 0);
    fus.rotation.x = Math.PI / 2;
    const nose = add(new THREE.Mesh(new THREE.ConeGeometry(0.9, 4, 10), accent), 0, 0, -8.5);
    nose.rotation.x = -Math.PI / 2;
    const canopy = add(new THREE.Mesh(new THREE.SphereGeometry(0.85, 10, 8), glass), 0, 0.9, -2.5);
    canopy.scale.set(1, 0.7, 2.2);
    const wingGeo = new THREE.BoxGeometry(5.2, 0.18, 2.6);
    const wl = add(new THREE.Mesh(wingGeo, body), -3.4, -0.2, 1.6);
    wl.rotation.y = 0.55; wl.rotation.z = 0.08;
    const wr = add(new THREE.Mesh(wingGeo, body), 3.4, -0.2, 1.6);
    wr.rotation.y = -0.55; wr.rotation.z = -0.08;
    const stabGeo = new THREE.BoxGeometry(2.4, 0.14, 1.4);
    const sl = add(new THREE.Mesh(stabGeo, body), -1.7, 0.1, 5.6);
    sl.rotation.y = 0.5;
    const sr = add(new THREE.Mesh(stabGeo, body), 1.7, 0.1, 5.6);
    sr.rotation.y = -0.5;
    const fin = add(new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.2, 2.4), accent), 0, 1.2, 5.2);
    fin.rotation.x = -0.35;
    const eng = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.65, 3, 8), dark);
    eng.rotation.x = Math.PI / 2;
    add(eng, -0.9, 0, 6.2); add(eng.clone(), 0.9, 0, 6.2);
  } else if (kind === 'skybus') {
    const fus = add(new THREE.Mesh(new THREE.CylinderGeometry(2.0, 2.0, 24, 12), body), 0, 0, 0);
    fus.rotation.x = Math.PI / 2;
    const nose = add(new THREE.Mesh(new THREE.SphereGeometry(2.0, 12, 10), body), 0, 0, -12);
    nose.scale.set(1, 1, 1.4);
    const tail = add(new THREE.Mesh(new THREE.ConeGeometry(2.0, 5, 12), accent), 0, 0, 14);
    tail.rotation.x = Math.PI / 2;
    const stripe = add(new THREE.Mesh(new THREE.BoxGeometry(4.1, 0.5, 20), accent), 0, 0.5, -1);
    const canopy = add(new THREE.Mesh(new THREE.SphereGeometry(1.5, 10, 8), glass), 0, 1.0, -10.5);
    canopy.scale.set(1, 0.55, 1.6);
    const wingGeo = new THREE.BoxGeometry(15, 0.3, 3.6);
    const wl = add(new THREE.Mesh(wingGeo, body), -8.5, -0.8, 0.5);
    wl.rotation.y = 0.12;
    const wr = add(new THREE.Mesh(wingGeo, body), 8.5, -0.8, 0.5);
    wr.rotation.y = -0.12;
    const stabGeo = new THREE.BoxGeometry(6, 0.25, 2.2);
    add(new THREE.Mesh(stabGeo, body), 0, 1.2, 12.5);
    const fin = add(new THREE.Mesh(new THREE.BoxGeometry(0.3, 5, 3.4), accent), 0, 3.2, 12.5);
    fin.rotation.x = -0.25;
    const engGeo = new THREE.CylinderGeometry(1.0, 1.0, 4.5, 10);
    const el = add(new THREE.Mesh(engGeo, dark), -6.5, -1.9, -1);
    el.rotation.x = Math.PI / 2;
    const er = add(new THREE.Mesh(engGeo, dark), 6.5, -1.9, -1);
    er.rotation.x = Math.PI / 2;
  } else if (kind === 'skylark') {
    // Skylark T-6 trainer: low wing, single prop, bubble canopy, yellow trainer paint.
    const fus = add(new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.55, 7.5, 10), body), 0, 0, 0);
    fus.rotation.x = Math.PI / 2;
    const nose = add(new THREE.Mesh(new THREE.ConeGeometry(0.7, 1.8, 10), accent), 0, 0, -4.6);
    nose.rotation.x = -Math.PI / 2;
    const canopy = add(new THREE.Mesh(new THREE.SphereGeometry(0.65, 10, 8), glass), 0, 0.6, -0.8);
    canopy.scale.set(1, 0.8, 1.9);
    const wing = add(new THREE.Mesh(new THREE.BoxGeometry(9.5, 0.18, 1.9), body), 0, -0.35, 0.3);
    const stab = add(new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.14, 1.1), body), 0, 0.15, 3.5);
    const fin = add(new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.4, 1.4), accent), 0, 0.75, 3.4);
    fin.rotation.x = -0.3;
    const prop = add(new THREE.Mesh(new THREE.BoxGeometry(0.16, 3.0, 0.28), dark), 0, 0, -5.7);
    g.userData.prop = prop;
  } else if (kind === 'condor') {
    // Condor C-90 freighter: high wing, twin turboprops, T-tail, boxy cargo fuselage.
    const fus = add(new THREE.Mesh(new THREE.BoxGeometry(3.4, 3.0, 16), body), 0, 0, 0);
    const nose = add(new THREE.Mesh(new THREE.SphereGeometry(1.7, 10, 8), body), 0, 0, -8);
    nose.scale.set(1, 0.88, 1.2);
    const canopy = add(new THREE.Mesh(new THREE.SphereGeometry(1.2, 10, 8), glass), 0, 0.9, -6.8);
    canopy.scale.set(1, 0.5, 1.4);
    const stripe = add(new THREE.Mesh(new THREE.BoxGeometry(3.5, 0.5, 13), accent), 0, 0.4, 0.5);
    const wing = add(new THREE.Mesh(new THREE.BoxGeometry(22, 0.35, 3.4), body), 0, 1.7, -0.5);
    const stab = add(new THREE.Mesh(new THREE.BoxGeometry(7.5, 0.3, 2.0), body), 0, 3.4, 7.6);
    const fin = add(new THREE.Mesh(new THREE.BoxGeometry(0.3, 4.2, 2.6), accent), 0, 1.8, 7.6);
    fin.rotation.x = -0.2;
    const nacGeo = new THREE.CylinderGeometry(0.9, 0.9, 4.5, 10);
    const n1 = add(new THREE.Mesh(nacGeo, dark), -6.5, 0.6, -1.5);
    n1.rotation.x = Math.PI / 2;
    const n2 = add(new THREE.Mesh(nacGeo, dark), 6.5, 0.6, -1.5);
    n2.rotation.x = Math.PI / 2;
    const propGeo = new THREE.BoxGeometry(0.16, 3.2, 0.3);
    const p1 = add(new THREE.Mesh(propGeo, dark), -6.5, 0.6, -3.9);
    const p2 = add(new THREE.Mesh(propGeo, dark), 6.5, 0.6, -3.9);
    g.userData.props = [p1, p2];
  } else if (kind === 'heron') {
    // Heron H-60 helicopter: rounded cabin, glass nose, tail boom, main rotor + tail rotor, skids.
    const cabin = add(new THREE.Mesh(new THREE.SphereGeometry(1.5, 12, 10), body), 0, 0, 0);
    cabin.scale.set(1, 0.95, 1.7);
    const nose = add(new THREE.Mesh(new THREE.SphereGeometry(1.1, 10, 8), glass), 0, 0.1, -2.2);
    nose.scale.set(1, 0.85, 1.1);
    const boom = add(new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.7, 6.5, 8), body), 0, 0.4, 4.6);
    boom.rotation.x = Math.PI / 2 - 0.12;
    const fin = add(new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.0, 1.6), accent), 0, 1.3, 7.6);
    fin.rotation.x = -0.25;
    const tailRotor = add(new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.4, 0.22), dark), 0.5, 1.2, 7.7);
    g.userData.tailRotor = tailRotor;
    const mast = add(new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 1.2, 6), dark), 0, 1.9, 0);
    const rotor = new THREE.Group();
    const bladeGeo = new THREE.BoxGeometry(9.5, 0.1, 0.55);
    const b1 = new THREE.Mesh(bladeGeo, dark);
    const b2 = new THREE.Mesh(bladeGeo, dark);
    b2.rotation.y = Math.PI / 2;
    const hub = new THREE.Mesh(new THREE.SphereGeometry(0.4, 8, 6), accent);
    rotor.add(b1, b2, hub);
    rotor.position.set(0, 2.5, 0);
    g.add(rotor);
    g.userData.rotor = rotor;
    const skidGeo = new THREE.CylinderGeometry(0.09, 0.09, 4.5, 6);
    skidGeo.rotateX(Math.PI / 2);
    const sk1 = add(new THREE.Mesh(skidGeo, dark), -1.2, -1.5, 0);
    const sk2 = add(new THREE.Mesh(skidGeo, dark), 1.2, -1.5, 0);
    const strutGeo = new THREE.CylinderGeometry(0.07, 0.07, 0.9, 6);
    for (const s of [-1.2, 1.2]) for (const zz of [-1.2, 1.2]) {
      const st = add(new THREE.Mesh(strutGeo, dark), s, -1.05, zz);
      st.rotation.z = s < 0 ? 0.4 : -0.4;
    }
  } else if (kind === 'albatross') {
    // Albatross G-2 motor glider: slim fuselage, very long slender wing, T-tail, small prop.
    const fus = add(new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.4, 8.5, 10), body), 0, 0, 0);
    fus.rotation.x = Math.PI / 2;
    const nose = add(new THREE.Mesh(new THREE.ConeGeometry(0.55, 1.6, 10), accent), 0, 0, -5.0);
    nose.rotation.x = -Math.PI / 2;
    const canopy = add(new THREE.Mesh(new THREE.SphereGeometry(0.55, 10, 8), glass), 0, 0.5, -1.6);
    canopy.scale.set(1, 0.7, 2.0);
    const wing = add(new THREE.Mesh(new THREE.BoxGeometry(20, 0.14, 1.3), body), 0, 0.35, 0.2);
    const tipGeo = new THREE.BoxGeometry(0.12, 0.9, 1.1);
    add(new THREE.Mesh(tipGeo, accent), -10, 0.7, 0.2);
    add(new THREE.Mesh(tipGeo, accent), 10, 0.7, 0.2);
    const stab = add(new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.12, 0.9), body), 0, 1.5, 4.1);
    const fin = add(new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.6, 1.2), accent), 0, 0.8, 4.1);
    fin.rotation.x = -0.25;
    const prop = add(new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.4, 0.24), dark), 0, 0, -6.0);
    g.userData.prop = prop;
  } else {
    // Bushmaster STOL: high wing, big tundra tyres, tail-dragger stance.
    const fus = add(new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.7, 8.5, 10), body), 0, 0, 0);
    fus.rotation.x = Math.PI / 2;
    const nose = add(new THREE.Mesh(new THREE.ConeGeometry(0.85, 2.2, 10), accent), 0, 0, -5.3);
    nose.rotation.x = -Math.PI / 2;
    const canopy = add(new THREE.Mesh(new THREE.SphereGeometry(0.8, 10, 8), glass), 0, 0.75, -1.2);
    canopy.scale.set(1, 0.75, 1.8);
    const wing = add(new THREE.Mesh(new THREE.BoxGeometry(11.5, 0.22, 2.0), body), 0, 1.05, 0.4);
    const strutGeo = new THREE.CylinderGeometry(0.07, 0.07, 1.6, 6);
    const s1 = add(new THREE.Mesh(strutGeo, dark), -2.2, 0.4, 0.4);
    s1.rotation.z = 0.5;
    const s2 = add(new THREE.Mesh(strutGeo, dark), 2.2, 0.4, 0.4);
    s2.rotation.z = -0.5;
    const stab = add(new THREE.Mesh(new THREE.BoxGeometry(4, 0.16, 1.2), body), 0, 0.25, 4.1);
    const fin = add(new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.6, 1.6), accent), 0, 0.9, 4.0);
    fin.rotation.x = -0.3;
    const prop = add(new THREE.Mesh(new THREE.BoxGeometry(0.18, 3.4, 0.3), dark), 0, 0, -6.6);
    const wheelGeo = new THREE.CylinderGeometry(0.55, 0.55, 0.4, 10);
    wheelGeo.rotateZ(Math.PI / 2);
    const w1 = add(new THREE.Mesh(wheelGeo, dark), -1.1, -1.1, -1.5);
    const w2 = add(new THREE.Mesh(wheelGeo, dark), 1.1, -1.1, -1.5);
    g.userData.prop = prop;
    g.userData.wheels = [w1, w2];
  }

  // Landing gear: two legs + wheels, shown when the gear is down.
  const gear = new THREE.Group();
  const legGeo = new THREE.CylinderGeometry(0.09, 0.09, 1.6, 6);
  const wheelGeo = new THREE.CylinderGeometry(0.42, 0.42, 0.3, 10);
  wheelGeo.rotateZ(Math.PI / 2);
  for (const s of [-1, 1]) {
    const leg = new THREE.Mesh(legGeo, dark);
    leg.position.set(s * 1.4, -1.2, kind === 'skybus' ? -2 : 1);
    const wheel = new THREE.Mesh(wheelGeo, dark);
    wheel.position.set(s * 1.4, -2.0, kind === 'skybus' ? -2 : 1);
    gear.add(leg, wheel);
  }
  g.add(gear);
  g.userData.gear = gear;
  g.userData.kind = kind;
  return g;
}

/** Arcade flight model. Units: metres, seconds, radians; speed in m/s internally. */
export class Flight {
  constructor(kind, world) {
    this.def = AIRCRAFT[kind];
    this.world = world;
    this.reset();
  }

  reset() {
    const d = this.def;
    this.pos = new THREE.Vector3(0, 0, 0);
    this.heading = Math.PI / 2; // runway heading 090 (east)
    this.pitch = 0;
    this.roll = 0;
    this.speed = 0;
    this.throttle = 0;
    this.throttleTarget = 0;
    this.gear = true;
    this.flaps = 0; // 0, 1, 2
    this.sas = true;
    this.fuel = 100;
    this.onGround = true;
    this.g = 1;
    this.aoa = 0;
    this.vs = 0; // vertical speed m/s
    this.stall = false;
    this.crashed = false;
    this.landed = false;
    this.touchdown = null;
    this.propSpin = 0;
    this.spawn();
  }

  spawn() {
    const rw = this.world.runwayCenter();
    this.pos.set(-1400, 0, 0);
    this.pos.y = this.world.groundHeight(this.pos.x, this.pos.z) + 2.2;
    this.heading = Math.PI / 2;
    this.pitch = 0;
    this.roll = 0;
    this.speed = 0;
    this.onGround = true;
  }

  get speedKt() { return this.speed * KT; }
  get altFt() { return this.pos.y * FT; }
  get aglFt() { return (this.pos.y - this.world.groundHeight(this.pos.x, this.pos.z)) * FT; }
  get mach() { return this.speed / 295; }
  get stallMs() { return this.def.stallKt / KT; }
  get maxMs() { return this.def.maxSpeedKt / KT; }

  step(input, dt) {
    const d = this.def;
    const W = this.world;
    if (this.crashed) return;
    // Throttle spool.
    if (input.any(['KeyW', 'ShiftLeft', 'ShiftRight'])) this.throttleTarget = Math.min(1, this.throttleTarget + 0.5 * dt);
    if (input.any(['KeyS', 'ControlLeft', 'ControlRight'])) this.throttleTarget = Math.max(0, this.throttleTarget - 0.5 * dt);
    this.throttle += (this.throttleTarget - this.throttle) * Math.min(1, 1.4 * dt);
    // Fuel.
    const burn = this.throttle * d.fuelBurn * 0.55 * dt;
    this.fuel = Math.max(0, this.fuel - burn);
    const thrust = this.fuel > 0 ? this.throttle : 0;
    // Drag and thrust along the flight path.
    const dragK = 0.00045 + (this.gear ? 0.00035 : 0) + this.flaps * 0.0004;
    const accel = thrust * 26 * d.accel - dragK * this.speed * this.speed - (this.onGround ? 1.2 : 0);
    this.speed = Math.max(0, this.speed + accel * dt);
    if (this.speed > this.maxMs) this.speed = this.maxMs;
    // Stick.
    const stick = input.stick();
    const liftFactor = Math.max(0, Math.min(1, (this.speed - d.stallKt / KT * 0.55) / (d.stallKt / KT * 0.45)));
    this.stall = this.speed < this.stallMs && !this.onGround;
    const authority = (0.25 + 0.75 * liftFactor) * (this.onGround ? 0.15 : 1);
    const pitchRate = 0.9 * d.pitchRate * authority;
    const rollRate = 2.4 * d.turnRate * authority;
    this.pitch += -stick.pitch * pitchRate * dt;
    this.roll += stick.roll * rollRate * dt;
    // Rudder: small direct heading change + roll coupling.
    let rudder = 0;
    if (input.any(['KeyQ'])) rudder -= 1;
    if (input.any(['KeyE'])) rudder += 1;
    this.heading += rudder * 0.25 * dt * (0.3 + 0.7 * liftFactor);
    // SAS: gently level the wings and hold pitch when the stick is centred.
    if (this.sas && stick.roll === 0 && !this.onGround) this.roll -= this.roll * Math.min(1, 0.8 * dt);
    if (this.sas && stick.pitch === 0 && !this.onGround) this.pitch -= this.pitch * Math.min(1, 0.4 * dt);
    this.pitch = Math.max(-0.6, Math.min(0.9, this.pitch));
    this.roll = Math.max(-1.35, Math.min(1.35, this.roll));
    // Stall: the nose drops and the wings rock.
    if (this.stall) {
      this.pitch -= 0.5 * dt;
      this.roll += Math.sin(performance.now() * 0.004) * 0.4 * dt;
    }
    // Coordinated turn: bank turns the nose.
    const turnRate = (G * Math.tan(this.roll)) / Math.max(this.speed, 30) * liftFactor;
    this.heading += turnRate * dt;
    // Wind + turbulence.
    const wind = W.wind;
    const turb = W.weather.turb;
    const gust = turb * Math.sin(this.time * 1.7) * 2.2;
    // Move along the flight path.
    const cp = Math.cos(this.pitch);
    const sp = Math.sin(this.pitch);
    let vx = this.speed * cp * Math.sin(this.heading);
    let vz = -this.speed * cp * Math.cos(this.heading);
    let vy = this.speed * sp * liftFactor;
    if (this.onGround) vy = 0;
    // Sink when slow.
    if (!this.onGround && liftFactor < 1) vy -= (1 - liftFactor) * 9;
    vx += wind.x * wind.kt * 0.514 + gust * 0.3;
    vz += wind.z * wind.kt * 0.514;
    this.pos.x += vx * dt;
    this.pos.z += vz * dt;
    this.pos.y += vy * dt;
    this.vs = vy;
    // G-load: 1/cos(bank) in a turn plus pitch pull.
    this.g = 1 / Math.max(0.4, Math.cos(this.roll)) + Math.abs(this.pitch) * 0.4;
    this.g = Math.max(0.2, Math.min(12, this.g));
    // Angle of attack: pitch minus flight-path angle.
    const fpa = Math.atan2(vy, Math.max(1, Math.hypot(vx, vz)));
    this.aoa = ((this.pitch - fpa) * 180) / Math.PI;
    // Ground contact.
    const ground = W.groundHeight(this.pos.x, this.pos.z);
    const gearH = 2.2;
    if (this.pos.y <= ground + gearH) {
      if (!this.onGround) this.touchdownNow(ground);
      this.pos.y = ground + gearH;
      this.onGround = true;
      this.pitch = Math.max(0, this.pitch * 0.5);
      // Rolling friction / brakes.
      const brake = input.any(['KeyB']) ? 14 : 2.2;
      this.speed = Math.max(0, this.speed - brake * dt);
      if (this.speed < 2 && this.throttle < 0.05) this.speed = 0;
      // Takeoff: rotate once fast enough and pulling up.
      if (this.speed > d.rotateKt / KT && stick.pitch < -0.3) {
        this.onGround = false;
        this.pos.y = ground + gearH + 0.5;
      }
    } else {
      this.onGround = false;
    }
    // Crash into terrain.
    if (!this.onGround && this.pos.y < ground + 1.0) {
      this.crash('terrain');
    }
    // World bounds: turn back gently past 9 km.
    const r = Math.hypot(this.pos.x, this.pos.z);
    if (r > 9500) {
      this.heading += Math.PI * dt * 0.3;
    }
    this.propSpin += this.throttle * dt * 30;
  }

  touchdownNow(ground) {
    // A fast impact away from the runway is terrain, not a landing.
    const overRunway = Math.abs(this.pos.z) < 60 && Math.abs(this.pos.x) < 1700;
    if (!overRunway && this.speed > 50) {
      this.crash('terrain');
      return;
    }
    const sinkFpm = -this.vs * FT * 60;
    const centreline = Math.abs(this.pos.z);
    const headingErr = Math.abs((((this.heading * 180) / Math.PI - 90 + 540) % 360) - 180);
    this.touchdown = {
      sinkFpm: Math.round(sinkFpm),
      centreline: Math.round(centreline),
      headingErr: Math.round(headingErr),
      speedKt: Math.round(this.speedKt),
      bankDeg: Math.round((Math.abs(this.roll) * 180) / Math.PI),
      gearDown: this.gear,
    };
    const ok = this.gear && sinkFpm < 900 && centreline < 14 && headingErr < 12 && Math.abs(this.roll) < 0.26;
    if (ok) {
      this.landed = true;
    } else if (!this.gear || sinkFpm > 1600) {
      this.crash(this.gear ? 'hard landing' : 'gear-up landing');
    } else {
      this.landed = true; // rough but survivable
      this.touchdown.rough = true;
    }
  }

  crash(why) {
    this.crashed = true;
    this.crashReason = why;
  }

  get time() { return performance.now() / 1000; }

  /** Sync the 3D model to the flight state. */
  syncMesh(group) {
    group.position.copy(this.pos);
    group.rotation.order = 'YXZ';
    group.rotation.y = -this.heading;
    group.rotation.x = this.pitch;
    group.rotation.z = -this.roll;
    if (group.userData.gear) group.userData.gear.visible = this.gear;
    if (group.userData.prop) group.userData.prop.rotation.z = this.propSpin;
    if (group.userData.props) for (const p of group.userData.props) p.rotation.z = this.propSpin;
    if (group.userData.rotor) group.userData.rotor.rotation.y = this.propSpin;
    if (group.userData.tailRotor) group.userData.tailRotor.rotation.x = this.propSpin * 3;
  }
}
