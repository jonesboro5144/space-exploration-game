import { FLIGHT, HOME, MAP } from './config.js';
import { makePlanetDisc, makeStarChart } from './atlas.js';
import { distance, flareStatus, routeCost } from './world.js';

const TAU = 2 * Math.PI;
const INK = '#12172c';
const CYAN = '#a5fff0';
const AMBER = '#ffd286';
const MONO = 'ui-monospace, monospace';

function circle(ctx, x, y, radius, color, width = 1) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, TAU);
  ctx.stroke();
}

function halo(ctx, x, y, radius, color, alpha = '55') {
  const glow = ctx.createRadialGradient(x, y, 0, x, y, radius);
  glow.addColorStop(0, color + alpha);
  glow.addColorStop(0.5, color + '23');
  glow.addColorStop(1, color + '00');
  ctx.fillStyle = glow;
  ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
}

function polygon(ctx, points, fill, stroke) {
  ctx.beginPath();
  ctx.moveTo(...points[0]);
  for (const point of points.slice(1)) ctx.lineTo(...point);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 1;
    ctx.stroke();
  }
}

function textOnChart(ctx, text, x, y, color = '#f4f0f6', font = '700 16px system-ui', align = 'center') {
  ctx.font = font;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#10152a';
  ctx.fillStyle = color;
  ctx.strokeText(text, x, y);
  ctx.fillText(text, x, y);
}

function drawGravity(ctx, world) {
  ctx.save();
  ctx.setLineDash([2, 6]);
  circle(ctx, world.x, world.y, world.radius + 32, world.color + '48');
  circle(ctx, world.x, world.y, world.radius + 62, world.color + '2e');
  ctx.restore();
}

function drawRings(ctx, site, front) {
  if (site.surface !== 'rings') return;
  ctx.save();
  ctx.translate(site.x, site.y);
  ctx.rotate(-0.37);
  for (let band = 0; band < 12; band++) {
    if (band === 3 || band === 9) continue;
    ctx.lineWidth = band === 7 ? 3 : 1.6;
    const radius = site.radius * 1.13 + band * 2.4;
    ctx.strokeStyle = ['#f9d29d8e', '#fed79ab9', '#b68e9685', '#f7b68e64'][band % 4];
    ctx.beginPath();
    ctx.ellipse(0, 0, radius, radius * 0.34, 0, front ? 0 : Math.PI, front ? Math.PI : TAU);
    ctx.stroke();
  }
  ctx.restore();
}

function drawBeacon(ctx, world, elapsed) {
  const x = world.x + world.radius * 0.52;
  const y = world.y - world.radius * 0.78;
  if (!world.lit) {
    polygon(ctx, [[x,y - 4], [x + 4,y], [x,y + 4], [x - 4,y]], '#252437', world.color);
    return;
  }
  const age = elapsed - world.litAt;
  const angle = -Math.PI / 2 + Math.sin(elapsed * 1.1 + world.id * 0.8) * 0.55;
  const reach = age < 2.6 ? 122 : 67;
  const tipX = x + Math.cos(angle) * reach;
  const tipY = y + Math.sin(angle) * reach;
  const beam = ctx.createLinearGradient(x, y, tipX, tipY);
  beam.addColorStop(0, '#fff5c8dc');
  beam.addColorStop(0.27, '#ffd58286');
  beam.addColorStop(1, '#ffc47600');
  polygon(ctx, [[x, y], [tipX - 11, tipY], [tipX + 12, tipY]], beam);
  halo(ctx, x, y, age < 2.6 ? 42 : 24, AMBER, 'c5');
  polygon(ctx, [[x,y - 8], [x + 3,y - 2], [x + 8,y], [x + 3,y + 2], [x,y + 8],
    [x - 3,y + 2], [x - 8,y], [x - 3,y - 2]], '#fff2bd');
  if (age < 2.6) {
    const expansion = age / 2.6;
    ctx.globalAlpha = 1 - expansion;
    circle(ctx, world.x, world.y, world.radius + 5 + expansion * 53, AMBER + 'b8', 2);
    ctx.globalAlpha = 1;
  }
}

function drawPlanet(ctx, site, sprites, elapsed, selected) {
  const { x, y, radius: r, color } = site;
  halo(ctx, x, y, r * (site.lit ? 2.15 : 1.7), site.lit ? AMBER : color, 'a0');
  if (site.gravity) drawGravity(ctx, site);
  drawRings(ctx, site, false);
  ctx.drawImage(site.lit ? sprites.lit : sprites.dark, x - r, y - r, r * 2, r * 2);
  circle(ctx, x, y, r - 0.3, (site.lit ? AMBER : color) + '8c', 1);
  drawRings(ctx, site, true);
  if (selected) {
    ctx.save();
    ctx.setLineDash([6, 5]);
    circle(ctx, x, y, r + 11, CYAN + 'd0', 1.5);
    ctx.restore();
  }
  drawBeacon(ctx, site, elapsed);
}

