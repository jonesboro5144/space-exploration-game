import { FLIGHT, HOME } from './config.js';
import { distance, flareStatus, grade, litCount, richestKnown, routeCost, survey } from './world.js';

const byId = id => document.getElementById(id);

function clockText(state) {
  const seconds = Math.max(0, Math.ceil(FLIGHT.seconds - state.elapsed));
  return Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0');
}

function readout(element, number, unit = '') {
  const next = number + unit;
  if (element.textContent === next) return;
  const suffix = document.createElement('span');
  suffix.textContent = unit;
  element.replaceChildren(String(number), suffix);
}

function write(element, value) {
  if (element.textContent !== value) element.textContent = value;
}

function logEntry({ world }) {
  const item = document.createElement('li');
  item.style.setProperty('--site-color', world.color);
  const heading = document.createElement('div');
  heading.className = 'entry-heading';
  const title = document.createElement('strong');
  const index = document.createElement('i');
  index.textContent = '0' + world.id;
  title.append(index, world.name);
  const value = document.createElement('span');
  value.textContent = '+' + world.crystal + ' CR';
  heading.append(title, value);

  const resource = document.createElement('span');
  resource.className = 'entry-resource';
  resource.textContent = world.resource + '  ·  ' + (world.lit ? '◆ Lit' : '◇ Charted');
  const text = document.createElement('p');
  text.className = 'entry-copy';
  text.textContent = world.finding;
  item.append(heading, resource, text);
  return item;
}

function routeText(state) {
  if (state.docking) {
    const site = state.docking.site;
    return ['DOCKING LINK', site.name, '', site === HOME
      ? 'Station services in progress.' : 'Magnetic latch engaged for cache recovery.'];
  }
  const world = state.nav;
  if (!world) return ['FLIGHT PLAN', 'Plot a course', '', 'Click a world to mark a route. Fly there, scan it, then dock to relight its beacon.'];
  const cost = routeCost(state);
  const fuel = cost ? '~' + cost + '% FUEL' : 'IN RANGE';
  const reach = world.radius ? distance(state.ship, world) - world.radius : Infinity;
  if (world === HOME) return ['RETURN TO STATION', world.name, fuel, reach <= FLIGHT.dockReach
    ? 'Press E to bank crystal, refill fuel, and repair hull.' : 'Dock here to bank crystal, refill fuel, and repair hull.'];
  if (!world.id) return ['WAYPOINT', world.name, fuel, 'Follow the dashed route using your thrusters.'];
  if (world.lit) return ['BEACON TRANSMITTING', world.name, fuel, 'Cache recovered. Plot a route to the next dark beacon.'];
  if (!world.scanned) return ['BEACON 0' + world.id, world.name, fuel, reach <= FLIGHT.scanRange - 8
    ? 'In scan range. Press SPACE to identify this cache.' : 'Uncharted cache. Approach and scan to identify its crystal.'];
  const value = world.crystal + ' crystal · +' + world.fuel + ' fuel.';
  const hint = reach <= FLIGHT.dockReach ? 'Press E to dock.' : 'Approach to dock.';
  return [world === richestKnown(state) ? 'RICHEST KNOWN CACHE' : 'CACHE LOCATED', world.name, fuel, value + ' ' + hint];
}

function statusBanner(state) {
  if (state.docking) {
    const { site, latched, at } = state.docking;
    const progress = Math.min(100, Math.round((state.elapsed - at) / (FLIGHT.dockTime + FLIGHT.harvestTime) * 100));
    return {
      title: latched ? (site === HOME ? 'Transferring at Lantern Station' : 'Docked · ' + site.name) : 'Docking approach',
      detail: latched ? (site === HOME ? 'Banking crystal and servicing hull' : 'Harvesting cache   /   ' + progress + '%')
        : 'Magnetic latch aligning   /   ' + progress + '%',
      tone: 'amber',
    };
  }
  if (state.message && state.elapsed - state.message.at < state.message.seconds) return state.message;
  if (state.fuel < 14 && !state.result) {
    return { title: state.fuel > 0 ? 'Fuel reserve low' : 'Fuel depleted',
      detail: 'Dock at Lantern Station or harvest a nearby cache.', tone: 'red' };
  }
  return null;
}

function stat(label, value) {
  const item = document.createElement('div');
  const name = document.createElement('dt');
  name.textContent = label;
  const figure = document.createElement('dd');
  figure.textContent = value;
  item.append(name, figure);
  return item;
}

