// Farlight Survey — render.js
// One job: draw the world — space, star, planets, ship, effects — onto the
// canvas. Every frame is drawn from the live state, nothing pre-baked.
import { CANVAS, PALETTE, WORLD } from './config.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawBackground(ctx, cam, world, t) {
  const g = ctx.createLinearGradient(0, 0, 0, CANVAS.height);
  g.addColorStop(0, PALETTE.spaceTop);
  g.addColorStop(1, PALETTE.spaceBottom);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, CANVAS.width, CANVAS.height);
  for (const neb of world.nebulas) {
    const sx = neb.x - cam.x * 0.25 + CANVAS.width / 2;
    const sy = neb.y - cam.y * 0.25 + CANVAS.height / 2;
    if (sx < -neb.r || sx > CANVAS.width + neb.r || sy < -neb.r || sy > CANVAS.height + neb.r) continue;
    const ng = ctx.createRadialGradient(sx, sy, 0, sx, sy, neb.r);
    ng.addColorStop(0, `hsla(${neb.hue}, 70%, 55%, ${neb.alpha})`);
    ng.addColorStop(1, 'hsla(220, 70%, 50%, 0)');
    ctx.fillStyle = ng;
    ctx.fillRect(sx - neb.r, sy - neb.r, neb.r * 2, neb.r * 2);
  }
  for (const star of world.stars) {
    const par = 0.35 + star.layer * 0.3;
    const sx = star.x - cam.x * par + CANVAS.width / 2;
    const sy = star.y - cam.y * par + CANVAS.height / 2;
    if (sx < -4 || sx > CANVAS.width + 4 || sy < -4 || sy > CANVAS.height + 4) continue;
    const tw = 0.55 + 0.45 * Math.sin(t * 1.7 + star.tw);
    ctx.globalAlpha = tw * (0.5 + star.layer * 0.25);
    ctx.fillStyle = star.warm ? '#ffe9b8' : '#cfe4ff';
    ctx.beginPath();
    ctx.arc(sx, sy, star.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawStar(ctx, cam, world, t) {
  const sx = world.star.x - cam.x + CANVAS.width / 2;
  const sy = world.star.y - cam.y + CANVAS.height / 2;
  const r = world.star.radius;
  const glow = ctx.createRadialGradient(sx, sy, r * 0.4, sx, sy, r * 2.6);
  glow.addColorStop(0, 'rgba(255, 190, 80, 0.55)');
  glow.addColorStop(0.45, 'rgba(255, 140, 40, 0.16)');
  glow.addColorStop(1, 'rgba(255, 120, 30, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(sx - r * 2.6, sy - r * 2.6, r * 5.2, r * 5.2);
  const core = ctx.createRadialGradient(sx - r * 0.2, sy - r * 0.2, r * 0.1, sx, sy, r);
  core.addColorStop(0, '#fff8d6');
  core.addColorStop(0.55, '#ffd166');
  core.addColorStop(1, '#ff7a1a');
  ctx.fillStyle = core;
  ctx.beginPath();
  ctx.arc(sx, sy, r, 0, Math.PI * 2);
  ctx.fill();
  // Flares: slow rotating spikes so the star feels alive.
  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate(t * 0.05);
  ctx.strokeStyle = 'rgba(255, 200, 90, 0.5)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 6; i += 1) {
    ctx.rotate(Math.PI / 3);
    ctx.beginPath();
    ctx.moveTo(r * 0.95, 0);
    ctx.lineTo(r * (1.25 + 0.12 * Math.sin(t * 0.9 + i)), 0);
    ctx.stroke();
  }
  ctx.restore();
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 15px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('HELION ★', sx, sy + r + 26);
}

function drawPlanet(ctx, cam, body, t, highlighted) {
  const sx = body.x - cam.x + CANVAS.width / 2;
  const sy = body.y - cam.y + CANVAS.height / 2;
  const r = body.radius;
  if (sx < -r - 200 || sx > CANVAS.width + r + 200 || sy < -r - 200 || sy > CANVAS.height + r + 200) return;
  // Atmosphere glow.
  const glow = ctx.createRadialGradient(sx, sy, r * 0.8, sx, sy, r * 1.55);
  glow.addColorStop(0, body.colors[0] + '44');
  glow.addColorStop(1, body.colors[0] + '00');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(sx, sy, r * 1.55, 0, Math.PI * 2);
  ctx.fill();
  // Body: lit from the star (top-left here is approximated by a fixed light).
  const g = ctx.createRadialGradient(sx - r * 0.35, sy - r * 0.35, r * 0.1, sx, sy, r);
  g.addColorStop(0, body.colors[0]);
  g.addColorStop(0.6, body.colors[1]);
  g.addColorStop(1, body.colors[2]);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(sx, sy, r, 0, Math.PI * 2);
  ctx.fill();
  // Surface detail: craters, bands, or storm swirl by kind.
  ctx.save();
  ctx.beginPath();
  ctx.arc(sx, sy, r, 0, Math.PI * 2);
  ctx.clip();
  if (body.craters) {
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    for (const c of body.craters) {
      ctx.beginPath();
      ctx.arc(sx + Math.cos(c.a) * c.d, sy + Math.sin(c.a) * c.d, c.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  if (body.bands) {
    for (const b of body.bands) {
      ctx.fillStyle = b.y % 0.5 > 0.2 ? 'rgba(255,255,255,0.16)' : 'rgba(120,60,0,0.20)';
      ctx.fillRect(sx - r, sy + b.y * r, r * 2, b.w * r);
    }
  }
  if (body.kind === 'ocean') {
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 3;
    for (let i = 0; i < 3; i += 1) {
      ctx.beginPath();
      ctx.arc(sx + Math.sin(t * 0.4 + i * 2) * r * 0.3, sy + (i - 1) * r * 0.4, r * (0.35 + i * 0.12), 0.3, Math.PI - 0.6);
      ctx.stroke();
    }
  }
  if (body.kind === 'relic') {
    ctx.strokeStyle = 'rgba(197,140,255,0.8)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(sx, sy, r * 0.55, t * 0.3, t * 0.3 + Math.PI * 1.5);
    ctx.stroke();
  }
  // Night side shading.
  const night = ctx.createLinearGradient(sx - r, sy - r, sx + r, sy + r);
  night.addColorStop(0, 'rgba(0,0,10,0)');
  night.addColorStop(1, 'rgba(0,0,10,0.42)');
  ctx.fillStyle = night;
  ctx.fillRect(sx - r, sy - r, r * 2, r * 2);
  ctx.restore();
  if (body.kind === 'station') drawStationRing(ctx, sx, sy, r, t);
  if (body.kind === 'wreck') drawWreck(ctx, sx, sy, r, t);
  // Orbit ring (faint) so the map reads as a system.
  ctx.strokeStyle = 'rgba(140,170,255,0.10)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(CANVAS.width / 2 - cam.x, CANVAS.height / 2 - cam.y, body.orbit, 0, Math.PI * 2);
  ctx.stroke();
  // Label: name always; resource once scanned, "???" before.
  ctx.textAlign = 'center';
  ctx.font = 'bold 15px monospace';
  ctx.fillStyle = highlighted ? '#ffd166' : '#dfeaff';
  ctx.fillText(body.name, sx, sy - r - 12);
  ctx.font = '12px monospace';
  ctx.fillStyle = body.scanned ? '#8fd6ff' : '#8fa8cc';
  ctx.fillText(body.scanned ? `${body.resource} · ${body.value} cr` : '??? — press Q to scan', sx, sy + r + 20);
  if (highlighted) {
    ctx.strokeStyle = 'rgba(255, 209, 102, 0.9)';
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 6]);
    ctx.beginPath();
    ctx.arc(sx, sy, r + 14, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }
}

function drawStationRing(ctx, sx, sy, r, t) {
  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate(t * 0.15);
  ctx.strokeStyle = '#c8d2e0';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(0, 0, r + 16, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#ffd166';
  for (let i = 0; i < 4; i += 1) {
    const a = (i * Math.PI) / 2;
    ctx.beginPath();
    ctx.arc(Math.cos(a) * (r + 16), Math.sin(a) * (r + 16), 4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawWreck(ctx, sx, sy, r, t) {
  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate(-0.5 + Math.sin(t * 0.2) * 0.05);
  ctx.strokeStyle = '#9aa7b8';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-r, 6);
  ctx.lineTo(r * 0.7, -4);
  ctx.lineTo(r * 0.4, 10);
  ctx.closePath();
  ctx.stroke();
  ctx.fillStyle = 'rgba(255, 209, 102,' + (0.5 + 0.5 * Math.sin(t * 3)).toFixed(2) + ')';
  ctx.beginPath();
  ctx.arc(r * 0.2, 0, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawAsteroids(ctx, cam, world) {
  for (const rock of world.asteroids) {
    const sx = rock.x - cam.x + CANVAS.width / 2;
    const sy = rock.y - cam.y + CANVAS.height / 2;
    if (sx < -40 || sx > CANVAS.width + 40 || sy < -40 || sy > CANVAS.height + 40) continue;
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(rock.rot);
    ctx.fillStyle = `rgba(${Math.round(120 + rock.shade * 60)}, ${Math.round(105 + rock.shade * 50)}, ${Math.round(95 + rock.shade * 45)}, 1)`;
    ctx.beginPath();
    ctx.moveTo(-rock.radius, -rock.radius * 0.4);
    ctx.lineTo(-rock.radius * 0.3, -rock.radius);
    ctx.lineTo(rock.radius * 0.8, -rock.radius * 0.5);
    ctx.lineTo(rock.radius, rock.radius * 0.5);
    ctx.lineTo(rock.radius * 0.2, rock.radius);
    ctx.lineTo(-rock.radius * 0.8, rock.radius * 0.6);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}

function drawShip(ctx, cam, ship, t) {
  const sx = ship.x - cam.x + CANVAS.width / 2;
  const sy = ship.y - cam.y + CANVAS.height / 2;
  // Trail.
  for (const p of ship.trail) {
    const px = p.x - cam.x + CANVAS.width / 2;
    const py = p.y - cam.y + CANVAS.height / 2;
    ctx.globalAlpha = Math.max(0, p.life / p.max) * 0.7;
    ctx.fillStyle = '#ffb347';
    ctx.beginPath();
    ctx.arc(px, py, 3.5 * (p.life / p.max) + 1, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate(ship.angle + Math.PI / 2);
  // Engine flame while thrusting.
  if (ship.thrusting) {
    const flick = 14 + Math.sin(t * 40) * 5;
    const fg = ctx.createLinearGradient(0, 12, 0, 12 + flick + 12);
    fg.addColorStop(0, '#fff3c4');
    fg.addColorStop(0.5, '#ffb347');
    fg.addColorStop(1, 'rgba(255, 90, 0, 0)');
    ctx.fillStyle = fg;
    ctx.beginPath();
    ctx.moveTo(-6, 12);
    ctx.lineTo(0, 12 + flick + 12);
    ctx.lineTo(6, 12);
    ctx.closePath();
    ctx.fill();
  }
  // Hull: a survey dart — long nose, swept wings, cockpit glass.
  ctx.fillStyle = '#e8eef7';
  ctx.beginPath();
  ctx.moveTo(0, -20);
  ctx.lineTo(6, 8);
  ctx.lineTo(16, 14);
  ctx.lineTo(6, 10);
  ctx.lineTo(4, 14);
  ctx.lineTo(-4, 14);
  ctx.lineTo(-6, 10);
  ctx.lineTo(-16, 14);
  ctx.lineTo(-6, 8);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#1d4e89';
  ctx.beginPath();
  ctx.moveTo(0, -16);
  ctx.lineTo(4, -4);
  ctx.lineTo(-4, -4);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#ffd166';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(0, -20);
  ctx.lineTo(0, -12);
  ctx.stroke();
  ctx.restore();
  // Scoop glow near the star.
  if (ship.scooping) {
    ctx.fillStyle = 'rgba(255, 209, 102, 0.9)';
    ctx.font = 'bold 13px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('☀ SOLAR SCOOP +FUEL', sx, sy - 30);
  }
  // Nav target marker.
  if (ship.navTarget) {
    const tx = ship.navTarget.x - cam.x + CANVAS.width / 2;
    const ty = ship.navTarget.y - cam.y + CANVAS.height / 2;
    ctx.strokeStyle = 'rgba(103, 232, 249, 0.85)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(tx, ty, 12 + Math.sin(t * 5) * 2, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(tx - 18, ty);
    ctx.lineTo(tx - 8, ty);
    ctx.moveTo(tx + 8, ty);
    ctx.lineTo(tx + 18, ty);
    ctx.moveTo(tx, ty - 18);
    ctx.lineTo(tx, ty - 8);
    ctx.moveTo(tx, ty + 8);
    ctx.lineTo(tx, ty + 18);
    ctx.stroke();
  }
}

function drawScanPulse(ctx, cam, scan, world) {
  if (!scan.pulse) return;
  const p = scan.pulse;
  const sx = p.x - cam.x + CANVAS.width / 2;
  const sy = p.y - cam.y + CANVAS.height / 2;
  const radius = (p.age / 1.6) * 1500;
  ctx.strokeStyle = `rgba(103, 232, 249, ${Math.max(0, 0.9 - p.age * 0.5)})`;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(sx, sy, radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(sx, sy, radius * 0.7, 0, Math.PI * 2);
  ctx.stroke();
  if (scan.pingTarget) {
    const tx = scan.pingTarget.x - cam.x + CANVAS.width / 2;
    const ty = scan.pingTarget.y - cam.y + CANVAS.height / 2;
    ctx.strokeStyle = 'rgba(103, 232, 249, 0.9)';
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(tx, ty);
    ctx.stroke();
    ctx.setLineDash([]);
  }
}

function drawMiningBeam(ctx, cam, mining, ship) {
  if (mining.channel) {
    const body = mining.channel.body;
    const bx = body.x - cam.x + CANVAS.width / 2;
    const by = body.y - cam.y + CANVAS.height / 2;
    const sx = ship.x - cam.x + CANVAS.width / 2;
    const sy = ship.y - cam.y + CANVAS.height / 2;
    ctx.strokeStyle = 'rgba(255, 209, 102, 0.9)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(bx, by);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.7)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(bx, by);
    ctx.stroke();
    // Progress ring around the ship.
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(sx, sy, 30, -Math.PI / 2, -Math.PI / 2 + mining.channel.progress * Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#ffd166';
    ctx.font = 'bold 13px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`MINING ${body.name} ${Math.round(mining.channel.progress * 100)}%`, sx, sy - 48);
  }
  if (mining.beam) {
    const bx = mining.beam.x - cam.x + CANVAS.width / 2;
    const by = mining.beam.y - cam.y + CANVAS.height / 2;
    ctx.globalAlpha = Math.max(0, 0.9 - mining.beam.age);
    ctx.fillStyle = '#ffd166';
    ctx.font = 'bold 14px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('✦ HAUL SECURED', bx, by - 20);
    ctx.globalAlpha = 1;
  }
}

function drawMinimap(ctx, world, ship, cam) {
  const size = 132;
  const mx = CANVAS.width - size - 14;
  const my = CANVAS.height - size - 14;
  ctx.fillStyle = 'rgba(6, 12, 26, 0.78)';
  ctx.strokeStyle = PALETTE.hudBorder;
  ctx.lineWidth = 1;
  roundRect(ctx, mx, my, size, size, 8);
  ctx.fill();
  ctx.stroke();
  const scale = size / (WORLD.half * 2);
  const toMap = (x, y) => [mx + (x + WORLD.half) * scale, my + (y + WORLD.half) * scale];
  ctx.fillStyle = '#ffd166';
  let [hx, hy] = toMap(0, 0);
  ctx.beginPath();
  ctx.arc(hx, hy, 4, 0, Math.PI * 2);
  ctx.fill();
  for (const body of world.bodies) {
    const [bx, by] = toMap(body.x, body.y);
    ctx.fillStyle = body.scanned ? body.colors[0] : '#5a6f92';
    ctx.beginPath();
    ctx.arc(bx, by, body.kind === 'station' ? 4 : 3, 0, Math.PI * 2);
    ctx.fill();
  }
  const [px, py] = toMap(ship.x, ship.y);
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#0a1230';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(px, py, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = PALETTE.hudDim;
  ctx.font = '10px monospace';
  ctx.textAlign = 'left';
  ctx.fillText('CHART', mx + 4, my + 12);
}

/** Draw the whole play scene: world + effects + minimap. HUD panels live in hud.js. */
export function renderWorld(ctx, game, t) {
  const cam = { x: game.ship.x, y: game.ship.y };
  drawBackground(ctx, cam, game.world, t);
  drawStar(ctx, cam, game.world, t);
  drawAsteroids(ctx, cam, game.world);
  const near = game.nearBody;
  for (const body of game.world.bodies) drawPlanet(ctx, cam, body, t, near === body);
  drawScanPulse(ctx, cam, game.scan, game.world);
  drawMiningBeam(ctx, cam, game.mining, game.ship);
  drawShip(ctx, cam, game.ship, t);
  drawMinimap(ctx, game.world, game.ship, cam);
}
