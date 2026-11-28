import { formatFishCount } from '../../src/logic/format';

describe('formatFishCount（魚の数え方）', () => {
  it.each([
    [0, '0ひき'],
    [1, '1ぴき'],
    [2, '2ひき'],
    [3, '3びき'],
    [4, '4ひき'],
    [5, '5ひき'],
    [6, '6ぴき'],
    [7, '7ひき'],
    [8, '8ぴき'],
    [9, '9ひき'],
    [10, '10ぴき'],
    [11, '11ぴき'],
    [13, '13びき'],
    [20, '20ぴき'],
    [24, '24ひき'],
  ])('%i → %s', (n, expected) => {
    expect(formatFishCount(n)).toBe(expected);
  });
});
