/** 計算の種類 */
export type Operation = 'add' | 'sub';

/** レベル（1〜7） */
export type Level = 1 | 2 | 3 | 4 | 5 | 6 | 7;

/** 乱数の元：0以上1未満の数を返す */
export type Rng = () => number;

/** 1問分の問題 */
export interface Problem {
  operation: Operation;
  level: Level;
  /** 左の数（引き算では引かれる数） */
  left: number;
  /** 右の数（引き算では引く数） */
  right: number;
  /** 正しい答え */
  answer: number;
}

/** レベルごとの表示情報と出題規則 */
export interface LevelDefinition {
  level: Level;
  /** レベル選択ボタンに出す例（例：「20+30」） */
  example: Record<Operation, string>;
  /** 正解1問でもらえるポイント（= レベルの数） */
  points: number;
  /** 答えの最大桁数（入力欄の文字数制限に使う） */
  maxAnswerDigits: Record<Operation, number>;
  /** 問題を1問作る */
  generate(operation: Operation, rng: Rng): Problem;
}

/** 1問に対する回答状況 */
export type AttemptStatus =
  | 'answering' // 回答中
  | 'correct' // 正解した
  | 'revealed'; // 3回間違えて答えを表示した

export interface QuizState {
  problem: Problem;
  /** 入力中の文字列（数字のみ） */
  input: string;
  /** この問題で間違えた回数（0〜3） */
  mistakes: number;
  status: AttemptStatus;
  /** 直前の回答が不正解だったか（「おしい！」表示用） */
  lastWasWrong: boolean;
}

/** 回答した結果 */
export interface SubmitResult {
  state: QuizState;
  /** 今回の回答でもらえたポイント（なければ0） */
  earnedPoints: number;
}

/** 保存するデータ */
export interface SavedData {
  /** データ形式の版（なまえ機能で 1 → 2 に上げた） */
  version: 2;
  /** 作った順に並べる（最大 MAX_PROFILES 件） */
  profiles: Profile[];
  /** 旧版（version 1）から引き継いだポイント。次に作ったなまえに渡して0にする */
  carryOverPoints: number;
}

/** 旧版（なまえ機能の前）の保存データ。読み込みだけに使う */
export interface LegacySavedData {
  version: 1;
  points: number;
}

/** なまえ（1人分） */
export interface Profile {
  /** 1以上の整数。端末内で重ならない */
  id: number;
  /** 1〜8文字（前後の空白は除いたもの） */
  name: string;
  /** PROFILE_ICONS のどれか */
  icon: string;
  /** このなまえのポイント（0以上の整数） */
  points: number;
}

/** なまえの入力の間違い */
export type NameError = 'empty' | 'tooLong';

/** えあわせゲームのカード */
export interface MemoryCard {
  id: number;
  /** 絵柄（絵文字） */
  symbol: string;
  isFaceUp: boolean;
  isMatched: boolean;
}

export interface MemoryGameState {
  cards: MemoryCard[];
  /** めくっている途中のカードのid（0〜2枚） */
  flippedIds: number[];
  /** めくった回数（2枚めくって1手） */
  moves: number;
  isCleared: boolean;
}

/** 画面の種類 */
export type Screen = 'profiles' | 'profileEdit' | 'start' | 'level' | 'quiz' | 'reward' | 'settings';
