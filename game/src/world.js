import { BEACONS, BELT, FLIGHT, HOME, MAP } from './config.js';
import { makeRandom } from './random.js';

const TAU = 2 * Math.PI;
const clamp = (value, low, high) => Math.max(low, Math.min(high, value));
export const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
export const litCount = state => state.worlds.filter(world => world.lit).length;
export const survey = state => Math.round(litCount(state) / state.worlds.length * 100);
export const richestKnown = state => state.worlds
  .filter(world => world.scanned && !world.lit)
  .sort((a, b) => b.crystal - a.crystal)[0];

export function createFlight(seed) {
  const random = makeRandom(seed);
  const worlds = BEACONS.map(world => ({
    ...world,
    x: world.x + (random() - 0.5) * 12,
    y: world.y + (random() - 0.5) * 10,
    crystal: world.crystal + Math.floor(random() * 9) - 4,
    scanned: false, lit: false, litAt: -100,
  }));
  const rocks = [];
  for (let i = 0; i < 81; i++) {
    const phase = i / 81 * TAU + (random() - 0.5) * 0.12;
    const track = 1 + (random() - 0.5) * 0.22;
    const rock = {
      x: BELT.x + BELT.rx * Math.cos(phase) * track,
      y: BELT.y + BELT.ry * Math.sin(phase) * track,
      radius: 2 + random() ** 2 * 8, phase,
    };
    if ([HOME, ...worlds].every(site => distance(site, rock) > site.radius + 24)) rocks.push(rock);
  }
  return {
    seed, worlds, rocks, elapsed: 0, paused: false, result: null, returning: false,
    ship: { x: HOME.x + 43, y: HOME.y + 12, vx: 0, vy: 0, heading: -2.15, thrust: 0 },
    fuel: 100, hull: 100, cargo: 0, banked: 0, nav: null,
    log: [], events: [], message: null, pulse: null, docking: null, wake: [],
    wakeDelay: 0, hitCooldown: 0, shake: 0,
  };
}

export function flareStatus(state) {
  const phase = state.elapsed % FLIGHT.flarePeriod;
  if (phase >= FLIGHT.flareStart && phase < FLIGHT.flareEnd) {
    return { active: true, seconds: Math.ceil(FLIGHT.flareEnd - phase) };
  }
  if (phase >= FLIGHT.flareWarning && phase < FLIGHT.flareStart) {
    return { warning: true, seconds: Math.ceil(FLIGHT.flareStart - phase) };
  }
  return {};
}

export function selectRoute(state, point) {
  const site = [HOME, ...state.worlds].find(world => distance(point, world) <= world.radius + 17);
  state.nav = site ?? { x: point.x, y: point.y, name: 'Open space' };
}

export function routeCost(state, site = state.nav) {
  if (!site) return 0;
  const length = distance(state.ship, site);
  if (length <= (site.radius ?? 0) + 14) return 0;
  const velocity = ((site.x - state.ship.x) * state.ship.vx + (site.y - state.ship.y) * state.ship.vy) / length;
  const ramp = Math.max(0, (FLIGHT.topSpeed - velocity) / FLIGHT.thrust);
  return Math.ceil((Math.max(0, length - (site.radius ?? 0) - 14) / FLIGHT.topSpeed + ramp * 0.4) * FLIGHT.fuelBurn);
}

function closestSite(state, sites, reach) {
  return sites.map(site => ({ site, gap: distance(state.ship, site) - site.radius }))
    .filter(candidate => candidate.gap <= reach)
    .sort((a, b) => a.gap - b.gap)[0]?.site;
}

export function announce(state, title, detail, tone = 'amber', seconds = 4) {
  state.message = { title, detail, tone, at: state.elapsed, seconds };
}

export function recordScan(state, world) {
  if (world.scanned) return false;
  world.scanned = true;
  state.log.unshift({ world });
  return true;
}

