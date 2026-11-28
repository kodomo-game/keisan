import {
  FISH_COUNT,
  FISH_SPEED_RANGE,
  FISH_SYMBOLS,
  FISHING_DURATION_MS,
  FISHING_MISS_COOLDOWN_MS,
} from '../../src/logic/constants';
import { createFishingGame, startFishing, tapFishing, tickFishing } from '../../src/logic/fishingGame';
import { createSeededRng } from '../../src/logic/rng';
import type { Fish, FishingState } from '../../src/logic/types';

const rng = createSeededRng(1);

/** 魚の位置を決めた、あそんでいる途中の状態 */
function playingWith(fish: Partial<Fish>[], overrides: Partial<FishingState> = {}): FishingState {
  return {
    ...startFishing(createFishingGame(rng)),
    fish: fish.map((f, i) => ({ id: i + 1, symbol: '🐟', lane: i, x: 0.2, direction: 1, speed: 0.2, ...f })),
    nextId: fish.length + 1,
    ...overrides,
  };
}

describe('createFishingGame', () => {
  it('スタート前で、段ごとに1匹ずつ魚がいる', () => {
    for (let seed = 0; seed < 50; seed++) {
      const game = createFishingGame(createSeededRng(seed));
      expect(game).toMatchObject({ phase: 'ready', caught: 0, remainingMs: FISHING_DURATION_MS, lastResult: null });
      expect(game.fish).toHaveLength(FISH_COUNT);
      expect(game.fish.map((f) => f.lane)).toEqual([0, 1, 2]);
      for (const f of game.fish) {
        expect(f.x).toBeGreaterThanOrEqual(0);
        expect(f.x).toBeLessThanOrEqual(1);
        expect(f.speed).toBeGreaterThanOrEqual(FISH_SPEED_RANGE[0]);
        expect(f.speed).toBeLessThanOrEqual(FISH_SPEED_RANGE[1]);
        expect(FISH_SYMBOLS).toContain(f.symbol);
      }
      expect(new Set(game.fish.map((f) => f.id)).size).toBe(FISH_COUNT);
    }
  });
});

describe('tickFishing', () => {
  it('スタート前は時間を進めても動かない', () => {
    const game = createFishingGame(rng);
    expect(tickFishing(game, 1000, rng)).toBe(game);
  });

  it('魚が向きと速さどおりに動き、のこり時間が減る', () => {
    const game = playingWith([
      { x: 0.2, direction: 1, speed: 0.2 },
      { x: 0.8, direction: -1, speed: 0.3 },
    ]);
    const next = tickFishing(game, 500, rng);
    expect(next.fish[0].x).toBeCloseTo(0.3);
    expect(next.fish[1].x).toBeCloseTo(0.65);
    expect(next.remainingMs).toBe(FISHING_DURATION_MS - 500);
  });

  it('池の外に出た魚は、同じ段の端から新しい魚として入り直す', () => {
    const game = playingWith([{ x: 1.09, direction: 1, speed: 0.2, lane: 2 }]);
    const next = tickFishing(game, 100, rng);
    const fish = next.fish[0];
    expect(fish.id).toBe(game.nextId);
    expect(next.nextId).toBe(game.nextId + 1);
    expect(fish.lane).toBe(2);
    expect(fish.x).toBe(fish.direction === 1 ? -0.1 : 1.1);
  });

  it('60秒たつと終わり、終わったあとは動かない', () => {
    let game = playingWith([{}]);
    game = tickFishing(game, FISHING_DURATION_MS - 1, rng);
    expect(game.phase).toBe('playing');
    game = tickFishing(game, 1, rng);
    expect(game).toMatchObject({ phase: 'finished', remainingMs: 0 });
    expect(tickFishing(game, 1000, rng)).toBe(game);
  });
});

describe('tapFishing', () => {
  it('糸に重なった魚がいれば釣れて、数が増え、その魚は入れ替わる', () => {
    const game = playingWith([{ x: 0.2 }, { x: 0.55 }, { x: 0.9 }]);
    const next = tapFishing(game, rng);
    expect(next).toMatchObject({ caught: 1, lastResult: 'caught', cooldownMs: 0 });
    expect(next.fish.map((f) => f.id)).toEqual([1, game.nextId, 3]);
    expect(next.fish[1].lane).toBe(1);
    expect(next.fish[1].x === -0.1 || next.fish[1].x === 1.1).toBe(true);
  });

  it('重なっている魚が2匹なら、糸に近いほうが釣れる', () => {
    const game = playingWith([{ x: 0.45 }, { x: 0.52 }]);
    const next = tapFishing(game, rng);
    expect(next.fish[0].id).toBe(1);
    expect(next.fish[1].id).not.toBe(2);
  });

  it('重なっていなければ「にげられた」で、0.5秒はタップしても釣れない', () => {
    let game = playingWith([{ x: 0.3, direction: 1, speed: 0.2 }]);
    game = tapFishing(game, rng);
    expect(game).toMatchObject({ caught: 0, lastResult: 'missed', cooldownMs: FISHING_MISS_COOLDOWN_MS });

    // クールダウン中は、糸に重なった魚がいても釣れない
    game = { ...game, fish: [{ ...game.fish[0], x: 0.5 }] };
    game = tickFishing(game, FISHING_MISS_COOLDOWN_MS - 100, rng);
    game = { ...game, fish: [{ ...game.fish[0], x: 0.5 }] };
    expect(tapFishing(game, rng)).toBe(game);

    game = tickFishing(game, 100, rng);
    game = { ...game, fish: [{ ...game.fish[0], x: 0.5 }] };
    expect(tapFishing(game, rng).caught).toBe(1);
  });

  it('スタート前・終わったあとはタップしても何も起きない', () => {
    const ready = createFishingGame(rng);
    expect(tapFishing(ready, rng)).toBe(ready);
    const finished = playingWith([{ x: 0.5 }], { phase: 'finished' });
    expect(tapFishing(finished, rng)).toBe(finished);
  });

  it('糸からの距離が FISH_CATCH_RANGE ちょうどなら釣れ、少しでも超えると釣れない', () => {
    expect(tapFishing(playingWith([{ x: 0.57 }]), rng).caught).toBe(1);
    expect(tapFishing(playingWith([{ x: 0.5701 }]), rng).caught).toBe(0);
  });
});
