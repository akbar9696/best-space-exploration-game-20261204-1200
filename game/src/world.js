// Farlight Survey — world.js
// One job: build the survey system from a seed — star, planets, asteroid belt,
// wreck, station — and keep their live positions as the mission clock runs.
import { ASTEROID_BELT, BODIES, WORLD } from './config.js';
import { makeRng, range, rangeInt } from './random.js';

export const KIND_PLANET = 'planet';
export const KIND_STATION = 'station';
export const KIND_WRECK = 'wreck';

function orbitSpeedFor(orbit) {
  // Outer bodies crawl, inner bodies hurry: Kepler-ish, slow enough to read.
  return 0.0045 * Math.pow(1100 / orbit, 1.5);
}

/** Build a fresh system for `seed`. All layout is fixed by the seed. */
export function buildWorld(seed) {
  const rng = makeRng(seed);
  const bodies = BODIES.map((def, index) => {
    const angle = (def.angleDeg * Math.PI) / 180 + range(rng, -0.06, 0.06);
    const craters = [];
    if (def.kind === 'rock' || def.kind === 'ice' || def.kind === 'relic') {
      const n = rangeInt(rng, 5, 9);
      for (let i = 0; i < n; i += 1) {
        craters.push({
          a: range(rng, 0, Math.PI * 2),
          d: range(rng, 0.15, 0.75) * def.radius,
          r: range(rng, 0.08, 0.2) * def.radius,
        });
      }
    }
    const bands = [];
    if (def.kind === 'gas') {
      for (let i = 0; i < 7; i += 1) bands.push({ y: -0.85 + i * 0.28, w: range(rng, 0.10, 0.2) });
    }
    return {
      ...def,
      index,
      angle0: angle,
      orbitSpeed: def.kind === 'station' ? orbitSpeedFor(def.orbit) : orbitSpeedFor(def.orbit),
      scanned: false,
      mined: false,
      discovered: false,
      craters,
      bands,
      x: 0,
      y: 0,
    };
  });
  const asteroids = [];
  for (let i = 0; i < ASTEROID_BELT.count; i += 1) {
    const angle = range(rng, 0, Math.PI * 2);
    const orbit = range(rng, ASTEROID_BELT.orbitInner, ASTEROID_BELT.orbitOuter);
    asteroids.push({
      angle0: angle,
      orbit,
      orbitSpeed: orbitSpeedFor(orbit) * range(rng, 0.9, 1.1),
      radius: range(rng, ASTEROID_BELT.radiusMin, ASTEROID_BELT.radiusMax),
      spin: range(rng, -0.6, 0.6),
      rot: range(rng, 0, Math.PI * 2),
      shade: range(rng, 0.35, 0.8),
      x: 0,
      y: 0,
    });
  }
  const stars = [];
  for (let i = 0; i < 420; i += 1) {
    stars.push({
      x: range(rng, -WORLD.half, WORLD.half),
      y: range(rng, -WORLD.half, WORLD.half),
      r: range(rng, 0.6, 2.2),
      tw: range(rng, 0, Math.PI * 2),
      layer: rangeInt(rng, 0, 2),
      warm: rng() < 0.18,
    });
  }
  const nebulas = [];
  for (let i = 0; i < 9; i += 1) {
    nebulas.push({
      x: range(rng, -WORLD.half, WORLD.half),
      y: range(rng, -WORLD.half, WORLD.half),
      r: range(rng, 500, 1400),
      hue: [222, 265, 190, 320][i % 4],
      alpha: range(rng, 0.05, 0.11),
    });
  }
  const world = {
    seed,
    time: 0,
    bodies,
    asteroids,
    stars,
    nebulas,
    star: { x: 0, y: 0, radius: WORLD.starRadius },
  };
  updateWorldPositions(world, 0);
  return world;
}

/** Move every body along its orbit to mission time `t` (seconds). */
export function updateWorldPositions(world, t) {
  for (const body of world.bodies) {
    const a = body.angle0 + body.orbitSpeed * t;
    body.x = Math.cos(a) * body.orbit;
    body.y = Math.sin(a) * body.orbit;
  }
  for (const rock of world.asteroids) {
    const a = rock.angle0 + rock.orbitSpeed * t;
    rock.x = Math.cos(a) * rock.orbit;
    rock.y = Math.sin(a) * rock.orbit;
    rock.rot += rock.spin * 0.016;
  }
}

/** The body the ship can interact with right now, or null. */
export function bodyInRange(world, x, y) {
  let best = null;
  let bestD = Infinity;
  for (const body of world.bodies) {
    const d = Math.hypot(body.x - x, body.y - y) - body.radius;
    if (d < 110 && d < bestD) { best = body; bestD = d; }
  }
  return best;
}

/** Nearest unscanned body, for the nav hint. */
export function nearestUnscanned(world, x, y) {
  let best = null;
  let bestD = Infinity;
  for (const body of world.bodies) {
    if (body.scanned) continue;
    const d = Math.hypot(body.x - x, body.y - y);
    if (d < bestD) { best = body; bestD = d; }
  }
  return best;
}
