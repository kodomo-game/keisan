import {
  SOCCER_COLUMN_X,
  SOCCER_KEEPER_HALF_WIDTH,
  SOCCER_KEEPER_SPEEDS,
  SOCCER_KICKS,
  SOCCER_RESULT_MS,
  SOCCER_SAVE_DISTANCE,
} from './constants';
import type { GoalColumn, GoalRow, Rng, SoccerState } from './types';

/** キーパーの中心が動ける範囲（ゴールからはみ出さない） */
const MIN_X = SOCCER_KEEPER_HALF_WIDTH;
const MAX_X = 1 - SOCCER_KEEPER_HALF_WIDTH;

export function createSoccerGame(rng: Rng): SoccerState {
  return {
    phase: 'aiming',
    kickIndex: 0,
    keeperX: MIN_X + rng() * (MAX_X - MIN_X),
    keeperDirection: rng() < 0.5 ? 1 : -1,
    results: [],
    lastShot: null,
    resultMs: 0,
  };
}

/** キーパーを動かす。端に着いたら跳ね返る */
function moveKeeper(state: SoccerState, dtMs: number): SoccerState {
  let x = state.keeperX + state.keeperDirection * SOCCER_KEEPER_SPEEDS[state.kickIndex] * (dtMs / 1000);
  let direction = state.keeperDirection;
  while (x < MIN_X || x > MAX_X) {
    if (x > MAX_X) {
      x = 2 * MAX_X - x;
      direction = -1;
    } else {
      x = 2 * MIN_X - x;
      direction = 1;
    }
  }
  return { ...state, keeperX: x, keeperDirection: direction };
}

/** 経過時間だけ進める。ねらっている間はキーパーが動き、結果の表示中は次のキックまでの時間を数える */
export function tickSoccer(state: SoccerState, dtMs: number): SoccerState {
  const dt = Math.max(0, dtMs);
  if (state.phase === 'aiming') return moveKeeper(state, dt);
  if (state.phase !== 'result') return state;

  const resultMs = Math.max(0, state.resultMs - dt);
  if (resultMs > 0) return { ...state, resultMs };
  if (state.results.length >= SOCCER_KICKS) return { ...state, resultMs, phase: 'finished' };
  return { ...state, resultMs, phase: 'aiming', kickIndex: state.kickIndex + 1, lastShot: null };
}

/** ねらった場所に蹴る。キーパーの中心との横の距離で、とめられたかどうかを決める */
export function shoot(state: SoccerState, column: GoalColumn, row: GoalRow): SoccerState {
  if (state.phase !== 'aiming') return state;
  const scored = Math.abs(SOCCER_COLUMN_X[column] - state.keeperX) >= SOCCER_SAVE_DISTANCE;
  return {
    ...state,
    phase: 'result',
    results: [...state.results, scored],
    lastShot: { column, row, scored },
    resultMs: SOCCER_RESULT_MS,
  };
}

export function goalCount(state: SoccerState): number {
  return state.results.filter(Boolean).length;
}
