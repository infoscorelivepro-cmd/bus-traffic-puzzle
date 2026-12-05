/**
 * Bus Traffic Puzzle – pure game engine (no React, runs in the app and in Node).
 *
 * Rules
 * -----
 * - The parking lot is a W×H grid. Some cells may be walls.
 * - Every bus occupies `len` consecutive cells along the axis of its arrow
 *   (`up`/`down` = vertical, `left`/`right` = horizontal). `x,y` is always the
 *   top-left cell of the bus.
 * - Tapping a bus makes it drive in the arrow direction. If every cell between
 *   its nose and the edge of the lot is free, it leaves the lot and parks in the
 *   first free slot of the boarding dock. Otherwise it bumps into the first
 *   obstacle (bus or wall) and goes back: the tap still costs a move.
 * - A bus can only leave the lot if the dock has a free slot.
 * - Passengers wait in a single queue. The passenger at the front boards a docked
 *   bus of the SAME colour (if one has free seats). A full bus departs and frees
 *   its slot. Boarding repeats until the front passenger has no matching bus.
 * - WIN: the lot is empty and every passenger has boarded.
 * - LOSE: the dock is full and the front passenger cannot board, or the moves
 *   are over while buses are still in the lot.
 */

const DIRS = {
  up: { dx: 0, dy: -1 },
  down: { dx: 0, dy: 1 },
  left: { dx: -1, dy: 0 },
  right: { dx: 1, dy: 0 },
};

const DEFAULT_CAPACITY = 3;

function isVertical(dir) {
  return dir === 'up' || dir === 'down';
}

/** Cells occupied by a bus, as [x, y] pairs. */
function busCells(bus) {
  const cells = [];
  for (let i = 0; i < bus.len; i++) {
    cells.push(isVertical(bus.dir) ? [bus.x, bus.y + i] : [bus.x + i, bus.y]);
  }
  return cells;
}

/** The cell at the front of the bus (the one the arrow points out of). */
function busHead(bus) {
  switch (bus.dir) {
    case 'up':
      return [bus.x, bus.y];
    case 'down':
      return [bus.x, bus.y + bus.len - 1];
    case 'left':
      return [bus.x, bus.y];
    default:
      return [bus.x + bus.len - 1, bus.y];
  }
}

function key(x, y) {
  return x + ',' + y;
}

/** Map "x,y" -> busId | '#' (wall) for everything currently in the lot. */
function buildOccupancy(level, parked) {
  const occ = new Map();
  for (const [x, y] of level.walls || []) occ.set(key(x, y), '#');
  for (const bus of level.buses) {
    if (!parked.has(bus.id)) continue;
    for (const [x, y] of busCells(bus)) occ.set(key(x, y), bus.id);
  }
  return occ;
}

/**
 * Where would the bus go?
 * Returns { canExit: true, distance } (cells to travel until fully out), or
 * { canExit: false, distance, blocker } where distance is the number of free
 * cells before the obstacle and blocker is a bus id or '#'.
 */
function tracePath(level, parked, busId, occ) {
  const bus = level.buses.find((b) => b.id === busId);
  const o = occ || buildOccupancy(level, parked);
  const { dx, dy } = DIRS[bus.dir];
  let [x, y] = busHead(bus);
  let distance = 0;
  for (;;) {
    x += dx;
    y += dy;
    if (x < 0 || y < 0 || x >= level.width || y >= level.height) {
      return { canExit: true, distance: distance + bus.len };
    }
    const hit = o.get(key(x, y));
    if (hit !== undefined && hit !== busId) {
      return { canExit: false, distance, blocker: hit };
    }
    distance++;
  }
}

function capacityOf(level) {
  return level.capacity || DEFAULT_CAPACITY;
}

/** Fresh game state for a level. */
function createState(level, opts = {}) {
  const dockSlots = (level.dockSlots || 4) + (opts.extraSlots || 0);
  const state = {
    parked: level.buses.map((b) => b.id),
    dock: new Array(dockSlots).fill(null),
    queue: level.queue.slice(),
    movesLeft: level.moves != null ? level.moves : Infinity,
    movesUsed: 0,
    departed: [],
    status: 'playing',
  };
  return state;
}

function cloneState(s) {
  return {
    parked: s.parked.slice(),
    dock: s.dock.map((d) => (d ? { ...d } : null)),
    queue: s.queue.slice(),
    movesLeft: s.movesLeft,
    movesUsed: s.movesUsed,
    departed: s.departed.slice(),
    status: s.status,
  };
}

/**
 * Let passengers board. Mutates `s`. Returns an array of boarding events
 * ({ type: 'board', color, slot } / { type: 'depart', busId, slot }).
 */
