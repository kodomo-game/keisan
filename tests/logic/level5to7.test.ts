import { digitCount, expectCorrectAnswer, sampleProblems } from './helpers';
import { getLevelDefinition } from '../../src/logic/problemGenerator';
import { LEVELS } from '../../src/logic/levels';
import type { Level, Operation } from '../../src/logic/types';

const cases: [Level, number][] = [
  [5, 3],
  [6, 4],
  [7, 5],
];

describe.each(cases)('レベル%i（%i桁）', (level, digits) => {
  describe.each<Operation>(['add', 'sub'])('%s', (operation) => {
    const problems = sampleProblems(operation, level);

    it(`2つの数はどちらも${digits}桁`, () => {
      for (const p of problems) {
        expectCorrectAnswer(p);
        expect(digitCount(p.left)).toBe(digits);
        expect(digitCount(p.right)).toBe(digits);
      }
    });

    if (operation === 'sub') {
      it('ひきざんは left > right で答えが1以上', () => {
        for (const p of problems) {
          expect(p.left).toBeGreaterThan(p.right);
          expect(p.answer).toBeGreaterThanOrEqual(1);
        }
      });
    }
  });
});

describe('レベル5〜7の定義', () => {
  it('ポイントと最大桁数', () => {
    expect(getLevelDefinition(5).maxAnswerDigits).toEqual({ add: 4, sub: 3 });
    expect(getLevelDefinition(6).maxAnswerDigits).toEqual({ add: 5, sub: 4 });
    expect(getLevelDefinition(7).maxAnswerDigits).toEqual({ add: 6, sub: 5 });
    expect([5, 6, 7].map((l) => getLevelDefinition(l as Level).points)).toEqual([5, 6, 7]);
  });

  it('例', () => {
    expect(getLevelDefinition(5).example).toEqual({ add: '235+235', sub: '523-248' });
    expect(getLevelDefinition(6).example).toEqual({ add: '2345+2345', sub: '5234-2487' });
    expect(getLevelDefinition(7).example).toEqual({ add: '23456+23456', sub: '52345-24876' });
  });
});

describe('全レベル共通', () => {
  it('レベル1〜7がそろっていて、ポイントはレベルと同じ数', () => {
    expect(LEVELS.map((d) => d.level)).toEqual([1, 2, 3, 4, 5, 6, 7]);
    for (const d of LEVELS) expect(d.points).toBe(d.level);
  });

  it.each(LEVELS.flatMap((d) => (['add', 'sub'] as Operation[]).map((op) => [d.level, op] as const)))(
    'レベル%i %s：答えの桁数は最大桁数以下で、0以上',
    (level, operation) => {
      const max = getLevelDefinition(level).maxAnswerDigits[operation];
      for (const p of sampleProblems(operation, level)) {
        expect(p.answer).toBeGreaterThanOrEqual(0);
        expect(digitCount(p.answer)).toBeLessThanOrEqual(max);
      }
    },
  );

  it('最大桁数ぴったりの答えも出る（入力制限がきつすぎないこと）', () => {
    for (const d of LEVELS) {
      for (const op of ['add', 'sub'] as Operation[]) {
        const problems = sampleProblems(op, d.level, 5000);
        const longest = Math.max(...problems.map((p) => digitCount(p.answer)));
        expect({ level: d.level, op, longest }).toEqual({ level: d.level, op, longest: d.maxAnswerDigits[op] });
      }
    }
  });
});
