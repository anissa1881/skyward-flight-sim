// Missions: objectives, ring courses, ILS guidance and the landing envelope. A mission is
// a small state machine over the flight state; the HUD reads its objective line and score.

import { MISSIONS, RUNWAY, FT, KT } from './config.js';
import { PALETTE } from './config.js';

const RING_RADIUS = 30; // 60 m rings, like the canyon slaloms the genre is known for

export class Mission {
  constructor(id, flight, world, scene) {
    this.def = MISSIONS[id];
    this.flight = flight;
    this.world = world;
    this.scene = scene;
    this.score = 0;
    this.timer = this.def.timeLimit;
    this.state = 'active'; // active | complete | failed
    this.result = null;
    this.rings = [];
    this.ringIndex = 0;
    this.objectives = this.def.objectives.map((o) => ({ ...o, done: false }));
    this.buildRings();
    this.message = '';
    this.messageT = 0;
  }

  /** Ring courses, placed from the terrain so every gate is flyable. The slalom is a
   *  smooth sine wave: uniform 750 m spacing, gentle altitude, so each ring reads as
   *  the next step of one line instead of a scattered zig-zag. */
  buildRings() {
    const W = this.world;
    const courses = {
      takeoff: [
        [600, 150, 0], [1600, 260, -350], [2600, 380, 250],
      ],
      // Canyon slalom: 8 rings, 750 m apart, z follows a sine wave (±170 m), altitude
      // ground + 75 m with a gentle ±10 m swell. No ring overlaps the next from behind.
      rings: [
        [-800, 0, 0], [-50, 0, 133], [700, 0, 165], [1450, 0, 73],
        [2200, 0, -75], [2950, 0, -166], [3700, 0, -129], [4450, 0, 3],
      ],
      recon: [
        [2500, 120, -2200], [3200, 130, -2200], [3900, 120, -2200], [4600, 130, -2200],
      ],
      // Harbour rescue run: 6 low rings over the bay west of the field, in a gentle
      // arc, all at fixed low altitude (60–65 m) so the helicopter stays below 300 ft.
      rescue: [
        [-1000, 60, -300], [-200, 65, -150], [600, 60, 0],
        [1400, 65, 150], [2200, 60, 300], [3000, 65, 150],
      ],
    };
    const pts = courses[this.def.id] || [];
    for (const [x, gy, z] of pts) {
      const y = this.def.id === 'rings'
        ? W.groundHeight(x, z) + 75 + Math.round(10 * Math.sin(x * 0.002))
        : (this.def.id === 'takeoff' ? [150, 260, 380][this.rings.length]
          : this.def.id === 'rescue' ? gy
          : 120 + (this.rings.length % 2) * 10);
      const mesh = new THREE.Mesh(
        new THREE.TorusGeometry(RING_RADIUS, 2.2, 10, 40),
        new THREE.MeshBasicMaterial({ color: PALETTE.ring, transparent: true, opacity: 0.55 }),
      );
      mesh.position.set(x, y, z);
      mesh.rotation.y = Math.PI / 2; // face the runway heading (east)
      this.scene.add(mesh);
      this.rings.push({ mesh, pos: new THREE.Vector3(x, y, z), passed: false });
    }
    // Halo sprite that always sits on the NEXT ring, so the ring to fly through
    // glows bright orange while passed rings go green and later rings stay dim.
    const haloCanvas = document.createElement('canvas');
    haloCanvas.width = 128; haloCanvas.height = 128;
    const hctx = haloCanvas.getContext('2d');
    const grad = hctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    grad.addColorStop(0, 'rgba(255,170,40,0.85)');
    grad.addColorStop(0.45, 'rgba(255,140,20,0.35)');
    grad.addColorStop(1, 'rgba(255,140,20,0)');
    hctx.fillStyle = grad;
    hctx.fillRect(0, 0, 128, 128);
    this.nextHalo = new THREE.Sprite(new THREE.SpriteMaterial({
      map: new THREE.CanvasTexture(haloCanvas), transparent: true, depthWrite: false, fog: false,
    }));
    this.nextHalo.scale.set(110, 110, 1);
    this.scene.add(this.nextHalo);
    this.updateRingVisuals();
  }

  /** Passed = green + dim, next = bright orange + halo, later = dim orange. */
  updateRingVisuals() {
    this.rings.forEach((ring, i) => {
      if (ring.passed) {
        ring.mesh.material.color.setHex(PALETTE.ringDone);
        ring.mesh.material.opacity = 0.65;
      } else if (i === this.ringIndex) {
        ring.mesh.material.color.setHex(0xffa01a);
        ring.mesh.material.opacity = 1;
      } else {
        ring.mesh.material.color.setHex(PALETTE.ring);
        ring.mesh.material.opacity = 0.55;
      }
    });
    if (this.nextHalo) {
      if (this.ringIndex < this.rings.length) {
        this.nextHalo.visible = true;
        this.nextHalo.position.copy(this.rings[this.ringIndex].pos);
      } else {
        this.nextHalo.visible = false;
      }
    }
  }

