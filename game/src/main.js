import { MAP, FLIGHT } from './config.js';
import { createAudio } from './audio.js';
import { createCockpit } from './cockpit.js';
import { bindInput } from './input.js';
import { createRenderer } from './render.js';
import { stageShot } from './shots.js';
import { advance, createFlight, dock, returnToBank, scan, selectRoute } from './world.js';

const query = new URLSearchParams(location.search);
const parsedSeed = Number(query.get('seed'));
const seed = query.has('seed') && Number.isInteger(parsedSeed) ? parsedSeed >>> 0 :
  crypto.getRandomValues(new Uint32Array(1))[0];
const canvas = document.getElementById('chart');
const audio = createAudio();
let state = createFlight(seed);
let render = createRenderer(canvas, state);
let started = false;
let staged = stageShot(state, query.get('shot'));
let last = performance.now();
let stepDebt = 0;
const step = 1 / 120;

function restart() {
  audio.unlock();
  state = createFlight(seed);
  render = createRenderer(canvas, state);
  started = false;
  staged = false;
  stepDebt = 0;
  input.clear();
  document.activeElement?.blur();
}

function pause() {
  if (!state.result) state.paused = !state.paused;
  input.clear();
  stepDebt = 0;
}

function mainAction() {
  audio.unlock();
  if (state.paused) pause();
  else if (state.result === 'victory' && state.cargo && state.fuel && state.hull && state.elapsed < FLIGHT.seconds) {
    returnToBank(state);
  } else restart();
  document.activeElement?.blur();
}

function mute() {
  const muted = audio.toggle();
  const button = document.getElementById('mute');
  button.setAttribute('aria-pressed', String(muted));
  button.querySelector('span').textContent = muted ? 'Sound off' : 'Sound on';
}

const input = bindInput(command => {
  audio.unlock();
  if (command === 'KeyP' && !staged) pause();
  if (command === 'KeyR') restart();
  if (command === 'KeyM') mute();
  if (staged || state.paused || state.result) return;
  if (command === 'Space') {
    started = true;
    scan(state);
  } else if (command === 'KeyE') {
    started = true;
    dock(state);
  }
});

const cockpit = createCockpit(index => {
  audio.unlock();
  if (staged || state.paused || state.result) return;
  state.nav = state.worlds[index];
  document.activeElement?.blur();
}, mainAction, restart);

canvas.addEventListener('pointerdown', event => {
  audio.unlock();
  if (staged || state.paused || state.result) return;
  const rect = canvas.getBoundingClientRect();
  selectRoute(state, {
    x: (event.clientX - rect.left) * MAP.width / rect.width,
    y: (event.clientY - rect.top) * MAP.height / rect.height,
  });
});

for (const [id, action] of [['pause', pause], ['restart', restart], ['mute', mute]]) {
  const button = document.getElementById(id);
  button.addEventListener('click', () => {
    audio.unlock();
    if (id !== 'pause' || !staged) action();
    button.blur();
  });
}

window.addEventListener('keydown', event => {
  if (!event.repeat && ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowLeft', 'ArrowDown', 'ArrowRight'].includes(event.code)) {
    audio.unlock();
  }
});

function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  const controls = input.read();
  if (controls.x || controls.y) started = true;
  if (!staged && started && !state.paused && !state.result) {
    stepDebt += dt;
    while (stepDebt >= step) {
      advance(state, controls, step);
      stepDebt -= step;
    }
  }
  audio.update(state.paused || staged || state.result ? 0 : state.ship.thrust,
    Math.hypot(state.ship.vx, state.ship.vy));
  for (const event of state.events.splice(0)) audio.play(event);
  render(state);
  cockpit(state);
  requestAnimationFrame(frame);
}

render(state);
cockpit(state);
if (staged) window.__shotReady = true;
requestAnimationFrame(frame);
