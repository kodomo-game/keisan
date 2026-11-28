import {
  FISH_CATCH_RANGE,
  FISH_COUNT,
  FISH_SPEED_RANGE,
  FISH_SYMBOLS,
  FISHING_DURATION_MS,
  FISHING_LINE_X,
  FISHING_MISS_COOLDOWN_MS,
} from './constants';
import { randomInt } from './rng';
import type { Fish, FishingState, Rng } from './types';

/** 魚が池の外に出たとみなす、端からの距離 */
const EDGE = 0.1;
/** 小数の計算の誤差で、ちょうどの距離が判定から外れないようにする */
const EPSILON = 1e-9;

/** 新しい魚を作る。x を省くと、向きに合わせて池の端（外側）から入ってくる */
function createFish(id: number, lane: number, rng: Rng, x?: number): Fish {
  const direction = rng() < 0.5 ? 1 : -1;
  const [min, max] = FISH_SPEED_RANGE;
  return {
    id,
    lane,
    direction,
    speed: min + rng() * (max - min),
    symbol: FISH_SYMBOLS[randomInt(rng, 0, FISH_SYMBOLS.length - 1)],
    x: x ?? (direction === 1 ? -EDGE : 1 + EDGE),
  };
}

export function createFishingGame(rng: Rng): FishingState {
  const fish = Array.from({ length: FISH_COUNT }, (_, lane) => createFish(lane + 1, lane, rng, rng()));
  return {
    phase: 'ready',
    fish,
    caught: 0,
    remainingMs: FISHING_DURATION_MS,
    cooldownMs: 0,
    lastResult: null,
    nextId: FISH_COUNT + 1,
  };
}

export function startFishing(state: FishingState): FishingState {
  return state.phase === 'ready' ? { ...state, phase: 'playing' } : state;
}

/** 経過時間だけ魚とタイマーを進める */
export function tickFishing(state: FishingState, dtMs: number, rng: Rng): FishingState {
  if (state.phase !== 'playing') return state;
  const dt = Math.max(0, dtMs);
  let nextId = state.nextId;
  const fish = state.fish.map((f) => {
    const x = f.x + f.direction * f.speed * (dt / 1000);
    if (x < -EDGE || x > 1 + EDGE) return createFish(nextId++, f.lane, rng);
    return { ...f, x };
  });
  const remainingMs = Math.max(0, state.remainingMs - dt);
  return {
    ...state,
    fish,
    nextId,
    remainingMs,
    cooldownMs: Math.max(0, state.cooldownMs - dt),
    phase: remainingMs === 0 ? 'finished' : 'playing',
  };
}

/** 池をタップする。糸に重なった魚がいれば、いちばん近い魚が釣れる */
export function tapFishing(state: FishingState, rng: Rng): FishingState {
  if (state.phase !== 'playing' || state.cooldownMs > 0) return state;
  const distance = (f: Fish) => Math.abs(f.x - FISHING_LINE_X);
  const target = state.fish
    .filter((f) => distance(f) <= FISH_CATCH_RANGE + EPSILON)
    .sort((a, b) => distance(a) - distance(b))[0];

  if (!target) {
    return { ...state, lastResult: 'missed', cooldownMs: FISHING_MISS_COOLDOWN_MS };
  }
  return {
    ...state,
    fish: state.fish.map((f) => (f.id === target.id ? createFish(state.nextId, f.lane, rng) : f)),
    nextId: state.nextId + 1,
    caught: state.caught + 1,
    lastResult: 'caught',
  };
}
