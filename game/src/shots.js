// The screenshot scenes behind ?shot=chase|cockpit|runway|rings. Each one stages a real,
// flyable state — a fixed aircraft, mission and camera — so the frame is what a short
// session of the game really looks like, and the same shot always gives the same frame.

/** Place the aircraft at (x, y, z) with heading 090 (east), trimmed for level flight. */
function place(flight, x, y, z, speedKt, throttle) {
  flight.pos.set(x, y, z);
  flight.heading = Math.PI / 2;
  flight.pitch = 0;
  flight.roll = 0;
  flight.speed = (speedKt / 1.94384);
  flight.throttle = throttle;
  flight.throttleTarget = throttle;
  flight.onGround = false;
  flight.fuel = 78;
}

/** Set `game` to the named scene and return the camera mode to shoot it with. */
export function stageShot(name, game) {
  const G = game;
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
    // Short final in the airliner: gear down, flaps 2, runway strip + threshold
    // piano keys + PAPI ahead and below the jet, city skyline behind.
    G.selectAircraft('skybus');
    G.selectLocation('meridian');
    G.selectWeather('clear');
    G.startMission('ils');
    G.flight.gear = true;
    G.flight.flaps = 2;
    place(G.flight, -1850, 85, -40, 135, 0.4);
    G.setCameraMode('chase');
    return 'chase';
  }
  if (name === 'rings') {
    // Ring slalom in the valley: the next ring dead ahead, canyon walls around it.
    G.selectAircraft('falcon');
    G.selectLocation('valley');
    G.selectWeather('clear');
    G.startMission('rings');
    const ring = G.mission.rings[0];
    place(G.flight, ring.pos.x - 700, ring.pos.y + 10, ring.pos.z, 210, 0.7);
    G.setCameraMode('chase');
    return 'chase';
  }
  // Default (chase): the cover — sunset over Meridian City, runway and skyline ahead.
  G.selectAircraft('falcon');
  G.selectLocation('meridian');
  G.selectWeather('sunset');
  G.startMission('recon');
  place(G.flight, -1900, 170, -60, 250, 0.7);
  G.setCameraMode('chase');
  return 'chase';
}
