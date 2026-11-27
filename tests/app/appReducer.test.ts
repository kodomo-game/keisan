import { appReducer, initialAppState } from '../../src/app/appReducer';

describe('appReducer', () => {
  const start = initialAppState(5);

  it('最初はスタート画面で、読み込んだポイントを持つ', () => {
    expect(start).toEqual({ screen: 'start', operation: null, level: null, points: 5 });
  });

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
    expect(appReducer(start, { type: 'EARN_POINTS', points: 4 }).points).toBe(9);
  });

  it('BACK_TO_LEVEL でレベル選択画面へ（種類はそのまま）', () => {
    let s = appReducer(start, { type: 'SELECT_OPERATION', operation: 'add' });
    s = appReducer(s, { type: 'SELECT_LEVEL', level: 2 });
    s = appReducer(s, { type: 'BACK_TO_LEVEL' });
    expect(s).toMatchObject({ screen: 'level', operation: 'add', level: null });
  });

  it('BACK_TO_START でスタート画面へ（ポイントはそのまま）', () => {
    let s = appReducer(start, { type: 'SELECT_OPERATION', operation: 'add' });
    s = appReducer(s, { type: 'BACK_TO_START' });
    expect(s).toEqual({ screen: 'start', operation: null, level: null, points: 5 });
  });
});

describe('appReducer（ごほうび・設定）', () => {
  const atLevel = (points: number) =>
    appReducer(initialAppState(points), { type: 'SELECT_OPERATION', operation: 'add' });

  it('START_REWARD で20ポイント消費してゲーム画面へ', () => {
    const s = appReducer(atLevel(27), { type: 'START_REWARD' });
    expect(s).toMatchObject({ screen: 'reward', points: 7, operation: 'add' });
  });

  it('20ポイント未満なら START_REWARD しても変わらない', () => {
    const before = atLevel(19);
    expect(appReducer(before, { type: 'START_REWARD' })).toBe(before);
  });

  it('ゲームのあと BACK_TO_LEVEL でレベル選択へ', () => {
    const s = appReducer(appReducer(atLevel(20), { type: 'START_REWARD' }), { type: 'BACK_TO_LEVEL' });
    expect(s).toMatchObject({ screen: 'level', operation: 'add', points: 0 });
  });

  it('OPEN_SETTINGS で設定画面へ、RESET_POINTS で0', () => {
    let s = appReducer(initialAppState(15), { type: 'OPEN_SETTINGS' });
    expect(s.screen).toBe('settings');
    s = appReducer(s, { type: 'RESET_POINTS' });
    expect(s.points).toBe(0);
    expect(s.screen).toBe('settings');
  });
});
