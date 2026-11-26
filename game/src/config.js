// Skyward — 3D Flight Simulator. Every tuning number, aircraft, mission, location and
// weather preset in one place, so the rest of the game reads like a spec sheet.

export const STEP = 1 / 60;
export const KT = 1.94384; // m/s -> knots
export const FT = 3.28084; // m -> feet
export const BEST_KEY = 'skyward.best';

/** The three flyable aircraft. Handling really differs: the interceptor is twitchy and
 *  fast, the airliner is heavy and forgiving, the STOL is slow and floats at low speed. */
export const AIRCRAFT = {
  falcon: {
    id: 'falcon',
    name: 'Falcon-9 Interceptor',
    role: 'Fighter',
    color: 0x8fa3b8,
    accent: 0xff5a3c,
    maxSpeedKt: 520,
    cruiseKt: 380,
    stallKt: 95,
    rotateKt: 120,
    accel: 1.0,
    turnRate: 1.0,
    pitchRate: 1.0,
    gLimit: 9,
    fuelCap: 100,
    fuelBurn: 1.0,
    rangeNm: 420,
    desc: 'Single-seat interceptor. Razor turn rate, brutal climb, drinks fuel and stalls hot.',
    stats: { speed: 0.95, agility: 0.95, stall: 0.35, range: 0.35, stol: 0.25 },
  },
  skybus: {
    id: 'skybus',
    name: 'Skybus 240 Airliner',
    role: 'Airliner',
    color: 0xdfe6ee,
    accent: 0x2f6fd0,
    maxSpeedKt: 320,
    cruiseKt: 250,
    stallKt: 110,
    rotateKt: 135,
    accel: 0.55,
    turnRate: 0.45,
    pitchRate: 0.55,
    gLimit: 2.5,
    fuelCap: 100,
    fuelBurn: 0.55,
    rangeNm: 1450,
    desc: 'Twin-aisle airliner. Rock steady on the glide, slow to answer, sips fuel for hours.',
    stats: { speed: 0.6, agility: 0.3, stall: 0.6, range: 0.95, stol: 0.15 },
  },
  bush: {
    id: 'bush',
    name: 'Bushmaster STOL',
    role: 'STOL',
    color: 0xc96f2e,
    accent: 0x2e7d4f,
    maxSpeedKt: 140,
    cruiseKt: 105,
    stallKt: 45,
    rotateKt: 55,
    accel: 0.7,
    turnRate: 0.7,
    pitchRate: 0.8,
    gLimit: 4,
    fuelCap: 100,
    fuelBurn: 0.7,
    rangeNm: 620,
    desc: 'High-wing bush plane. Lifts off a short strip at 55 kt and floats on a breath of wind.',
    stats: { speed: 0.25, agility: 0.65, stall: 0.95, range: 0.55, stol: 0.98 },
  },
};
export const AIRCRAFT_ORDER = ['falcon', 'skybus', 'bush'];

/** The three locations. Each one re-seeds the terrain, the palette and the skyline. */
export const LOCATIONS = {
  meridian: {
    id: 'meridian',
    name: 'Meridian City',
    desc: 'Coastal metropolis — skyline, harbour and a 3.2 km runway by the bay.',
    seed: 11,
    mountain: 0.35,
    hills: 0.5,
    water: 0.55,
    city: 1.0,
    snow: 0.0,
    runwayHeading: 90,
  },
  valley: {
    id: 'valley',
    name: 'Green Valley',
    desc: 'Rolling green valley, a river and a village strip between the hills.',
    seed: 47,
    mountain: 0.6,
    hills: 1.0,
    water: 0.25,
    city: 0.25,
    snow: 0.0,
    runwayHeading: 70,
  },
  alpine: {
    id: 'alpine',
    name: 'Alpine Ridge',
    desc: 'Snow peaks and a high valley strip. Thin air, hard approaches.',
    seed: 83,
    mountain: 1.0,
    hills: 0.7,
    water: 0.05,
    city: 0.1,
    snow: 1.0,
    runwayHeading: 120,
  },
};
export const LOCATION_ORDER = ['meridian', 'valley', 'alpine'];

