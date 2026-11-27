import { REWARD_COST } from './constants';

export function addPoints(current: number, earned: number): number {
  return current + earned;
}

export function canPlayReward(points: number): boolean {
  return points >= REWARD_COST;
}

export function consumeRewardCost(points: number): number {
  if (!canPlayReward(points)) {
    throw new Error(`ポイントが足りません（${points} / ${REWARD_COST}）`);
  }
  return points - REWARD_COST;
}

export function pointsUntilReward(points: number): number {
  return Math.max(0, REWARD_COST - points);
}

export function resetPoints(): number {
  return 0;
}
