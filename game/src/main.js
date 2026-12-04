// Farlight Survey — main.js
// One job: the game itself — state machine (title / play / paused / over),
// the fixed-step loop, wiring input to ship/scan/mining, and the snapshot
// the play-test reads. Rendering lives in render.js, panels in hud.js.
import { CANVAS, MISSION } from './config.js';
import { buildWorld, bodyInRange, updateWorldPositions } from './world.js';
import { makeShip, stepShip, shipSpeedKnots } from './ship.js';
import { makeScan, makeLog, addLogEntry, fireScan, stepScan } from './scan.js';
import { makeMining, startMining, cancelMining, stepMining, dockAtStation } from './mining.js';
import { renderWorld } from './render.js';
import { drawTopBar, drawShipReadout, drawLog, drawPrompt, drawWarnings, drawTitle, drawDebrief, drawPaused } from './hud.js';
import { makeInput, attachInput, readControls, drainPressed, drainClick } from './input.js';
import { makeAudio, ensureAudio, playScan, playDiscovery, playMine, playDock, playHit, playEmpty } from './audio.js';
import { stageShot } from './shots.js';

const STEP = 1 / 60;
const DEFAULT_SEED = 7;

export function createGame(seed) {
  const world = buildWorld(seed);
  const game = {
    seed,
    world,
    ship: makeShip(),
    scan: makeScan(),
    mining: makeMining(),
    log: makeLog(),
    audio: makeAudio(),
    input: makeInput(),
    screen: 'title',
    paused: false,
    elapsed: 0,
    titleTime: 0,
    timeLeft: MISSION.durationSeconds,
    credits: 0,
    discoveries: 0,
    totalSold: 0,
    nearBody: null,
    shotName: null,
  };
  addLogEntry(game.log, 'Mission clock started. Good hunting.', 'info');
  addLogEntry(game.log, 'VESTA: dock (E) to refuel + sell ore.', 'info');
  return game;
}

export function resetGame(game) {
  // Keep the live input/audio objects: their listeners and AudioContext
  // belong to the page, not to one run.
  const keepInput = game.input;
  const keepAudio = game.audio;
  const fresh = createGame(game.seed);
  for (const key of Object.keys(fresh)) game[key] = fresh[key];
  game.input = keepInput;
  game.audio = keepAudio;
}

function worldPointFromScreen(game, sx, sy) {
  return {
    x: sx - CANVAS.width / 2 + game.ship.x,
    y: sy - CANVAS.height / 2 + game.ship.y,
  };
}

function doScan(game) {
  const found = fireScan(game.scan, game.world, game.ship, game, game.log);
  if (found) {
    playScan(game.audio);
    if (found.discovered) playDiscovery(game.audio);
  } else if (game.scan.cooldown <= 0) {
    playEmpty(game.audio);
  }
}

function doInteract(game) {
  const body = game.nearBody;
  if (!body) return;
  if (body.kind === 'station') {
    const sold = dockAtStation(game.mining, game.ship, game, game.log);
    game.totalSold += sold;
    playDock(game.audio);
    return;
  }
  if (game.mining.ore >= MISSION.cargoCap) {
    addLogEntry(game.log, 'CARGO FULL — dock at VESTA STATION to sell.', 'warn');
    return;
  }
  const started = startMining(game.mining, body, 0, game, game.log);
  if (started) playMine(game.audio);
}

