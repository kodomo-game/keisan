import { appReducer, currentProfile, initialAppState, type AppState } from '../../src/app/appReducer';
import type { Profile, SavedData } from '../../src/logic/types';

function data(...points: number[]): SavedData {
  const profiles: Profile[] = points.map((p, i) => ({ id: i + 1, name: `こ${i + 1}`, icon: '🐶', points: p, best: { fishing: 0, soccer: 0 } }));
  return { version: 2, profiles, carryOverPoints: 0 };
}

const pointsOf = (s: AppState) => s.data.profiles.map((p) => p.points);

describe('appReducer（起動時の画面）', () => {
  it('なまえが0なら、なまえを作る画面', () => {
    expect(initialAppState(data())).toMatchObject({ screen: 'profileEdit', currentId: null, editingId: null });
  });

  it('なまえが1つなら、そのなまえでスタート画面', () => {
    expect(initialAppState(data(5))).toEqual({
      screen: 'start',
      operation: null,
      level: null,
      data: data(5),
      currentId: 1,
      editingId: null,
      rewardGame: null,
    });
  });

  it('なまえが2つ以上なら「だれが つかう？」画面', () => {
    expect(initialAppState(data(5, 3))).toMatchObject({ screen: 'profiles', currentId: null });
  });
});

describe('appReducer（計算）', () => {
  const start = initialAppState(data(5));

  it('SELECT_OPERATION でレベル選択画面へ', () => {
    const s = appReducer(start, { type: 'SELECT_OPERATION', operation: 'sub' });
    expect(s).toMatchObject({ screen: 'level', operation: 'sub' });
  });

  it('SELECT_LEVEL で問題画面へ', () => {
    let s = appReducer(start, { type: 'SELECT_OPERATION', operation: 'add' });
    s = appReducer(s, { type: 'SELECT_LEVEL', level: 3 });
    expect(s).toMatchObject({ screen: 'quiz', operation: 'add', level: 3 });
  });

  it('計算の種類を選ぶ前に SELECT_LEVEL しても変わらない', () => {
    expect(appReducer(start, { type: 'SELECT_LEVEL', level: 3 })).toBe(start);
  });

  it('EARN_POINTS でポイント加算', () => {
    expect(currentProfile(appReducer(start, { type: 'EARN_POINTS', points: 4 }))?.points).toBe(9);
  });

  it('BACK_TO_LEVEL でレベル選択画面へ（種類はそのまま）', () => {
    let s = appReducer(start, { type: 'SELECT_OPERATION', operation: 'add' });
    s = appReducer(s, { type: 'SELECT_LEVEL', level: 2 });
    s = appReducer(s, { type: 'BACK_TO_LEVEL' });
    expect(s).toMatchObject({ screen: 'level', operation: 'add', level: null });
  });

  it('BACK_TO_START でスタート画面へ（なまえとポイントはそのまま）', () => {
    let s = appReducer(start, { type: 'SELECT_OPERATION', operation: 'add' });
    s = appReducer(s, { type: 'BACK_TO_START' });
    expect(s).toEqual(start);
  });
});

