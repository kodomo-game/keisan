import type { Profile, SavedData } from '../../src/logic/types';
import { createPointStorage, type PointStorage } from '../../src/storage/pointStorage';

/** テスト用の Storage（localStorage の代わり） */
export function memoryBackend(initial: Record<string, string> = {}): Storage {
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

/** なまえとポイントを並べた保存データ（例：savedData(['たろう', 12], ['はなこ', 0])） */
export function savedData(...children: [name: string, points: number][]): SavedData {
  const icons = ['🐶', '🐱', '🐰', '🐻', '🐼'];
  const profiles: Profile[] = children.map(([name, points], i) => ({
    id: i + 1,
    name,
    icon: icons[i],
    points,
    best: { fishing: 0, soccer: 0 },
  }));
  return { version: 2, profiles, carryOverPoints: 0 };
}

/** なまえが1つ（たろう）だけ保存された PointStorage。起動するとスタート画面になる */
export function storageWithOneChild(points = 0, backend: Storage | null = memoryBackend()): PointStorage {
  const storage = createPointStorage(backend);
  storage.save(savedData(['たろう', points]));
  return storage;
}
