// The screenshot scenes behind ?shot=chase|cockpit|runway|rings|hangar. Each one stages a
// real, flyable state — a fixed aircraft, mission and camera — so the frame is what a
// short session of the game really looks like, and the same shot always gives the same
// frame.

/** Place the aircraft at (x, y, z) with the given heading (deg, 090 = east) and pitch
 *  (rad, positive = nose up), trimmed for level flight. */
function place(flight, x, y, z, speedKt, throttle, headingDeg = 90, pitch = 0) {
  flight.pos.set(x, y, z);
  flight.heading = (headingDeg * Math.PI) / 180;
  flight.pitch = pitch;
  flight.roll = 0;
  flight.speed = (speedKt / 1.94384);
  flight.throttle = throttle;
  flight.throttleTarget = throttle;
  flight.onGround = false;
  flight.fuel = 78;
}

/** Set `game` to the named scene and return the camera mode to shoot it with —
 *  or 'hangar' for the hangar screen, which boot() shows instead of the HUD. */
export function stageShot(name, game) {
  const G = game;
  if (name === 'hangar') {
    // Hangar screen over a sunset city backdrop: all five aircraft cards with
    // stat bars and spec sheets, the skyline and sun behind them.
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
    G.selectAircraft('skybus');
    G.selectLocation('meridian');
    G.selectWeather('clear');
    G.startMission('ils');
    G.flight.gear = true;
    G.flight.flaps = 2;
    place(G.flight, -2300, 65, 0, 130, 0.4, 90, 0.08);
    // Pull the chase camera back and up so the runway strip, threshold and
    // approach lights read ahead below the jet instead of hiding behind it.
    G.shotCamBack = 48;
    G.shotCamUp = 17;
    G.setCameraMode('chase');
    return 'chase';
  }
  if (name === 'rings') {
    // Ring slalom mid-course: ring 0 already passed (green), the next ring dead
    // ahead with the following ring visible beyond it, so the course reads as a line.
    G.selectAircraft('falcon');
    G.selectLocation('valley');
    G.selectWeather('clear');
    G.startMission('rings');
    G.mission.passRing(0);
    const ring = G.mission.rings[1];
    place(G.flight, ring.pos.x - 450, ring.pos.y + 10, ring.pos.z, 210, 0.7);
    G.setCameraMode('chase');
    return 'chase';
  }
  // Default (chase): the money shot — sunset over Meridian City. The aircraft sits
  // east of the city heading west (270), straight at the low sun, so the skyline,
  // the sun disc and the runway all read in one frame.
  G.selectAircraft('falcon');
  G.selectLocation('meridian');
  G.selectWeather('sunset');
  G.startMission('recon');
  place(G.flight, 5400, 230, 100, 250, 0.7, 270);
  G.setCameraMode('chase');
  return 'chase';
}
