import { createPointStorage } from '../../src/storage/pointStorage';
import { STORAGE_KEY } from '../../src/logic/constants';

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

describe('PointStorage', () => {
  it('保存して読み込める', () => {
    const backend = memoryBackend();
    const storage = createPointStorage(backend);
    expect(storage.save({ version: 1, points: 27 })).toBe(true);
    expect(backend.getItem(STORAGE_KEY)).toBe('{"version":1,"points":27}');
    expect(createPointStorage(backend).load()).toEqual({ version: 1, points: 27 });
  });

  it.each([
    ['データがない', undefined],
    ['壊れたJSON', '{points:'],
    ['負の値', '{"version":1,"points":-3}'],
    ['小数', '{"version":1,"points":1.5}'],
    ['別の版', '{"version":2,"points":10}'],
    ['数でない', '{"version":1,"points":"10"}'],
    ['null', 'null'],
  ])('%s なら0ポイント', (_label, raw) => {
    const backend = memoryBackend(raw === undefined ? {} : { [STORAGE_KEY]: raw });
    expect(createPointStorage(backend).load()).toEqual({ version: 1, points: 0 });
  });

  it('書き込みに失敗しても止まらず、メモリ上で保持する', () => {
    const backend = memoryBackend();
    backend.setItem = () => {
      throw new Error('QuotaExceededError');
    };
    const storage = createPointStorage(backend);
    expect(storage.isPersistent()).toBe(true);
    expect(storage.save({ version: 1, points: 5 })).toBe(false);
    expect(storage.isPersistent()).toBe(false);
    expect(storage.load()).toEqual({ version: 1, points: 5 });
  });

  it('読み込みで例外が出ても0ポイント', () => {
    const backend = memoryBackend();
    backend.getItem = () => {
      throw new Error('SecurityError');
    };
    expect(createPointStorage(backend).load()).toEqual({ version: 1, points: 0 });
  });

  it('Storage が使えない環境ではメモリ上で保持する', () => {
    const storage = createPointStorage(null);
    expect(storage.isPersistent()).toBe(false);
    storage.save({ version: 1, points: 4 });
    expect(storage.load()).toEqual({ version: 1, points: 4 });
  });
});
