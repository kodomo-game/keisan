import type { Rng } from './types';

/** 本番用：Math.random をそのまま使う */
export const defaultRng: Rng = () => Math.random();

/** 種から同じ並びの乱数を作る（mulberry32方式）。テスト用 */
export function createSeededRng(seed: number): Rng {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** min以上max以下の整数を返す */
export function randomInt(rng: Rng, min: number, max: number): number {
  if (min > max) {
    throw new Error(`randomInt: min (${min}) が max (${max}) より大きい`);
  }
  return min + Math.floor(rng() * (max - min + 1));
}