describe('appReducer（ごほうび・設定）', () => {
  const atLevel = (points: number) =>
    appReducer(initialAppState(data(points)), { type: 'SELECT_OPERATION', operation: 'add' });

  it('OPEN_REWARD_SELECT で「どれで あそぶ？」へ（ポイントは減らない）', () => {
    const s = appReducer(atLevel(27), { type: 'OPEN_REWARD_SELECT' });
    expect(s.screen).toBe('rewardSelect');
    expect(currentProfile(s)?.points).toBe(27);
    expect(appReducer(s, { type: 'BACK_TO_LEVEL' })).toMatchObject({ screen: 'level', operation: 'add' });
  });

  it('20ポイント未満なら OPEN_REWARD_SELECT しても変わらない', () => {
    const before = atLevel(19);
    expect(appReducer(before, { type: 'OPEN_REWARD_SELECT' })).toBe(before);
  });

  it.each(['memory', 'fishing', 'soccer', 'burger'] as const)('START_REWARD（%s）で20ポイント消費してそのゲームへ', (game) => {
    const s = appReducer(atLevel(27), { type: 'START_REWARD', game });
    expect(s).toMatchObject({ screen: 'reward', rewardGame: game });
    expect(currentProfile(s)?.points).toBe(7);
  });

  it('START_REWARD で20ポイント消費してゲーム画面へ', () => {
    const s = appReducer(atLevel(27), { type: 'START_REWARD', game: 'memory' });
    expect(s).toMatchObject({ screen: 'reward', operation: 'add' });
    expect(currentProfile(s)?.points).toBe(7);
  });

  it('20ポイント未満なら START_REWARD しても変わらない', () => {
    const before = atLevel(19);
    expect(appReducer(before, { type: 'START_REWARD', game: 'memory' })).toBe(before);
  });

  it('ゲームのあと BACK_TO_LEVEL でレベル選択へ', () => {
    const s = appReducer(appReducer(atLevel(20), { type: 'START_REWARD', game: 'fishing' }), { type: 'BACK_TO_LEVEL' });
    expect(s).toMatchObject({ screen: 'level', operation: 'add', rewardGame: null });
    expect(currentProfile(s)?.points).toBe(0);
  });

  it('RECORD_SCORE で、いま選んでいるなまえの記録を更新する（多いときだけ）', () => {
    let s = appReducer(initialAppState(data(0, 0)), { type: 'SELECT_PROFILE', id: 2 });
    s = appReducer(s, { type: 'RECORD_SCORE', game: 'fishing', score: 6 });
    s = appReducer(s, { type: 'RECORD_SCORE', game: 'fishing', score: 4 });
    s = appReducer(s, { type: 'RECORD_SCORE', game: 'soccer', score: 3 });
    expect(s.data.profiles.map((p) => p.best)).toEqual([
      { fishing: 0, soccer: 0 },
      { fishing: 6, soccer: 3 },
    ]);
  });

  it('OPEN_SETTINGS で設定画面へ、RESET_POINTS で0', () => {
    let s = appReducer(initialAppState(data(15)), { type: 'OPEN_SETTINGS' });
    expect(s.screen).toBe('settings');
    s = appReducer(s, { type: 'RESET_POINTS' });
    expect(currentProfile(s)?.points).toBe(0);
    expect(s.screen).toBe('settings');
  });
});

