// The glass-cockpit HUD: heading tape, airspeed and altitude tapes, an artificial horizon
// with a pitch ladder, throttle/fuel/G/AOA, gear/flaps/SAS, wind, ILS with PAPI, the ND
// radar and the EICAS engine page. Canvases draw the moving parts; the DOM holds the rest.

import { KT, FT } from './config.js';

function fmt(n, digits = 0) { return n.toFixed(digits); }

export class HUD {
  constructor() {
    this.el = {};
    const ids = ['hud', 'compass', 'hdg', 'obj-text', 'obj-score', 'obj-time', 'ias', 'mach',
      'alt', 'agl', 'vsi', 'thr-fill', 'thr-val', 'fuel-fill', 'fuel-val', 'g-val', 'aoa-val',
      'gear', 'flaps', 'sas', 'wind', 'ils-line', 'ils-loc', 'ils-gs', 'papi', 'papi-text',
      'warn', 'flash', 'nd-wrap', 'eicas', 'score-big'];
    for (const id of ids) this.el[id] = document.getElementById(id);
    this.horizon = document.getElementById('horizon');
    this.hctx = this.horizon.getContext('2d');
    this.visible = true;
    this.speedCv = document.getElementById('speed-tape');
    this.sctx = this.speedCv.getContext('2d');
    this.altCv = document.getElementById('alt-tape');
    this.actx = this.altCv.getContext('2d');
    this.nd = document.getElementById('nd');
    this.ndctx = this.nd.getContext('2d');
    this.cctx = document.getElementById('compass').getContext('2d');
  }

  setVisible(v) { this.visible = v; this.el.hud.style.display = v ? 'block' : 'none'; }
  toggle() { this.setVisible(!this.visible); }
  setCockpit(v) { this.el['nd-wrap'].style.display = v ? 'block' : 'none'; }

  drawCompass(headingDeg) {
    const c = this.cctx; const W = 420; const H = 44;
    c.clearRect(0, 0, W, H);
    c.fillStyle = 'rgba(8,16,24,0.55)';
    c.fillRect(0, 0, W, H);
    const pxPerDeg = 4;
    const centre = W / 2;
    c.fillStyle = '#cfe3f5'; c.strokeStyle = '#cfe3f5';
    c.font = 'bold 13px system-ui, sans-serif'; c.textAlign = 'center';
    for (let d = -60; d <= 60; d += 5) {
      const deg = ((Math.round(headingDeg) + d) % 360 + 360) % 360;
      const x = centre + d * pxPerDeg;
      const major = deg % 30 === 0;
      c.beginPath(); c.moveTo(x, major ? 8 : 16); c.lineTo(x, 26); c.stroke();
      if (major) {
        const label = deg === 0 ? 'N' : deg === 90 ? 'E' : deg === 180 ? 'S' : deg === 270 ? 'W' : String(deg).padStart(3, '0');
        c.fillText(label, x, 40);
      }
    }
    c.fillStyle = '#7dffb0';
    c.beginPath(); c.moveTo(centre - 7, 0); c.lineTo(centre + 7, 0); c.lineTo(centre, 9); c.fill();
  }

  drawTape(ctx, W, H, value, step, labelEvery, unit) {
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = 'rgba(8,16,24,0.55)';
    ctx.fillRect(0, 0, W, H);
    const pxPerUnit = 1.1;
    const centre = H / 2;
    ctx.font = 'bold 13px system-ui, sans-serif'; ctx.textAlign = 'left';
    const start = Math.floor((value - H / 2 / pxPerUnit) / step) * step;
    const end = value + H / 2 / pxPerUnit;
    for (let v = start; v <= end; v += step) {
      if (v < 0) continue;
      const y = centre - (v - value) * pxPerUnit;
      const major = v % labelEvery === 0;
      ctx.strokeStyle = major ? '#cfe3f5' : '#5a6b7d';
      ctx.beginPath(); ctx.moveTo(major ? 8 : 18, y); ctx.lineTo(30, y); ctx.stroke();
      if (major) {
        ctx.fillStyle = '#cfe3f5';
        ctx.fillText(String(v), 34, y + 4);
      }
    }
    ctx.fillStyle = 'rgba(125,255,176,0.9)';
    ctx.fillRect(0, centre - 13, 30, 26);
    ctx.fillStyle = '#06210f';
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.fillText(String(Math.round(value)), 3, centre + 5);
    ctx.fillStyle = '#9fb3c8';
    ctx.font = '11px system-ui, sans-serif';
    ctx.fillText(unit, 3, H - 6);
  }