export function scan(state) {
  if (state.docking || (state.pulse && state.elapsed - state.pulse.at < 0.95)) return;
  const targetInRange = state.nav?.id && !state.nav.scanned
    && distance(state.ship, state.nav) - state.nav.radius <= FLIGHT.scanRange - 8;
  const world = targetInRange ? state.nav :
    closestSite(state, state.worlds.filter(site => !site.scanned), FLIGHT.scanRange - 8);
  state.pulse = { x: state.ship.x, y: state.ship.y, at: state.elapsed, world };
  state.events.push('scan');
  if (world && recordScan(state, world)) {
    announce(state, world.resource + ' detected',
      '+' + world.crystal + ' crystal at ' + world.name, 'cyan');
    return;
  }
  announce(state, 'Survey pulse clear', 'Fly closer to an uncharted beacon.', 'cyan', 2);
}

export function dock(state) {
  if (state.docking) return;
  const site = closestSite(state, [HOME, ...state.worlds], FLIGHT.dockReach);
  if (!site) {
    announce(state, 'Out of docking range', 'Approach a planet or Lantern Station.', 'cyan', 2);
  } else if (Math.hypot(state.ship.vx, state.ship.vy) > FLIGHT.dockSpeed) {
    announce(state, 'Docking speed too high', 'Hold SHIFT to slow down.', 'cyan', 2);
  } else if (site !== HOME && !site.scanned) {
    announce(state, 'Survey required', 'Press SPACE to scan this world.', 'cyan', 2);
  } else {
    const angle = Math.atan2(state.ship.y - site.y, state.ship.x - site.x);
    state.docking = {
      site, at: state.elapsed, startX: state.ship.x, startY: state.ship.y,
      x: site.x + Math.cos(angle) * (site.radius + 9),
      y: site.y + Math.sin(angle) * (site.radius + 9), angle: angle + Math.PI, latched: false,
    };
    state.ship.vx = state.ship.vy = state.ship.thrust = 0;
    state.message = null;
  }
}

export function recover(state, world) {
  if (world.lit) return;
  world.lit = true;
  world.litAt = state.elapsed;
  state.cargo += world.crystal;
  state.fuel = Math.min(100, state.fuel + world.fuel);
  state.events.push('discovery');
  announce(state, 'Beacon relit · ' + world.name,
    '+' + world.crystal + ' crystal in hold   /   +' + world.fuel + ' fuel', 'amber');
}

function advanceDock(state) {
  const berth = state.docking;
  const progress = clamp((state.elapsed - berth.at) / FLIGHT.dockTime, 0, 1);
  const ease = progress * progress * (3 - 2 * progress);
  state.ship.x = berth.startX + (berth.x - berth.startX) * ease;
  state.ship.y = berth.startY + (berth.y - berth.startY) * ease;
  state.ship.heading = berth.angle;
  if (progress < 1) return;
  if (!berth.latched) {
    berth.latched = true;
    state.events.push('dock');
  }
  if (state.elapsed - berth.at < FLIGHT.dockTime + FLIGHT.harvestTime) return;
  state.docking = null;
  if (berth.site === HOME) {
    const deposited = state.cargo;
    state.banked += deposited;
    state.cargo = 0;
    state.fuel = 100;
    state.hull = Math.min(100, state.hull + 24);
    announce(state, 'Lantern Station serviced',
      deposited ? deposited + ' crystal banked   /   Fuel topped up' : 'Fuel topped up   /   Hull serviced', 'cyan');
    if (state.returning) finish(state, 'victory');
  } else if (berth.site.lit) {
    announce(state, 'Beacon transmitting', 'Cache already recovered.', 'cyan', 2);
  } else {
    recover(state, berth.site);
    if (litCount(state) === state.worlds.length) finish(state, 'victory');
  }
}

