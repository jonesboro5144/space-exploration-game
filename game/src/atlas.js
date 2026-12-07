import { BELT, MAP } from './config.js';
import { makeRandom } from './random.js';

const TAU = Math.PI * 2;
const clamp = value => Math.max(0, Math.min(1, value));
const blend = (a, b, amount) => a + (b - a) * amount;
const smooth = value => value * value * (3 - 2 * value);

function hash(x, y, seed) {
  let value = Math.imul(x + seed, 1597334677) ^ Math.imul(y - seed, 3812015801);
  value = Math.imul(value ^ (value >>> 16), 2246822519);
  return ((value ^ (value >>> 13)) >>> 0) / 4294967296;
}

function noise(x, y, seed) {
  const col = Math.floor(x), row = Math.floor(y);
  const dx = smooth(x - col), dy = smooth(y - row);
  return blend(
    blend(hash(col, row, seed), hash(col + 1, row, seed), dx),
    blend(hash(col, row + 1, seed), hash(col + 1, row + 1, seed), dx), dy);
}

function clouds(x, y, seed) {
  return noise(x, y, seed) * 0.56 + noise(x * 2.12 + 8, y * 2.12, seed) * 0.27
    + noise(x * 4.4, y * 4.4 - 9, seed) * 0.12 + noise(x * 9, y * 9, seed) * 0.05;
}

function canvasLayer(width, height) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

function paintNebula(ctx, seed) {
  const layer = canvasLayer(640, 396);
  const paint = layer.getContext('2d');
  const image = paint.createImageData(layer.width, layer.height);
  for (let y = 0; y < layer.height; y++) {
    for (let x = 0; x < layer.width; x++) {
      const u = x / layer.width, v = y / layer.height;
      const cloud = clouds(u * 8, v * 8, seed);
      const fiber = clouds(u * 19 + v * 8, v * 13 - u * 8, seed + 908);
      const fold = v - (0.28 + u * 0.54) + (cloud - 0.5) * 0.70;
      const stream = Math.exp(-fold * fold * 18);
      const plume = stream * (cloud * 0.64 + fiber * 0.36) ** 1.8;
      const blue = plume * (1.32 - u * 0.67);
      const rose = plume * (u * 0.81 + fiber * 0.19);
      const streak = Math.exp(-((fold + 0.15) ** 2) * 68) * Math.max(0, fiber - 0.31);
      const grain = (hash(x, y, seed) - 0.5) * 3.8;
      const i = (y * layer.width + x) * 4;
      image.data[i] = 11 + blue * 28 + rose * 103 + streak * 27 + grain;
      image.data[i + 1] = 15 + blue * 60 + rose * 29 + streak * 33 + grain;
      image.data[i + 2] = 32 + blue * 116 + rose * 73 + streak * 56 + grain;
      image.data[i + 3] = 255;
    }
  }
  paint.putImageData(image, 0, 0);
  ctx.drawImage(layer, 0, 0, MAP.width, MAP.height);
}

function paintGrid(ctx) {
  ctx.strokeStyle = '#bec9ee14';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = 22.5; x < MAP.width; x += 48) {
    ctx.moveTo(x, 0);
    ctx.lineTo(x, MAP.height);
  }
  for (let y = 18.5; y < MAP.height; y += 48) {
    ctx.moveTo(0, y);
    ctx.lineTo(MAP.width, y);
  }
  ctx.stroke();
  ctx.strokeStyle = '#b3acd463';
  for (const [x, y] of [[13, 89], [903, 61], [903, 540], [13, 515]]) {
    const side = x < 100 ? 1 : -1;
    const vertical = y < 200 ? 1 : -1;
    ctx.beginPath();
    ctx.moveTo(x, y + vertical * 11);
    ctx.lineTo(x, y);
    ctx.lineTo(x + side * 11, y);
    ctx.stroke();
  }
}

