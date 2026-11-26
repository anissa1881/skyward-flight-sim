// The world: one analytic heightfield for the whole island, a 3.2 km runway with PAPI,
// a control tower, hangars, a city skyline, drifting clouds and a sky that follows the
// weather. The same height function drives the render and the ground collision.

import { LOCATIONS, RUNWAY, WEATHER } from './config.js';
import { makeNoise2D, fbm, mulberry32 } from './random.js';

const WORLD_SIZE = 12000;
const SEGMENTS = 160;

export class World {
  constructor(scene, locationId, weatherId) {
    this.scene = scene;
    this.location = LOCATIONS[locationId];
    this.weather = WEATHER[weatherId];
    this.noise = makeNoise2D(this.location.seed * 7919 + 13);
    this.rand = mulberry32(this.location.seed * 131 + 7);
    this.clouds = [];
    this.papiUnits = [];
    this.beacon = null;
    this.time = 0;
    this.buildTerrain();
    this.buildOcean();
    this.buildRunway();
    this.buildTower();
    this.buildHangars();
    this.buildCity();
    this.buildClouds();
    this.applyWeather();
  }

  /** Terrain height in metres at (x, z). The runway corridor is flattened to the runway. */
  groundHeight(x, z) {
    const L = this.location;
    const r = Math.hypot(x, z);
    let h = fbm(this.noise, x * 0.00012 + 5, z * 0.00012 + 5, 4) * 90 * L.hills;
    // Mountain ring far from the field.
    const ring = Math.max(0, (r - 3200) / 2800);
    h += fbm(this.noise, x * 0.00008 + 40, z * 0.00008 + 40, 4) * 420 * L.mountain * ring;
    // A valley carved along a diagonal for the valley location.
    if (L.id === 'valley') {
      const d = Math.abs((x + z) * 0.7071);
      h -= Math.max(0, 1 - d / 900) * 55;
    }
    // Coast: the ground falls away to the sea on the west side.
    h -= Math.max(0, (-x - 1800) / 2600) * 55 * L.water;
    h -= Math.max(0, (z - 4200) / 2200) * 45 * L.water;
    // Flatten the runway corridor to runway elevation.
    const rw = this.runwayCenter();
    const dx = x - rw.x; const dz = z - rw.z;
    const along = Math.abs(dx); // runway runs east-west (heading 090)
    const across = Math.abs(dz);
    if (along < 1900 && across < 260) {
      const t = Math.max(0, Math.min(1, (across - 90) / 170)) * Math.max(0, Math.min(1, (along - 1600) / 300));
      h = RUNWAY.elevation + (h - RUNWAY.elevation) * t;
    }
    return Math.max(h, -6);
  }

  runwayCenter() { return { x: 0, z: 0 }; }

