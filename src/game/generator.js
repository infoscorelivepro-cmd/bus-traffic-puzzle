/**
 * Level generator. Produces levels that are guaranteed solvable (checked with
 * the solver) and lets you aim for a difficulty (random-play loss rate).
 *
 * Usage (Node): see scripts/generate-levels.js
 */
const { busCells, createState, exitableBuses, tapBus, validateLevel, capacityOf } = require('./engine');
const { solve, randomLossRate } = require('./solver');

const PALETTE = ['red', 'blue', 'green', 'yellow', 'purple', 'orange', 'pink', 'teal'];
const DIR_LIST = ['up', 'down', 'left', 'right'];

/** Small deterministic PRNG so generated levels are reproducible. */
function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pick(rng, arr) {
  return arr[Math.floor(rng() * arr.length)];
}

function shuffle(rng, arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Place walls + buses at random, then drop the ones stuck in a deadlock. */
function buildLot(rng, { width, height, buses: target, walls: wallCount, longBusChance }) {
  const occ = new Set();
  const walls = [];
  for (let i = 0; i < wallCount * 10 && walls.length < wallCount; i++) {
    // keep walls away from the border so they create interesting blocks
    const x = 1 + Math.floor(rng() * Math.max(1, width - 2));
    const y = 1 + Math.floor(rng() * Math.max(1, height - 2));
    const k = x + ',' + y;
    if (!occ.has(k)) {
      occ.add(k);
      walls.push([x, y]);
    }
  }

  const buses = [];
  let id = 1;
  for (let attempt = 0; attempt < target * 60 && buses.length < target; attempt++) {
    const dir = pick(rng, DIR_LIST);
    const len = rng() < longBusChance ? 3 : 2;
    const vertical = dir === 'up' || dir === 'down';
    const maxX = vertical ? width - 1 : width - len;
    const maxY = vertical ? height - len : height - 1;
    if (maxX < 0 || maxY < 0) continue;
    const bus = { id, color: null, x: Math.floor(rng() * (maxX + 1)), y: Math.floor(rng() * (maxY + 1)), dir, len };
    const cells = busCells(bus);
    if (cells.some(([x, y]) => occ.has(x + ',' + y))) continue;
    cells.forEach(([x, y]) => occ.add(x + ',' + y));
    buses.push(bus);
    id++;
  }

  // Greedy clear: removing a bus never blocks another, so whatever greedy can't
  // remove is in a deadlock. Drop those buses.
  const level = { width, height, walls, buses, queue: [] };
  let s = { parked: buses.map((b) => b.id) };
  for (;;) {
    const ex = exitableBuses(level, s);
    if (ex.length === 0) break;
    s = { parked: s.parked.filter((p) => !ex.includes(p)) };
  }
  const stuck = new Set(s.parked);
  level.buses = buses.filter((b) => !stuck.has(b.id)).map((b, i) => ({ ...b, id: i + 1 }));
  return level;
}

/** A random legal exit order (ignoring passengers). */
function randomExitOrder(rng, level) {
  const order = [];
  let s = { parked: level.buses.map((b) => b.id) };
  while (s.parked.length) {
    const ex = exitableBuses(level, s);
    const id = pick(rng, ex);
    order.push(id);
    s = { parked: s.parked.filter((p) => p !== id) };
  }
  return order;
}

/**
 * Build the passenger queue from an exit order, then mix it: `mix` random swaps
 * between passengers at most `window` positions apart. Mixing is what makes the
 * dock (limited slots) a real constraint.
 */
function buildQueue(rng, level, order, mix, window) {
  const cap = capacityOf(level);
  const colorOf = (id) => level.buses.find((b) => b.id === id).color;
  const q = [];
  for (const id of order) for (let i = 0; i < cap; i++) q.push(colorOf(id));
  for (let i = 0; i < mix; i++) {
    const a = Math.floor(rng() * q.length);
    const b = Math.min(q.length - 1, a + 1 + Math.floor(rng() * window));
    [q[a], q[b]] = [q[b], q[a]];
  }
  return q;
}

/**
 * Generate one level.
 * params: { width, height, buses, colors, walls, dockSlots, longBusChance,
 *           mix, window, targetLoss: [min, max], moveSlack, capacity }
 */
function generateLevel(seed, params) {
  const rng = mulberry32(seed);
  const p = {
    walls: 0,
    dockSlots: 4,
    longBusChance: 0.3,
    mix: 4,
    window: 4,
    targetLoss: [0, 1],
    moveSlack: 3,
    capacity: 3,
    minBlockedShare: 0.3,
    ...params,
  };
  let best = null;

  for (let tries = 0; tries < 300; tries++) {
    const lot = buildLot(rng, p);
    const n = lot.buses.length;
    if (n < Math.max(2, Math.ceil(p.buses * 0.75))) continue;

    // Want some buses to be blocked at the start (otherwise it's not a puzzle).
    const exitNow = exitableBuses(lot, { parked: lot.buses.map((b) => b.id) }).length;
    if (n > 3 && 1 - exitNow / n < p.minBlockedShare) continue;

    // Colours: every colour used at least once.
    const nColors = Math.min(p.colors, n);
    const palette = shuffle(rng, PALETTE).slice(0, nColors);
    const colors = shuffle(rng, [...palette, ...Array.from({ length: n - nColors }, () => pick(rng, palette))]);
    lot.buses.forEach((b, i) => (b.color = colors[i]));

    const level = {
      width: p.width,
      height: p.height,
      capacity: p.capacity,
      dockSlots: p.dockSlots,
      walls: lot.walls,
      buses: lot.buses,
      queue: [],
      moves: n + p.moveSlack,
    };

    for (let qTry = 0; qTry < 8; qTry++) {
      level.queue = buildQueue(rng, level, randomExitOrder(rng, level), p.mix, p.window);
      const state = createState(level);
      const sol = solve(level, state);
      if (!sol.solvable) continue;
      const loss = randomLossRate(level, state, 120, rng);
      const [lo, hi] = p.targetLoss;
      const mid = (lo + hi) / 2;
      const score = Math.abs(loss - mid);
      const candidate = { level: JSON.parse(JSON.stringify(level)), loss, solution: sol.path };
      if (!best || score < best.score) best = { ...candidate, score };
      if (loss >= lo && loss <= hi) return finalize(candidate, seed);
    }
  }
  if (!best) throw new Error('could not generate a level for seed ' + seed);
  return finalize(best, seed);
}

function finalize({ level, loss, solution }, seed) {
  const errors = validateLevel(level);
  if (errors.length) throw new Error('generator produced invalid level: ' + errors.join('; '));
  return { ...level, seed, difficulty: Math.round(loss * 100) / 100, solution };
}

/** Difficulty curve used for the bundled level pack. */
function paramsForLevel(n) {
  // n is 1-based
  const t = Math.min(1, (n - 1) / 39);
  const lerp = (a, b) => Math.round(a + (b - a) * t);
  const size = n <= 3 ? [4, 5] : n <= 10 ? [5, 6] : n <= 25 ? [6, 7] : [6, 8];
  return {
    width: size[0],
    height: size[1],
    buses: n <= 3 ? 2 + n : lerp(5, 14),
    colors: n <= 2 ? 2 : n <= 6 ? 3 : lerp(3, 6),
    walls: n <= 5 ? 0 : lerp(0, 4),
    dockSlots: n <= 2 ? 3 : 4,
    longBusChance: n <= 3 ? 0.1 : 0.3,
    mix: n <= 2 ? 0 : lerp(2, 14),
    window: lerp(2, 6),
    moveSlack: n <= 5 ? 5 : lerp(4, 2),
    minBlockedShare: n <= 3 ? 0.2 : lerp(30, 55) / 100,
    targetLoss: n <= 3 ? [0, 0.3] : [Math.min(0.75, 0.05 + t * 0.7), Math.min(0.95, 0.35 + t * 0.6)],
  };
}

module.exports = { generateLevel, paramsForLevel, mulberry32, PALETTE };