  /** Next objective text for the HUD, with live counters. */
  objectiveText() {
    const d = this.def;
    if (this.state !== 'active') return this.state === 'complete' ? 'MISSION COMPLETE' : 'MISSION FAILED';
    if (d.id === 'rings' || d.id === 'recon' || d.id === 'takeoff' || d.id === 'rescue') {
      const total = this.rings.length;
      let extra = '';
      if (this.ringIndex < total) {
        const dist = Math.round(this.flight.pos.distanceTo(this.rings[this.ringIndex].pos));
        extra = `  •  NEXT RING ${dist} m`;
      }
      return `FLY THROUGH ${this.ringIndex === total ? 'ALL' : 'ORANGE'} RING ${this.ringIndex}/${total}${extra}`;
    }
    if (d.id === 'ils' || d.id === 'stormils') {
      return this.flight.landed ? 'LANDED — RATED' : 'ILS RWY 09 — FOLLOW THE GLIDESLOPE';
    }
    if (d.id === 'emergency') {
      return this.flight.landed ? 'DIVERTED — SAFE ON THE GROUND' : 'DIVERT TO ALPINE STRIP — FUEL LOW';
    }
    return 'FLY THE MISSION';
  }

  /** ILS: localizer (lateral) and glideslope (vertical) deviation in dots, + PAPI lights. */
  ils() {
    const f = this.flight;
    const thrX = -RUNWAY.length / 2;
    const dx = f.pos.x - thrX; // distance past the threshold (negative on approach)
    const dist = Math.abs(dx);
    const lat = Math.atan2(f.pos.z, Math.max(1, dist)) * (180 / Math.PI);
    const pathAlt = RUNWAY.elevation + Math.tan((3 * Math.PI) / 180) * dist;
    const gs = Math.atan2(f.pos.y - pathAlt, Math.max(1, dist)) * (180 / Math.PI);
    const papi = this.world.updatePapi(f.pos.x, f.pos.y, f.pos.z);
    return {
      active: dist < 9000 && dist > 0 && f.pos.x < thrX + 200,
      locDots: Math.max(-2.5, Math.min(2.5, lat / 1.25)),
      gsDots: Math.max(-2.5, Math.min(2.5, gs / 0.35)),
      papi,
      distM: Math.round(dist),
    };
  }

  landingRating(t) {
    let points = 500;
    let grade = 'PERFECT';
    const sink = t.sinkFpm;
    const centre = t.centreline;
    const hdg = t.headingErr;
    const bank = t.bankDeg;
    if (sink > 600) { points -= 150; grade = 'HARD'; }
    if (sink > 300) { points -= 80; if (grade === 'PERFECT') grade = 'GOOD'; }
    if (centre > 10) { points -= 100; if (grade === 'PERFECT') grade = 'GOOD'; }
    if (centre > 5) { points -= 40; }
    if (hdg > 8) { points -= 80; if (grade === 'PERFECT') grade = 'GOOD'; }
    if (bank > 10) { points -= 60; }
    if (t.rough) { points -= 100; grade = 'ROUGH'; }
    points = Math.max(50, points);
    return { grade, points };
  }

  update(dt) {
    if (this.state !== 'active') return;
    const f = this.flight;
    this.timer -= dt;
    if (this.timer <= 0 && !f.landed) {
      this.fail('Out of time');
      return;
    }
    if (f.crashed) {
      this.fail(f.crashReason === 'terrain' ? 'Crashed into terrain' : `Crashed — ${f.crashReason}`);
      return;
    }
    if (f.fuel <= 0 && !f.landed && this.def.id === 'emergency') {
      this.fail('Fuel exhausted');
      return;
    }
    // Rings, in order.
    if (this.ringIndex < this.rings.length) {
      const ring = this.rings[this.ringIndex];
      const d = f.pos.distanceTo(ring.pos);
      if (d < RING_RADIUS - 4) {
        ring.passed = true;
        this.ringIndex += 1;
        this.updateRingVisuals();
        const bonus = this.def.id === 'rings' ? 200 : 150;
        this.score += bonus;
        this.flash(`RING ${this.ringIndex}/${this.rings.length}  +${bonus}`);
      }
    }
    // Objectives.
    const o = this.objectives;
    const mark = (id) => { const ob = o.find((x) => x.id === id); if (ob && !ob.done) { ob.done = true; } };
    if (this.def.id === 'takeoff') {
      if (!f.onGround) mark('takeoff');
      if (f.altFt > 3000) mark('climb');
      if (this.ringIndex >= this.rings.length) mark('gates');
      if (o.every((x) => x.done)) this.complete('Departure complete');
    } else if (this.def.id === 'rings' || this.def.id === 'recon' || this.def.id === 'rescue') {
      if (this.ringIndex >= this.rings.length) {
        const timeBonus = Math.max(0, Math.round(this.timer)) * 5;
        this.score += timeBonus;
        this.complete(`All rings — time bonus +${timeBonus}`);
      }
    } else if (this.def.id === 'ils' || this.def.id === 'emergency' || this.def.id === 'stormils') {
      const ils = this.ils();
      if (ils.active && Math.abs(ils.locDots) < 1.5) mark('approach');
      if (f.landed && f.touchdown) {
        const r = this.landingRating(f.touchdown);
        this.score += r.points;
        mark('land');
        this.complete(`Landing rated ${r.grade} — +${r.points}`);
      }
    }
    if (this.messageT > 0) this.messageT -= dt;
  }

  /** Mark ring i passed (green) — used by the screenshot staging to show a course in progress. */
  passRing(i) {
    const ring = this.rings[i];
    if (!ring || ring.passed) return;
    ring.passed = true;
    this.ringIndex = Math.max(this.ringIndex, i + 1);
    this.updateRingVisuals();
  }

  flash(text) {
    this.message = text;
    this.messageT = 2.5;
  }

  complete(text) {
    this.state = 'complete';
    this.result = text;
    this.score += 250;
  }

  fail(text) {
    this.state = 'failed';
    this.result = text;
  }

  dispose() {
    for (const r of this.rings) this.scene.remove(r.mesh);
    if (this.nextHalo) this.scene.remove(this.nextHalo);
  }
}
