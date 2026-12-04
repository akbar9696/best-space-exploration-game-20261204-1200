// Farlight Survey — ship.js
// One job: the survey ship — thrust, drift, rotation, fuel, hull, and the
// autopilot that flies it toward a waypoint (mouse click or a shot script).
import { MISSION, SHIP_TUNING, WORLD } from './config.js';

export function makeShip() {
  return {
    x: 760,
    y: -40,
    vx: 0,
    vy: 0,
    angle: -Math.PI / 2,
    fuel: MISSION.startFuel,
    hull: MISSION.maxHull,
    thrusting: false,
    braking: false,
    scooping: false,
    trail: [],
    navTarget: null,
    autoPilot: false,
    invulnerableSeconds: 0,
  };
}

function wrapAngle(a) {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

/**
 * Step the ship one fixed tick. `ctl` carries the pilot's input for the tick:
 * { thrust, brake, left, right, autoTarget } — autopilot steers when set.
 * Returns events the main loop turns into sound and log lines.
 */
export function stepShip(ship, ctl, dt, world) {
  const events = [];
  ship.thrusting = false;
  ship.braking = false;
  ship.scooping = false;
  if (ship.invulnerableSeconds > 0) ship.invulnerableSeconds -= dt;

  let wantThrust = ctl.thrust;
  let wantAngle = ship.angle;
  if (ctl.autoTarget) {
    const dx = ctl.autoTarget.x - ship.x;
    const dy = ctl.autoTarget.y - ship.y;
    const dist = Math.hypot(dx, dy);
    const targetAngle = Math.atan2(dy, dx);
    const diff = wrapAngle(targetAngle - ship.angle);
    wantAngle = ship.angle + Math.max(-SHIP_TUNING.rotateSpeed * dt, Math.min(SHIP_TUNING.rotateSpeed * dt, diff));
    const speed = Math.hypot(ship.vx, ship.vy);
    const stopping = (speed * speed) / (2 * SHIP_TUNING.thrustAccel * 0.8);
    wantThrust = dist > 60 && Math.abs(diff) < 0.6 && (dist > stopping + 40 || speed < 60);
    if (dist < 70 && speed > 90) {
      // Overshot the mark: brake toward the target instead of circling it.
      const along = (ship.vx * dx + ship.vy * dy) / Math.max(1, dist);
      if (along > 40) {
        ship.vx -= Math.cos(ship.angle) * SHIP_TUNING.retroAccel * dt * 0.4;
        ship.vy -= Math.sin(ship.angle) * SHIP_TUNING.retroAccel * dt * 0.4;
      }
    }
  } else {
    if (ctl.left) wantAngle -= SHIP_TUNING.rotateSpeed * dt;
    if (ctl.right) wantAngle += SHIP_TUNING.rotateSpeed * dt;
  }
  ship.angle = wantAngle;

  if (wantThrust && ship.fuel > 0) {
    ship.vx += Math.cos(ship.angle) * SHIP_TUNING.thrustAccel * dt;
    ship.vy += Math.sin(ship.angle) * SHIP_TUNING.thrustAccel * dt;
    ship.fuel = Math.max(0, ship.fuel - SHIP_TUNING.thrustFuelPerSecond * dt);
    ship.thrusting = true;
    if (ship.fuel <= 0) events.push('fuel-empty');
  }
  if (ctl.brake && ship.fuel > 0) {
    const speed = Math.hypot(ship.vx, ship.vy);
    if (speed > 5) {
      const bx = -ship.vx / speed;
      const by = -ship.vy / speed;
      ship.vx += bx * SHIP_TUNING.retroAccel * dt;
      ship.vy += by * SHIP_TUNING.retroAccel * dt;
      ship.fuel = Math.max(0, ship.fuel - SHIP_TUNING.retroFuelPerSecond * dt);
      ship.braking = true;
    }
  }

  // Gentle drag keeps drift readable without killing momentum.
  const drag = Math.max(0, 1 - SHIP_TUNING.dragPerSecond * dt);
  ship.vx *= drag;
  ship.vy *= drag;
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > SHIP_TUNING.maxSpeed) {
    ship.vx = (ship.vx / speed) * SHIP_TUNING.maxSpeed;
    ship.vy = (ship.vy / speed) * SHIP_TUNING.maxSpeed;
  }
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;

  // Solar scoop: skimming the star refuels the ship, at the cost of the trip.
  const starDist = Math.hypot(ship.x - world.star.x, ship.y - world.star.y);
  if (starDist < WORLD.scoopRadius && ship.fuel < MISSION.maxFuel) {
    ship.fuel = Math.min(MISSION.maxFuel, ship.fuel + SHIP_TUNING.scoopFuelPerSecond * dt);
    ship.scooping = true;
  }
  if (starDist < WORLD.starRadius + 26) {
    // Brushed the corona: shove the ship out and scar the hull.
    const push = Math.atan2(ship.y - world.star.y, ship.x - world.star.x);
    ship.x = world.star.x + Math.cos(push) * (WORLD.starRadius + 30);
    ship.y = world.star.y + Math.sin(push) * (WORLD.starRadius + 30);
    ship.vx = Math.cos(push) * 160;
    ship.vy = Math.sin(push) * 160;
    if (ship.invulnerableSeconds <= 0) {
      ship.hull = Math.max(0, ship.hull - 10);
      ship.invulnerableSeconds = 1.5;
      events.push('hull-hit');
    }
  }

  // Asteroid collisions: a thud, a bounce, hull damage.
  for (const rock of world.asteroids) {
    const dx = ship.x - rock.x;
    const dy = ship.y - rock.y;
    const d = Math.hypot(dx, dy);
    const min = rock.radius + 14;
    if (d < min && d > 0.01) {
      const nx = dx / d;
      const ny = dy / d;
      ship.x = rock.x + nx * min;
      ship.y = rock.y + ny * min;
      const into = ship.vx * nx + ship.vy * ny;
      if (into < 0) {
        ship.vx -= (1 + SHIP_TUNING.asteroidBounce) * into * nx;
        ship.vy -= (1 + SHIP_TUNING.asteroidBounce) * into * ny;
        if (ship.invulnerableSeconds <= 0 && into < -60) {
          ship.hull = Math.max(0, ship.hull - SHIP_TUNING.asteroidDamage);
          ship.invulnerableSeconds = 1.2;
          events.push('hull-hit');
        }
      }
    }
  }

  // World edge: the chart ends; bounce the ship back in.
  const edge = WORLD.half - 60;
  if (Math.abs(ship.x) > edge) { ship.x = Math.sign(ship.x) * edge; ship.vx *= -0.4; }
  if (Math.abs(ship.y) > edge) { ship.y = Math.sign(ship.y) * edge; ship.vy *= -0.4; }

  // Engine trail particles (visual only).
  if (ship.thrusting) {
    ship.trail.push({
      x: ship.x - Math.cos(ship.angle) * 18,
      y: ship.y - Math.sin(ship.angle) * 18,
      life: 0.5,
      max: 0.5,
    });
  }
  for (let i = ship.trail.length - 1; i >= 0; i -= 1) {
    ship.trail[i].life -= dt;
    if (ship.trail[i].life <= 0) ship.trail.splice(i, 1);
  }
  if (ship.trail.length > 90) ship.trail.splice(0, ship.trail.length - 90);
  return events;
}

/** Speed in "knots" for the HUD — a fiction-friendly number. */
export function shipSpeedKnots(ship) {
  return Math.round(Math.hypot(ship.vx, ship.vy) * 0.55);
}
