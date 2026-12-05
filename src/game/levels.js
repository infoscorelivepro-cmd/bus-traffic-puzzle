import pack from '../../levels/levels.json';

/** All bundled levels, loaded from levels/levels.json (regenerate with `npm run levels`). */
export const LEVELS = pack.levels;

export function getLevel(id) {
  return LEVELS.find((l) => l.id === id) || null;
}
