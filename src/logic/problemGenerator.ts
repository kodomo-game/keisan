import { LEVELS } from './levels';
import { defaultRng } from './rng';
import type { Level, LevelDefinition, Operation, Problem, Rng } from './types';

export { generateWithRetry } from './retry';

export function getLevelDefinition(level: Level): LevelDefinition {
  const def = LEVELS.find((d) => d.level === level);
  if (!def) {
    throw new Error(`レベル${level}は定義されていません`);
  }
  return def;
}

export function generateProblem(operation: Operation, level: Level, rng: Rng = defaultRng): Problem {
  return getLevelDefinition(level).generate(operation, rng);
}