function drawStation(ctx) {
  const { x, y } = HOME;
  halo(ctx, x, y, 67, '#58eed7', 'be');
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-Math.PI / 5);
  circle(ctx, 0, 0, 25, '#80d0c489', 1.3);
  circle(ctx, 0, 0, 31, '#80d0c449');
  ctx.fillStyle = '#365966';
  ctx.fillRect(-32, -3, 64, 6);
  for (const side of [-1, 1]) {
    const s = side * 26;
    polygon(ctx, [[s-5,-15], [s+5,-13], [s+5,13], [s-5,15]], '#3e7181', '#9fe3d8');
    ctx.strokeStyle = '#c4e9e177';
    for (let row = -8; row <= 8; row += 5) {
      ctx.beginPath();
      ctx.moveTo(s - 4, row);
      ctx.lineTo(s + 4, row);
      ctx.stroke();
    }
  }
  polygon(ctx, [[-15,-9], [0,-18], [15,-9], [15,9], [0,18], [-15,9]], '#1a4050', '#adf9e7');
  circle(ctx, 0, 0, 9, CYAN, 2);
  polygon(ctx, [[0,-6],[6,0],[0,6],[-6,0]], '#f5ffe7');
  ctx.restore();
}

function routeLine(ctx, state) {
  const { ship, nav } = state;
  if (!nav) return;
  const gap = distance(ship, nav);
  const range = nav.radius ?? 5;
  if (gap < range + 15) return;
  const ux = (nav.x - ship.x) / gap, uy = (nav.y - ship.y) / gap;
  ctx.save();
  ctx.strokeStyle = '#a9fbedc7';
  ctx.lineWidth = 1.7;
  ctx.setLineDash([6, 7]);
  ctx.beginPath();
  ctx.moveTo(ship.x + ux * 24, ship.y + uy * 24);
  ctx.lineTo(nav.x - ux * (range + 8), nav.y - uy * (range + 8));
  ctx.stroke();
  ctx.restore();
  if (!nav.radius) circle(ctx, nav.x, nav.y, 8, CYAN);
  if (gap > range + 94) {
    const x = ship.x + (nav.x - ship.x) * 0.52;
    const y = ship.y + (nav.y - ship.y) * 0.52 - 13;
    const label = '~' + routeCost(state) + '% FUEL';
    ctx.font = '700 13px ' + MONO;
    const width = ctx.measureText(label).width + 14;
    ctx.fillStyle = '#122235';
    ctx.strokeStyle = '#5c9b9b';
    ctx.lineWidth = 1;
    ctx.fillRect(x - width / 2, y - 10, width, 20);
    ctx.strokeRect(x - width / 2, y - 10, width, 20);
    textOnChart(ctx, label, x, y, CYAN, '700 13px ' + MONO);
  }
}

function drawWake(ctx, state) {
  for (let index = 1; index < state.wake.length; index++) {
    const a = state.wake[index - 1], b = state.wake[index];
    const life = Math.max(0, 1 - (state.elapsed - b.at) / 1.2);
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.strokeStyle = 'rgba(131,237,240,' + (life * 0.65) + ')';
    ctx.lineWidth = 1 + life * 2;
    ctx.stroke();
  }
}

function shipCaption(ctx, state, label) {
  const { ship } = state;
  const font = '700 13px ' + MONO;
  ctx.font = font;
  const halfWidth = ctx.measureText(label).width / 2 + 5;
  const candidates = [[0, 29], [0, -28], [halfWidth + 20, 0], [-halfWidth - 20, 0]];
  const labels = [HOME, ...state.worlds].map(site => ({
    x: site.x,
    y: site.y + site.radius + (site === HOME ? 29 : 25),
    halfWidth: Math.max(51, site.name.length * 4.7),
  }));
  const positions = candidates.map(([dx, dy]) => ({
    x: Math.max(halfWidth + 9, Math.min(MAP.width - halfWidth - 9, ship.x + dx)),
    y: Math.max(20, Math.min(MAP.height - 20, ship.y + dy)),
  }));
  const chosen = positions.find(point => labels.every(site =>
    Math.abs(site.x - point.x) > site.halfWidth + halfWidth || Math.abs(site.y - point.y) > 23
  )) ?? positions[0];
  textOnChart(ctx, label, chosen.x, chosen.y, CYAN, font);
}

function drawShip(ctx, state) {
  const { ship } = state;
  halo(ctx, ship.x, ship.y, 39, '#60e7ed', '89');
  ctx.save();
  ctx.translate(ship.x, ship.y);
  ctx.rotate(ship.heading);
  if (ship.thrust) {
    const length = 34 + Math.sin(state.elapsed * 59) * 6;
    const flame = ctx.createLinearGradient(-13, 0, -length, 0);
    flame.addColorStop(0, '#fff5ba');
    flame.addColorStop(0.36, '#ffbd72');
    flame.addColorStop(1, '#6deafa00');
    for (const side of [-1, 1]) {
      polygon(ctx, [[-13,side * 4],[-length,side * 7],[-14,side * 11]], flame);
    }
  }
  polygon(ctx, [[20,0],[5,-6],[-8,-15],[-16,-14],[-12,-4],[-15,0],[-12,4],[-16,14],
    [-8,15],[5,6]], '#cdecea', '#071827');
  polygon(ctx, [[15,0],[0,-5],[-10,-4],[-11,0],[-10,4],[0,5]], '#294860', '#7ae9e2');
  polygon(ctx, [[6,0],[-1,-3],[-5,-2],[-5,2],[-1,3]], '#b0fff2');
  polygon(ctx, [[-8,-13],[-13,-12],[-11,-8],[-5,-8]], '#ffbe75');
  polygon(ctx, [[-8,13],[-13,12],[-11,8],[-5,8]], '#ffbe75');
  ctx.restore();
  const speed = Math.round(Math.hypot(ship.vx, ship.vy));
  const shipLabel = state.docking?.latched ? 'SS LUMEN · LATCHED' : 'SS LUMEN' + (speed ? ' · ' + speed + ' u/s' : '');
  shipCaption(ctx, state, shipLabel);
}