  buildTerrain() {
    const geo = new THREE.PlaneGeometry(WORLD_SIZE, WORLD_SIZE, SEGMENTS, SEGMENTS);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position;
    const colors = new Float32Array(pos.count * 3);
    const cGrass = new THREE.Color(0x5d8a4a);
    const cGrassDry = new THREE.Color(0x8a9a4a);
    const cRock = new THREE.Color(0x6e6a63);
    const cSnow = new THREE.Color(0xe8edf2);
    const cSand = new THREE.Color(0xc9b78a);
    const c = new THREE.Color();
    for (let i = 0; i < pos.count; i += 1) {
      const x = pos.getX(i); const z = pos.getZ(i);
      const h = this.groundHeight(x, z);
      pos.setY(i, h);
      const n = fbm(this.noise, x * 0.001 + 9, z * 0.001 + 9, 2);
      if (h < 2) c.copy(cSand);
      else if (h > 260 || (this.location.snow > 0.5 && h > 200)) c.copy(cSnow);
      else if (h > 150) c.copy(cRock);
      else c.copy(cGrass).lerp(cGrassDry, n * 0.7);
      colors[i * 3] = c.r; colors[i * 3 + 1] = c.g; colors[i * 3 + 2] = c.b;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.computeVertexNormals();
    const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
    this.terrain = new THREE.Mesh(geo, mat);
    this.scene.add(this.terrain);
  }

  buildOcean() {
    const geo = new THREE.PlaneGeometry(30000, 30000);
    geo.rotateX(-Math.PI / 2);
    const mat = new THREE.MeshLambertMaterial({ color: 0x1f6fb2, transparent: true, opacity: 0.92 });
    this.ocean = new THREE.Mesh(geo, mat);
    this.ocean.position.y = 0;
    this.scene.add(this.ocean);
  }

  buildRunway() {
    const g = new THREE.Group();
    const L = RUNWAY.length; const W = RUNWAY.width;
    const asphalt = new THREE.Mesh(
      new THREE.PlaneGeometry(L, W),
      new THREE.MeshLambertMaterial({ color: 0x2b2e33 }),
    );
    asphalt.rotation.x = -Math.PI / 2;
    asphalt.position.y = RUNWAY.elevation + 0.2;
    g.add(asphalt);
    // Threshold piano keys and centreline dashes.
    const white = new THREE.MeshBasicMaterial({ color: 0xf2f2f2 });
    for (const end of [-1, 1]) {
      for (let k = -3; k <= 3; k += 1) {
        const key = new THREE.Mesh(new THREE.PlaneGeometry(18, 3), white);
        key.rotation.x = -Math.PI / 2;
        key.position.set(end * (L / 2 - 30), RUNWAY.elevation + 0.35, k * 6);
        g.add(key);
      }
    }
    for (let x = -L / 2 + 120; x < L / 2 - 120; x += 90) {
      const dash = new THREE.Mesh(new THREE.PlaneGeometry(40, 2.5), white);
      dash.rotation.x = -Math.PI / 2;
      dash.position.set(x, RUNWAY.elevation + 0.35, 0);
      g.add(dash);
    }
    // Edge lights, every 100 m, both sides.
    const lightGeo = new THREE.SphereGeometry(1.6, 6, 6);
    const lightMat = new THREE.MeshBasicMaterial({ color: 0xfff2b0 });
    for (let x = -L / 2; x <= L / 2; x += 100) {
      for (const s of [-1, 1]) {
        const lamp = new THREE.Mesh(lightGeo, lightMat);
        lamp.position.set(x, RUNWAY.elevation + 1.2, s * (W / 2 + 3));
        g.add(lamp);
      }
    }
    // Runway designators 09 / 27 as simple white bars (readable from the air).
    const desig = (x, z) => {
      const bar = new THREE.Mesh(new THREE.PlaneGeometry(10, 30), white);
      bar.rotation.x = -Math.PI / 2;
      bar.position.set(x, RUNWAY.elevation + 0.35, z);
      g.add(bar);
    };
    desig(-L / 2 + 90, -12); desig(-L / 2 + 90, 12);
    desig(L / 2 - 90, -12); desig(L / 2 - 90, 12);
    // Approach light system: white bars stepping out 720 m before the RWY 09 threshold.
    for (let i = 1; i <= 6; i += 1) {
      const bar = new THREE.Mesh(new THREE.PlaneGeometry(3, 24), white);
      bar.rotation.x = -Math.PI / 2;
      bar.position.set(-L / 2 - i * 120, RUNWAY.elevation + 0.3, 0);
      g.add(bar);
    }
    // PAPI: 4 units left of the approach end (RWY 09), 300 m past the threshold.
    const papiX = -L / 2 + 300;
    for (let i = 0; i < 4; i += 1) {
      const unit = new THREE.Mesh(
        new THREE.BoxGeometry(4, 2, 3),
        new THREE.MeshBasicMaterial({ color: 0xffffff }),
      );
      unit.position.set(papiX, RUNWAY.elevation + 1, 28 + i * 6);
      g.add(unit);
      this.papiUnits.push(unit);
    }
    this.scene.add(g);
    this.runwayGroup = g;
  }

  buildTower() {
    const g = new THREE.Group();
    const shaft = new THREE.Mesh(
      new THREE.CylinderGeometry(6, 9, 55, 10),
      new THREE.MeshLambertMaterial({ color: 0xcfd6dd }),
    );
    shaft.position.y = 27.5;
    const cab = new THREE.Mesh(
      new THREE.CylinderGeometry(11, 9, 10, 10),
      new THREE.MeshLambertMaterial({ color: 0x2a3a4a }),
    );
    cab.position.y = 60;
    const roof = new THREE.Mesh(
      new THREE.ConeGeometry(12, 5, 10),
      new THREE.MeshLambertMaterial({ color: 0x8a2f2f }),
    );
    roof.position.y = 67;
    this.beacon = new THREE.Mesh(
      new THREE.SphereGeometry(1.6, 8, 8),
      new THREE.MeshBasicMaterial({ color: 0xff2222 }),
    );
    this.beacon.position.y = 70;
    g.add(shaft, cab, roof, this.beacon);
    g.position.set(-900, RUNWAY.elevation, -140);
    this.scene.add(g);
  }

  buildHangars() {
    const g = new THREE.Group();
    const mat = new THREE.MeshLambertMaterial({ color: 0x7a8894 });
    const door = new THREE.MeshLambertMaterial({ color: 0x3a4a58 });
    for (let i = 0; i < 3; i += 1) {
      const h = new THREE.Group();
      const box = new THREE.Mesh(new THREE.BoxGeometry(70, 22, 46), mat);
      box.position.y = 11;
      const roof = new THREE.Mesh(new THREE.CylinderGeometry(23, 23, 70, 12, 1, false, 0, Math.PI), mat);
      roof.rotation.z = Math.PI / 2;
      roof.rotation.y = Math.PI / 2;
      roof.position.y = 22;
      const front = new THREE.Mesh(new THREE.PlaneGeometry(56, 18), door);
      front.position.set(0, 10, 23.2);
      h.add(box, roof, front);
      h.position.set(-700 + i * 110, RUNWAY.elevation, -190);
      g.add(h);
    }
    this.scene.add(g);
  }

  buildCity() {
    const L = this.location;
    const count = Math.round(120 * L.city);
    if (count === 0) return;
    const geo = new THREE.BoxGeometry(1, 1, 1);
    const mat = new THREE.MeshLambertMaterial({ color: 0x9aa7b5 });
    const win = new THREE.MeshLambertMaterial({ color: 0x2b3644, emissive: 0xffc36b, emissiveIntensity: 0.35 });
    const inst = new THREE.InstancedMesh(geo, mat, count);
    const dummy = new THREE.Object3D();
    const rand = mulberry32(L.seed * 17 + 3);
    let placed = 0;
    for (let i = 0; i < count; i += 1) {
      const gx = 2400 + rand() * 2600;
      const gz = (rand() - 0.5) * 3600;
      if (Math.abs(gz) < 200 && gx < 3600) continue; // keep the runway clear
      const w = 24 + rand() * 30;
      const d = 24 + rand() * 30;
      const hgt = 30 + rand() * rand() * (L.city > 0.8 ? 260 : 60);
      dummy.position.set(gx, RUNWAY.elevation + hgt / 2, gz);
      dummy.scale.set(w, hgt, d);
      dummy.updateMatrix();
      inst.setMatrixAt(placed, dummy.matrix);
      placed += 1;
    }
    inst.count = placed;
    this.scene.add(inst);
    // A few lit window strips on the tallest blocks.
    const strip = new THREE.Mesh(new THREE.BoxGeometry(300, 4, 2), win);
    strip.position.set(2600, RUNWAY.elevation + 120, 0);
    this.scene.add(strip);
  }

  buildClouds() {
    const rand = mulberry32(this.location.seed * 29 + 5);
    const mat = new THREE.MeshLambertMaterial({ color: 0xffffff, transparent: true, opacity: 0.82 });
    const n = Math.round(18 + 22 * this.weather.cloud);
    for (let i = 0; i < n; i += 1) {
      const puff = new THREE.Group();
      const puffs = 3 + Math.floor(rand() * 4);
      for (let j = 0; j < puffs; j += 1) {
        const r = 40 + rand() * 70;
        const s = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), mat);
        s.position.set((rand() - 0.5) * 220, (rand() - 0.5) * 24, (rand() - 0.5) * 120);
        s.scale.y = 0.45;
        puff.add(s);
      }
      puff.position.set((rand() - 0.5) * 14000, 700 + rand() * 900, (rand() - 0.5) * 14000);
      this.scene.add(puff);
      this.clouds.push(puff);
    }
  }

  applyWeather() {
    const W = this.weather;
    this.scene.background = new THREE.Color(W.sky);
    this.scene.fog = new THREE.Fog(W.fog, W.fogNear, W.fogFar);
    const elev = (W.sunElev * Math.PI) / 180;
    const az = (W.sunAz * Math.PI) / 180;
    const sun = new THREE.DirectionalLight(W.sun, 1.15);
    sun.position.set(Math.cos(elev) * Math.sin(az), Math.sin(elev), Math.cos(elev) * Math.cos(az)).multiplyScalar(1000);
    this.scene.add(sun);
    this.scene.add(new THREE.HemisphereLight(0xbfd9ee, 0x4a5a3a, 0.75));
    this.sun = sun;
    // A visible sun disc + halo: the directional light alone draws no sun, so at low
    // sun (sunset) the horizon would show only a coloured sky. Two camera-facing
    // sprites sit far out on the sun's ray — a bright core and a wide soft glow.
    const glowCanvas = document.createElement('canvas');
    glowCanvas.width = 256; glowCanvas.height = 256;
    const gctx = glowCanvas.getContext('2d');
    const grad = gctx.createRadialGradient(128, 128, 0, 128, 128, 128);
    grad.addColorStop(0, 'rgba(255,244,200,1)');
    grad.addColorStop(0.25, 'rgba(255,200,110,0.85)');
    grad.addColorStop(0.6, 'rgba(255,150,60,0.28)');
    grad.addColorStop(1, 'rgba(255,140,50,0)');
    gctx.fillStyle = grad;
    gctx.fillRect(0, 0, 256, 256);
    const glowTex = new THREE.CanvasTexture(glowCanvas);
    const sunDir = new THREE.Vector3(
      Math.cos(elev) * Math.sin(az), Math.sin(elev), Math.cos(elev) * Math.cos(az),
    );
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({
      map: glowTex, transparent: true, depthWrite: false, fog: false,
      opacity: W.id === 'sunset' ? 0.95 : 0.55,
    }));
    glow.position.copy(sunDir).multiplyScalar(11500);
    glow.scale.set(6800, 6800, 1);
    this.scene.add(glow);
    const core = new THREE.Sprite(new THREE.SpriteMaterial({
      map: glowTex, transparent: true, depthWrite: false, fog: false, opacity: 1,
    }));
    core.position.copy(sunDir).multiplyScalar(11400);
    core.scale.set(1300, 1300, 1);
    this.scene.add(core);
    this.sunSprites = [glow, core];
    const windRad = ((W.windDir + 180) * Math.PI) / 180;
    this.wind = { x: Math.sin(windRad), z: Math.cos(windRad), kt: W.windKt };
  }

  /** PAPI colours from the aircraft's angle above the PAPI units (3.0 deg glide).
   *  The 3D units change colour with the angle too, so the lights on the ground match
   *  the PAPI dots on the HUD. */
  updatePapi(px, py, pz) {
    const papiX = -RUNWAY.length / 2 + 300;
    const dx = px - papiX;
    const dz = pz - 44;
    const dist = Math.hypot(dx, dz);
    const angle = dist < 50 ? 3.0
      : (Math.atan2(py - (RUNWAY.elevation + 1), dist) * 180) / Math.PI;
    const thresholds = [3.5, 3.2, 2.8, 2.5];
    const colors = thresholds.map((t) => (angle > t ? 1 : 0));
    this.papiUnits.forEach((u, i) => u.material.color.setHex(colors[i] ? 0xffffff : 0xff2222));
    return colors;
  }

  update(dt) {
    this.time += dt;
    const w = this.wind;
    for (const c of this.clouds) {
      c.position.x += w.x * 6 * dt;
      c.position.z += w.z * 6 * dt;
      if (c.position.x > 7500) c.position.x = -7500;
      if (c.position.x < -7500) c.position.x = 7500;
      if (c.position.z > 7500) c.position.z = -7500;
      if (c.position.z < -7500) c.position.z = 7500;
    }
    if (this.beacon) this.beacon.visible = (this.time % 1.4) < 0.9;
  }
}
