import { STORAGE_KEY } from '../logic/constants';
import type { SavedData } from '../logic/types';

export interface PointStorage {
  load(): SavedData;
  /** 書き込みに失敗したら false を返す */
  save(data: SavedData): boolean;
  /** 端末内に保存できているか */
  isPersistent(): boolean;
}

const EMPTY: SavedData = { version: 1, points: 0 };

function isSavedData(value: unknown): value is SavedData {
  if (typeof value !== 'object' || value === null) return false;
  const { version, points } = value as Record<string, unknown>;
  return version === 1 && Number.isInteger(points) && (points as number) >= 0;
}

/** 保存された文字列を読み取る。ない・壊れている・形式が違う場合は0ポイント */
function parse(raw: string | null): SavedData {
  if (raw === null) return EMPTY;
  try {
    const data: unknown = JSON.parse(raw);
    return isSavedData(data) ? { version: 1, points: data.points } : EMPTY;
  } catch {
    return EMPTY;
  }
}

function defaultBackend(): Storage | null {
  try {
    return typeof window !== 'undefined' ? window.localStorage : null;
  } catch {
    return null; // プライベートブラウズなどで使えない
  }
}

/**
 * ポイントを localStorage に読み書きする。
 * 使えない・書き込めない場合は、端末メモリ上で保持を続ける。
 */
export function createPointStorage(backend: Storage | null = defaultBackend()): PointStorage {
  let persistent = backend !== null;
  let memory: SavedData | null = null;

  return {
    load() {
      if (memory) return memory;
      if (!backend) return EMPTY;
      try {
        return parse(backend.getItem(STORAGE_KEY));
      } catch {
        return EMPTY;
      }
    },
    save(data) {
      memory = { ...data };
      if (!backend || !persistent) return false;
      try {
        backend.setItem(STORAGE_KEY, JSON.stringify({ version: 1, points: data.points }));
        return true;
      } catch {
        persistent = false;
        return false;
      }
    },
    isPersistent() {
      return persistent;
    },
  };
}

/** ブラウザに保存データを消さないよう依頼する（対応している環境のみ） */
export async function requestPersistentStorage(): Promise<void> {
  try {
    await navigator.storage?.persist?.();
  } catch {
    // 対応していなくても動作には影響しない
  }
}
