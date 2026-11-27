import { expectCorrectAnswer, sampleProblems } from './helpers';
import { generateProblem, getLevelDefinition, generateWithRetry } from '../../src/logic/problemGenerator';

describe('レベル1', () => {
  it('たしざん：2つの数が1〜9で答えが2〜18', () => {
    for (const p of sampleProblems('add', 1)) {
      expectCorrectAnswer(p);
      expect(p.operation).toBe('add');
      expect(p.level).toBe(1);
      expect(p.left).toBeGreaterThanOrEqual(1);
      expect(p.left).toBeLessThanOrEqual(9);
      expect(p.right).toBeGreaterThanOrEqual(1);
      expect(p.right).toBeLessThanOrEqual(9);
    }
  });

  it('ひきざん：2つの数が1〜9で答えが0〜8', () => {
    for (const p of sampleProblems('sub', 1)) {
      expectCorrectAnswer(p);
      expect(p.operation).toBe('sub');
      expect(p.left).toBeGreaterThanOrEqual(1);
      expect(p.left).toBeLessThanOrEqual(9);
      expect(p.right).toBeGreaterThanOrEqual(1);
      expect(p.right).toBeLessThanOrEqual(p.left);
      expect(p.answer).toBeGreaterThanOrEqual(0);
      expect(p.answer).toBeLessThanOrEqual(8);
    }
  });

  it('レベル定義：ポイント1、例と最大桁数', () => {
    const def = getLevelDefinition(1);
    expect(def.points).toBe(1);
    expect(def.example).toEqual({ add: '3+5', sub: '9-4' });
    expect(def.maxAnswerDigits).toEqual({ add: 2, sub: 1 });
  });

  it('乱数を省略しても問題を作れる', () => {
    expectCorrectAnswer(generateProblem('add', 1));
  });
});

describe('generateWithRetry', () => {
  it('条件を満たすまで作り直す', () => {
    let n = 0;
    expect(generateWithRetry(() => ++n, (v) => v === 5)).toBe(5);
  });
  it('1000回を超えたら例外を投げる', () => {
    expect(() => generateWithRetry(() => 0, () => false)).toThrow();
  });
});
