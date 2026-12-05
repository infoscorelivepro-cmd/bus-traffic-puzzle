/**
 * Depth-first solver with memoisation (a JS port/replacement of the Python A*
 * prototype). Since every bus must leave exactly once, all solutions have the
 * same length (= number of buses), so we only need *a* winning order: DFS with a
 * visited set over canonical states is enough and is much faster than A*.
 *
 * Used by: the level generator (to guarantee solvability), the tests, and the
 * in-game HINT power-up.
 */
const { tapBus, exitableBuses } = require('./engine');

function stateKey(state) {
  const parked = state.parked.slice().sort((a, b) => a - b).join('.');
  const dock = state.dock
    .filter(Boolean)
    .map((d) => d.color + d.filled)
    .sort()
    .join('.');
  return parked + '|' + dock + '|' + state.queue.length + '|' + state.dock.length;
}

/**
 * Find a winning sequence of bus ids from `state`.
 * Returns { solvable, path, nodes, aborted }.
 * Blocked taps are never useful, so the move limit is checked only against the
 * number of buses left.
 */
function solve(level, state, opts = {}) {
  const maxNodes = opts.maxNodes || 200000;
  const visited = new Set();
  let nodes = 0;
  let aborted = false;

  if (state.status === 'won') return { solvable: true, path: [], nodes, aborted };
  if (state.status !== 'playing') return { solvable: false, path: null, nodes, aborted };
  if (state.movesLeft < state.parked.length) return { solvable: false, path: null, nodes, aborted };

  // Normalise: the solver doesn't care about the move counter.
  const start = { ...state, movesLeft: Infinity };

  function dfs(s) {
    if (s.status === 'won') return [];
    if (s.status !== 'playing') return null;
    if (++nodes > maxNodes) {
      aborted = true;
      return null;
    }
    const k = stateKey(s);
    if (visited.has(k)) return null;
    visited.add(k);

    const candidates = exitableBuses(level, s);
    // Heuristic ordering: try buses whose colour the front passengers want first.
    const want = s.queue.slice(0, 6);
    const colorOf = (id) => level.buses.find((b) => b.id === id).color;
    candidates.sort((a, b) => {
      const ia = want.indexOf(colorOf(a));
      const ib = want.indexOf(colorOf(b));
      return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
    });

    for (const id of candidates) {
      const { state: next, result } = tapBus(level, s, id);
      if (result.type !== 'exit') continue;
      const rest = dfs(next);
      if (rest) return [id, ...rest];
      if (aborted) return null;
    }
    return null;
  }

  const path = dfs(start);
  return { solvable: !!path, path, nodes, aborted };
}

/** Next bus to tap from the current state, or null if the position is lost. */
function hint(level, state) {
  const r = solve(level, state, { maxNodes: 50000 });
  return r.solvable && r.path.length > 0 ? r.path[0] : null;
}

/**
 * Estimate difficulty: share of random (but legal: only exiting taps) playouts
 * that lose. 0 = trivial, 1 = almost every random play loses.
 */
function randomLossRate(level, state, runs = 200, rng = Math.random) {
  let losses = 0;
  for (let r = 0; r < runs; r++) {
    let s = { ...state, movesLeft: Infinity };
    while (s.status === 'playing') {
      const c = exitableBuses(level, s);
      if (c.length === 0) break;
      const id = c[Math.floor(rng() * c.length)];
      s = tapBus(level, s, id).state;
    }
    if (s.status !== 'won') losses++;
  }
  return losses / runs;
}

module.exports = { solve, hint, randomLossRate, stateKey };