  drawHorizon(flight, dt) {
    const c = this.hctx; const S = 240; const cx = S / 2; const cy = S / 2;
    c.clearRect(0, 0, S, S);
    c.save();
    c.beginPath(); c.arc(cx, cy, 104, 0, Math.PI * 2); c.clip();
    const pitchDeg = (flight.pitch * 180) / Math.PI;
    const roll = flight.roll;
    c.translate(cx, cy);
    c.rotate(-roll);
    const py = pitchDeg * 2.4;
    c.translate(0, py);
    // Sky and ground.
    const sky = c.createLinearGradient(0, -140, 0, 0);
    sky.addColorStop(0, '#2a6db0'); sky.addColorStop(1, '#7ec0ee');
    c.fillStyle = sky; c.fillRect(-140, -260, 280, 260);
    const gnd = c.createLinearGradient(0, 0, 0, 140);
    gnd.addColorStop(0, '#8a6a42'); gnd.addColorStop(1, '#4a3520');
    c.fillStyle = gnd; c.fillRect(-140, 0, 280, 260);
    // Horizon line.
    c.strokeStyle = '#ffffff'; c.lineWidth = 2;
    c.beginPath(); c.moveTo(-140, 0); c.lineTo(140, 0); c.stroke();
    // Pitch ladder, every 10 deg.
    c.font = 'bold 11px system-ui, sans-serif'; c.textAlign = 'center';
    for (let d = -30; d <= 30; d += 10) {
      if (d === 0) continue;
      const y = -d * 2.4;
      const w = d % 20 === 0 ? 46 : 28;
      c.beginPath(); c.moveTo(-w, y); c.lineTo(w, y); c.stroke();
      c.fillStyle = '#ffffff';
      c.fillText(String(Math.abs(d)), -w - 16, y + 4);
      c.fillText(String(Math.abs(d)), w + 16, y + 4);
    }
    c.restore();
    // Bank arc and pointer.
    c.save();
    c.translate(cx, cy);
    c.strokeStyle = '#cfe3f5'; c.lineWidth = 2;
    c.beginPath(); c.arc(0, 0, 96, -Math.PI * 0.75, -Math.PI * 0.25); c.stroke();
    c.rotate(-roll);
    c.fillStyle = '#7dffb0';
    c.beginPath(); c.moveTo(0, -96); c.lineTo(-6, -84); c.lineTo(6, -84); c.fill();
    c.restore();
    // Fixed aircraft symbol + flight-path marker.
    c.strokeStyle = '#ffd23f'; c.lineWidth = 3;
    c.beginPath(); c.moveTo(cx - 34, cy); c.lineTo(cx - 12, cy); c.moveTo(cx + 12, cy); c.lineTo(cx + 34, cy); c.stroke();
    c.beginPath(); c.arc(cx, cy, 4, 0, Math.PI * 2); c.stroke();
    const fpa = (flight.vs / Math.max(20, flight.speed)) * 57.3;
    const fpy = cy - (flight.pitch * 57.3 - fpa) * 2.4;
    c.strokeStyle = '#7dffb0'; c.lineWidth = 2;
    c.beginPath(); c.arc(cx, Math.max(20, Math.min(S - 20, fpy)), 9, 0, Math.PI * 2); c.stroke();
    c.beginPath(); c.moveTo(cx - 16, Math.max(20, Math.min(S - 20, fpy))); c.lineTo(cx - 9, Math.max(20, Math.min(S - 20, fpy))); c.moveTo(cx + 9, Math.max(20, Math.min(S - 20, fpy))); c.lineTo(cx + 16, Math.max(20, Math.min(S - 20, fpy))); c.stroke();
  }

  drawND(flight, mission, world) {
    const c = this.ndctx; const S = 200; const cx = S / 2; const cy = S / 2;
    c.clearRect(0, 0, S, S);
    c.fillStyle = 'rgba(6,18,12,0.75)';
    c.beginPath(); c.arc(cx, cy, 96, 0, Math.PI * 2); c.fill();
    c.strokeStyle = 'rgba(125,255,176,0.35)';
    for (const r of [32, 64, 96]) { c.beginPath(); c.arc(cx, cy, r, 0, Math.PI * 2); c.stroke(); }
    c.save();
    c.translate(cx, cy);
    c.rotate(-flight.heading);
    // Runway (east-west).
    c.strokeStyle = '#ffffff'; c.lineWidth = 3;
    c.beginPath(); c.moveTo(-80, 0); c.lineTo(80, 0); c.stroke();
    // Rings.
    if (mission) {
      for (const ring of mission.rings) {
        const dx = (ring.pos.x - flight.pos.x) / 60;
        const dz = (ring.pos.z - flight.pos.z) / 60;
        if (Math.hypot(dx, dz) > 92) continue;
        c.fillStyle = ring.passed ? '#39d353' : '#ff7a1a';
        c.beginPath(); c.arc(dx, dz, ring.passed ? 3 : 5, 0, Math.PI * 2); c.fill();
      }
    }
    c.restore();
    // Aircraft triangle, heading up.
    c.fillStyle = '#7dffb0';
    c.beginPath(); c.moveTo(cx, cy - 10); c.lineTo(cx - 7, cy + 8); c.lineTo(cx + 7, cy + 8); c.fill();
    c.fillStyle = '#cfe3f5'; c.font = 'bold 11px system-ui, sans-serif'; c.textAlign = 'left';
    c.fillText('ND', 8, 16);
  }

