// Farlight Survey — shots.js
// One job: the deterministic screenshot scenes behind ?shot=cover|scan|mine|end.
// Each one plays the real rules forward from a fresh world with a scripted
// pilot (fly, scan, mine, dock) at fixed 1/60 steps, so the captured frame is
// what a real game looks like and the same seed always gives the same frame.
import { MISSION } from './config.js';

const STEP = 1 / 60;
const EMPTY = { thrust: false, brake: false, left: false, right: false };

function bodyById(game, id) {
  return game.world.bodies.find((b) => b.id === id);
}
function distTo(game, body) {
  return Math.hypot(body.x - game.ship.x, body.y - game.ship.y);
}
function shipSpeed(game) {
  return Math.hypot(game.ship.vx, game.ship.vy);
}

/** Fly the autopilot to `body` until close, or `maxSeconds` of sim elapse. */
function flyTo(game, tick, body, maxSeconds) {
  const limit = Math.round(maxSeconds / STEP);
  for (let i = 0; i < limit; i += 1) {
    if (game.screen !== 'play') return false;
    game.ship.navTarget = { x: body.x, y: body.y };
    game.ship.autoPilot = true;
    tick(EMPTY, new Set());
    if (distTo(game, body) - body.radius < 100) {
      game.ship.navTarget = null;
      game.ship.autoPilot = false;
      // Brake to a hover before any interaction.
      for (let j = 0; j < Math.round(6 / STEP) && shipSpeed(game) > 60; j += 1) {
        tick({ ...EMPTY, brake: true }, new Set());
      }
      return true;
    }
  }
  game.ship.navTarget = null;
  game.ship.autoPilot = false;
  return false;
}

/** Press a key for one tick. */
function press(game, tick, code) {
  tick(EMPTY, new Set([code]));
}

/** Run the mining channel to a haul (or `maxSeconds`), returns ore gained. */
function mineUntilHaul(game, tick, maxSeconds) {
  const before = game.mining.ore;
  const limit = Math.round(maxSeconds / STEP);
  for (let i = 0; i < limit; i += 1) {
    if (game.screen !== 'play') break;
    tick(EMPTY, new Set());
    if (game.mining.ore > before) return true;
    if (!game.mining.channel) {
      // Channel never started (out of range?) — try the key again.
      press(game, tick, 'KeyE');
    }
  }
  return game.mining.ore > before;
}

/** Dock at Vesta: fly there, press E, tanks full and ore sold. */
function dockAtVesta(game, tick) {
  const vesta = bodyById(game, 'vesta');
  if (!flyTo(game, tick, vesta, 90)) return false;
  press(game, tick, 'KeyE');
  tick(EMPTY, new Set());
  return true;
}

/**
 * Set `game` to the named scene and leave the screen it should be captured on.
 * The game must already be on the play screen.
 */
export function stageShot(name, game, tick) {
  game.screen = 'play';
  if (name === 'scan') {
    // Fly to FERRUM, scan it, freeze the frame mid-pulse.
    const ferrum = bodyById(game, 'ferrum');
    flyTo(game, tick, ferrum, 90);
    press(game, tick, 'KeyQ');
    for (let i = 0; i < Math.round(0.55 / STEP); i += 1) tick(EMPTY, new Set());
    return;
  }
  if (name === 'mine') {
    // Fly to GLACIES, scan it, mine — capture the beam at ~60%.
    const glacies = bodyById(game, 'glacies');
    flyTo(game, tick, glacies, 120);
    press(game, tick, 'KeyQ');
    press(game, tick, 'KeyE');
    for (let i = 0; i < Math.round(3.4 / STEP); i += 1) tick(EMPTY, new Set());
    return;
  }
  if (name === 'end') {
    // Play a whole survey run with the scripted pilot, then let the clock
    // run out so the debrief screen is a real end of a real run.
    runFullMission(game, tick);
    return;
  }
  // Default: cover. CINDER haul first, then THALE mid-mining: ship, planet,
  // beam, credits, ore and a discovery log in one frame.
  const cinder = bodyById(game, 'cinder');
  if (flyTo(game, tick, cinder, 90)) {
    press(game, tick, 'KeyQ');
    press(game, tick, 'KeyE');
    mineUntilHaul(game, tick, 12);
  }
  const thale = bodyById(game, 'thale');
  if (flyTo(game, tick, thale, 120)) {
    press(game, tick, 'KeyQ');
    press(game, tick, 'KeyE');
    for (let i = 0; i < Math.round(3.4 / STEP); i += 1) tick(EMPTY, new Set());
  }
}

/** The scripted pilot for the end scene: survey, haul, sell, repeat. */
function runFullMission(game, tick) {
  const order = ['cinder', 'thale', 'ferrum', 'glacies', 'myrrh', 'kestrel', 'terminus'];
  let guard = 0;
  while (game.screen === 'play' && guard < 40) {
    guard += 1;
    // Fuel or hold decides the next move: Vesta first when either is pressing.
    // 65 fuel leaves room for the long haul home from the outer planets.
    if (game.ship.fuel < 65 || game.mining.ore >= MISSION.cargoCap - 6) {
      dockAtVesta(game, tick);
      continue;
    }
    const nextId = order.find((id) => {
      const b = bodyById(game, id);
      return b && !b.scanned;
    });
    if (nextId) {
      const body = bodyById(game, nextId);
      // Never start a long leg on a near-empty tank.
      if (game.ship.fuel < 75) { dockAtVesta(game, tick); continue; }
      if (flyTo(game, tick, body, 120)) {
        press(game, tick, 'KeyQ');
        if (body.kind !== 'station' && body.kind !== 'wreck' && game.mining.ore < MISSION.cargoCap - 6) {
          press(game, tick, 'KeyE');
          mineUntilHaul(game, tick, 12);
        }
      }
      continue;
    }
    // Everything charted: mine the richest unmined world, then sell.
    const target = [...game.world.bodies]
      .filter((b) => b.kind !== 'station' && b.kind !== 'wreck' && !b.mined)
      .sort((a, b) => b.value - a.value)[0];
    if (!target) {
      dockAtVesta(game, tick);
      break;
    }
    if (flyTo(game, tick, target, 150)) {
      press(game, tick, 'KeyE');
      mineUntilHaul(game, tick, 12);
    }
  }
  // Let the clock run out for a genuine debrief.
  const limit = Math.round(400 / STEP);
  for (let i = 0; i < limit && game.screen === 'play'; i += 1) tick(EMPTY, new Set());
}
