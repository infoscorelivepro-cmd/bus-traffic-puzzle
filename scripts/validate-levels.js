#!/usr/bin/env node
/** Checks every level in levels/levels.json: valid structure + solvable. */
const { levels } = require('../levels/levels.json');
const { createState, validateLevel } = require('../src/game/engine');
const { solve } = require('../src/game/solver');

let bad = 0;
for (const level of levels) {
  const errors = validateLevel(level);
  const sol = solve(level, createState(level));
  if (errors.length || !sol.solvable) {
    bad++;
    console.log(`level ${level.id}: ${errors.join('; ') || 'NOT SOLVABLE'}`);
  }
}
console.log(bad ? `${bad} broken level(s)` : `all ${levels.length} levels valid and solvable`);
process.exit(bad ? 1 : 0);
