// Farlight Survey — mining.js
// One job: getting ore out of a planet and credits out of ore — the mining
// channel, the cargo hold, and docking at Vesta Station to sell + refuel.
import { MINE_TUNING, MISSION } from './config.js';
import { addLogEntry } from './scan.js';

export function makeMining() {
  return {
    channel: null, // { body, progress } while a mining beam is running
    ore: 0,
    oreKind: null,
    beam: null, // { x, y, age } — visual beam flash after a haul
  };
}

/** Start (or keep) a mining channel on `body`. Returns true while channelling. */
export function startMining(mining, body, dt, state, log) {
  if (body.kind === 'station') return false;
  if (mining.ore >= MISSION.cargoCap) {
    addLogEntry(log, 'CARGO FULL — dock at VESTA to sell.', 'warn');
    return false;
  }
  if (!mining.channel || mining.channel.body !== body) {
    mining.channel = { body, progress: 0 };
    addLogEntry(log, `MINING ${body.name} — hold position…`, 'info');
  }
  mining.channel.progress += dt / MINE_TUNING.channelSeconds;
  if (mining.channel.progress >= 1) {
    const room = MISSION.cargoCap - mining.ore;
    const haul = Math.min(room, body.richness * MINE_TUNING.yieldPerRichness);
    mining.ore += haul;
    mining.oreKind = body.resource;
    mining.beam = { x: body.x, y: body.y, age: 0 };
    if (!body.mined) {
      body.mined = true;
      addLogEntry(log, `FIRST HAUL: +${haul} ${body.resource} (${body.name}).`, 'discovery');
    } else {
      addLogEntry(log, `HAUL: +${haul} ${body.resource} — hold ${mining.ore}/${MISSION.cargoCap}.`, 'info');
    }
    mining.channel = null;
    return 'hauled';
  }
  return true;
}

export function cancelMining(mining) {
  mining.channel = null;
}

export function stepMining(mining, dt) {
  if (mining.beam) {
    mining.beam.age += dt;
    if (mining.beam.age > 0.9) mining.beam = null;
  }
}

/** Dock at Vesta Station: sell the whole hold, refuel to full. */
export function dockAtStation(mining, ship, state, log) {
  let sold = 0;
  if (mining.ore > 0 && mining.oreKind) {
    const body = state.world.bodies.find((b) => b.resource === mining.oreKind);
    const value = body ? body.value : 4;
    sold = mining.ore * value;
    state.credits += sold;
    addLogEntry(log, `SOLD ${mining.ore} ${mining.oreKind} — +${sold} cr.`, 'discovery');
    mining.ore = 0;
    mining.oreKind = null;
  }
  const refueled = MISSION.maxFuel - ship.fuel;
  ship.fuel = MISSION.maxFuel;
  if (refueled > 1) addLogEntry(log, `REFUELLED at VESTA (+${Math.round(refueled)} fuel).`, 'info');
  else if (sold === 0) addLogEntry(log, 'DOCKED at VESTA — tanks full.', 'info');
  return sold;
}
