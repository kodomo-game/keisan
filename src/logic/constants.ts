/** 3回間違えると答えを表示 */
export const MAX_MISTAKES = 3;
/** ごほうびゲーム1回のポイント */
export const REWARD_COST = 20;
/** えあわせのペア数（16枚） */
export const MEMORY_PAIRS = 8;
/** えあわせの絵柄 */
export const MEMORY_SYMBOLS: readonly string[] = ['🍎', '🐶', '🚗', '⭐', '🐱', '🌻', '🍙', '🐟'];
/** localStorage のキー */
export const STORAGE_KEY = 'keisan:v2';
/** なまえ機能の前の版の localStorage のキー（読み込みだけに使う） */
export const LEGACY_STORAGE_KEY = 'keisan:v1';
/** なまえは5つまで */
export const MAX_PROFILES = 5;
/** なまえは8文字まで */
export const MAX_NAME_LENGTH = 8;
/** なまえのマーク */
export const PROFILE_ICONS: readonly string[] = ['🐶', '🐱', '🐰', '🐻', '🐼', '🐸', '🐧', '🦁'];

/* つり（位置は池の幅・高さを1とした割合） */
/** つりの時間（60秒） */
export const FISHING_DURATION_MS = 60_000;
/** にげられたあと、タップできない時間 */
export const FISHING_MISS_COOLDOWN_MS = 500;
/** 池にいる魚の数（1段に1匹） */
export const FISH_COUNT = 3;
/** 魚が泳ぐ深さ（糸はいちばん深い段まで垂れる） */
export const FISH_LANES_Y: readonly number[] = [0.3, 0.55, 0.8];
/** 魚の速さ（1秒あたり）の最小と最大 */
export const FISH_SPEED_RANGE: readonly [number, number] = [0.12, 0.3];
/** 魚の中心と糸（x = 0.5）の横の距離がこれ以下なら釣れる */
export const FISH_CATCH_RANGE = 0.07;
/** 糸の横の位置 */
export const FISHING_LINE_X = 0.5;
/** 魚の絵柄 */
export const FISH_SYMBOLS: readonly string[] = ['🐟', '🐠', '🐡'];

/* サッカー（位置はゴールの幅を1とした割合） */
/** キックの回数 */
export const SOCCER_KICKS = 5;
/** 1回目〜5回目のキーパーの速さ（1秒あたり） */
export const SOCCER_KEEPER_SPEEDS: readonly number[] = [0.3, 0.4, 0.5, 0.6, 0.7];
/** キーパーの幅の半分（幅はゴールの3分の1） */
export const SOCCER_KEEPER_HALF_WIDTH = 1 / 6;
/** ひだり・まんなか・みぎ の中心 */
export const SOCCER_COLUMN_X: readonly number[] = [1 / 6, 1 / 2, 5 / 6];
/** ねらった場所とキーパーの中心の距離がこれ未満なら、とめられる */
export const SOCCER_SAVE_DISTANCE = 0.25;
/** 結果を表示する時間 */
export const SOCCER_RESULT_MS = 1200;
