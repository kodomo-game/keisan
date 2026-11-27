import {
  addPoints,
  canPlayReward,
  consumeRewardCost,
  pointsUntilReward,
  resetPoints,
} from '../../src/logic/pointService';

describe('pointService', () => {
  it('ポイントを加算する', () => {
    expect(addPoints(5, 3)).toBe(8);
  });

  it('20以上で遊べ、20未満では遊べない', () => {
    expect(canPlayReward(19)).toBe(false);
    expect(canPlayReward(20)).toBe(true);
    expect(canPlayReward(35)).toBe(true);
  });

  it('20消費して余りを繰り越す', () => {
    expect(consumeRewardCost(20)).toBe(0);
    expect(consumeRewardCost(27)).toBe(7);
  });

  it('20未満で消費しようとするとエラー', () => {
    expect(() => consumeRewardCost(19)).toThrow();
  });

  it('あと何ポイントか（20以上なら0）', () => {
    expect(pointsUntilReward(0)).toBe(20);
    expect(pointsUntilReward(13)).toBe(7);
    expect(pointsUntilReward(25)).toBe(0);
  });

  it('リセットで0', () => {
    expect(resetPoints()).toBe(0);
  });
});