  update(flight, mission, world, dt, cameraMode) {
    const f = flight;
    const hdgDeg = ((f.heading * 180) / Math.PI % 360 + 360) % 360;
    this.drawCompass(hdgDeg);
    this.el.hdg.textContent = String(Math.round(hdgDeg)).padStart(3, '0');
    this.drawTape(this.sctx, 70, 220, f.speedKt, 10, 20, 'KT');
    this.el.ias.textContent = `${Math.round(f.speedKt)}`;
    this.el.mach.textContent = `M ${f.mach.toFixed(2)}`;
    this.drawTape(this.actx, 70, 220, Math.max(0, f.altFt), 100, 500, 'FT');
    this.el.alt.textContent = `${Math.round(f.altFt)}`;
    this.el.agl.textContent = `AGL ${Math.round(f.aglFt)}`;
    this.el.vsi.textContent = `VSI ${f.vs >= 0 ? '+' : ''}${Math.round(f.vs * FT * 60)}`;
    this.drawHorizon(f, dt);
    // Throttle / fuel / G / AOA.
    this.el['thr-fill'].style.width = `${Math.round(f.throttle * 100)}%`;
    this.el['thr-val'].textContent = `${Math.round(f.throttle * 100)}%`;
    this.el['fuel-fill'].style.width = `${Math.round(f.fuel)}%`;
    this.el['fuel-fill'].style.background = f.fuel < 20 ? '#ff5a5a' : '#7dffb0';
    this.el['fuel-val'].textContent = `${Math.round(f.fuel)}%`;
    this.el['g-val'].textContent = `${f.g.toFixed(1)} G`;
    this.el['g-val'].style.color = f.g > f.def.gLimit ? '#ff5a5a' : '#cfe3f5';
    this.el['aoa-val'].textContent = `${f.aoa.toFixed(1)}°`;
    // Gear / flaps / SAS / wind.
    const setChip = (el, on, label) => { el.textContent = label; el.className = on ? 'chip on' : 'chip'; };
    setChip(this.el.gear, f.gear, 'GEAR');
    setChip(this.el.flaps, f.flaps > 0, f.flaps === 0 ? 'FLAPS 0' : `FLAPS ${f.flaps}`);
    setChip(this.el.sas, f.sas, 'SAS');
    this.el.wind.textContent = `WIND ${String(Math.round(world.weather.windDir)).padStart(3, '0')}°/${world.weather.windKt}KT`;
    // ILS + PAPI.
    if (mission) {
      const ils = mission.ils();
      if (ils.active && !f.onGround) {
        this.el['ils-line'].style.display = 'block';
        this.el['ils-line'].textContent = `ILS RWY 09  •  ${ils.distM} m`;
        this.el['ils-loc'].style.left = `${50 + ils.locDots * 18}%`;
        this.el['ils-gs'].style.top = `${50 - ils.gsDots * 18}%`;
        const whites = ils.papi.reduce((a, b) => a + b, 0);
        this.el['papi-text'].textContent = `PAPI ${whites}W/${4 - whites}R`;
        const lights = this.el.papi.children;
        for (let i = 0; i < 4; i += 1) {
          lights[i].style.background = ils.papi[i] ? '#ffffff' : '#ff2222';
        }
      } else {
        this.el['ils-line'].style.display = 'none';
      }
      this.el['obj-text'].textContent = mission.objectiveText();
      this.el['obj-score'].textContent = `SCORE ${mission.score}`;
      this.el['obj-time'].textContent = mission.timer > 0 ? this.clock(mission.timer) : '--:--';
      if (mission.messageT > 0) {
        this.el.flash.textContent = mission.message;
        this.el.flash.style.opacity = '1';
      } else {
        this.el.flash.style.opacity = '0';
      }
      this.drawND(f, mission, world);
    }
    // Warnings.
    const warns = [];
    if (f.stall) warns.push('STALL');
    if (f.fuel < 20) warns.push('LOW FUEL');
    if (f.g > f.def.gLimit) warns.push('OVER-G');
    if (f.onGround && f.speedKt > 30 && !f.gear) warns.push('GEAR UP');
    this.el.warn.textContent = warns.join('  •  ');
    this.el.warn.style.display = warns.length ? 'block' : 'none';
    // EICAS.
    this.el.eicas.innerHTML =
      `N1 ${Math.round(f.throttle * 98)}%  •  EGT ${Math.round(420 + f.throttle * 380)}°C  •  ` +
      `FF ${Math.round(f.throttle * f.def.fuelBurn * 820)} kg/h  •  FUEL ${Math.round(f.fuel)}%`;
    this.el['score-big'].textContent = mission ? String(mission.score) : '0';
    this.setCockpit(cameraMode === 'cockpit');
  }

  clock(s) {
    const m = Math.floor(s / 60);
    const ss = Math.floor(s % 60);
    return `${String(m).padStart(2, '0')}:${String(ss).padStart(2, '0')}`;
  }
}
