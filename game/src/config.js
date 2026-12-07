export const MAP = { width: 916, height: 567 };
export const HOME = { id: 0, name: 'Lantern Station', x: 282, y: 320, radius: 26, color: '#7cf5e0' };
export const BELT = { x: 416, y: 287, rx: 249, ry: 176 };
export const FLIGHT = {
  seconds: 480, thrust: 78, topSpeed: 128, fuelBurn: 12.5,
  scanRange: 115, dockReach: 29, dockSpeed: 58, dockTime: 0.85, harvestTime: 0.85,
  flarePeriod: 52, flareWarning: 29, flareStart: 35, flareEnd: 43,
};
export const BEACONS = [
  { id: 1, name: 'Ashenmoor', x: 177, y: 173, radius: 41, color: '#f98d67',
    surface: 'crater', palette: ['#2b203e', '#a9454b', '#f39769'], crystal: 10, fuel: 4,
    resource: 'Ember quartz', finding: 'Kiln marks record the year the rivers burned.' },
  { id: 2, name: 'Tideglass', x: 424, y: 402, radius: 56, color: '#5ce6dd',
    surface: 'ocean', palette: ['#111e4b', '#136ca4', '#65efd2'], crystal: 14, fuel: 6, gravity: 47,
    resource: 'Tide crystal', finding: 'Tide charts survived in a drowned observatory.' },
  { id: 3, name: 'Velmara', x: 459, y: 149, radius: 38, color: '#d2adff',
    surface: 'fault', palette: ['#251c5a', '#744bc0', '#e2b9ff'], crystal: 18, fuel: 7,
    resource: 'Violet spar', finding: 'A fault line sings in three distinct notes.' },
  { id: 4, name: 'Cinderwick', x: 619, y: 324, radius: 34, color: '#ffb969',
    surface: 'lava', palette: ['#341c33', '#a1422e', '#ffb45b'], crystal: 21, fuel: 8,
    resource: 'Furnace glass', finding: 'Glass chimneys still breathe a little heat.' },
  { id: 5, name: 'Brumestone', x: 645, y: 119, radius: 32, color: '#a5cafa',
    surface: 'ice', palette: ['#192b51', '#6387c3', '#c9efff'], crystal: 23, fuel: 9,
    resource: 'Frost prism', finding: 'A trail of bootprints crosses the frozen dusk.' },
  { id: 6, name: 'Solenne', x: 658, y: 457, radius: 43, color: '#f3a8bb',
    surface: 'bands', palette: ['#442141', '#995273', '#f7abc3'], crystal: 26, fuel: 10,
    resource: 'Rose beryl', finding: 'Cloud bands hide a chain of sunken sails.' },
  { id: 7, name: 'the Far Lantern', x: 796, y: 238, radius: 57, color: '#ffd781',
    surface: 'rings', palette: ['#432844', '#b57548', '#ffda83'], crystal: 37, fuel: 15, gravity: 56,
    resource: 'Lantern opal', finding: 'Every beacon call was etched into a single lens.' },
];
