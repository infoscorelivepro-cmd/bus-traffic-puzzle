const test = require('node:test');
const assert = require('node:assert');
const E = require('../src/game/engine');
const { solve, hint } = require('../src/game/solver');
const { generateLevel, paramsForLevel } = require('../src/game/generator');
const { levels } = require('../levels/levels.json');

// 4x3 lot:  bus 1 (red, →) at row 0 is blocked by bus 2 (blue, ↓) at x=3.
const tiny = {
  width: 4, height: 3, capacity: 3, dockSlots: 2, moves: 5, walls: [],
  buses: [
    { id: 1, color: 'red', x: 0, y: 0, dir: 'right', len: 2 },
    { id: 2, color: 'blue', x: 3, y: 0, dir: 'down', len: 2 },
  ],
  queue: ['blue', 'blue', 'blue', 'red', 'red', 'red'],
};

test('a bus blocked by another bus cannot leave and costs a move', () => {
  const s0 = E.createState(tiny);
  const { state, result } = E.tapBus(tiny, s0, 1);
  assert.equal(result.type, 'blocked');
  assert.equal(result.blocker, 2);
  assert.equal(result.distance, 1); // one free cell (x=2) before bus 2
  assert.deepEqual(state.parked, [1, 2]);
  assert.equal(state.movesLeft, 4);
});

test('a bus with a free path exits in its arrow direction and passengers of the same colour board', () => {
  const s0 = E.createState(tiny);
  const a = E.tapBus(tiny, s0, 2);
  assert.equal(a.result.type, 'exit');
  // all three blue passengers boarded, bus full -> departed, slot free again
  assert.deepEqual(a.state.queue, ['red', 'red', 'red']);
  assert.deepEqual(a.state.dock, [null, null]);
  assert.deepEqual(a.state.departed, [2]);
  const b = E.tapBus(tiny, a.state, 1);
  assert.equal(b.result.type, 'exit');
  assert.equal(b.state.status, 'won');
});

test('passengers never board a bus of another colour', () => {
  const lvl = { ...tiny, queue: ['red', 'red', 'red', 'blue', 'blue', 'blue'] };
  const { state } = E.tapBus(lvl, E.createState(lvl), 2); // blue bus leaves first
  assert.equal(state.queue.length, 6);
  assert.deepEqual(state.dock[0], { busId: 2, color: 'blue', filled: 0 });
});

test('walls block buses', () => {
  const lvl = { ...tiny, walls: [[2, 0]], buses: [tiny.buses[0]], queue: ['red', 'red', 'red'] };
  const r = E.tapBus(lvl, E.createState(lvl), 1);
  assert.equal(r.result.type, 'blocked');
  assert.equal(r.result.blocker, '#');
});

test('full dock with a waiting passenger loses; extra slot revives', () => {
  const lvl = {
    width: 3, height: 1, capacity: 1, dockSlots: 1, moves: 9, walls: [],
    buses: [
      { id: 1, color: 'red', x: 0, y: 0, dir: 'up', len: 1 },
      { id: 2, color: 'blue', x: 1, y: 0, dir: 'up', len: 1 },
    ],
    queue: ['blue', 'red'],
  };
  const r = E.tapBus(lvl, E.createState(lvl), 1);
  assert.equal(r.state.status, 'lost');
  const revived = E.addDockSlot(lvl, r.state);
  assert.equal(revived.status, 'playing');
  const w = E.tapBus(lvl, revived, 2);
  assert.equal(w.state.status, 'won');
});

test('running out of moves loses; rewarded moves revive', () => {
  const lvl = { ...tiny, moves: 1 };
  const r = E.tapBus(lvl, E.createState(lvl), 1); // blocked tap wastes the only move
  assert.equal(r.state.status, 'lost');
  assert.equal(E.addMoves(lvl, r.state, 3).status, 'playing');
});

test('solver finds the order and hint suggests the right bus', () => {
  const s = E.createState(tiny);
  assert.deepEqual(solve(tiny, s).path, [2, 1]);
  assert.equal(hint(tiny, s), 2);
});

test('generator output is valid and solvable', () => {
  for (const n of [1, 10, 25, 40]) {
    const lvl = generateLevel(1000 + n, paramsForLevel(n));
    assert.deepEqual(E.validateLevel(lvl), []);
    assert.ok(solve(lvl, E.createState(lvl)).solvable);
  }
});

test('every bundled level is valid and solvable within its move limit', () => {
  assert.ok(levels.length >= 30);
  for (const lvl of levels) {
    assert.deepEqual(E.validateLevel(lvl), [], `level ${lvl.id}`);
    const sol = solve(lvl, E.createState(lvl));
    assert.ok(sol.solvable, `level ${lvl.id} solvable`);
    // replay the solution through the real engine
    let s = E.createState(lvl);
    for (const id of sol.path) s = E.tapBus(lvl, s, id).state;
    assert.equal(s.status, 'won', `level ${lvl.id} replay`);
  }
});
