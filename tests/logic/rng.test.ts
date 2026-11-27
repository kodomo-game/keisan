import { createSeededRng, defaultRng, randomInt } from '../../src/logic/rng';

describe('createSeededRng', () => {
  it('同じシードなら同じ並びになる', () => {
    const a = createSeededRng(42);
    const b = createSeededRng(42);
    const seqA = Array.from({ length: 20 }, () => a());
    const seqB = Array.from({ length: 20 }, () => b());
    expect(seqA).toEqual(seqB);
  });

  it('違うシードなら違う並びになる', () => {
    const a = createSeededRng(1);
    const b = createSeededRng(2);
    expect(a()).not.toBe(b());
  });

  it('値は0以上1未満', () => {
    const rng = createSeededRng(7);
    for (let i = 0; i < 10000; i++) {
      const v = rng();
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(1);
    }
  });
});

describe('defaultRng', () => {
  it('0以上1未満の値を返す', () => {
    const v = defaultRng();
    expect(v).toBeGreaterThanOrEqual(0);
    expect(v).toBeLessThan(1);
  });
});

describe('randomInt', () => {
  it('min以上max以下の整数を返し、両端も出る', () => {
    const rng = createSeededRng(123);
    const seen = new Set<number>();
    for (let i = 0; i < 2000; i++) {
      const v = randomInt(rng, 3, 7);
      expect(Number.isInteger(v)).toBe(true);
      expect(v).toBeGreaterThanOrEqual(3);
      expect(v).toBeLessThanOrEqual(7);
      seen.add(v);
    }
    expect([...seen].sort()).toEqual([3, 4, 5, 6, 7]);
  });

  it('min と max が同じならその値を返す', () => {
    expect(randomInt(createSeededRng(1), 5, 5)).toBe(5);
  });

  it('min > max ならエラー', () => {
    expect(() => randomInt(createSeededRng(1), 5, 4)).toThrow();
  });
});
