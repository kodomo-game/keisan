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
