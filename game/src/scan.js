// Farlight Survey — scan.js
// One job: the survey scan — the pulse that reveals a body, the discovery
// log it writes, and the credits a first discovery pays.
import { DISCOVERY_BONUS, SCAN_TUNING } from './config.js';

export function makeScan() {
  return {
    cooldown: 0,
    pulse: null, // { x, y, age } — the expanding ring, visual only
    pingTarget: null, // body the latest pulse is flying toward
  };
}

/** Discovery log: newest first, capped so the panel stays readable. */
export function makeLog() {
  return { entries: [] };
}
export function addLogEntry(log, text, kind) {
  log.entries.unshift({ text, kind: kind || 'info' });
  if (log.entries.length > 40) log.entries.length = 40;
}

/**
 * Fire a scan pulse. Finds the nearest unscanned body in range, marks it
 * scanned, logs the discovery and pays the bonus. Returns the body found.
 */
export function fireScan(scan, world, ship, state, log) {
  if (scan.cooldown > 0) return null;
  scan.cooldown = SCAN_TUNING.cooldownSeconds;
  scan.pulse = { x: ship.x, y: ship.y, age: 0 };
  let best = null;
  let bestD = Infinity;
  for (const body of world.bodies) {
    const d = Math.hypot(body.x - ship.x, body.y - ship.y);
    if (d < SCAN_TUNING.range && d < bestD) { best = body; bestD = d; }
  }
  scan.pingTarget = best;
  if (!best) {
    addLogEntry(log, 'SCAN: nothing in range — fly closer.', 'info');
    return null;
  }
  const wasNew = !best.scanned;
  best.scanned = true;
  if (wasNew) {
    const tier = Math.max(1, Math.round(best.orbit / 1100));
    const bonus = best.kind === 'wreck' ? DISCOVERY_BONUS.wreck : DISCOVERY_BONUS.base + DISCOVERY_BONUS.perTier * tier;
    state.credits += bonus;
    state.discoveries += 1;
    best.discovered = true;
    addLogEntry(log, `DISCOVERY: ${best.name} — ${best.resource}. +${bonus} cr`, 'discovery');
    if (best.kind === 'wreck') {
      addLogEntry(log, 'KESTREL LOG: "…the vault sings. Go to TERMINUS."', 'lore');
    }
  } else {
    addLogEntry(log, `SCAN: ${best.name} — ${best.resource}, ${best.value} cr.`, 'info');
  }
  return best;
}

export function stepScan(scan, dt) {
  if (scan.cooldown > 0) scan.cooldown -= dt;
  if (scan.pulse) {
    scan.pulse.age += dt;
    if (scan.pulse.age > SCAN_TUNING.pulseSeconds) scan.pulse = null;
  }
}
