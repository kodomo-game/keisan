import {
  countBorrows,
  countCarries,
  digitCount,
  expectCorrectAnswer,
  onlyTopDigitsNonZero,
  sampleProblems,
} from './helpers';
import { getLevelDefinition } from '../../src/logic/problemGenerator';
import type { Operation } from '../../src/logic/types';

describe.each<Operation>(['add', 'sub'])('レベル3（%s）', (operation) => {
  const problems = sampleProblems(operation, 3);

  it('2つの数は同じ2〜5桁で、上2桁より下がすべて0', () => {
    for (const p of problems) {
      expectCorrectAnswer(p);
      const d = digitCount(p.left);
      expect(d).toBeGreaterThanOrEqual(2);
      expect(d).toBeLessThanOrEqual(5);
      expect(digitCount(p.right)).toBe(d);
      expect(onlyTopDigitsNonZero(p.left, 2)).toBe(true);
      expect(onlyTopDigitsNonZero(p.right, 2)).toBe(true);
    }
  });

  it('2〜5桁がすべて出題される', () => {
    expect(new Set(problems.map((p) => digitCount(p.left)))).toEqual(new Set([2, 3, 4, 5]));
  });

  it('繰り上がり・繰り下がりがない', () => {
    for (const p of problems) {
      const count = operation === 'add' ? countCarries(p.left, p.right) : countBorrows(p.left, p.right);
      expect(count).toBe(0);
    }
  });

  if (operation === 'sub') {
    it('ひきざんの答えは1以上', () => {
      for (const p of problems) expect(p.answer).toBeGreaterThanOrEqual(1);
    });
  }
});

describe('レベル3の定義', () => {
  it('ポイント3、例と最大桁数', () => {
    const def = getLevelDefinition(3);
    expect(def.points).toBe(3);
    expect(def.example).toEqual({ add: '13+24', sub: '650-230' });
    expect(def.maxAnswerDigits).toEqual({ add: 5, sub: 5 });
  });
});
