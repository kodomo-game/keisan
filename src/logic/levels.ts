import { generateWithRetry } from './retry';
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

/** 上2桁の数字 [一番上の桁, 2番目の桁] */
type TopDigits = [number, number];

/** 上2桁の数字と一番上の位から数を作る（例：[4, 2] と 100 → 420） */
function fromTopDigits([first, second]: TopDigits, place: number): number {
  return ((first * 10 + second) * place) / 10;
}

function topDigitsProblem(
  operation: Operation,
  level: Level,
  place: number,
  left: TopDigits,
  right: TopDigits,
): Problem {
  return makeProblem(operation, level, fromTopDigits(left, place), fromTopDigits(right, place));
}

const level3: LevelDefinition = {
  level: 3,
  example: { add: '13+24', sub: '650-230' },
  points: 3,
  maxAnswerDigits: { add: 5, sub: 5 },
  generate(operation: Operation, rng: Rng): Problem {
    const place = randomPlace(rng);
    if (operation === 'add') {
      // どの桁も和が9以下になるように選ぶ（繰り上がりなし）
      const a1 = randomInt(rng, 1, 8);
      const b1 = randomInt(rng, 1, 9 - a1);
      const a2 = randomInt(rng, 0, 9);
      const b2 = randomInt(rng, 0, 9 - a2);
      return topDigitsProblem(operation, 3, place, [a1, a2], [b1, b2]);
    }
    // どの桁も引かれる数の数字 ≧ 引く数の数字（繰り下がりなし）。答え0は選び直す
    return generateWithRetry(
      () => {
        const a1 = randomInt(rng, 1, 9);
        const b1 = randomInt(rng, 1, a1);
        const a2 = randomInt(rng, 0, 9);
        const b2 = randomInt(rng, 0, a2);
        return topDigitsProblem(operation, 3, place, [a1, a2], [b1, b2]);
      },
      (p) => p.answer > 0,
    );
  },
};

const level4: LevelDefinition = {
  level: 4,
  example: { add: '58+67', sub: '420-170' },
  points: 4,
  maxAnswerDigits: { add: 6, sub: 5 },
  generate(operation: Operation, rng: Rng): Problem {
    const place = randomPlace(rng);
    if (operation === 'add') {
      // どちらかの桁で和が10以上になるもの（繰り上がりあり）だけを採用する
      const { left, right } = generateWithRetry(
        () => ({
          left: [randomInt(rng, 1, 9), randomInt(rng, 0, 9)] as TopDigits,
          right: [randomInt(rng, 1, 9), randomInt(rng, 0, 9)] as TopDigits,
        }),
        ({ left, right }) => left[0] + right[0] >= 10 || left[1] + right[1] >= 10,
      );
      return topDigitsProblem(operation, 4, place, left, right);
    }
    // 一番上の桁で繰り下がると答えが負になるので、2番目の桁で必ず繰り下がるように選ぶ
    const a1 = randomInt(rng, 2, 9);
    const b1 = randomInt(rng, 1, a1 - 1);
    const a2 = randomInt(rng, 0, 8);
    const b2 = randomInt(rng, a2 + 1, 9);
    return topDigitsProblem(operation, 4, place, [a1, a2], [b1, b2]);
  },
};

/** すべての桁を計算するレベル（5〜7）を作る */
function allDigitsLevel(
  level: Level,
  digits: number,
  example: Record<Operation, string>,
): LevelDefinition {
  const min = 10 ** (digits - 1);
  const max = 10 ** digits - 1;
  return {
    level,
    example,
    points: level,
    maxAnswerDigits: { add: digits + 1, sub: digits },
    generate(operation: Operation, rng: Rng): Problem {
      if (operation === 'add') {
        return makeProblem(operation, level, randomInt(rng, min, max), randomInt(rng, min, max));
      }
      const [a, b] = generateWithRetry(
        () => [randomInt(rng, min, max), randomInt(rng, min, max)],
        ([x, y]) => x !== y,
      );
      return makeProblem(operation, level, Math.max(a, b), Math.min(a, b));
    },
  };
}

const level5 = allDigitsLevel(5, 3, { add: '235+235', sub: '523-248' });
const level6 = allDigitsLevel(6, 4, { add: '2345+2345', sub: '5234-2487' });
const level7 = allDigitsLevel(7, 5, { add: '23456+23456', sub: '52345-24876' });

export const LEVELS: readonly LevelDefinition[] = [level1, level2, level3, level4, level5, level6, level7];