function runBoarding(level, s) {
  const cap = capacityOf(level);
  const events = [];
  while (s.queue.length > 0) {
    const color = s.queue[0];
    const slot = s.dock.findIndex((d) => d && d.color === color && d.filled < cap);
    if (slot === -1) break;
    s.queue.shift();
    s.dock[slot].filled++;
    events.push({ type: 'board', color, slot });
    if (s.dock[slot].filled >= cap) {
      events.push({ type: 'depart', busId: s.dock[slot].busId, slot });
      s.departed.push(s.dock[slot].busId);
      s.dock[slot] = null;
    }
  }
  return events;
}

function evaluateStatus(level, s) {
  if (s.parked.length === 0 && s.queue.length === 0) return 'won';
  const dockFull = s.dock.every((d) => d !== null);
  if (dockFull && s.queue.length > 0) return 'lost'; // front passenger can't board (boarding already ran)
  if (s.parked.length > 0 && s.movesLeft <= 0) return 'lost';
  if (s.parked.length === 0 && s.queue.length > 0) {
    // All buses are docked but the queue is stuck – can only happen with a broken level.
    return 'lost';
  }
  return 'playing';
}

/**
 * Tap a bus. Pure: returns { state, result } and never mutates the input.
 * result.type: 'exit' | 'blocked' | 'dockFull' | 'ignored'
 */
function tapBus(level, state, busId) {
  if (state.status !== 'playing' || !state.parked.includes(busId)) {
    return { state, result: { type: 'ignored' } };
  }
  const parkedSet = new Set(state.parked);
  const path = tracePath(level, parkedSet, busId);
  const s = cloneState(state);

  if (!path.canExit) {
    s.movesLeft--;
    s.movesUsed++;
    s.status = evaluateStatus(level, s);
    return { state: s, result: { type: 'blocked', distance: path.distance, blocker: path.blocker } };
  }

  const slot = s.dock.findIndex((d) => d === null);
  if (slot === -1) {
    return { state, result: { type: 'dockFull' } };
  }

  const bus = level.buses.find((b) => b.id === busId);
  s.parked = s.parked.filter((id) => id !== busId);
  s.dock[slot] = { busId, color: bus.color, filled: 0 };
  s.movesLeft--;
  s.movesUsed++;
  const events = runBoarding(level, s);
  s.status = evaluateStatus(level, s);
  return { state: s, result: { type: 'exit', distance: path.distance, slot, events } };
}

/** Buses that can leave the lot right now (ignoring the dock). */
function exitableBuses(level, state) {
  const parkedSet = new Set(state.parked);
  const occ = buildOccupancy(level, parkedSet);
  return state.parked.filter((id) => tracePath(level, parkedSet, id, occ).canExit);
}

/** Adds one dock slot (power-up / rewarded ad). */
function addDockSlot(level, state) {
  const s = cloneState(state);
  s.dock.push(null);
  runBoarding(level, s);
  if (s.status === 'lost') s.status = evaluateStatus(level, s);
  return s;
}

/** Adds moves (rewarded ad). Revives a game lost only because of moves. */
function addMoves(level, state, n) {
  const s = cloneState(state);
  s.movesLeft += n;
  if (s.status === 'lost') s.status = evaluateStatus(level, s);
  return s;
}

/** Basic structural validation of a level object. Returns a list of errors. */
function validateLevel(level) {
  const errors = [];
  const occ = new Map();
  const mark = (x, y, what) => {
    if (x < 0 || y < 0 || x >= level.width || y >= level.height) {
      errors.push(`${what} out of bounds at ${x},${y}`);
      return;
    }
    const k = key(x, y);
    if (occ.has(k)) errors.push(`${what} overlaps ${occ.get(k)} at ${x},${y}`);
    occ.set(k, what);
  };
  for (const [x, y] of level.walls || []) mark(x, y, 'wall');
  const ids = new Set();
  const colorCount = {};
  for (const b of level.buses) {
    if (ids.has(b.id)) errors.push(`duplicate bus id ${b.id}`);
    ids.add(b.id);
    if (!DIRS[b.dir]) errors.push(`bus ${b.id} has bad dir ${b.dir}`);
    for (const [x, y] of busCells(b)) mark(x, y, `bus ${b.id}`);
    colorCount[b.color] = (colorCount[b.color] || 0) + capacityOf(level);
  }
  const queueCount = {};
  for (const c of level.queue) queueCount[c] = (queueCount[c] || 0) + 1;
  for (const c of new Set([...Object.keys(colorCount), ...Object.keys(queueCount)])) {
    if ((colorCount[c] || 0) !== (queueCount[c] || 0)) {
      errors.push(`colour ${c}: ${colorCount[c] || 0} seats vs ${queueCount[c] || 0} passengers`);
    }
  }
  return errors;
}

module.exports = {
  DIRS,
  DEFAULT_CAPACITY,
  isVertical,
  busCells,
  busHead,
  tracePath,
  buildOccupancy,
  createState,
  cloneState,
  tapBus,
  runBoarding,
  evaluateStatus,
  exitableBuses,
  addDockSlot,
  addMoves,
  validateLevel,
  capacityOf,
};
