import { randomInt } from './rng';
import type { Level, LevelDefinition, Operation, Problem, Rng } from './types';

function makeProblem(operation: Operation, level: Level, left: number, right: number): Problem {
  const answer = operation === 'add' ? left + right : left - right;
  return { operation, level, left, right, answer };
}

const level1: LevelDefinition = {
  level: 1,
  example: { add: '3+5', sub: '9-4' },
  points: 1,
  maxAnswerDigits: { add: 2, sub: 1 },
  generate(operation: Operation, rng: Rng): Problem {
    if (operation === 'add') {
      return makeProblem(operation, 1, randomInt(rng, 1, 9), randomInt(rng, 1, 9));
    }
    const left = randomInt(rng, 1, 9);
    return makeProblem(operation, 1, left, randomInt(rng, 1, left));
  },
};

export const LEVELS: readonly LevelDefinition[] = [level1];
