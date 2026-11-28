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
  /** つり・サッカーの最高記録 */
  best: BestScores;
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
export type Screen =
  | 'profiles'
  | 'profileEdit'
  | 'start'
  | 'level'
  | 'quiz'
  | 'rewardSelect' // どれで あそぶ？
  | 'reward' // ごほうびゲーム中（どのゲームかは AppState.rewardGame）
  | 'settings';

/** ごほうびゲームの種類 */
export type RewardGame = 'memory' | 'fishing' | 'soccer' | 'burger';

/** 最高記録を残すゲーム */
export type ScoredGame = 'fishing' | 'soccer';

/** なまえごとの最高記録（記録がないときは0） */
export type BestScores = Record<ScoredGame, number>;

/** つりの魚（位置は池の幅・高さを1とした割合） */
export interface Fish {
  id: number;
  /** 絵柄（FISH_SYMBOLS のどれか） */
  symbol: string;
  /** 泳ぐ深さの段（FISH_LANES_Y の番号） */
  lane: number;
  /** 横の位置（池の左端0〜右端1。魚の中心） */
  x: number;
  /** 1：右へ、-1：左へ */
  direction: 1 | -1;
  /** 1秒あたりに進む距離 */
  speed: number;
}

export interface FishingState {
  /** ready：スタート前、playing：あそんでいる、finished：おわり */
  phase: 'ready' | 'playing' | 'finished';
  fish: Fish[];
  /** 釣れた数 */
  caught: number;
  /** のこり時間（ミリ秒） */
  remainingMs: number;
  /** 「にげられた」あとの、タップできない残り時間（ミリ秒） */
  cooldownMs: number;
  /** 直前のタップの結果（表示用） */
  lastResult: 'caught' | 'missed' | null;
  /** 次に作る魚のid */
  nextId: number;
}

/** ゴールの横の場所（0：ひだり、1：まんなか、2：みぎ） */
export type GoalColumn = 0 | 1 | 2;
/** ゴールの縦の場所（0：うえ、1：した） */
export type GoalRow = 0 | 1;

export interface SoccerState {
  /** aiming：ねらっている、result：結果を表示中、finished：5回おわった */
  phase: 'aiming' | 'result' | 'finished';
  /** いま何回目か（0から数える） */
  kickIndex: number;
  /** キーパーの中心の横の位置（ゴールの左端0〜右端1） */
  keeperX: number;
  keeperDirection: 1 | -1;
  /** 1回ごとの結果（true：ゴール） */
  results: boolean[];
  /** 直前のキック（表示用） */
  lastShot: { column: GoalColumn; row: GoalRow; scored: boolean } | null;
  /** 結果を表示している残り時間（ミリ秒） */
  resultMs: number;
}

/** ハンバーガーにはさむ具 */
export type Topping = 'cheese' | 'lettuce' | 'tomato';
/** ジュースの種類 */
export type Drink = 'orange' | 'apple' | 'grape';
/** 焼く（揚げる）もの */
export type CookItem = 'bun' | 'patty' | 'potato';
/** 焼け具合 */
export type CookStage = 'raw' | 'done' | 'burnt';

/** お客さんの注文（ハンバーガーは必ず入る） */
export interface BurgerOrder {
  /** お客さんの顔（絵文字） */
  customer: string;
  /** はさむ具（0〜2つ。TOPPINGS の順に並べる） */
  toppings: Topping[];
  potato: boolean;
  drink: Drink;
}

/** 調理器具1つ分 */
export interface Cooker {
  cooking: boolean;
  /** 焼き始めてからの時間（ミリ秒） */
  elapsedMs: number;
}

/** トレーにのっているもの */
export interface Tray {
  bun: boolean;
  patty: boolean;
  /** はさんだ具（TOPPINGS の順に並べる） */
  toppings: Topping[];
  potato: boolean;
  drink: Drink | null;
}

/** 渡したときに違っていたところ */
export type HandOverProblem =
  | 'noBun'
  | 'noPatty'
  | 'toppings'
  | 'noPotato'
  | 'extraPotato'
  | 'noDrink'
  | 'wrongDrink';

/** 画面に出す一言 */
export type ShopMessage =
  | { kind: 'notYet' | 'burnt' | 'good'; item: CookItem }
  | { kind: 'wrong'; problem: HandOverProblem }
  | { kind: 'thanks' };

export interface BurgerShopState {
  /** お客さん2人分の注文 */
  orders: BurgerOrder[];
  /** いま注文しているお客さん（0から数える） */
  orderIndex: number;
  cookers: Record<CookItem, Cooker>;
  tray: Tray;
  message: ShopMessage | null;
  /** メッセージが変わるたびに増やす（表示のアニメーションをやり直すため） */
  messageId: number;
  /** serving：お店をしている、cleared：2人に渡せた */
  phase: 'serving' | 'cleared';
}