/** Weather presets: sky, fog, wind and turbulence. Storm also pushes the aircraft around. */
export const WEATHER = {
  clear: {
    id: 'clear',
    name: 'Clear',
    desc: 'Severe clear. Unlimited visibility, calm air.',
    sky: 0x7ec0ee,
    horizon: 0xcfe8f5,
    fog: 0xcfe8f5,
    fogNear: 9000,
    fogFar: 22000,
    sun: 0xfff2d8,
    sunElev: 55,
    sunAz: 140,
    windKt: 4,
    windDir: 270,
    turb: 0.0,
    cloud: 0.35,
  },
  sunset: {
    id: 'sunset',
    name: 'Golden Sunset',
    desc: 'Low sun over the city. Long shadows, warm haze.',
    sky: 0xff9a52,
    horizon: 0xffc98a,
    fog: 0xf7b06a,
    fogNear: 7000,
    fogFar: 18000,
    sun: 0xffb36b,
    sunElev: 12,
    sunAz: 260,
    windKt: 8,
    windDir: 250,
    turb: 0.05,
    cloud: 0.5,
  },
  storm: {
    id: 'storm',
    name: 'Overcast Storm',
    desc: 'Low cloud, driving rain haze and a gusting crosswind.',
    sky: 0x5a6570,
    horizon: 0x8a949e,
    fog: 0x8a949e,
    fogNear: 2500,
    fogFar: 9000,
    sun: 0xd8dde2,
    sunElev: 30,
    sunAz: 200,
    windKt: 22,
    windDir: 180,
    turb: 0.6,
    cloud: 1.0,
  },
};
export const WEATHER_ORDER = ['clear', 'sunset', 'storm'];

/** Five missions. Each names its location, weather, recommended aircraft and objectives. */
export const MISSIONS = {
  takeoff: {
    id: 'takeoff',
    name: 'First Flight — Takeoff & Departure',
    desc: 'Roll down RWY 09, rotate at 120 kt, climb to 3,000 ft and fly the three departure gates.',
    location: 'meridian',
    weather: 'clear',
    aircraft: 'falcon',
    timeLimit: 300,
    objectives: [
      { id: 'takeoff', text: 'Take off from RWY 09' },
      { id: 'climb', text: 'Climb above 3,000 ft MSL' },
      { id: 'gates', text: 'Fly through departure gates 0/3' },
    ],
  },
  rings: {
    id: 'rings',
    name: 'Canyon Ring Slalom',
    desc: 'Eight 60 m rings through the valley canyon, in order, against a 3-minute clock.',
    location: 'valley',
    weather: 'clear',
    aircraft: 'falcon',
    timeLimit: 180,
    objectives: [
      { id: 'gates', text: 'Fly through rings 0/8' },
      { id: 'time', text: 'Beat the clock — 3:00' },
    ],
  },
  ils: {
    id: 'ils',
    name: 'ILS Crosswind Approach',
    desc: 'Heavy crosswind on RWY 09. Follow the ILS and the PAPI down to a rated landing.',
    location: 'meridian',
    weather: 'storm',
    aircraft: 'skybus',
    timeLimit: 420,
    objectives: [
      { id: 'approach', text: 'Join the ILS for RWY 09' },
      { id: 'land', text: 'Land inside the envelope' },
    ],
  },
  emergency: {
    id: 'emergency',
    name: 'Low-Fuel Emergency Diversion',
    desc: 'Fuel at 12%. Divert to the alpine strip and put her down before the tanks run dry.',
    location: 'alpine',
    weather: 'storm',
    aircraft: 'bush',
    timeLimit: 360,
    startFuel: 12,
    objectives: [
      { id: 'divert', text: 'Reach the alpine strip' },
      { id: 'land', text: 'Land before fuel runs out' },
    ],
  },
  recon: {
    id: 'recon',
    name: 'Skyline Low-Pass Recon',
    desc: 'Four photo gates along the bayfront with the skyline in frame — stay below 500 ft AGL and keep it fast.',
    location: 'meridian',
    weather: 'sunset',
    aircraft: 'falcon',
    timeLimit: 240,
    objectives: [
      { id: 'gates', text: 'Photo gates 0/4 — below 500 ft AGL' },
    ],
  },
};
export const MISSION_ORDER = ['takeoff', 'rings', 'ils', 'emergency', 'recon'];

export const RUNWAY = {
  length: 3200,
  width: 45,
  heading: 90, // RWY 09/27
  elevation: 12, // m above sea level
};

export const PALETTE = {
  hud: '#7dffb0',
  hudWarn: '#ffb347',
  hudBad: '#ff5a5a',
  hudDim: '#9fb3c8',
  ring: 0xff7a1a,
  ringDone: 0x39d353,
  sky: 0x7ec0ee,
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';
