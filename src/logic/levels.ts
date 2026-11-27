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

/** 2〜5桁からランダムに選んだ桁数の、一番上の位の大きさ（10, 100, 1000, 10000） */
function randomPlace(rng: Rng): number {
  return 10 ** (randomInt(rng, 2, 5) - 1);
}

const level2: LevelDefinition = {
  level: 2,
  example: { add: '20+30', sub: '900-300' },
  points: 2,
  maxAnswerDigits: { add: 6, sub: 5 },
  generate(operation: Operation, rng: Rng): Problem {
    const place = randomPlace(rng);
    if (operation === 'add') {
      return makeProblem(operation, 2, randomInt(rng, 1, 9) * place, randomInt(rng, 1, 9) * place);
    }
    const x = randomInt(rng, 2, 9);
    return makeProblem(operation, 2, x * place, randomInt(rng, 1, x - 1) * place);
  },
};

export const LEVELS: readonly LevelDefinition[] = [level1, level2];
