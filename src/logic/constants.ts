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