export function createCockpit(onSelect, onPrimary, onRestart) {
  const fields = Object.fromEntries([
    'fuel', 'hull', 'cargo', 'survey', 'clock', 'fuel-meter', 'hull-meter', 'banked',
    'beacons', 'lit-status', 'findings', 'weather', 'route-name', 'route-label', 'route-fuel', 'route-detail',
    'banner', 'banner-title', 'banner-detail', 'overlay', 'result-kicker', 'result-title',
    'result-detail', 'result-stats', 'primary', 'secondary',
  ].map(id => [id, byId(id)]));
  const beaconButtons = Array.from({ length: 7 }, (_, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = String(index + 1);
    button.addEventListener('click', () => onSelect(index));
    fields.beacons.append(button);
    return button;
  });

  fields.primary.addEventListener('click', onPrimary);
  fields.secondary.addEventListener('click', onRestart);
  let logKey, overlayKey;

  function drawLog(state) {
    const key = state.log.map(({ world }) => [world.id, world.crystal, world.lit].join('/')).join(',');
    if (key === logKey) return;
    const grew = key.split(',').length > (logKey ?? '').split(',').length;
    logKey = key;
    if (state.log.length) {
      const scroll = grew ? 0 : fields.findings.scrollTop;
      fields.findings.replaceChildren(...state.log.map(logEntry));
      fields.findings.scrollTop = scroll;
      return;
    }
    const empty = document.createElement('li');
    empty.className = 'empty';
    const title = document.createElement('strong');
    title.textContent = 'Awaiting your first scan';
    const body = document.createElement('p');
    body.textContent = 'Lantern Station has lost contact with seven worlds. Each scan adds a discovery and reveals the value of its cache.';
    empty.append(title, body);
    fields.findings.replaceChildren(empty);
  }

  function drawOverlay(state) {
    const key = state.result ?? (state.paused ? 'paused' : null);
    if (key === overlayKey) return;
    overlayKey = key;
    fields.overlay.hidden = !key;
    if (!key) return;
    const paused = key === 'paused';
    const victory = key === 'victory';
    const canBank = victory && state.cargo > 0 && state.fuel > 0 && state.hull > 0 && state.elapsed < FLIGHT.seconds;
    write(fields['result-kicker'], paused ? 'FLIGHT CONTROL' : victory ? 'EXPEDITION COMPLETE' : 'EXPEDITION REPORT');
    write(fields['result-title'], paused ? 'Flight paused' : victory ? 'The reaches are lit.' :
      key === 'hull' ? 'Hull breach' : 'Expedition time elapsed');
    write(fields['result-detail'], paused ? 'Press P or resume to return to the helm.' : victory
      ? 'All seven beacons are transmitting. ' + (canBank ? 'Return to Lantern Station to bank your final haul.' : 'Lantern Station has recorded your survey.')
      : state.log.length + ' / 7 worlds charted. Your discoveries are preserved in the findings log.');
    fields['result-stats'].replaceChildren(...(paused ? [] : [
      stat('Survey', survey(state) + '%'), stat('Crystal banked', state.banked), stat('Grade', grade(state)),
    ]));
    write(fields.primary, paused ? 'Resume flight' : canBank ? 'Bank final haul' : 'New expedition');
    write(fields.secondary, 'New expedition');
    fields.secondary.hidden = !canBank;
  }

  return state => {
    readout(fields.fuel, Math.ceil(state.fuel), '%');
    readout(fields.hull, state.hull, '%');
    readout(fields.cargo, state.cargo, ' CR');
    readout(fields.survey, survey(state), '%');
    readout(fields.clock, clockText(state));
    readout(fields.banked, state.banked);
    fields.fuel.classList.toggle('critical', state.fuel < 14);
    fields.hull.classList.toggle('critical', state.hull < 35);
    fields['fuel-meter'].style.setProperty('--fill', state.fuel + '%');
    fields['hull-meter'].style.setProperty('--fill', state.hull + '%');
    write(fields['lit-status'], litCount(state) + ' / 7 LIT');
    for (const [index, button] of beaconButtons.entries()) {
      const world = state.worlds[index];
      button.title = world.name;
      button.setAttribute('aria-label', 'Plot route to ' + world.name);
      button.setAttribute('aria-current', String(state.nav === world));
      button.dataset.status = world.lit ? 'lit' : world.scanned ? 'charted' : 'dark';
    }
    const flare = flareStatus(state);
    fields.weather.dataset.tone = flare.active ? 'red' : flare.warning ? 'amber' : '';
    write(fields.weather, flare.active ? '◆ FLARE · THRUST LIMITED · ' + flare.seconds + 's' :
      flare.warning ? '◆ SOLAR FLARE IN ' + flare.seconds + 's' : '◆ SOLAR ACTIVITY NOMINAL');
    const route = routeText(state);
    for (const [index, field] of ['route-label', 'route-name', 'route-fuel', 'route-detail'].entries()) {
      write(fields[field], route[index]);
    }
    const banner = statusBanner(state);
    fields.banner.hidden = !banner;
    if (banner) {
      write(fields['banner-title'], banner.title);
      write(fields['banner-detail'], banner.detail);
      fields.banner.dataset.tone = banner.tone;
    }
    drawLog(state);
    drawOverlay(state);
  };
}