describe('appReducer（なまえ）', () => {
  const choose = (id: number, points = [10, 30]) =>
    appReducer(initialAppState(data(...points)), { type: 'SELECT_PROFILE', id });

  it('SELECT_PROFILE でそのなまえのスタート画面へ', () => {
    const s = choose(2);
    expect(s).toMatchObject({ screen: 'start', currentId: 2 });
    expect(currentProfile(s)?.name).toBe('こ2');
  });

  it('ないなまえは選べない', () => {
    const before = initialAppState(data(1, 2));
    expect(appReducer(before, { type: 'SELECT_PROFILE', id: 9 })).toBe(before);
  });

  it('ポイントの加算・消費・リセットは、いま選んでいるなまえだけに効く', () => {
    let s = choose(2);
    s = appReducer(s, { type: 'EARN_POINTS', points: 3 });
    expect(pointsOf(s)).toEqual([10, 33]);
    s = appReducer(appReducer(s, { type: 'SELECT_OPERATION', operation: 'add' }), { type: 'START_REWARD', game: 'soccer' });
    expect(pointsOf(s)).toEqual([10, 13]);
    s = appReducer(s, { type: 'RESET_POINTS' });
    expect(pointsOf(s)).toEqual([10, 0]);
  });

  it('SWITCH_PROFILE で「だれが つかう？」へ（なまえが1つでも）', () => {
    const s = appReducer(initialAppState(data(5)), { type: 'SWITCH_PROFILE' });
    expect(s).toMatchObject({ screen: 'profiles', currentId: null, operation: null, level: null });
  });

  it('OPEN_NEW_PROFILE → SAVE_PROFILE で、作ったなまえのスタート画面へ', () => {
    let s = appReducer(initialAppState(data(5)), { type: 'SWITCH_PROFILE' });
    s = appReducer(s, { type: 'OPEN_NEW_PROFILE' });
    expect(s).toMatchObject({ screen: 'profileEdit', editingId: null });
    s = appReducer(s, { type: 'SAVE_PROFILE', name: 'はなこ', icon: '🐰' });
    expect(s).toMatchObject({ screen: 'start', currentId: 2 });
    expect(currentProfile(s)).toMatchObject({ id: 2, name: 'はなこ', icon: '🐰', points: 0 });
  });

  it('最初のなまえには旧版のポイントが引き継がれる', () => {
    let s = initialAppState({ version: 2, profiles: [], carryOverPoints: 27 });
    s = appReducer(s, { type: 'SAVE_PROFILE', name: 'たろう', icon: '🐶' });
    expect(currentProfile(s)?.points).toBe(27);
    expect(s.data.carryOverPoints).toBe(0);
  });

  it('正しくないなまえや上限を超えるときは SAVE_PROFILE しても変わらない', () => {
    const empty = initialAppState(data());
    expect(appReducer(empty, { type: 'SAVE_PROFILE', name: '  ', icon: '🐶' })).toBe(empty);
    const full = appReducer(initialAppState(data(1, 2, 3, 4, 5)), { type: 'OPEN_NEW_PROFILE' });
    expect(appReducer(full, { type: 'SAVE_PROFILE', name: 'むつめ', icon: '🐶' })).toBe(full);
  });

  it('5つあると OPEN_NEW_PROFILE しても変わらない', () => {
    const before = initialAppState(data(1, 2, 3, 4, 5));
    expect(appReducer(before, { type: 'OPEN_NEW_PROFILE' })).toBe(before);
  });

  it('OPEN_EDIT_PROFILE → SAVE_PROFILE で、なまえを変えて設定画面へ（ポイントはそのまま）', () => {
    let s = appReducer(choose(1), { type: 'OPEN_SETTINGS' });
    s = appReducer(s, { type: 'OPEN_EDIT_PROFILE' });
    expect(s).toMatchObject({ screen: 'profileEdit', editingId: 1 });
    s = appReducer(s, { type: 'SAVE_PROFILE', name: 'じろう', icon: '🐼' });
    expect(s).toMatchObject({ screen: 'settings', currentId: 1, editingId: null });
    expect(currentProfile(s)).toMatchObject({ id: 1, name: 'じろう', icon: '🐼', points: 10 });
    expect(s.data.profiles).toHaveLength(2);
  });

  it('CANCEL_EDIT_PROFILE：変更中なら設定画面、新しく作る途中なら「だれが つかう？」へ', () => {
    const editing = appReducer(appReducer(choose(1), { type: 'OPEN_SETTINGS' }), { type: 'OPEN_EDIT_PROFILE' });
    expect(appReducer(editing, { type: 'CANCEL_EDIT_PROFILE' })).toMatchObject({ screen: 'settings', currentId: 1 });
    const creating = appReducer(initialAppState(data(1, 2)), { type: 'OPEN_NEW_PROFILE' });
    expect(appReducer(creating, { type: 'CANCEL_EDIT_PROFILE' })).toMatchObject({ screen: 'profiles' });
  });

  it('なまえが0のときは CANCEL_EDIT_PROFILE しても変わらない', () => {
    const before = initialAppState(data());
    expect(appReducer(before, { type: 'CANCEL_EDIT_PROFILE' })).toBe(before);
  });

  it.each([
    [[1, 2, 3], 'profiles', null],
    [[1, 2], 'start', 2],
    [[1], 'profileEdit', null],
  ] as const)('なまえ %j のうち1つ目を消すと、残りの数で画面を決め直す', (points, screen, currentId) => {
    let s = appReducer(choose(1, [...points]), { type: 'OPEN_SETTINGS' });
    s = appReducer(s, { type: 'DELETE_PROFILE' });
    expect(s).toMatchObject({ screen, currentId });
    expect(s.data.profiles.map((p) => p.id)).not.toContain(1);
  });

  it('なまえを選んでいないと、ポイントの操作をしても変わらない', () => {
    const before = initialAppState(data(25, 25));
    expect(appReducer(before, { type: 'EARN_POINTS', points: 3 })).toBe(before);
    expect(appReducer(before, { type: 'START_REWARD', game: 'memory' })).toBe(before);
  });
});