/** One fixed tick of the play state. `ctl` = held-key controls, `pressed` = edge keys. */
export function stepGame(game, dt, ctl, pressed) {
  if (game.screen !== 'play' || game.paused) return;
  game.elapsed += dt;
  game.timeLeft -= dt;
  updateWorldPositions(game.world, game.elapsed);
  stepScan(game.scan, dt);
  stepMining(game.mining, dt);

  // Edge-triggered keys.
  if (pressed.has('KeyQ')) doScan(game);
  if (pressed.has('KeyE')) doInteract(game);
  if (pressed.has('KeyR')) { resetGame(game); game.screen = 'play'; return; }
  if (pressed.has('KeyP')) { game.paused = !game.paused; return; }
  if (pressed.has('KeyM')) { game.audio.muted = !game.audio.muted; }

  // Mouse click sets the autopilot; any manual key cancels it.
  const click = drainClick(game.input);
  if (click) {
    const target = worldPointFromScreen(game, click.x, click.y);
    game.ship.navTarget = target;
    game.ship.autoPilot = true;
  }
  const manual = ctl.thrust || ctl.brake || ctl.left || ctl.right;
  if (manual) { game.ship.navTarget = null; game.ship.autoPilot = false; }

  // Mining channel: the beam anchors the ship — it holds still near the
  // body while the channel runs. Drifting out of range breaks the beam.
  if (game.mining.channel) {
    const body = game.mining.channel.body;
    const d = Math.hypot(body.x - game.ship.x, body.y - game.ship.y) - body.radius;
    if (!manual) {
      // Station-keeping: damp drift so the ship holds its mining position.
      game.ship.vx *= 0.9;
      game.ship.vy *= 0.9;
    }
    const speed = Math.hypot(game.ship.vx, game.ship.vy);
    if (d > 170 || speed > 200 || manual) {
      cancelMining(game.mining);
      addLogEntry(game.log, 'Beam broken — hold still to mine.', 'warn');
    } else {
      const result = startMining(game.mining, body, dt, game, game.log);
      if (result === 'hauled') playMine(game.audio);
    }
  }

  const shipCtl = {
    thrust: ctl.thrust,
    brake: ctl.brake,
    left: ctl.left,
    right: ctl.right,
    autoTarget: game.ship.autoPilot && game.ship.navTarget ? game.ship.navTarget : null,
  };
  const events = stepShip(game.ship, shipCtl, dt, game.world);
  for (const event of events) {
    if (event === 'hull-hit') {
      playHit(game.audio);
      addLogEntry(game.log, 'HULL HIT — watch the rocks!', 'warn');
    }
    if (event === 'fuel-empty') {
      playEmpty(game.audio);
      addLogEntry(game.log, 'FUEL EMPTY — scoop at HELION or restart (R).', 'warn');
    }
  }
  if (game.ship.navTarget) {
    const d = Math.hypot(game.ship.navTarget.x - game.ship.x, game.ship.navTarget.y - game.ship.y);
    if (d < 70) { game.ship.navTarget = null; game.ship.autoPilot = false; }
  }
  game.nearBody = bodyInRange(game.world, game.ship.x, game.ship.y);

  if (game.ship.hull <= 0) {
    game.screen = 'over';
    addLogEntry(game.log, 'HULL DESTROYED — the survey ends here.', 'warn');
  } else if (game.timeLeft <= 0) {
    game.timeLeft = 0;
    game.screen = 'over';
  }
}

function drawGame(ctx, game, t) {
  renderWorld(ctx, game, t);
  if (game.screen === 'title') {
    drawTitle(ctx, game);
    return;
  }
  drawTopBar(ctx, game);
  drawShipReadout(ctx, game);
  drawLog(ctx, game);
  drawPrompt(ctx, game);
  drawWarnings(ctx, game);
  if (game.screen === 'over') drawDebrief(ctx, game);
  else if (game.paused) drawPaused(ctx);
}

/** What the play-test reads: live numbers, never a guess. */
export function snapshotGame(game) {
  return {
    screen: game.screen,
    credits: game.credits,
    ore: game.mining.ore,
    oreKind: game.mining.oreKind,
    fuel: Math.round(game.ship.fuel),
    hull: Math.round(game.ship.hull),
    timeLeft: Math.round(game.timeLeft),
    discoveries: game.discoveries,
    scanned: game.world.bodies.filter((b) => b.scanned).length,
    mined: game.world.bodies.filter((b) => b.mined).length,
    speedKn: shipSpeedKnots(game.ship),
    shipX: Math.round(game.ship.x),
    shipY: Math.round(game.ship.y),
    nearBody: game.nearBody ? game.nearBody.id : null,
    logTop: game.log.entries.slice(0, 3).map((e) => e.text),
    finished: game.screen === 'over',
  };
}

function boot() {
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const params = new URLSearchParams(window.location.search);
  const seed = Number.parseInt(params.get('seed') || String(DEFAULT_SEED), 10) || DEFAULT_SEED;
  const game = createGame(seed);
  attachInput(game.input, canvas);
  const shotName = params.get('shot');
  game.shotName = shotName;

  if (shotName) {
    // Deterministic screenshot scene: the real rules, played forward by a
    // scripted pilot from a fresh world, then one frame is captured.
    const tick = (ctl, pressed) => stepGame(game, STEP, ctl, pressed);
    stageShot(shotName, game, tick);
    drawGame(ctx, game, game.elapsed);
    window.__shotReady = true;
    window.FARLIGHT = { snapshot: () => snapshotGame(game), game };
    return;
  }

  window.FARLIGHT = { snapshot: () => snapshotGame(game), game };
  let last = performance.now();
  let acc = 0;
  function frame(now) {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    acc += dt;
    const pressed = drainPressed(game.input);
    if (game.screen === 'title') {
      game.titleTime += dt;
      game.elapsed += dt;
      updateWorldPositions(game.world, game.elapsed);
      if (pressed.has('Space') || pressed.has('Enter')) {
        ensureAudio(game.audio);
        game.screen = 'play';
        addLogEntry(game.log, 'LAUNCH — survey run started.', 'info');
      }
    } else if (game.screen === 'over') {
      game.titleTime += dt;
      if (pressed.has('KeyR')) { resetGame(game); game.screen = 'play'; }
    } else {
      while (acc >= STEP) {
        stepGame(game, STEP, readControls(game.input), pressed);
        acc -= STEP;
        pressed.clear();
      }
    }
    drawGame(ctx, game, performance.now() / 1000);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

boot();
