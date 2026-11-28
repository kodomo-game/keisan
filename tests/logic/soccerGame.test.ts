import {
  SOCCER_KEEPER_HALF_WIDTH,
  SOCCER_KEEPER_SPEEDS,
  SOCCER_KICKS,
  SOCCER_RESULT_MS,
} from '../../src/logic/constants';
import { createSeededRng } from '../../src/logic/rng';
import { createSoccerGame, goalCount, shoot, tickSoccer } from '../../src/logic/soccerGame';
import type { SoccerState } from '../../src/logic/types';

const MIN_X = SOCCER_KEEPER_HALF_WIDTH;
const MAX_X = 1 - SOCCER_KEEPER_HALF_WIDTH;

function aimingWith(overrides: Partial<SoccerState>): SoccerState {
  return { ...createSoccerGame(createSeededRng(1)), ...overrides };
}

/** 結果の表示を終わらせて次のキックへ進める */
function finishResult(state: SoccerState): SoccerState {
  return tickSoccer(state, SOCCER_RESULT_MS);
}

describe('createSoccerGame', () => {
  it('1回目をねらっている状態で、キーパーはゴールの中にいる', () => {
    for (let seed = 0; seed < 50; seed++) {
      const game = createSoccerGame(createSeededRng(seed));
      expect(game).toMatchObject({ phase: 'aiming', kickIndex: 0, results: [], lastShot: null });
      expect(game.keeperX).toBeGreaterThanOrEqual(MIN_X);
      expect(game.keeperX).toBeLessThanOrEqual(MAX_X);
    }
  });
});

describe('tickSoccer（キーパーの動き）', () => {
  it('1回目の速さどおりに動く', () => {
    const game = aimingWith({ keeperX: 0.5, keeperDirection: 1 });
    expect(tickSoccer(game, 500).keeperX).toBeCloseTo(0.5 + SOCCER_KEEPER_SPEEDS[0] * 0.5);
  });

  it('端で跳ね返る', () => {
    const right = tickSoccer(aimingWith({ keeperX: MAX_X - 0.01, keeperDirection: 1 }), 100);
    expect(right.keeperDirection).toBe(-1);
    expect(right.keeperX).toBeCloseTo(MAX_X - (SOCCER_KEEPER_SPEEDS[0] * 0.1 - 0.01));
    const left = tickSoccer(aimingWith({ keeperX: MIN_X + 0.01, keeperDirection: -1 }), 100);
    expect(left.keeperDirection).toBe(1);
    expect(left.keeperX).toBeGreaterThanOrEqual(MIN_X);
  });

  it('長い時間を進めても、ゴールの外に出ない', () => {
    let game = aimingWith({ keeperX: 0.5, keeperDirection: 1 });
    for (let i = 0; i < 200; i++) {
      game = tickSoccer(game, 97);
      expect(game.keeperX).toBeGreaterThanOrEqual(MIN_X - 1e-9);
      expect(game.keeperX).toBeLessThanOrEqual(MAX_X + 1e-9);
    }
  });

  it('キックごとにキーパーが速くなる', () => {
    for (let kick = 0; kick < SOCCER_KICKS; kick++) {
      const game = aimingWith({ keeperX: 0.3, keeperDirection: 1, kickIndex: kick });
      expect(tickSoccer(game, 100).keeperX).toBeCloseTo(0.3 + SOCCER_KEEPER_SPEEDS[kick] * 0.1);
    }
    expect([...SOCCER_KEEPER_SPEEDS]).toEqual([...SOCCER_KEEPER_SPEEDS].sort((a, b) => a - b));
  });
});

describe('shoot', () => {
  it('キーパーの近くをねらうと、とめられる', () => {
    const game = shoot(aimingWith({ keeperX: 0.2 }), 0, 1);
    expect(game).toMatchObject({
      phase: 'result',
      results: [false],
      lastShot: { column: 0, row: 1, scored: false },
      resultMs: SOCCER_RESULT_MS,
    });
  });

  it('キーパーから離れた場所をねらうと、ゴール', () => {
    const game = shoot(aimingWith({ keeperX: 0.2 }), 2, 0);
    expect(game).toMatchObject({ results: [true], lastShot: { column: 2, row: 0, scored: true } });
    expect(goalCount(game)).toBe(1);
  });

  it.each([
    // [キーパーの位置, ねらう列, ゴールか]
    [0.5, 1, false],
    [0.5, 0, true],
    [0.5, 2, true],
    [0.75, 1, true], // まんなか（0.5）から0.25ちょうど離れていればゴール
    [0.74, 1, false],
  ] as const)('キーパー %s で列 %s をねらうと ゴール=%s', (keeperX, column, scored) => {
    expect(shoot(aimingWith({ keeperX }), column, 0).results).toEqual([scored]);
  });

  it('結果の表示中はキックできず、キーパーも止まる', () => {
    const game = shoot(aimingWith({ keeperX: 0.5, keeperDirection: 1 }), 0, 0);
    expect(shoot(game, 2, 0)).toBe(game);
    expect(tickSoccer(game, 500).keeperX).toBe(0.5);
  });

  it('結果を1.2秒表示したら、次のキックをねらえる', () => {
    let game = shoot(aimingWith({}), 0, 0);
    game = tickSoccer(game, SOCCER_RESULT_MS - 1);
    expect(game.phase).toBe('result');
    game = tickSoccer(game, 1);
    expect(game).toMatchObject({ phase: 'aiming', kickIndex: 1, lastShot: null });
  });

  it('5回蹴ると終わり、それ以上は蹴れない', () => {
    let game = aimingWith({ keeperX: 0.2 });
    for (let i = 0; i < SOCCER_KICKS; i++) {
      game = finishResult(shoot({ ...game, keeperX: 0.2 }, i % 2 === 0 ? 2 : 0, 0));
    }
    expect(game.phase).toBe('finished');
    expect(game.results).toEqual([true, false, true, false, true]);
    expect(goalCount(game)).toBe(3);
    expect(shoot(game, 2, 0)).toBe(game);
    expect(tickSoccer(game, 1000)).toBe(game);
  });
});
