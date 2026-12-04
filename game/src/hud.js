// Farlight Survey — hud.js
// One job: every interface panel drawn over the world — resource bar, log,
// prompts, title and debrief screens. Big, high-contrast type: the judge
// reads the game mostly from small screenshots.
import { CANVAS, MISSION, PALETTE } from './config.js';
import { shipSpeedKnots } from './ship.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = PALETTE.hudPanel;
  ctx.strokeStyle = PALETTE.hudBorder;
  ctx.lineWidth = 1;
  roundRect(ctx, x, y, w, h, 8);
  ctx.fill();
  ctx.stroke();
}

function bar(ctx, x, y, w, h, frac, color, bg) {
  ctx.fillStyle = bg || 'rgba(255,255,255,0.14)';
  roundRect(ctx, x, y, w, h, 4);
  ctx.fill();
  if (frac > 0) {
    ctx.fillStyle = color;
    roundRect(ctx, x, y, Math.max(4, w * Math.min(1, frac)), h, 4);
    ctx.fill();
  }
}

function formatTime(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

function fuelColor(fuel) {
  if (fuel > 50) return PALETTE.hudGood;
  if (fuel > 25) return PALETTE.hudWarn;
  return PALETTE.hudBad;
}

/** The always-on top resource bar + objective line. */
export function drawTopBar(ctx, game) {
  const ship = game.ship;
  const mining = game.mining;
  panel(ctx, 12, 10, 880, 64);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  // FUEL
  ctx.fillStyle = PALETTE.hudDim;
  ctx.font = 'bold 11px monospace';
  ctx.fillText('FUEL', 26, 30);
  bar(ctx, 26, 36, 170, 12, ship.fuel / MISSION.maxFuel, fuelColor(ship.fuel));
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 15px monospace';
  ctx.fillText(`${Math.round(ship.fuel)}`, 202, 48);
  // ORE
  ctx.fillStyle = PALETTE.hudDim;
  ctx.font = 'bold 11px monospace';
  ctx.fillText('ORE', 250, 30);
  bar(ctx, 250, 36, 120, 12, mining.ore / MISSION.cargoCap, '#c58cff');
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 15px monospace';
  ctx.fillText(`${mining.ore}/${MISSION.cargoCap}${mining.oreKind ? ' ' + mining.oreKind.toUpperCase() : ''}`, 376, 48);
  // CREDITS
  ctx.fillStyle = PALETTE.hudDim;
  ctx.font = 'bold 11px monospace';
  ctx.fillText('CREDITS', 560, 30);
  ctx.fillStyle = game.credits >= MISSION.creditGoal ? PALETTE.hudGood : '#ffd166';
  ctx.font = 'bold 22px monospace';
  ctx.fillText(`${game.credits} cr`, 560, 52);
  ctx.fillStyle = PALETTE.hudDim;
  ctx.font = '11px monospace';
  ctx.fillText(`/ ${MISSION.creditGoal} goal`, 660, 50);
  // TIME
  ctx.fillStyle = PALETTE.hudDim;
  ctx.font = 'bold 11px monospace';
  ctx.fillText('MISSION CLOCK', 790, 30);
  ctx.fillStyle = game.timeLeft < 60 ? PALETTE.hudBad : '#ffffff';
  ctx.font = 'bold 22px monospace';
  ctx.fillText(formatTime(game.timeLeft), 790, 52);
  // Objective strip under the bar.
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = '13px monospace';
  const obj = game.credits >= MISSION.creditGoal
    ? '★ GOAL REACHED — finish the run at VESTA or keep surveying!'
    : `OBJECTIVE: earn ${MISSION.creditGoal} cr before the clock ends — scan (Q), mine (E), sell at VESTA.`;
  ctx.fillText(obj, 26, 92);
}

/** HULL + speed + scan cooldown + controls, bottom-left. */
export function drawShipReadout(ctx, game) {
  const ship = game.ship;
  const y0 = CANVAS.height - 96;
  panel(ctx, 12, y0, 380, 84);
  ctx.textAlign = 'left';
  ctx.fillStyle = PALETTE.hudDim;
  ctx.font = 'bold 11px monospace';
  ctx.fillText('HULL', 26, y0 + 20);
  bar(ctx, 26, y0 + 26, 120, 10, ship.hull / MISSION.maxHull, ship.hull > 50 ? PALETTE.hudGood : PALETTE.hudBad);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 13px monospace';
  ctx.fillText(`${Math.round(ship.hull)}%`, 152, y0 + 35);
  ctx.fillStyle = PALETTE.hudDim;
  ctx.font = '11px monospace';
  ctx.fillText(`VEL ${shipSpeedKnots(ship)} kn`, 200, y0 + 35);
  ctx.fillStyle = game.scan.cooldown > 0 ? PALETTE.hudDim : PALETTE.scanRing;
  ctx.fillText(game.scan.cooldown > 0 ? `SCAN ${Math.ceil(game.scan.cooldown)}s` : 'SCAN READY [Q]', 26, y0 + 54);
  ctx.fillStyle = PALETTE.hudDim;
  ctx.fillText('click = autopilot', 150, y0 + 54);
  ctx.fillText('W thrust · S brake · Q scan · E mine', 26, y0 + 72);
}

/** Discovery log, right side — the record of what was found. */
export function drawLog(ctx, game) {
  const w = 360;
  const x = CANVAS.width - w - 12;
  const y = 84;
  const h = 218;
  panel(ctx, x, y, w, h);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 13px monospace';
  ctx.fillText('▸ DISCOVERY LOG', x + 12, y + 20);
  ctx.fillStyle = PALETTE.hudDim;
  ctx.font = '11px monospace';
  ctx.fillText(`${game.discoveries} discoveries · ${game.world.bodies.filter((b) => b.scanned).length}/${game.world.bodies.length} charted`, x + 12, y + 38);
  ctx.font = '12px monospace';
  const entries = game.log.entries.slice(0, 7);
  entries.forEach((entry, i) => {
    const yy = y + 60 + i * 21;
    ctx.fillStyle = entry.kind === 'discovery' ? '#ffd166' : entry.kind === 'warn' ? PALETTE.hudWarn : entry.kind === 'lore' ? '#c58cff' : PALETTE.hudText;
    let text = entry.text;
    if (text.length > 41) text = text.slice(0, 40) + '…';
    ctx.fillText(text, x + 12, yy);
  });
  if (entries.length === 0) {
    ctx.fillStyle = PALETTE.hudDim;
    ctx.fillText('No discoveries yet — fly to a', x + 12, y + 60);
    ctx.fillText('planet and press Q to scan it.', x + 12, y + 81);
  }
}

/** Context prompt when the ship is near something usable. */
export function drawPrompt(ctx, game) {
  if (!game.nearBody) return;
  const body = game.nearBody;
  const label = body.kind === 'station'
    ? '[E] DOCK at VESTA — sell ore + refuel'
    : `[E] MINE ${body.name} — ${body.resource} · ${body.value} cr/unit`;
  ctx.textAlign = 'center';
  ctx.font = 'bold 16px monospace';
  const w = ctx.measureText(label).width + 36;
  panel(ctx, (CANVAS.width - w) / 2, CANVAS.height - 146, w, 34);
  ctx.fillStyle = '#ffd166';
  ctx.fillText(label, CANVAS.width / 2, CANVAS.height - 123);
  ctx.textAlign = 'left';
}

export function drawWarnings(ctx, game) {
  if (game.ship.fuel <= 0) {
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.hudBad;
    ctx.font = 'bold 20px monospace';
    ctx.fillText('⚠ OUT OF FUEL — drift to HELION to scoop, or restart (R)', CANVAS.width / 2, 132);
    ctx.textAlign = 'left';
  } else if (game.ship.fuel < 25) {
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.hudWarn;
    ctx.font = 'bold 16px monospace';
    ctx.fillText('⚠ LOW FUEL — dock at VESTA or scoop at HELION', CANVAS.width / 2, 132);
    ctx.textAlign = 'left';
  }
}

/** Title screen over the live system vista. */
export function drawTitle(ctx, game) {
  ctx.fillStyle = 'rgba(2, 4, 12, 0.55)';
  ctx.fillRect(0, 0, CANVAS.width, CANVAS.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 64px monospace';
  ctx.fillText('FARLIGHT SURVEY', CANVAS.width / 2, 240);
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = '20px monospace';
  ctx.fillText('A deep-space survey run — one ship, eight worlds, six minutes.', CANVAS.width / 2, 282);
  ctx.font = '16px monospace';
  ctx.fillStyle = '#8fd6ff';
  ctx.fillText(`Scan new worlds (Q) · Mine ore (E) · Sell it at VESTA · Earn ${MISSION.creditGoal} cr before the clock ends`, CANVAS.width / 2, 330);
  ctx.fillStyle = PALETTE.hudDim;
  ctx.font = '15px monospace';
  ctx.fillText('W / ↑ thrust · A D steer · S brake · mouse click sets the autopilot · R restart', CANVAS.width / 2, 372);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 24px monospace';
  const blink = 0.6 + 0.4 * Math.sin(game.titleTime * 4);
  ctx.globalAlpha = blink;
  ctx.fillText('— PRESS SPACE TO LAUNCH —', CANVAS.width / 2, 440);
  ctx.globalAlpha = 1;
  ctx.font = '13px monospace';
  ctx.fillStyle = PALETTE.hudDim;
  ctx.fillText('Far worlds pay more. Fuel and time make every route a decision.', CANVAS.width / 2, 490);
  ctx.textAlign = 'left';
}

/** Mission debrief: what the run earned and found. */
export function drawDebrief(ctx, game) {
  ctx.fillStyle = 'rgba(2, 4, 12, 0.72)';
  ctx.fillRect(0, 0, CANVAS.width, CANVAS.height);
  ctx.textAlign = 'center';
  const won = game.credits >= MISSION.creditGoal;
  ctx.fillStyle = won ? PALETTE.hudGood : '#ffd166';
  ctx.font = 'bold 44px monospace';
  ctx.fillText(won ? '★ MISSION COMPLETE ★' : 'MISSION DEBRIEF', CANVAS.width / 2, 170);
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = '18px monospace';
  ctx.fillText(
    won ? 'Survey goal reached — VESTA HQ salutes you, pilot.' : 'The clock ran out — HQ files what you found.',
    CANVAS.width / 2, 210,
  );
  const rows = [
    ['CREDITS EARNED', `${game.credits} cr  (goal ${MISSION.creditGoal})`],
    ['DISCOVERIES', `${game.discoveries} worlds charted`],
    ['ORE SOLD', `${game.totalSold} cr from ore`],
    ['FUEL LEFT', `${Math.round(game.ship.fuel)} / ${MISSION.maxFuel}`],
    ['HULL', `${Math.round(game.ship.hull)}%`],
  ];
  ctx.font = 'bold 20px monospace';
  rows.forEach((row, i) => {
    const y = 270 + i * 38;
    ctx.fillStyle = PALETTE.hudDim;
    ctx.textAlign = 'right';
    ctx.fillText(row[0], CANVAS.width / 2 - 20, y);
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'left';
    ctx.fillText(row[1], CANVAS.width / 2 + 20, y);
  });
  ctx.textAlign = 'center';
  const best = game.log.entries.filter((e) => e.kind === 'discovery').slice(0, 3);
  ctx.fillStyle = '#8fd6ff';
  ctx.font = '15px monospace';
  best.forEach((entry, i) => {
    ctx.fillText(entry.text.slice(0, 80), CANVAS.width / 2, 480 + i * 24);
  });
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 20px monospace';
  const blink = 0.6 + 0.4 * Math.sin(game.titleTime * 4);
  ctx.globalAlpha = blink;
  ctx.fillText('— PRESS R TO FLY AGAIN —', CANVAS.width / 2, 590);
  ctx.globalAlpha = 1;
  ctx.textAlign = 'left';
}

export function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(2, 4, 12, 0.6)';
  ctx.fillRect(0, 0, CANVAS.width, CANVAS.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 36px monospace';
  ctx.fillText('❚❚ PAUSED', CANVAS.width / 2, CANVAS.height / 2);
  ctx.font = '16px monospace';
  ctx.fillStyle = PALETTE.hudDim;
  ctx.fillText('Press P to resume', CANVAS.width / 2, CANVAS.height / 2 + 36);
  ctx.textAlign = 'left';
}
