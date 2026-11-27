import { countBorrows, countCarries, onlyTopDigitsNonZero } from './helpers';

describe('テスト用の補助関数', () => {
  it('繰り上がりを数える', () => {
    expect(countCarries(13, 24)).toBe(0);
    expect(countCarries(58, 67)).toBe(2);
    expect(countCarries(235, 235)).toBe(1);
    expect(countCarries(300, 900)).toBe(1);
  });
  it('繰り下がりを数える', () => {
    expect(countBorrows(650, 230)).toBe(0);
    expect(countBorrows(42, 17)).toBe(1);
    expect(countBorrows(523, 248)).toBe(2);
  });
  it('上の桁だけが0以外か判定する', () => {
    expect(onlyTopDigitsNonZero(300, 1)).toBe(true);
    expect(onlyTopDigitsNonZero(310, 1)).toBe(false);
    expect(onlyTopDigitsNonZero(420, 2)).toBe(true);
    expect(onlyTopDigitsNonZero(13, 2)).toBe(true);
    expect(onlyTopDigitsNonZero(421, 2)).toBe(false);
  });
});
