import { FLIGHT } from './config.js';
import { advance, dock, recordScan, recover, scan } from './world.js';

const idle = { x: 0, y: 0, brake: false };
const scenes = {
  cover: { elapsed: 65, fuel: 72, hull: 100, banked: 18 },
  scan: { elapsed: 22, fuel: 79, hull: 100, banked: 0 },
  dock: { elapsed: 83, fuel: 62, hull: 87, banked: 0 },
  lit: { elapsed: 211, fuel: 42, hull: 87, banked: 73 },
};

function traceFlight(state, x, y, heading, speed) {
  const vx = Math.cos(heading) * speed;
  const vy = Math.sin(heading) * speed;
  Object.assign(state.ship, { x, y, heading, vx, vy, thrust: 1 });
  for (let frame = 23; frame > 0; frame--) {
    const age = frame / 30;
    state.wake.push({ x: x - vx * age, y: y - vy * age + age * age * 25, at: state.elapsed - age });
  }
}

function previousFind(state, index, lit) {
  const world = state.worlds[index];
  recordScan(state, world);
  if (lit) {
    recover(state, world);
    world.litAt = state.elapsed - 20;
  }
}

export function stageShot(state, shotName) {
  if (!Object.hasOwn(scenes, shotName)) return false;
  Object.assign(state, scenes[shotName]);
  const [, tide, , cinder, , , far] = state.worlds;
  if (shotName === 'cover') {
    previousFind(state, 0, true);
    previousFind(state, 1, true);
    previousFind(state, 2, false);
    state.nav = far;
    traceFlight(state, 360, 263, -0.23, 82);
  } else if (shotName === 'scan') {
    previousFind(state, 0, true);
    state.nav = tide;
    traceFlight(state, tide.x - 82, tide.y - 67, 0.57, 31);
    scan(state);
    state.elapsed += 0.37;
    state.ship.thrust = 0;
  } else if (shotName === 'dock') {
    previousFind(state, 0, true);
    previousFind(state, 1, true);
    previousFind(state, 2, false);
    recordScan(state, cinder);
    state.nav = cinder;
    Object.assign(state.ship, { x: cinder.x - 57, y: cinder.y - 10 });
    dock(state);
    advance(state, idle, FLIGHT.dockTime + 0.39);
  } else {
    for (const index of [0, 1, 2, 3, 4]) previousFind(state, index, true);
    recordScan(state, far);
    state.nav = far;
    Object.assign(state.ship, { x: far.x - 49, y: far.y + 43, heading: -0.65 });
    recover(state, far);
    state.elapsed += 0.54;
  }
  state.fuel = scenes[shotName].fuel;
  state.banked = Math.min(state.banked, state.cargo);
  state.cargo -= state.banked;
  if (shotName === 'cover') state.message = null;
  state.events.length = 0;
  return true;
}