function drawScan(ctx, state) {
  if (!state.pulse) return;
  const life = (state.elapsed - state.pulse.at) / 0.98;
  if (life >= 1) return;
  const radius = 15 + life * (FLIGHT.scanRange + 96);
  const { x, y, world } = state.pulse;
  ctx.save();
  ctx.globalAlpha = 1 - life * 0.72;
  circle(ctx, x, y, radius, '#8cfde818', 13);
  circle(ctx, x, y, radius, CYAN, 2);
  circle(ctx, x, y, Math.max(6, radius - 10), '#a5fff078', 1);
  if (world) {
    ctx.setLineDash([3, 6]);
    circle(ctx, world.x, world.y, world.radius + 6, '#e6fff7', 1.5);
  }
  ctx.restore();
}

function drawDock(ctx, state) {
  if (!state.docking) return;
  const { ship, docking } = state;
  const phase = (state.elapsed - docking.at) / (FLIGHT.dockTime + FLIGHT.harvestTime);
  halo(ctx, docking.x, docking.y, 42, '#ffd286', 'aa');
  circle(ctx, docking.x, docking.y, 23, '#ffd286bd');
  ctx.strokeStyle = AMBER;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(docking.x, docking.y, 26, -Math.PI / 2, -Math.PI / 2 + TAU * Math.min(1, phase));
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(ship.x, ship.y);
  ctx.lineTo(docking.site.x, docking.site.y);
  ctx.stroke();
}

function drawChartLabels(ctx, state) {
  textOnChart(ctx, HOME.name, HOME.x, HOME.y + 46, CYAN);
  textOnChart(ctx, 'BANK / REFUEL', HOME.x, HOME.y + 65, '#acddd9', '700 13px ' + MONO);
  for (const world of state.worlds) {
    const y = world.y + world.radius + 17;
    textOnChart(ctx, world.name, world.x, y, world.lit ? AMBER : '#f0e9f6');
    const status = world.lit ? '◆ LIT' : world.scanned ? '◇ ' + world.crystal + ' CRYSTAL' : '◇ DARK';
    textOnChart(ctx, '0' + world.id + '  ' + status, world.x, y + 17, world.lit ? AMBER : world.color, '700 13px ' + MONO);
  }
}

function drawScale(ctx) {
  ctx.strokeStyle = '#a3b3cc';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(800, 534);
  ctx.lineTo(800, 539);
  ctx.lineTo(880, 539);
  ctx.lineTo(880, 534);
  ctx.stroke();
  textOnChart(ctx, '80 u', 840, 523, '#cbd3eb', '700 13px ' + MONO);
}

export function createRenderer(canvas, state) {
  const ctx = canvas.getContext('2d', { alpha: false });
  const chart = makeStarChart(state);
  const sprites = state.worlds.map(site => ({
    dark: makePlanetDisc(site, state.seed + site.id * 137, false),
    lit: makePlanetDisc(site, state.seed + site.id * 137, true),
  }));
  return current => {
    const bounds = canvas.getBoundingClientRect();
    const density = Math.min(2, window.devicePixelRatio || 1);
    const width = Math.max(1, Math.round(bounds.width * density));
    const height = Math.max(1, Math.round(bounds.height * density));
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    ctx.setTransform(width / MAP.width, 0, 0, height / MAP.height, 0, 0);
    ctx.fillStyle = INK;
    ctx.fillRect(0, 0, MAP.width, MAP.height);
    if (current.shake) {
      const shake = current.shake * 14;
      ctx.translate(Math.sin(current.elapsed * 97) * shake, Math.cos(current.elapsed * 113) * shake);
    }
    ctx.drawImage(chart, 0, 0);
    if (flareStatus(current).active) {
      ctx.fillStyle = '#fb654021';
      ctx.fillRect(0, 0, MAP.width, MAP.height);
      halo(ctx, MAP.width, 20, 250, '#ff724d', 'a9');
    }
    drawStation(ctx);
    for (const world of current.worlds) {
      drawPlanet(ctx, world, sprites[world.id - 1], current.elapsed, current.nav === world);
    }
    routeLine(ctx, current);
    drawChartLabels(ctx, current);
    drawWake(ctx, current);
    drawScan(ctx, current);
    drawDock(ctx, current);
    drawShip(ctx, current);
    drawScale(ctx);
  };
}