function paintStars(ctx, random) {
  for (let index = 0; index < 660; index++) {
    const x = random() * MAP.width, y = random() * MAP.height;
    const radius = 0.35 + random() ** 4 * 1.3;
    const tone = random() < 0.18 ? '255,201,175' : '192,220,255';
    ctx.fillStyle = 'rgba(' + tone + ',' + (0.16 + random() * 0.53) + ')';
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, TAU);
    ctx.fill();
  }
  for (const [x, y, size] of [[95, 287, 13], [341, 102, 8], [747, 384, 8], [85, 438, 6], [838, 111, 8], [513, 499, 6], [871, 457, 8]]) {
    const halo = ctx.createRadialGradient(x, y, 0, x, y, size * 2.4);
    halo.addColorStop(0, '#f6deffd0');
    halo.addColorStop(0.2, '#aab6ff36');
    halo.addColorStop(1, '#aab6ff00');
    ctx.fillStyle = halo;
    ctx.fillRect(x - size * 3, y - size * 3, size * 6, size * 6);
    ctx.fillStyle = '#ffecd6';
    ctx.beginPath();
    ctx.moveTo(x, y - size);
    ctx.lineTo(x + 1.5, y - 1);
    ctx.lineTo(x + size * 0.63, y);
    ctx.lineTo(x + 1, y + 1.5);
    ctx.lineTo(x, y + size);
    ctx.lineTo(x - 1, y + 1.5);
    ctx.lineTo(x - size * 0.63, y);
    ctx.lineTo(x - 1.5, y - 1);
    ctx.fill();
  }
}

function paintBelt(ctx, rocks) {
  for (const offset of [-16, 0, 16]) {
    ctx.save();
    ctx.strokeStyle = offset ? '#eeacb12d' : '#f6b7a043';
    ctx.setLineDash(offset ? [2, 7] : [3, 5]);
    ctx.beginPath();
    ctx.ellipse(BELT.x, BELT.y, BELT.rx + offset, BELT.ry + offset / 1.5, 0, 0, TAU);
    ctx.stroke();
    ctx.restore();
  }
  for (const rock of rocks) {
    ctx.save();
    ctx.translate(rock.x, rock.y);
    ctx.rotate(rock.phase * 5.3);
    const r = rock.radius;
    ctx.fillStyle = r > 4 ? '#63596e' : '#8a819c';
    ctx.strokeStyle = r > 4 ? '#c5a4ac87' : '#c5a4ac44';
    ctx.beginPath();
    ctx.moveTo(-r, -r * 0.13);
    ctx.lineTo(-r * 0.56, -r * 0.85);
    ctx.lineTo(r * 0.34, -r);
    ctx.lineTo(r, -r * 0.22);
    ctx.lineTo(r * 0.69, r * 0.67);
    ctx.lineTo(-r * 0.34, r * 0.82);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#a48e9d';
    ctx.beginPath();
    ctx.moveTo(-r * 0.7, -r * 0.25);
    ctx.lineTo(r * 0.26, -r * 0.74);
    ctx.lineTo(r * 0.55, -r * 0.1);
    ctx.lineTo(-r * 0.21, r * 0.11);
    ctx.fill();
    ctx.restore();
  }
}

export function makeStarChart(state) {
  const layer = canvasLayer(MAP.width, MAP.height);
  const ctx = layer.getContext('2d');
  paintNebula(ctx, state.seed);
  paintGrid(ctx);
  paintStars(ctx, makeRandom(state.seed ^ 19841));
  paintBelt(ctx, state.rocks);
  return layer;
}

function colorChannels(hex) {
  return [1, 3, 5].map(offset => parseInt(hex.slice(offset, offset + 2), 16));
}

function craters(random) {
  return Array.from({ length: 18 }, () => ({
    x: random() * 1.7 - 0.84, y: random() * 1.7 - 0.84, radius: 0.04 + random() * 0.14,
  }));
}

