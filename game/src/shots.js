// The screenshot scenes behind ?shot=chase|cockpit|runway|rings|hangar. Each one stages a
// real, flyable state — a fixed aircraft, mission and camera — so the frame is what a
// short session of the game really looks like, and the same shot always gives the same
// frame.

/** Place the aircraft at (x, y, z) with the given heading (deg, 090 = east) and pitch
 *  (rad, positive = nose up), trimmed for level flight. `fpaDeg` is the flight-path
 *  angle (negative = descending): the shot loop never steps the flight model, so the
 *  vertical speed has to be staged explicitly here — otherwise the HUD shows VSI +0
 *  even on final. vs = speed * sin(fpa). */
function place(flight, x, y, z, speedKt, throttle, headingDeg = 90, pitch = 0, fpaDeg = 0) {
  flight.pos.set(x, y, z);
  flight.heading = (headingDeg * Math.PI) / 180;
  flight.pitch = pitch;
  flight.roll = 0;
  flight.speed = (speedKt / 1.94384);
  flight.throttle = throttle;
  flight.throttleTarget = throttle;
  flight.onGround = false;
  flight.fuel = 78;
  flight.vs = flight.speed * Math.sin((fpaDeg * Math.PI) / 180);
  // AOA is otherwise only computed in step(), which never runs in shot mode —
  // stage it explicitly too, or the HUD reads 0.0 deg even in a nose-up flare.
  // AOA = pitch minus flight-path angle.
  flight.aoa = ((pitch - (fpaDeg * Math.PI) / 180) * 180) / Math.PI;
}

/** Set `game` to the named scene and return the camera mode to shoot it with —
 *  or 'hangar' for the hangar screen, which boot() shows instead of the HUD. */
export function stageShot(name, game) {
  const G = game;
  if (name === 'hangar') {
    // Hangar screen over a sunset city backdrop: all seven aircraft cards with
    // stat bars and spec sheets, the mission/location/weather overview, the skyline
    // and sun behind them.
    G.selectAircraft('falcon');
    G.selectLocation('meridian');
    G.selectWeather('sunset');
    G.startMission('recon');
    place(G.flight, 5400, 230, 100, 250, 0.7, 270);
    G.setCameraMode('chase');
    return 'hangar';
  }
  if (name === 'cockpit') {
    // Cockpit on final: ILS alive, gear down, PAPI ahead, city and runway in view.
    G.selectAircraft('falcon');
    G.selectLocation('meridian');
    G.selectWeather('clear');
    G.startMission('ils');
    G.flight.gear = true;
    G.flight.flaps = 1;
    place(G.flight, -4200, 210, 60, 165, 0.45);
    G.setCameraMode('cockpit');
    return 'cockpit';
  }
  if (name === 'runway') {
    // Short final in the airliner: on the 3 deg path (2 white / 2 red PAPI), gear
    // down, flaps 2, nose-up flare attitude, approach lights and threshold ahead.
    // (The ILS mission forces storm weather — the grey sky and 22 kt wind are the
    // mission's crosswind, and the lights read well against it.) 400 m from the
    // threshold, ON the 3 deg path (path alt 33 m), so the PAPI reads 2W/2R, and a
    // -3 deg flight path so the VSI shows a real descent (~-690 fpm) instead of +0.
    // Flare pitch 0.12 rad (~7 deg) with the -3 deg path gives AOA ~10 deg, so the
    // nose-up attitude reads clearly in the frame and on the HUD (was 0.08 rad and
    // AOA 0.0 deg — the pitch-up was invisible).
    G.selectAircraft('skybus');
    G.selectLocation('meridian');
    G.selectWeather('clear');
    G.startMission('ils');
    G.flight.gear = true;
    G.flight.flaps = 2;
    place(G.flight, -2000, 34, 0, 130, 0.4, 90, 0.12, -3);
    // Pull the chase camera back and up so the runway strip, threshold and
    // approach lights read ahead below the jet instead of hiding behind it — but
    // keep it low enough that the flare pitch-up still reads against the horizon.
    G.shotCamBack = 46;
    G.shotCamUp = 13;
    G.setCameraMode('chase');
    return 'chase';
  }
  if (name === 'rings') {
    // Ring slalom mid-course in the rain: the aircraft is 250 m short of ring 2
    // (rings 0 and 1 already passed — HUD reads RING 2/8), so rings 2, 3 and 4
    // recede down the course in one frame: the next ring bright orange with its
    // halo, the following two dim orange, reading as one coherent line. A wide
    // FOV (72) and a high pulled-back camera (back 60, up 28) keep all three in
    // frame. (A passed ring cannot sit in a forward chase frame at a readable
    // size: it lies behind the aircraft, hence behind the camera too — the
    // three-ring sequence plus the HUD's RING 2/8 counter is the visible proof
    // of coherence. Staging just past a ring only puts a giant green circle
    // between the camera and the jet.)
    G.selectAircraft('falcon');
    G.selectLocation('valley');
    G.selectWeather('rain');
    G.startMission('rings');
    G.mission.passRing(0);
    G.mission.passRing(1);
    const r2 = G.mission.rings[2];
    place(G.flight, r2.pos.x - 250, r2.pos.y + 7, r2.pos.z, 210, 0.7);
    if (G.world.rain) G.world.setRainFocus(G.flight.pos.x, G.flight.pos.z);
    G.shotCamBack = 60;
    G.shotCamUp = 28;
    G.shotFov = 72;
    G.setCameraMode('chase');
    return 'chase';
  }
  // Default (chase): the money shot — sunset over Meridian City. The aircraft sits
  // east of the city at 170 m, heading west (270) straight at the low sun, so the
  // skyline reads as one dense lit band at the horizon, the runway strip reads
  // right-of-center ahead, and the sun disc sits left-of-center — runway + PAPI
  // country + lit city + sun in one frame. The recon gate at (2500, 120, -2200)
  // is ~49 deg off-axis from z=1100, so no ring is cut by the ALT tape at the
  // frame edge. (A lower/closer position inside the city scattered the skyline
  // and left the bottom half empty green.) Camera pulled slightly back and kept
  // low so the horizon sits high and the ground band shrinks.
  G.selectAircraft('falcon');
  G.selectLocation('meridian');
  G.selectWeather('sunset');
  G.startMission('recon');
  place(G.flight, 5400, 130, 1100, 250, 0.7, 270);
  G.shotCamBack = 30;
  G.shotCamUp = 6;
  G.setCameraMode('chase');
  return 'chase';
}