function fly(state, controls, dt, flare) {
  const ship = state.ship;
  const input = Math.hypot(controls.x, controls.y);
  ship.thrust = 0;
  if (input && state.fuel > 0) {
    const burn = FLIGHT.fuelBurn * dt;
    const throttle = Math.min(1, state.fuel / burn);
    const acceleration = FLIGHT.thrust * throttle * (flare.active ? 0.46 : 1);
    ship.vx += controls.x / input * acceleration * dt;
    ship.vy += controls.y / input * acceleration * dt;
    ship.heading = Math.atan2(controls.y, controls.x);
    state.fuel = Math.max(0, state.fuel - burn);
    ship.thrust = throttle;
  }
  for (const world of state.worlds.filter(site => site.gravity)) {
    const range = distance(ship, world);
    const reach = world.radius + 78;
    if (range >= reach || range < 1) continue;
    const pull = world.gravity * (1 - range / reach);
    ship.vx += (world.x - ship.x) / range * pull * dt;
    ship.vy += (world.y - ship.y) / range * pull * dt;
  }
  if (controls.brake && state.fuel > 0) {
    const brakingFuel = Math.min(state.fuel, Math.hypot(ship.vx, ship.vy) * 0.045 * dt);
    const damping = Math.exp(-3.25 * dt);
    ship.vx *= damping;
    ship.vy *= damping;
    state.fuel -= brakingFuel;
  }
  const speed = Math.hypot(ship.vx, ship.vy);
  const limit = Math.min(1, FLIGHT.topSpeed / Math.max(1, speed));
  ship.vx *= limit;
  ship.vy *= limit;
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  containShip(ship);
}

function containShip(ship) {
  for (const axis of ['x', 'y']) {
    const limit = axis === 'x' ? MAP.width : MAP.height;
    const edge = clamp(ship[axis], 13, limit - 13);
    if (ship[axis] !== edge) {
      ship[axis] = edge;
      ship['v' + axis] *= -0.35;
    }
  }
}

function checkImpacts(state) {
  const ship = state.ship;
  for (const site of [HOME, ...state.worlds]) {
    const range = distance(ship, site);
    const surface = site.radius + 7;
    if (range >= surface) continue;
    const nx = range > 0 ? (ship.x - site.x) / range : 1;
    const ny = range > 0 ? (ship.y - site.y) / range : 0;
    ship.x = site.x + nx * surface;
    ship.y = site.y + ny * surface;
    const approach = ship.vx * nx + ship.vy * ny;
    if (approach < 0) {
      ship.vx -= 1.25 * approach * nx;
      ship.vy -= 1.25 * approach * ny;
    }
  }
  if (state.hitCooldown > 0) return;
  const rock = state.rocks.find(item => distance(ship, item) < item.radius + 7 && item.radius > 4);
  if (!rock) return;
  state.hull = Math.max(0, state.hull - 13);
  state.hitCooldown = 1.2;
  state.shake = 0.48;
  ship.vx *= 0.65;
  ship.vy *= 0.65;
  state.events.push('impact');
  announce(state, 'Asteroid strike', 'Hull damage · Lantern Station can repair it.', 'red', 3);
}

function finish(state, reason) {
  state.result = reason;
  state.ship.thrust = 0;
}

export function returnToBank(state) {
  state.result = null;
  state.returning = true;
  state.nav = HOME;
}

export function grade(state) {
  const total = state.worlds.reduce((sum, world) => sum + world.crystal, 0);
  const recovery = state.banked / total;
  if (survey(state) === 100 && recovery >= 0.92 && state.hull >= 70 && state.elapsed <= 180) return 'S';
  if (survey(state) === 100 && recovery >= 0.62) return 'A';
  if (survey(state) >= 57) return 'B';
  return 'C';
}

export function advance(state, controls, dt) {
  if (state.paused || state.result) return;
  state.elapsed = Math.min(FLIGHT.seconds, state.elapsed + dt);
  if (state.elapsed >= FLIGHT.seconds) {
    finish(state, state.returning ? 'victory' : 'timeout');
    return;
  }
  state.hitCooldown = Math.max(0, state.hitCooldown - dt);
  state.shake = Math.max(0, state.shake - dt);
  if (state.docking) {
    advanceDock(state);
  } else {
    fly(state, controls, dt, flareStatus(state));
    checkImpacts(state);
    if (!state.hull) finish(state, state.returning ? 'victory' : 'hull');
  }
  state.wakeDelay -= dt;
  if (state.wakeDelay <= 0 && Math.hypot(state.ship.vx, state.ship.vy) > 9) {
    state.wake.push({ x: state.ship.x, y: state.ship.y, at: state.elapsed });
    state.wakeDelay = 0.032;
  }
  state.wake = state.wake.filter(point => state.elapsed - point.at < 1.2);
}