function surfaceDetail(surface, x, y, longitude, latitude, seed, marks) {
  const plate = clouds(longitude * 5, latitude * 6, seed);
  const rough = noise(longitude * 29, latitude * 32, seed + 91);
  const wave = latitude * 26 + (plate - 0.5) * 7 + Math.sin(longitude * 5) * 1.2;
  const band = Math.sin(wave) * 0.5 + 0.5;
  if (surface === 'rings') return 0.21 + band * 0.37 + Math.sin(wave * 2.1) * 0.08 + plate * 0.31;
  if (surface === 'bands') return 0.24 + band ** 0.7 * 0.52 + rough * 0.13;
  if (surface === 'ice') {
    const ridge = Math.abs(Math.sin(longitude * 12 + latitude * 16 + plate * 9));
    return 0.31 + plate * 0.59 - (1 - ridge) ** 16 * 0.24 + Math.abs(y) * 0.1;
  }
  if (surface === 'ocean') {
    const land = clamp((plate - 0.45) * 4);
    const whitecap = Math.max(0, clouds(longitude * 9, latitude * 18 + plate * 3, seed + 127) - 0.51);
    return 0.19 + land * 0.48 + whitecap * 1.65 + rough * 0.07;
  }
  if (surface === 'fault') {
    const vein = (1 - Math.abs(Math.sin(longitude * 9 - latitude * 18 + plate * 10))) ** 13;
    return 0.13 + plate * 0.63 + vein * 0.36 + rough * 0.12;
  }
  if (surface === 'lava') {
    const fault = (1 - Math.abs(Math.sin(longitude * 13 + latitude * 5 + plate * 12))) ** 14;
    return 0.08 + plate * 0.39 + fault * (0.44 + rough * 0.34);
  }
  let terrain = plate * 0.78 + rough * 0.17;
  for (const mark of marks) {
    const dx = x - mark.x, dy = y - mark.y;
    const rim = Math.hypot(dx, dy) / mark.radius;
    if (rim < 1.1) terrain += rim > 0.79 ? 0.23 : -0.22 + dx * 1.8;
  }
  return terrain;
}

export function makePlanetDisc(site, seed, lit) {
  const size = Math.ceil(site.radius * 2.7);
  const layer = canvasLayer(size, size);
  const ctx = layer.getContext('2d');
  const image = ctx.createImageData(size, size);
  const palette = site.palette.map(colorChannels);
  const marks = site.surface === 'crater' ? craters(makeRandom(seed)) : [];
  for (let py = 0; py < size; py++) {
    for (let px = 0; px < size; px++) {
      const x = (px + 0.5) / size * 2 - 1, y = (py + 0.5) / size * 2 - 1;
      const squared = x * x + y * y;
      if (squared >= 1) continue;
      const z = Math.sqrt(1 - squared);
      const longitude = Math.atan2(x, z);
      const latitude = Math.asin(y);
      const detail = clamp(surfaceDetail(site.surface, x, y, longitude, latitude, seed, marks));
      const bright = clamp(-x * 0.59 - y * 0.40 + z * 0.68);
      const shade = 0.34 + bright * 0.79 + (lit ? 0.21 : 0);
      const rim = (1 - z) ** 3 * (0.27 + bright * 0.57);
      const first = detail < 0.49 ? palette[0] : palette[1];
      const second = detail < 0.49 ? palette[1] : palette[2];
      const weight = detail < 0.49 ? detail / 0.49 : (detail - 0.49) / 0.51;
      const i = (py * size + px) * 4;
      for (let channel = 0; channel < 3; channel++) {
        image.data[i + channel] = blend(first[channel], second[channel], weight) * shade
          + palette[2][channel] * rim * 0.65 + (lit && channel === 0 ? 13 * bright : 0);
      }
      image.data[i + 3] = clamp((1 - Math.sqrt(squared)) * size * 0.56) * 255;
    }
  }
  ctx.putImageData(image, 0, 0);
  return layer;
}
