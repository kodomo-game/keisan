import { MAX_PROFILES, PROFILE_ICONS } from '../../src/logic/constants';
import {
  addProfile,
  canAddProfile,
  deleteProfile,
  emptySavedData,
  findProfile,
  normalizeName,
  recordBestScore,
  suggestIcon,
  updateProfile,
  updateProfilePoints,
  validateName,
} from '../../src/logic/profileService';
import type { SavedData } from '../../src/logic/types';

function dataWith(count: number, carryOverPoints = 0): SavedData {
  let data: SavedData = { ...emptySavedData(), carryOverPoints };
  for (let i = 0; i < count; i++) data = addProfile(data, `こ${i + 1}`, PROFILE_ICONS[i % PROFILE_ICONS.length]).data;
  return data;
}

describe('validateName', () => {
  it.each([
    ['たろう', null],
    ['  たろう  ', null],
    ['あいうえおかきく', null], // 8文字ちょうど
    ['あいうえおかきくけ', 'tooLong'], // 9文字
    ['', 'empty'],
    ['   ', 'empty'],
    ['　', 'empty'], // 全角の空白
    ['🐶🐶🐶🐶🐶🐶🐶🐶', null], // 絵文字も1文字と数える
    ['🐶🐶🐶🐶🐶🐶🐶🐶🐶', 'tooLong'],
  ])('「%s」は %s', (name, expected) => {
    expect(validateName(name)).toBe(expected);
  });

  it('前後の空白を除く', () => {
    expect(normalizeName('　たろう ')).toBe('たろう');
  });
});

describe('addProfile', () => {
  it('なまえを作ると、空白を除いたなまえ・マーク・0ポイントで追加される', () => {
    const { data, id } = addProfile(emptySavedData(), ' たろう ', '🐶');
    expect(id).toBe(1);
    expect(data.profiles).toEqual([{ id: 1, name: 'たろう', icon: '🐶', points: 0, best: { fishing: 0, soccer: 0 } }]);
  });

  it('id は いまある最大のid + 1（消したあとも重ならない）', () => {
    let data = dataWith(3);
    data = deleteProfile(data, 2);
    const { id } = addProfile(data, 'しろう', '🐻');
    expect(id).toBe(4);
    const ids = addProfile(data, 'しろう', '🐻').data.profiles.map((p) => p.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it(`${MAX_PROFILES}つより多くは作れない`, () => {
    const data = dataWith(MAX_PROFILES);
    expect(canAddProfile(data)).toBe(false);
    expect(canAddProfile(dataWith(MAX_PROFILES - 1))).toBe(true);
    expect(() => addProfile(data, 'むつめ', '🐶')).toThrow();
  });

  it('なまえが正しくないと作れない', () => {
    expect(() => addProfile(emptySavedData(), '  ', '🐶')).toThrow();
    expect(() => addProfile(emptySavedData(), 'あいうえおかきくけ', '🐶')).toThrow();
  });

  it('旧版のポイントは最初に作ったなまえだけに引き継がれる', () => {
    const first = addProfile({ ...emptySavedData(), carryOverPoints: 27 }, 'たろう', '🐶').data;
    expect(first.profiles[0].points).toBe(27);
    expect(first.carryOverPoints).toBe(0);
    const second = addProfile(first, 'はなこ', '🐰').data;
    expect(second.profiles[1].points).toBe(0);
  });

  it('もとのデータは書き換えない', () => {
    const data = dataWith(1);
    addProfile(data, 'はなこ', '🐰');
    expect(data.profiles).toHaveLength(1);
  });
});

describe('updateProfile / deleteProfile / updateProfilePoints', () => {
  it('なまえとマークを変えても、ポイントは変わらない', () => {
    const data = updateProfilePoints(dataWith(2), 1, () => 12);
    const updated = updateProfile(data, 1, ' じろう ', '🐼');
    expect(findProfile(updated, 1)).toMatchObject({ id: 1, name: 'じろう', icon: '🐼', points: 12 });
    expect(findProfile(updated, 2)).toEqual(findProfile(data, 2));
  });

  it('正しくないなまえには変えられない', () => {
    expect(() => updateProfile(dataWith(1), 1, '', '🐶')).toThrow();
  });

  it('なまえを消せる', () => {
    const data = deleteProfile(dataWith(3), 2);
    expect(data.profiles.map((p) => p.id)).toEqual([1, 3]);
  });

  it('ポイントの書き換えは、ほかのなまえに影響しない', () => {
    const data = updateProfilePoints(dataWith(2), 2, (points) => points + 5);
    expect(findProfile(data, 1)?.points).toBe(0);
    expect(findProfile(data, 2)?.points).toBe(5);
  });

  it('ないidを探すと undefined', () => {
    expect(findProfile(dataWith(1), 99)).toBeUndefined();
  });
});

describe('suggestIcon', () => {
  it('まだ誰も使っていない最初のマーク', () => {
    expect(suggestIcon(emptySavedData())).toBe(PROFILE_ICONS[0]);
    const data = addProfile(emptySavedData(), 'たろう', PROFILE_ICONS[0]).data;
    expect(suggestIcon(data)).toBe(PROFILE_ICONS[1]);
  });

  it('5つ作っても、使っていないマークが選ばれる', () => {
    let data = emptySavedData();
    for (const icon of PROFILE_ICONS.slice(0, MAX_PROFILES)) data = addProfile(data, 'こ', icon).data;
    expect(suggestIcon(data)).toBe(PROFILE_ICONS[MAX_PROFILES]);
  });
});

describe('recordBestScore', () => {
  it('いまの記録より多いときだけ更新する', () => {
    let data = recordBestScore(dataWith(1), 1, 'fishing', 8);
    expect(findProfile(data, 1)?.best).toEqual({ fishing: 8, soccer: 0 });
    data = recordBestScore(data, 1, 'fishing', 5);
    expect(findProfile(data, 1)?.best.fishing).toBe(8);
    data = recordBestScore(data, 1, 'fishing', 8);
    expect(findProfile(data, 1)?.best.fishing).toBe(8);
    data = recordBestScore(data, 1, 'soccer', 3);
    expect(findProfile(data, 1)?.best).toEqual({ fishing: 8, soccer: 3 });
  });

  it('ほかのなまえの記録やポイントは変わらない', () => {
    const before = dataWith(2);
    const data = recordBestScore(before, 2, 'soccer', 4);
    expect(findProfile(data, 1)).toEqual(findProfile(before, 1));
    expect(findProfile(data, 2)?.points).toBe(0);
  });

  it('記録が変わらないときは、同じデータを返す', () => {
    const data = recordBestScore(dataWith(1), 1, 'fishing', 3);
    expect(recordBestScore(data, 1, 'fishing', 2)).toBe(data);
  });
});
