import { LEGACY_STORAGE_KEY, MAX_PROFILES, STORAGE_KEY } from '../logic/constants';
import { emptySavedData, normalizeName, validateName } from '../logic/profileService';
import type { Profile, SavedData } from '../logic/types';

export interface PointStorage {
  load(): SavedData;
  /** 書き込みに失敗したら false を返す */
  save(data: SavedData): boolean;
  /** 端末内に保存できているか */
  isPersistent(): boolean;
}

function isNonNegativeInteger(value: unknown): value is number {
  return Number.isInteger(value) && (value as number) >= 0;
}

function isProfile(value: unknown): value is Profile {
  if (typeof value !== 'object' || value === null) return false;
  const { id, name, icon, points } = value as Record<string, unknown>;
  return (
    Number.isInteger(id) &&
    (id as number) >= 1 &&
    typeof name === 'string' &&
    validateName(name) === null &&
    normalizeName(name) === name &&
    typeof icon === 'string' &&
    isNonNegativeInteger(points)
  );
}

function isSavedData(value: unknown): value is SavedData {
  if (typeof value !== 'object' || value === null) return false;
  const { version, profiles, carryOverPoints } = value as Record<string, unknown>;
  if (version !== 2 || !isNonNegativeInteger(carryOverPoints)) return false;
  if (!Array.isArray(profiles) || profiles.length > MAX_PROFILES) return false;
  if (!profiles.every(isProfile)) return false;
  return new Set(profiles.map((p) => p.id)).size === profiles.length;
}

/** 保存したデータの中身だけを取り出す（余分な項目を持ち込まない） */
function copy(data: SavedData): SavedData {
  return {
    version: 2,
    profiles: data.profiles.map(({ id, name, icon, points }) => ({ id, name, icon, points })),
    carryOverPoints: data.carryOverPoints,
  };
}

/** JSON として読めなければ undefined */
function parseJson(raw: string): unknown {
  try {
    return JSON.parse(raw);
  } catch {
    return undefined;
  }
}

/** 旧版のポイント。ない・壊れている・形式が違う場合は0 */
function legacyPoints(raw: string | null): number {
  if (raw === null) return 0;
  const data = parseJson(raw);
  if (typeof data !== 'object' || data === null) return 0;
  const { version, points } = data as Record<string, unknown>;
  return version === 1 && isNonNegativeInteger(points) ? points : 0;
}

/**
 * 保存された文字列を読み取る。
 * 新しい版がなければ旧版のポイントを引き継ぐ。壊れている・形式が違う場合は空のデータ
 */
function parse(raw: string | null, legacyRaw: () => string | null): SavedData {
  if (raw === null) return { ...emptySavedData(), carryOverPoints: legacyPoints(legacyRaw()) };
  const data = parseJson(raw);
  return isSavedData(data) ? copy(data) : emptySavedData();
}

function defaultBackend(): Storage | null {
  try {
    return typeof window !== 'undefined' ? window.localStorage : null;
  } catch {
    return null; // プライベートブラウズなどで使えない
  }
}

/**
 * なまえとポイントを localStorage に読み書きする。
 * 使えない・書き込めない場合は、端末メモリ上で保持を続ける。
 */
export function createPointStorage(backend: Storage | null = defaultBackend()): PointStorage {
  let persistent = backend !== null;
  let memory: SavedData | null = null;

  return {
    load() {
      if (memory) return copy(memory);
      if (!backend) return emptySavedData();
      try {
        return parse(backend.getItem(STORAGE_KEY), () => backend.getItem(LEGACY_STORAGE_KEY));
      } catch {
        return emptySavedData();
      }
    },
    save(data) {
      memory = copy(data);
      if (!backend || !persistent) return false;
      try {
        backend.setItem(STORAGE_KEY, JSON.stringify(memory));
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
