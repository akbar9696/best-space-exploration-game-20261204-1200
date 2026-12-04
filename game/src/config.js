// Farlight Survey — config.js
// One job: every tunable number, colour and name of the game, in one place.
// Nothing here runs; the other modules read these constants.
export const CANVAS = { width: 1280, height: 720 };
export const WORLD = { size: 12000, half: 6000, starRadius: 230, scoopRadius: 520 };
export const MISSION = {
  durationSeconds: 360,
  creditGoal: 1500,
  cargoCap: 60,
  startFuel: 100,
  maxFuel: 100,
  maxHull: 100,
  dockRefuelCost: 0,
};
export const SHIP_TUNING = {
  thrustAccel: 300,
  retroAccel: 220,
  rotateSpeed: 3.4,
  maxSpeed: 430,
  dragPerSecond: 0.10,
  thrustFuelPerSecond: 3.5,
  retroFuelPerSecond: 2.5,
  scoopFuelPerSecond: 9,
  asteroidDamage: 14,
  asteroidBounce: 0.55,
};
export const SCAN_TUNING = { cooldownSeconds: 8, range: 1500, pulseSeconds: 1.6 };
export const MINE_TUNING = { channelSeconds: 4, rangePad: 110, yieldPerRichness: 6 };

// The survey system, in orbit order from the star Helion. Richness grows with
// distance: the map rewards going further, and fuel + the mission clock make
// every route a decision. Values are credits per ore unit when sold at Vesta.
export const BODIES = [
  { id: 'vesta', name: 'VESTA STATION', kind: 'station', orbit: 760, angleDeg: 205, radius: 48,
    resource: 'Home base', value: 0, richness: 0, hazard: 'Dock: refuel + sell ore',
    colors: ['#c8d2e0', '#7d8ea6', '#3d4c60'], description: 'Survey HQ. Dock (E) to refuel and sell ore.' },
  { id: 'cinder', name: 'CINDER', kind: 'rock', orbit: 1180, angleDeg: 40, radius: 58,
    resource: 'Ferrite', value: 4, richness: 2, hazard: 'Scorched plains',
    colors: ['#ff7a3c', '#c23c12', '#5e1a05'], description: 'A scorched world of ferrite dunes.' },
  { id: 'thale', name: 'THALE', kind: 'ocean', orbit: 1720, angleDeg: 150, radius: 86,
    resource: 'Hydrite', value: 6, richness: 3, hazard: 'Storm seas',
    colors: ['#3fa9f5', '#1668b4', '#0a2e52'], description: 'Endless storm seas, rich in hydrite.' },
  { id: 'ferrum', name: 'FERRUM', kind: 'rock', orbit: 2280, angleDeg: 285, radius: 74,
    resource: 'Titanium', value: 9, richness: 4, hazard: 'Magnetic ridges',
    colors: ['#b8b0a4', '#6e6a72', '#35322e'], description: 'Titanium ridges under a thin grey sky.' },
  { id: 'glacies', name: 'GLACIES', kind: 'ice', orbit: 3350, angleDeg: 95, radius: 98,
    resource: 'Cryo crystals', value: 12, richness: 5, hazard: 'Glacier fields',
    colors: ['#bfefff', '#6fc3e8', '#1d5f8a'], description: 'Cryo crystals locked in ancient glaciers.' },
  { id: 'myrrh', name: 'MYRRH', kind: 'gas', orbit: 4150, angleDeg: 200, radius: 152,
    resource: 'Helium-3', value: 15, richness: 6, hazard: 'Ion storms',
    colors: ['#ffd27a', '#d99a3c', '#7a4a12'], description: 'A banded giant breathing helium-3.' },
  { id: 'kestrel', name: 'KESTREL WRECK', kind: 'wreck', orbit: 4650, angleDeg: 320, radius: 40,
    resource: 'Salvage cache', value: 30, richness: 1, hazard: 'Derelict — scan it',
    colors: ['#9aa7b8', '#4c5a6e', '#232c3a'], description: 'A derelict survey ship. Something glints inside.' },
  { id: 'terminus', name: 'TERMINUS', kind: 'relic', orbit: 5250, angleDeg: 55, radius: 72,
    resource: 'Relic vault', value: 20, richness: 6, hazard: 'Dead signal',
    colors: ['#c58cff', '#6a3fb5', '#241040'], description: 'A silent vault at the edge of the chart.' },
];
export const ASTEROID_BELT = { orbitInner: 2680, orbitOuter: 2980, count: 110, radiusMin: 9, radiusMax: 26 };
export const DISCOVERY_BONUS = { base: 20, perTier: 12, wreck: 150 };
export const PALETTE = {
  spaceTop: '#04060f', spaceBottom: '#0a1230', starCore: '#fff3c4',
  hudPanel: 'rgba(6, 12, 26, 0.78)', hudBorder: 'rgba(120, 180, 255, 0.45)',
  hudText: '#dfeaff', hudDim: '#8fa8cc', hudGood: '#4ade80', hudWarn: '#fbbf24',
  hudBad: '#f87171', accent: '#ffd166', scanRing: '#67e8f9',
};
