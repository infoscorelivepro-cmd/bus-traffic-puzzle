#!/usr/bin/env node
/**
 * Generates the bundled level pack: levels/levels.json
 *   npm run levels            -> 40 levels
 *   node scripts/generate-levels.js 60 1234   -> 60 levels, base seed 1234
 */
const fs = require('fs');
const path = require('path');
const { generateLevel, paramsForLevel } = require('../src/game/generator');

const count = parseInt(process.argv[2] || '40', 10);
const baseSeed = parseInt(process.argv[3] || '20261205', 10);

const levels = [];
for (let n = 1; n <= count; n++) {
  const lvl = generateLevel(baseSeed + n * 7919, paramsForLevel(n));
  const { solution, ...rest } = lvl;
  levels.push({ id: n, ...rest });
  console.log(
    `level ${String(n).padStart(2)}  ${lvl.width}x${lvl.height}  buses ${String(lvl.buses.length).padStart(2)}  ` +
      `colours ${new Set(lvl.buses.map((b) => b.color)).size}  walls ${lvl.walls.length}  ` +
      `dock ${lvl.dockSlots}  moves ${lvl.moves}  difficulty ${lvl.difficulty}`
  );
}

const out = path.join(__dirname, '..', 'levels', 'levels.json');
fs.writeFileSync(out, JSON.stringify({ version: 1, levels }, null, 1) + '\n');
console.log(`\nwrote ${levels.length} levels to ${path.relative(process.cwd(), out)}`);
