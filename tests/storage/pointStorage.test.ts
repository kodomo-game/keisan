import { createPointStorage } from '../../src/storage/pointStorage';
import { LEGACY_STORAGE_KEY, STORAGE_KEY } from '../../src/logic/constants';
import type { SavedData } from '../../src/logic/types';

/** テスト用の Storage */
function memoryBackend(initial: Record<string, string> = {}): Storage {
  const data = new Map(Object.entries(initial));
  return {
    get length() {
      return data.size;
    },
    clear: () => data.clear(),
    getItem: (k) => data.get(k) ?? null,
    key: (i) => [...data.keys()][i] ?? null,
    removeItem: (k) => void data.delete(k),
    setItem: (k, v) => void data.set(k, String(v)),
  };
}

const EMPTY: SavedData = { version: 2, profiles: [], carryOverPoints: 0 };

const SAMPLE: SavedData = {
  version: 2,
  profiles: [
    { id: 1, name: 'たろう', icon: '🐶', points: 27, best: { fishing: 8, soccer: 4 } },
    { id: 2, name: 'はなこ', icon: '🐰', points: 5, best: { fishing: 0, soccer: 0 } },
  ],
  carryOverPoints: 0,
};

function v2(overrides: Record<string, unknown>): string {
  return JSON.stringify({ ...SAMPLE, ...overrides });
}

function profile(overrides: Record<string, unknown>) {
  return { id: 1, name: 'たろう', icon: '🐶', points: 0, best: { fishing: 0, soccer: 0 }, ...overrides };
}

describe('PointStorage', () => {
  it('保存して読み込める', () => {
    const backend = memoryBackend();
    const storage = createPointStorage(backend);
    expect(storage.save(SAMPLE)).toBe(true);
    expect(JSON.parse(backend.getItem(STORAGE_KEY) ?? '')).toEqual(SAMPLE);
    expect(createPointStorage(backend).load()).toEqual(SAMPLE);
  });

  it.each([
    ['データがない', undefined],
    ['壊れたJSON', '{profiles:'],
    ['null', 'null'],
    ['別の版', v2({ version: 3 })],
    ['profiles が配列でない', v2({ profiles: {} })],
    ['carryOverPoints が負', v2({ carryOverPoints: -1 })],
    ['ポイントが負', v2({ profiles: [profile({ points: -3 })] })],
    ['ポイントが小数', v2({ profiles: [profile({ points: 1.5 })] })],
    ['ポイントが文字', v2({ profiles: [profile({ points: '10' })] })],
    ['id が0', v2({ profiles: [profile({ id: 0 })] })],
    ['id が重なる', v2({ profiles: [profile({}), profile({ name: 'はなこ' })] })],
    ['なまえが空', v2({ profiles: [profile({ name: '' })] })],
    ['なまえが9文字', v2({ profiles: [profile({ name: 'あいうえおかきくけ' })] })],
    ['なまえの前後に空白', v2({ profiles: [profile({ name: ' たろう' })] })],
    ['マークが文字でない', v2({ profiles: [profile({ icon: 1 })] })],
    ['6つ以上', v2({ profiles: [1, 2, 3, 4, 5, 6].map((id) => profile({ id })) })],
    ['記録が負', v2({ profiles: [profile({ best: { fishing: -1, soccer: 0 } })] })],
    ['記録が小数', v2({ profiles: [profile({ best: { fishing: 1.5, soccer: 0 } })] })],
    ['サッカーの記録が6', v2({ profiles: [profile({ best: { fishing: 0, soccer: 6 } })] })],
    ['記録がオブジェクトでない', v2({ profiles: [profile({ best: 3 })] })],
    ['記録の項目が足りない', v2({ profiles: [profile({ best: { fishing: 2 } })] })],
  ])('%s なら空のデータ', (_label, raw) => {
    const backend = memoryBackend(raw === undefined ? {} : { [STORAGE_KEY]: raw });
    expect(createPointStorage(backend).load()).toEqual(EMPTY);
  });

  it('記録の機能を入れる前のデータ（best がない）は、記録0として読み込む', () => {
    const raw = JSON.stringify({
      version: 2,
      profiles: [{ id: 1, name: 'たろう', icon: '🐶', points: 12 }],
      carryOverPoints: 0,
    });
    expect(createPointStorage(memoryBackend({ [STORAGE_KEY]: raw })).load().profiles).toEqual([
      { id: 1, name: 'たろう', icon: '🐶', points: 12, best: { fishing: 0, soccer: 0 } },
    ]);
  });

  describe('旧版（なまえ機能の前）のポイントの引き継ぎ', () => {
    it('新しいデータがなく旧版があれば、carryOverPoints に入る', () => {
      const backend = memoryBackend({ [LEGACY_STORAGE_KEY]: '{"version":1,"points":27}' });
      expect(createPointStorage(backend).load()).toEqual({ ...EMPTY, carryOverPoints: 27 });
    });

    it('新しいデータがあれば旧版は読まない', () => {
      const backend = memoryBackend({
        [STORAGE_KEY]: JSON.stringify(SAMPLE),
        [LEGACY_STORAGE_KEY]: '{"version":1,"points":99}',
      });
      expect(createPointStorage(backend).load()).toEqual(SAMPLE);
    });

    it('新しいデータが壊れていても、旧版を二重に引き継がない', () => {
      const backend = memoryBackend({
        [STORAGE_KEY]: '{broken',
        [LEGACY_STORAGE_KEY]: '{"version":1,"points":99}',
      });
      expect(createPointStorage(backend).load()).toEqual(EMPTY);
    });

    it.each([
      ['壊れたJSON', '{points:'],
      ['負の値', '{"version":1,"points":-3}'],
      ['小数', '{"version":1,"points":1.5}'],
      ['数でない', '{"version":1,"points":"10"}'],
    ])('旧版が %s なら引き継がない', (_label, raw) => {
      const backend = memoryBackend({ [LEGACY_STORAGE_KEY]: raw });
      expect(createPointStorage(backend).load()).toEqual(EMPTY);
    });
  });

  it('書き込みに失敗しても止まらず、メモリ上で保持する', () => {
    const backend = memoryBackend();
    backend.setItem = () => {
      throw new Error('QuotaExceededError');
    };
    const storage = createPointStorage(backend);
    expect(storage.isPersistent()).toBe(true);
    expect(storage.save(SAMPLE)).toBe(false);
    expect(storage.isPersistent()).toBe(false);
    expect(storage.load()).toEqual(SAMPLE);
  });

  it('読み込みで例外が出ても空のデータ', () => {
    const backend = memoryBackend();
    backend.getItem = () => {
      throw new Error('SecurityError');
    };
    expect(createPointStorage(backend).load()).toEqual(EMPTY);
  });

  it('Storage が使えない環境ではメモリ上で保持する', () => {
    const storage = createPointStorage(null);
    expect(storage.isPersistent()).toBe(false);
    storage.save(SAMPLE);
    expect(storage.load()).toEqual(SAMPLE);
  });

  it('保存したデータをあとから書き換えても、保持しているデータは変わらない', () => {
    const storage = createPointStorage(null);
    const data: SavedData = structuredClone(SAMPLE);
    storage.save(data);
    data.profiles[0].points = 999;
    expect(storage.load()).toEqual(SAMPLE);
  });
});
