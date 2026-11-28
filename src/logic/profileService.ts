import { MAX_NAME_LENGTH, MAX_PROFILES, PROFILE_ICONS } from './constants';
import type { BestScores, NameError, Profile, SavedData, ScoredGame } from './types';

/** 記録がまだない状態 */
export function emptyBestScores(): BestScores {
  return { fishing: 0, soccer: 0 };
}

/** なまえが1つもない、空の保存データ */
export function emptySavedData(): SavedData {
  return { version: 2, profiles: [], carryOverPoints: 0 };
}

/** 前後の空白（全角を含む）を除く */
export function normalizeName(raw: string): string {
  return raw.trim();
}

/** なまえが正しければ null。文字数は絵文字も1文字と数える */
export function validateName(raw: string): NameError | null {
  const length = Array.from(normalizeName(raw)).length;
  if (length === 0) return 'empty';
  if (length > MAX_NAME_LENGTH) return 'tooLong';
  return null;
}

function assertValidName(raw: string): string {
  const error = validateName(raw);
  if (error) throw new Error(`なまえが正しくありません（${error}）`);
  return normalizeName(raw);
}

export function canAddProfile(data: SavedData): boolean {
  return data.profiles.length < MAX_PROFILES;
}

export function findProfile(data: SavedData, id: number): Profile | undefined {
  return data.profiles.find((p) => p.id === id);
}

/** なまえを作る。旧版から引き継いだポイントは、このなまえに渡す */
export function addProfile(data: SavedData, name: string, icon: string): { data: SavedData; id: number } {
  if (!canAddProfile(data)) throw new Error(`なまえは${MAX_PROFILES}つまでです`);
  const id = Math.max(0, ...data.profiles.map((p) => p.id)) + 1;
  const profile: Profile = {
    id,
    name: assertValidName(name),
    icon,
    points: data.carryOverPoints,
    best: emptyBestScores(),
  };
  return { data: { ...data, profiles: [...data.profiles, profile], carryOverPoints: 0 }, id };
}

function mapProfile(data: SavedData, id: number, change: (profile: Profile) => Profile): SavedData {
  return { ...data, profiles: data.profiles.map((p) => (p.id === id ? change(p) : p)) };
}

/** なまえとマークだけを変える（ポイントはそのまま） */
export function updateProfile(data: SavedData, id: number, name: string, icon: string): SavedData {
  const valid = assertValidName(name);
  return mapProfile(data, id, (p) => ({ ...p, name: valid, icon }));
}

export function deleteProfile(data: SavedData, id: number): SavedData {
  return { ...data, profiles: data.profiles.filter((p) => p.id !== id) };
}

/** 1人分のポイントを書き換える（加算・消費・リセットに使う） */
export function updateProfilePoints(
  data: SavedData,
  id: number,
  update: (points: number) => number,
): SavedData {
  return mapProfile(data, id, (p) => ({ ...p, points: update(p.points) }));
}

/** まだ誰も使っていない最初のマーク（すべて使われていれば先頭） */
export function suggestIcon(data: SavedData): string {
  const used = new Set(data.profiles.map((p) => p.icon));
  return PROFILE_ICONS.find((icon) => !used.has(icon)) ?? PROFILE_ICONS[0];
}

/** いまの記録より多いときだけ、最高記録を更新する */
export function recordBestScore(data: SavedData, id: number, game: ScoredGame, score: number): SavedData {
  const profile = findProfile(data, id);
  if (!profile || score <= profile.best[game]) return data;
  return mapProfile(data, id, (p) => ({ ...p, best: { ...p.best, [game]: score } }));
}
