# Design Document

## Overview
スマートフォンとiPadのブラウザで動作する、サーバー不要のシングルページWebアプリ（PWA）として構築する。出題・正誤判定・ポイント管理などのロジックは画面から独立した純粋なTypeScriptモジュールとし、React製の画面がそれらを呼び出す。データ（なまえごとのポイント）は端末のlocalStorageにのみ保存し、静的ファイルとしてHTTPS配信することで「ホーム画面に追加」とオフライン動作に対応する。

### 技術スタック
| 用途 | 採用技術 | 備考 |
|---|---|---|
| 言語 | TypeScript 5系 | `strict` モード |
| 画面 | React 18系 | 画面遷移はルーターを使わず、アプリ内の状態で切り替える |
| ビルド・開発サーバー | Vite 6系 | `npm run dev` で起動。同じWi-Fi内のスマホから確認できるよう `--host` を付ける |
| テスト | Vitest 3系 + @testing-library/react + jsdom | `npm test` で実行 |
| PWA | vite-plugin-pwa（Workbox） | マニフェスト生成、Service Workerによるオフライン対応 |
| スタイル | プレーンCSS（CSS Modules） | 外部UIライブラリは使わない |
| 配信 | GitHub Pages（GitHub Actionsで自動デプロイ） | 無料・HTTPS対応。PWAにはHTTPSが必須 |

※ 具体的なバージョンは環境構築タスクでインストールした時点のものを `package.json` に固定し、以後はユーザーの合意なしに変更しない。

## Architecture
### High-Level Architecture
```mermaid
graph TD
    User[子供 / 保護者<br/>スマホ・iPad] -->|タップ| UI

    subgraph UI[画面層 React]
        App[App<br/>画面の切り替え・全体状態]
        ProfileSelect[ProfileSelectScreen<br/>だれが つかう？]
        ProfileEdit[ProfileEditScreen<br/>なまえを作る・かえる]
        StartScreen[StartScreen<br/>たしざん/ひきざん選択]
        LevelScreen[LevelSelectScreen<br/>レベル選択・ポイント表示]
        QuizScreen[QuizScreen<br/>問題・数字パッド・判定表示]
        RewardSelect[RewardSelectScreen<br/>どれで あそぶ？]
        RewardScreen[RewardGameScreen<br/>えあわせゲーム]
        FishingScreen[FishingScreen<br/>つり]
        SoccerScreen[SoccerScreen<br/>サッカー PK]
        BurgerScreen[BurgerShopScreen<br/>ハンバーガーやさん]
        AnimHook[useAnimationFrame<br/>動きの時間を進める]
        SettingsScreen[SettingsScreen<br/>なまえの変更・削除、ポイントリセット]
        NumberPad[NumberPad]
        PointGauge[PointGauge]
    end

    subgraph Logic[ロジック層 純粋なTypeScript]
        Generator[ProblemGenerator<br/>レベル別の出題規則]
        Session[QuizSession<br/>回答・判定・3回ミス処理]
        Points[PointService<br/>加算・20pt消費]
        Profiles[ProfileService<br/>なまえの追加・変更・削除]
        Memory[MemoryGame<br/>カード配置・めくり・判定]
        Fishing[FishingGame<br/>魚の動き・釣れたか判定・タイマー]
        Soccer[SoccerGame<br/>キーパーの動き・ゴール判定]
        Burger[BurgerShop<br/>注文・焼け具合・渡したときの判定]
        Rng[Rng<br/>乱数の元 差し替え可能]
    end

    subgraph Infra[基盤層]
        Storage[PointStorage<br/>localStorageの読み書き・旧版データの引き継ぎ]
        SW[Service Worker<br/>オフラインキャッシュ]
    end

    App --> ProfileSelect & ProfileEdit & StartScreen & LevelScreen & QuizScreen & RewardSelect & RewardScreen & FishingScreen & SoccerScreen & BurgerScreen & SettingsScreen
    QuizScreen --> NumberPad
    LevelScreen --> PointGauge
    QuizScreen --> PointGauge
    QuizScreen --> Session
    Session --> Generator
    Generator --> Rng
    Memory --> Rng
    RewardScreen --> Memory
    FishingScreen --> Fishing & AnimHook
    SoccerScreen --> Soccer & AnimHook
    BurgerScreen --> Burger & AnimHook
    Burger --> Rng
    Fishing --> Rng
    Soccer --> Rng
    App --> Points & Profiles
    App --> Storage
    Storage --> LS[(localStorage)]
    SW -.->|アプリ本体をキャッシュ| UI
```

### System Components
| コンポーネント | 層 | 説明 |
|---|---|---|
| Rng | ロジック | 0以上1未満の乱数を返す関数。本番は `Math.random`、テストでは種（シード）付きの乱数に差し替える |
| ProblemGenerator | ロジック | 計算の種類とレベルを受け取り、条件を満たす問題を1問作る |
| QuizSession | ロジック | 1問ごとの回答状況（ミス回数、正解・答え表示）を管理し、正誤を判定する |
| PointService | ロジック | ポイントの加算、ごほうびゲームの可否判定と20ポイント消費、リセットを行う |
| ProfileService | ロジック | なまえの入力チェック、なまえの追加・変更・削除、なまえごとのポイントの書き換えを行う |
| MemoryGame | ロジック | えあわせゲームのカード配置、めくる操作、ペア判定、クリア判定を行う |
| FishingGame | ロジック | つりの魚の動き、タップしたときに釣れたかの判定、60秒のタイマーを行う。時間（ミリ秒）を渡して状態を進める |
| SoccerGame | ロジック | PKのキーパーの動き、ゴールの判定、5回の進行を行う。時間（ミリ秒）を渡して状態を進める |
| BurgerShop | ロジック | ハンバーガーやさんの注文作り、焼け具合の変化、トレーへののせ方、渡したときの判定を行う。時間（ミリ秒）を渡して状態を進める |
| useAnimationFrame | 画面 | `requestAnimationFrame` で毎フレーム呼ばれ、前のフレームからの経過時間を渡すReactのフック。つり・サッカーの画面が使う |
| PointStorage | 基盤 | なまえとポイントをlocalStorageに保存・読み込みする。旧版（なまえ機能の前）のポイントを引き継ぐ。使えない環境では端末メモリ上で代用する |
| Service Worker | 基盤 | vite-plugin-pwaが生成。アプリのファイルをキャッシュし、オフラインで起動できるようにする |
| App | 画面 | 現在の画面・計算の種類・レベル・保存データ（なまえとポイント）・いま選んでいるなまえを持ち、各画面を切り替える |
| 各Screen / NumberPad / PointGauge | 画面 | 表示と操作の受付だけを担当し、判断はロジック層に任せる |

## Components and Interfaces
### Core Interfaces
```typescript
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
  | 'answering'  // 回答中
  | 'correct'    // 正解した
  | 'revealed';  // 3回間違えて答えを表示した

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

/** 保存するデータ */
export interface SavedData {
  /** データ形式の版（なまえ機能で 1 → 2 に上げた） */
  version: 2;
  /** 作った順に並べる（最大 MAX_PROFILES 件） */
  profiles: Profile[];
  /** 旧版（version 1）から引き継いだポイント。次に作ったなまえに渡して0にする */
  carryOverPoints: number;
}

/** なまえの入力の間違い */
export type NameError = 'empty' | 'tooLong';

/** ごほうびゲームの種類 */
export type RewardGame = 'memory' | 'fishing' | 'soccer' | 'burger';

/** 最高記録を残すゲーム */
export type ScoredGame = 'fishing' | 'soccer';

/** なまえごとの最高記録（記録がないときは0） */
export type BestScores = Record<ScoredGame, number>;

/** つりの魚 */
export interface Fish {
  id: number;
  /** 絵柄（FISH_SYMBOLS のどれか） */
  symbol: string;
  /** 泳ぐ深さの段（0〜FISH_COUNT-1。FISH_LANES_Y の番号） */
  lane: number;
  /** 横の位置（池の左端0〜右端1。魚の中心） */
  x: number;
  /** 1：右へ、-1：左へ */
  direction: 1 | -1;
  /** 1秒あたりに進む距離（池の幅を1とする） */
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

/** ゴールの横の場所（0：ひだり、1：まんなか、2：みぎ）と縦の場所（0：うえ、1：した） */
export type GoalColumn = 0 | 1 | 2;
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
export type HandOverProblem = 'noBun' | 'noPatty' | 'toppings' | 'noPotato' | 'extraPotato' | 'noDrink' | 'wrongDrink';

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
  | 'profiles' | 'profileEdit' | 'start' | 'level' | 'quiz'
  | 'rewardSelect' // どれで あそぶ？
  | 'reward'       // ごほうびゲーム中（どのゲームかは AppState.rewardGame）
  | 'settings';
```

### 定数
```typescript
export const MAX_MISTAKES = 3;          // 3回間違えると答えを表示
export const REWARD_COST = 20;          // ごほうびゲーム1回のポイント
export const MEMORY_PAIRS = 8;          // えあわせのペア数（16枚）
export const MEMORY_SYMBOLS = ['🍎', '🐶', '🚗', '⭐', '🐱', '🌻', '🍙', '🐟'];
export const STORAGE_KEY = 'keisan:v2';
export const LEGACY_STORAGE_KEY = 'keisan:v1'; // なまえ機能の前の版。読み込みだけに使う
export const MAX_PROFILES = 5;          // なまえは5つまで
export const MAX_NAME_LENGTH = 8;       // なまえは8文字まで
export const PROFILE_ICONS = ['🐶', '🐱', '🐰', '🐻', '🐼', '🐸', '🐧', '🦁'];

// つり（位置は池の幅・高さを1とした割合）
export const FISHING_DURATION_MS = 60_000;      // 60秒
export const FISHING_MISS_COOLDOWN_MS = 500;    // にげられたあと0.5秒はタップできない
export const FISH_COUNT = 3;                    // 池にいる魚の数（1段に1匹）
export const FISH_LANES_Y = [0.3, 0.55, 0.8];   // 魚が泳ぐ深さ（糸はいちばん深い段まで垂れる）
export const FISH_SPEED_RANGE = [0.12, 0.3];    // 魚の速さ（1秒あたり）
export const FISH_CATCH_RANGE = 0.07;           // 魚の中心と糸（x = 0.5）の横の距離がこれ以下なら釣れる
export const FISH_SYMBOLS = ['🐟', '🐠', '🐡'];

// サッカー（位置はゴールの幅を1とした割合）
export const SOCCER_KICKS = 5;
export const SOCCER_KEEPER_SPEEDS = [0.3, 0.4, 0.5, 0.6, 0.7]; // 1回目〜5回目のキーパーの速さ（1秒あたり）
export const SOCCER_KEEPER_HALF_WIDTH = 1 / 6;  // キーパーの幅はゴールの3分の1
export const SOCCER_COLUMN_X = [1 / 6, 1 / 2, 5 / 6]; // ひだり・まんなか・みぎ の中心
export const SOCCER_SAVE_DISTANCE = 0.25;       // ねらった場所とキーパーの中心の距離がこれ未満なら、とめられる
export const SOCCER_RESULT_MS = 1200;           // 結果を表示する時間

// ハンバーガーやさん
export const BURGER_CUSTOMERS = 2;              // 1回のゲームのお客さんの数
export const BURGER_MAX_TOPPINGS = 2;           // はさむ具は0〜2つ
export const BURGER_POTATO_RATE = 0.6;          // ポテトを注文する割合
export const TOPPINGS = ['cheese', 'lettuce', 'tomato'];
export const DRINKS = ['orange', 'apple', 'grape'];
export const CUSTOMER_FACES = ['👦', '👧', '👴', '👵', '👩', '👨'];
// 焼き始めてから「こんがり」になるまでと、「こげた」になるまでの時間（こんがりは約4秒続く）
export const COOK_TIMES = {
  bun: { doneMs: 2000, burntMs: 6000 },
  patty: { doneMs: 3000, burntMs: 7000 },
  potato: { doneMs: 3000, burntMs: 7000 },
};
```

### Rng
**Responsibilities:**
- 出題とカード配置に使う乱数を一か所から提供し、テストで結果を再現できるようにする。

**Key Methods:**
- `defaultRng: Rng` — `Math.random` をそのまま使う。
- `createSeededRng(seed: number): Rng` — 種から同じ並びの乱数を作る（mulberry32方式）。テスト専用。
- `randomInt(rng: Rng, min: number, max: number): number` — min以上max以下の整数を返す補助関数。

### ProblemGenerator
**Responsibilities:**
- レベル1〜7それぞれの出題規則（requirements.md 要件3〜7）を `LevelDefinition` として持つ。
- 引き算の答えが負にならないこと、レベル2以上では答えが1以上になることを保証する。
- 新しいレベルを追加するときは、`LEVELS` に定義を1つ追加するだけで済むようにする（要件17）。

**Key Methods:**
- `generateProblem(operation: Operation, level: Level, rng?: Rng): Problem`
- `getLevelDefinition(level: Level): LevelDefinition`
- `LEVELS: readonly LevelDefinition[]`

**レベルごとの作り方（記号：`d` = 桁数、`p = 10^(d-1)`、`x₁` = 一番上の桁、`x₂` = 2番目の桁）**

試しに作って条件に合わなければ作り直す方式ではなく、条件を満たす数字を直接選ぶ方式を基本とする。これにより、作り直しが止まらない心配をなくす。

| レベル | たしざん | ひきざん |
|---|---|---|
| 1 | `a, b ∈ [1,9]` | `a ∈ [1,9]`, `b ∈ [1,a]`（答え0〜8） |
| 2 | `d ∈ [2,5]`, `x, y ∈ [1,9]`, `a = x·p`, `b = y·p` | `d ∈ [2,5]`, `x ∈ [2,9]`, `y ∈ [1,x-1]`, `a = x·p`, `b = y·p` |
| 3 | `d ∈ [2,5]`, `a₁ ∈ [1,8]`, `b₁ ∈ [1,9-a₁]`, `a₂ ∈ [0,9]`, `b₂ ∈ [0,9-a₂]`, `a = (10a₁+a₂)·p/10` | `d ∈ [2,5]`, `a₁ ∈ [1,9]`, `b₁ ∈ [1,a₁]`, `a₂ ∈ [0,9]`, `b₂ ∈ [0,a₂]`。`a = b`（答え0）のときは選び直す |
| 4 | `d ∈ [2,5]`, `a₁, b₁ ∈ [1,9]`, `a₂, b₂ ∈ [0,9]` を選び、`a₁+b₁ ≥ 10` または `a₂+b₂ ≥ 10` のときだけ採用（条件を満たす確率が高いので選び直しは少ない） | `d ∈ [2,5]`, `a₁ ∈ [2,9]`, `b₁ ∈ [1,a₁-1]`, `a₂ ∈ [0,8]`, `b₂ ∈ [a₂+1,9]`（2番目の桁で必ず繰り下がり、答えは必ず1以上） |
| 5〜7 | `d = 3,4,5`, `a, b ∈ [10^(d-1), 10^d − 1]` | 同じ範囲から2つ選び、`a = b` なら選び直す。大きい方を `left` にする |

- 上の表で「選び直す」場合は、最大1000回で打ち切って例外を投げる。テストで、実際には打ち切りが起きないことを確認する。
- レベル4のひきざんでは、一番上の桁で繰り下がると答えが負になるため、繰り下がりは2番目の桁だけで起こる。

**答えの最大桁数（`maxAnswerDigits`）**

| レベル | 1 | 2 | 3 | 4 | 5 | 6 | 7 |
|---|---|---|---|---|---|---|---|
| たしざん | 2 | 6 | 5 | 6 | 4 | 5 | 6 |
| ひきざん | 1 | 5 | 5 | 5 | 3 | 4 | 5 |

### QuizSession
**Responsibilities:**
- 1問ごとの入力・判定・ミス回数を管理する（要件8, 9）。
- 状態を直接書き換えず、常に新しい状態を返す（React の `useReducer` から使いやすくするため）。

**Key Methods:**
- `startQuiz(operation: Operation, level: Level, rng?: Rng): QuizState`
- `inputDigit(state: QuizState, digit: number): QuizState` — 最大桁数を超える入力や、先頭の余分な0（例：「05」）は受け付けない。
- `deleteDigit(state: QuizState): QuizState`
- `submitAnswer(state: QuizState): SubmitResult` — 入力が空なら何もしない。正解なら `status: 'correct'` とし、`earnedPoints` にレベルの数を入れる。不正解なら `mistakes` を1増やし、3回目なら `status: 'revealed'`（ポイント0）とする。
- `nextProblem(state: QuizState, rng?: Rng): QuizState` — 同じ種類・同じレベルで新しい問題にする。

### PointService
**Responsibilities:**
- ポイントの加算・消費・リセットを一か所で行い、変更のたびに保存する（要件10, 11, 15）。

**Key Methods:**
- `loadPoints(storage: PointStorage): number`
- `addPoints(current: number, earned: number): number`
- `canPlayReward(points: number): boolean` — `points >= REWARD_COST`
- `consumeRewardCost(points: number): number` — 20未満で呼ばれたらエラー。20引いた値を返す。
- `pointsUntilReward(points: number): number` — 「あと○ポイント」表示用。20以上なら0。
- `resetPoints(): number` — 0を返す。

### ProfileService
**Responsibilities:**
- なまえの入力チェックと、なまえの追加・変更・削除、なまえごとのポイントの書き換えを一か所で行う（要件19）。
- QuizSession と同じく、データを直接書き換えず、常に新しい `SavedData` を返す。

**Key Methods:**
- `normalizeName(raw: string): string` — 前後の空白を除く。
- `validateName(raw: string): NameError | null` — 空白を除いて0文字なら `'empty'`、9文字以上なら `'tooLong'`。文字数は絵文字も1文字と数える（`Array.from` で数える）。
- `canAddProfile(data: SavedData): boolean` — `profiles.length < MAX_PROFILES`
- `addProfile(data, name, icon): { data: SavedData; id: number }` — 新しいidは「いまある最大のid + 1」（最初は1）。ポイントは `carryOverPoints` から始め、`carryOverPoints` は0にする。上限を超える・なまえが正しくない場合はエラー。
- `updateProfile(data, id, name, icon): SavedData` — なまえとマークだけを変える。ポイントは変えない。
- `deleteProfile(data, id): SavedData`
- `updateProfilePoints(data, id, update: (points: number) => number): SavedData` — ポイントの加算・消費・リセットに使う。
- `findProfile(data, id): Profile | undefined`
- `recordBestScore(data, id, game, score): SavedData` — `score` がいまの記録より多いときだけ更新する（要件22）。
- 新しく作ったなまえの記録は `{ fishing: 0, soccer: 0 }`。
- `suggestIcon(data): string` — まだ誰も使っていない最初のマーク（すべて使われていれば先頭）。なまえを作る画面の初期値に使う。

### PointStorage
**Responsibilities:**
- `SavedData` をJSON文字列にしてlocalStorageに読み書きする（要件10-4, 14-3, 19-6）。
- 旧版のデータ（`keisan:v1` の `{"version":1,"points":N}`）があれば、`carryOverPoints: N` として読み込む（要件19-8）。
- localStorageが使えない、または保存データが壊れている場合でもアプリが止まらないようにする。
- 起動時に `navigator.storage.persist()` を呼び、ブラウザに保存データを消さないよう依頼する（対応している環境のみ）。

**Key Methods:**
- `createPointStorage(backend?: Storage): PointStorage` — 引数でlocalStorageを差し替えられる（テスト用）。
- `load(): SavedData` — 次の順で読む。
  1. `keisan:v2` があれば、形式を確かめて返す。壊れている・形式が違う場合は空のデータ `{ version: 2, profiles: [], carryOverPoints: 0 }` を返す。
  2. `keisan:v2` がなく、`keisan:v1` が正しい形式なら `{ version: 2, profiles: [], carryOverPoints: v1のpoints }` を返す。
  3. どちらもなければ空のデータを返す。
  - `keisan:v1` は消さずに残す（`keisan:v2` があれば読まないため、二重に引き継ぐことはない）。
- 各なまえの `best` がない（記録の機能を入れる前のデータ）場合は `{ fishing: 0, soccer: 0 }` として読み込む（要件22-5）。
- `save(data: SavedData): boolean` — 書き込みに失敗したら `false` を返し、以後は端末メモリ上で保持する。
- `isPersistent(): boolean` — 端末内に保存できているか（画面に注意を出すかどうかに使う）。

### MemoryGame
**Responsibilities:**
- 8種類の絵柄を2枚ずつ、計16枚のカードをシャッフルして並べる（要件11）。
- 2枚めくったときの一致判定、全ペア一致でのクリア判定を行う。

**Key Methods:**
- `createMemoryGame(rng?: Rng): MemoryGameState` — Fisher–Yates法でシャッフルする。
- `flipCard(state: MemoryGameState, cardId: number): MemoryGameState` — すでに表のカード・そろったカード・3枚目はめくれない。2枚目をめくったら `moves` を1増やし、一致すれば `isMatched` にする。
- `resolveMismatch(state: MemoryGameState): MemoryGameState` — 一致しなかった2枚を裏に戻す。画面側で約1秒待ってから呼ぶ。
- `isCleared(state: MemoryGameState): boolean`

### FishingGame
**Responsibilities:**
- つりの魚の動き、釣れたかの判定、60秒のタイマーを行う（要件20）。画面から独立した純粋な関数とし、経過時間（ミリ秒）と乱数を渡して新しい状態を返す。

**Key Methods:**
- `createFishingGame(rng): FishingState` — `phase: 'ready'`。段ごとに1匹ずつ、ランダムな横の位置・向き・速さ（`FISH_SPEED_RANGE`）・絵柄で魚を置く。
- `startFishing(state): FishingState` — `phase: 'playing'` にする。
- `tickFishing(state, dtMs, rng): FishingState` — `playing` のときだけ進める。魚を `speed × 秒` だけ動かし、池の外（x < −0.1 または x > 1.1）に出た魚は、同じ段で反対側の端から新しい速さ・絵柄で入り直す。`remainingMs` と `cooldownMs` を減らし、`remainingMs` が0になったら `phase: 'finished'`。
- `tapFishing(state, rng): FishingState` — `playing` で `cooldownMs` が0のときだけ受け付ける。糸（x = 0.5）との横の距離が `FISH_CATCH_RANGE` 以下の魚がいれば、いちばん近い魚を釣る（`caught` + 1、`lastResult: 'caught'`、その魚は同じ段の端から入り直す新しい魚に置き換える）。いなければ `lastResult: 'missed'`、`cooldownMs = FISHING_MISS_COOLDOWN_MS`。
- 判定は横の位置だけで行う（糸はいちばん深い段まで垂れているため、どの段の魚も糸に重なりうる）。

### SoccerGame
**Responsibilities:**
- PKのキーパーの動き、ゴールの判定、5回の進行を行う（要件21）。FishingGame と同じく、経過時間を渡して新しい状態を返す。

**Key Methods:**
- `createSoccerGame(rng): SoccerState` — キーパーの位置（`SOCCER_KEEPER_HALF_WIDTH`〜`1 − SOCCER_KEEPER_HALF_WIDTH`）と向きをランダムに決める。
- `tickSoccer(state, dtMs): SoccerState`
  - `aiming`：キーパーを `SOCCER_KEEPER_SPEEDS[kickIndex] × 秒` だけ動かす。端（`SOCCER_KEEPER_HALF_WIDTH`、`1 − SOCCER_KEEPER_HALF_WIDTH`）で跳ね返る。
  - `result`：`resultMs` を減らし、0になったら次のキックへ（`kickIndex` + 1、`aiming`）。5回終わっていれば `finished`。
- `shoot(state, column, row): SoccerState` — `aiming` のときだけ受け付ける。`|SOCCER_COLUMN_X[column] − keeperX| < SOCCER_SAVE_DISTANCE` ならとめられた、そうでなければゴール。`results` に追加し、`phase: 'result'`、`resultMs = SOCCER_RESULT_MS`。キーパーは結果の表示中は止まる。
- `goalCount(state): number`

**ゴールの決まりやすさ（参考）**：キーパーは中心が 1/6〜5/6 の間を往復する。ひだり・みぎをねらうとキーパーがいる時間の約63%でゴール、まんなかは約25%でゴールになる。

### BurgerShop
**Responsibilities:**
- ハンバーガーやさんの注文作り、焼け具合の変化、トレーへののせ方、渡したときの判定を行う（要件23）。ほかのゲームと同じく、画面から独立した純粋な関数とする。

**Key Methods:**
- `createBurgerShop(rng): BurgerShopState` — お客さん2人分の注文を作る（顔は2人で重ならない）。具は0〜2つを重ならないように選び `TOPPINGS` の順に並べる。ポテトは `BURGER_POTATO_RATE` の割合で入れる。ジュースは `DRINKS` から1つ。
- `cookStage(item, elapsedMs): CookStage` — `doneMs` 未満は `raw`、`burntMs` 未満は `done`、それ以上は `burnt`。
- `startCooking(state, item)` — 焼いていない、かつトレーにまだのっていないときだけ焼き始める（`elapsedMs: 0`）。
- `tickBurgerShop(state, dtMs)` — 焼いている器具の `elapsedMs` を進める。
- `takeOut(state, item)` — 焼いている器具を押したとき。`raw` なら焼き続けて `notYet`、`done` なら焼くのをやめてトレーにのせ `good`、`burnt` なら焼くのをやめて捨て `burnt`。
- `toggleTopping(state, topping)` — 具をはさむ・外す。`selectDrink(state, drink)` — ジュースを選ぶ（ほかを選ぶと入れ替わる）。
- `clearTray(state)` — トレーを空にする（焼いている途中のものはそのまま）。
- `checkTray(order, tray): HandOverProblem | null` — 次の順で、最初に見つかった違いを返す：バンズがない → おにくがない → 具が違う → ポテトがない／頼んでいないのにある → ジュースがない／違う。
- `handOver(state)` — 合っていれば `thanks` を出し、トレーを空にして次のお客さんへ。2人目なら `phase: 'cleared'`。違っていれば `wrong` と違いを出す（トレーはそのまま）。
- `cleared` のあとは、どの操作も受け付けない。

**表示する言葉**

| メッセージ | 表示 |
|---|---|
| `notYet` | まだだよ |
| `good` | こんがり！ |
| `burnt` | こげちゃった… |
| `thanks` | ありがとう！ |
| `noBun` / `noPatty` | バンズが ないよ / おにくが ないよ |
| `toppings` | はさむ ものが ちがうよ |
| `noPotato` / `extraPotato` | ポテトが ないよ / ポテトは たのんで ないよ |
| `noDrink` / `wrongDrink` | ジュースが ないよ / ジュースが ちがうよ |

### useAnimationFrame
**Responsibilities:**
- `useAnimationFrame(callback: (dtMs: number) => void, active: boolean)` — `active` の間、`requestAnimationFrame` で毎フレーム `callback` を呼び、前のフレームからの経過時間を渡す。アプリが裏に回って戻ったときに魚が飛ばないよう、経過時間は最大100ミリ秒に抑える。

### App（画面全体）
**Responsibilities:**
- 現在の画面（`Screen`）、選んだ計算の種類・レベル、遊んでいるごほうびゲーム（`rewardGame`）、保存データ（`SavedData`）、いま選んでいるなまえのid（`currentId`）、編集中のなまえのid（`editingId`、新しく作るときは `null`）を `useReducer` で管理する。
- ポイントの加算・消費・リセットは、いま選んでいるなまえのポイントに対して行う（PointService と `updateProfilePoints` を組み合わせる）。
- 保存データが変わったら `PointStorage.save` を呼ぶ。
- ごほうびゲームは「どれで あそぶ？」画面で選び、確認ダイアログで「はい」を選んだらポイントを20消費して画面を切り替える。
- つり・サッカーが終わったら、いま選んでいるなまえの最高記録を更新する（記録より多いときだけ）。

**起動時と、なまえを消したあとの画面の決め方（要件19-1, 19-2）**

| なまえの数 | 画面 | `currentId` |
|---|---|---|
| 0 | `profileEdit`（新しく作る。「もどる」は出さない） | `null` |
| 1 | `start` | そのなまえのid |
| 2以上 | `profiles` | `null` |

**Key Methods（reducerのアクション）:**
- `SELECT_OPERATION`, `SELECT_LEVEL`, `EARN_POINTS`, `BACK_TO_LEVEL`, `BACK_TO_START`, `OPEN_SETTINGS`, `RESET_POINTS`
- `OPEN_REWARD_SELECT`（20ポイント以上のときだけ「どれで あそぶ？」へ）, `START_REWARD { game }`（20ポイント消費してゲーム画面へ）, `RECORD_SCORE { game, score }`（最高記録の更新）
- `SELECT_PROFILE`（なまえを選んでスタート画面へ）, `SWITCH_PROFILE`（「かわる」で `profiles` へ。なまえが1つでも表示する）
- `OPEN_NEW_PROFILE`, `OPEN_EDIT_PROFILE`, `SAVE_PROFILE`（新しく作ったらそのなまえでスタート画面へ、変更したら設定画面へ）, `CANCEL_EDIT_PROFILE`, `DELETE_PROFILE`（消したら上の表で画面を決め直す）
- いま選んでいるなまえがない状態で `start` 以降の画面になった場合は、`profiles` 画面を表示する（念のための安全策）。

### StartScreen / LevelSelectScreen / QuizScreen / RewardGameScreen / SettingsScreen
**Responsibilities:**
- ProfileSelectScreen：「だれが つかう？」の見出し、なまえのボタン（マークとなまえ）、上限未満なら「＋ ふやす」ボタン（要件19）。
- ProfileEditScreen：「なまえを つくろう」または「なまえを かえる」の見出し、なまえの入力欄（`<input type="text">`）、マーク8種類のボタン（選んだものは `aria-pressed`）、「できた」ボタン（`validateName` が通るまで押せない。9文字以上のときは「8もじまでに してね」と表示）、「もどる」ボタン（なまえが0のときは出さない）。入力欄の文字は16px以上にする（iPhoneで入力時に画面が拡大されないようにするため）。
- StartScreen：上部に、いま選んでいるなまえとマーク、「かわる」ボタン。「たしざん」「ひきざん」の大きなボタン2つ。設定への入り口は右下に小さく置く（要件1, 15, 19）。
- LevelSelectScreen：レベル1〜7のボタン（例とポイント数を表示）、ポイントゲージ、ごほうびゲームボタン（押すと「どれで あそぶ？」へ。確認はゲームを選んだあとに出す）（要件2, 10, 11）。
- RewardSelectScreen：「どれで あそぶ？」の見出し、「もどる」、えあわせ・つり・サッカー・ハンバーガーやさんの大きなボタン（つり・サッカーには記録があれば「さいこう ○ひき」「さいこう ○かい」）、選んだあとの確認ダイアログ（要件11, 22）。
- QuizScreen：問題を1行で表示、入力欄（文字入力キーボードを出さないよう、`<input>` ではなく表示専用の要素にする）、NumberPad、正解・不正解・答えの表示、「つぎのもんだい」「もどる」ボタン（要件8, 9）。
- RewardGameScreen：4列×4行のカード、手数、クリア表示、「けいさんにもどる」ボタン（要件11）。
- FishingScreen：「けいさんにもどる」、のこり時間と釣れた数、池（全体を1つの大きなボタンにし、タップで `tapFishing`）、真ん中の釣り竿・糸・針、泳ぐ魚（向きに合わせて左右反転）、「つれた！」「にげられた…」の表示、スタート前の「スタート」ボタン、終わったときの「○ひき つれたよ！」（記録更新なら「さいこう きろく！」）と「けいさんにもどる」（要件20, 22）。
- SoccerScreen：「けいさんにもどる」、「○かいめ / 5」とゴールの数、ゴールと動くキーパー、ゴールを6つに分けたボタン（「ひだり うえ」など。押すと `shoot`）、ボールがねらった場所へ飛ぶ動き、「ゴール！」「とめられた！」の表示、終わったときの「5かい中 ○かい ゴール！」（記録更新なら「さいこう きろく！」）と「けいさんにもどる」（要件21, 22）。
- BurgerShopScreen：「けいさんにもどる」、「○人め / 2」、お客さんの顔と注文の吹き出し（絵文字と短い言葉）、メッセージ、トースター・てっぱん・フライヤーのボタン（中身の絵文字の色が焼け具合で変わり、「こんがり」の範囲に色を付けた進み具合のバーを表示。トレーにのせたあとは押せない）、具（🧀🥬🍅）とジュース（🍊🍎🍇）のボタン（選んだものは `aria-pressed`）、トレー、「やりなおし」「わたす」ボタン、クリアの表示（要件23）。縦向きでは上から「お客さん → 調理器具 → 具とジュース → トレーとボタン」と並べ、横向きでは左右2列に分ける。
- つり・サッカーの画面は、ゲームが終わったときに一度だけ `onFinish(score)` を呼ぶ。「さいこう きろく！」は、画面を開いたときの記録（props の `best`）より多く、かつ1以上のときに表示する。
- SettingsScreen：いま選んでいるなまえとそのポイント、「なまえを かえる」ボタン、「ポイントをリセット」ボタンと確認、「なまえを けす」ボタンと確認（「○○を けす？ ポイントも きえます」）（要件15, 19）。

**Key Methods:**
- 各画面は `props` で状態と操作用の関数を受け取るだけとし、ロジックを持たない。

### NumberPad / PointGauge
**Responsibilities:**
- NumberPad：3列×4行（1〜9、けす、0、こたえる）。各ボタンは縦横56px以上。押したら即座に反応する（要件8, 12, 13）。
- PointGauge：「いま ○ポイント」と、20ポイントまでの進み具合を棒で表示する。20以上のときは満タン表示にする（要件10）。

### スマホ・iPad対応（要件12, 18）
- `index.html` の viewport を `width=device-width, initial-scale=1, viewport-fit=cover` とし、iPhoneのノッチ部分は `env(safe-area-inset-*)` で余白を取る。
- ボタンに `touch-action: manipulation`（ダブルタップでの拡大を防ぐ）と `user-select: none`（文字選択を防ぐ）を指定する。ただし、なまえの入力欄には `user-select: text` を指定する（iPhoneで文字を入力できなくなるのを防ぐため）。
- 文字の大きさは `clamp()` で画面幅に合わせて変え、5桁どうしの問題（例：`23456 + 23456 = ?`）が幅360pxでも1行に収まるようにする。
- 縦向きでは上下に、横向き（iPad）では問題と数字パッドを左右に並べる（CSSメディアクエリ `orientation`）。
- PWAのマニフェスト：`name: "けいさん"`, `display: "standalone"`, アイコン 192px・512px。iOS向けに `apple-touch-icon`（180px）と `apple-mobile-web-app-capable` を設定する。

## Data Models
### Database Schema
データベースは使わない（サーバーを持たないため）。代わりに、端末のlocalStorageに次の1件だけを保存する。

| キー | 値（JSON） | 例 |
|---|---|---|
| `keisan:v2` | `SavedData` | `{"version":2,"profiles":[{"id":1,"name":"たろう","icon":"🐶","points":27,"best":{"fishing":8,"soccer":4}},{"id":2,"name":"はなこ","icon":"🐰","points":5,"best":{"fishing":0,"soccer":0}}],"carryOverPoints":0}` |
| `keisan:v1`（旧版・読み込みのみ） | `{ version: 1, points }` | `{"version":1,"points":27}` |

- 読み込み時に次を確かめ、1つでも違えば空のデータとして扱う：`version === 2`、`profiles` が配列で `MAX_PROFILES` 件以下、各なまえの `id` が1以上の整数で重ならない、`name` が `validateName` を通り前後に空白がない、`icon` が文字列、`points` が0以上の整数、`best` がある場合は `fishing`・`soccer` が0以上の整数（`soccer` は `SOCCER_KICKS` 以下）、`carryOverPoints` が0以上の整数。
- 旧版 `keisan:v1` は、`version === 1` かつ `points` が0以上の整数のときだけ引き継ぐ。
- 将来データ形式を変えるときは `version` を上げ、古い形式からの変換処理を `PointStorage` に追加する。
- **iPhone・iPadの注意点**：Safariは、しばらく開かれていないサイトのデータを消すことがある。ホーム画面に追加して使うと消えにくいため、保護者にはホーム画面への追加をすすめる（README に記載）。

### File Storage Structure
```
keisan/
├── index.html                  # viewport・iOS用metaタグ
├── package.json
├── tsconfig.json
├── vite.config.ts              # vite-plugin-pwa・Vitestの設定
├── public/
│   └── icons/                  # PWAアイコン（180, 192, 512px）
├── src/
│   ├── main.tsx                # 起動処理・Service Worker登録
│   ├── App.tsx                 # 画面切り替えと全体状態
│   ├── app/
│   │   └── appReducer.ts       # Appのreducerとアクション
│   ├── logic/                  # 画面に依存しない純粋なロジック
│   │   ├── types.ts            # Core Interfaces
│   │   ├── constants.ts
│   │   ├── rng.ts
│   │   ├── levels.ts           # LEVELS（レベル1〜7の定義）
│   │   ├── problemGenerator.ts
│   │   ├── quizSession.ts
│   │   ├── pointService.ts
│   │   ├── profileService.ts   # なまえの追加・変更・削除
│   │   ├── memoryGame.ts
│   │   ├── fishingGame.ts      # つり
│   │   ├── soccerGame.ts       # サッカー（PK）
│   │   └── burgerShop.ts       # ハンバーガーやさん
│   ├── hooks/
│   │   └── useAnimationFrame.ts
│   ├── storage/
│   │   └── pointStorage.ts
│   ├── screens/
│   │   ├── ProfileSelectScreen.tsx
│   │   ├── ProfileEditScreen.tsx
│   │   ├── StartScreen.tsx
│   │   ├── LevelSelectScreen.tsx
│   │   ├── QuizScreen.tsx
│   │   ├── RewardSelectScreen.tsx
│   │   ├── RewardGameScreen.tsx
│   │   ├── FishingScreen.tsx
│   │   ├── SoccerScreen.tsx
│   │   ├── BurgerShopScreen.tsx
│   │   └── SettingsScreen.tsx
│   ├── components/
│   │   ├── NumberPad.tsx
│   │   ├── PointGauge.tsx
│   │   └── ConfirmDialog.tsx
│   └── styles/
│       └── global.css
├── tests/                      # src と同じ構成でテストを置く
│   ├── logic/
│   ├── storage/
│   └── screens/
└── .github/workflows/
    └── deploy.yml              # GitHub Pagesへの自動デプロイ
```

## Error Handling
| 場面 | 起こりうること | 対処 |
|---|---|---|
| ポイントの読み込み | localStorageが使えない（プライベートブラウズなど）、データが壊れている | 0ポイントで始め、アプリは止めない。保存できない場合は設定画面に「このままでは ポイントが のこりません」と表示する |
| なまえの入力 | 空、9文字以上、6つ目を作ろうとする | 「できた」ボタンを押せなくし、9文字以上のときは「8もじまでに してね」と表示する。6つ目は「＋ ふやす」を出さない。`addProfile` でも確認してエラーにする |
| なまえの選択 | いま選んでいるなまえが見つからない（消した直後など） | 「だれが つかう？」画面（なまえが0なら作る画面）を表示する |
| ポイントの保存 | 容量不足・書き込み禁止 | `save` が `false` を返し、端末メモリ上で保持を続ける。画面は止めない |
| 出題 | 選び直しが1000回を超える（設計上は起きない） | 例外を投げ、画面側でつかまえて同じレベルの問題を作り直す。テストで起きないことを確認する |
| 答えの入力 | 数字以外、桁数オーバー、先頭の余分な0 | 数字パッドしかないため数字以外は入らない。桁数オーバーと先頭0は `inputDigit` で無視する |
| ボタンの連打 | 「こたえる」の二重送信、カードの3枚めくり | 正解・答え表示のあとは `submitAnswer` を受け付けない。カードは2枚めくった時点で、裏に戻すまで次をめくれない |
| つり・サッカーの連打 | 連打で釣れる、1回のキックで2回判定される | つりは「にげられた」あと0.5秒受け付けない。サッカーは `aiming` 以外で `shoot` を受け付けない |
| アプリが裏に回る | 戻ったときに大きな時間が一度に進む | `useAnimationFrame` で1フレームの経過時間を最大100ミリ秒に抑える（裏に回っている間はタイマーも止まる） |
| ごほうびゲーム | 20ポイント未満で開始操作 | ボタンを押せなくする。`consumeRewardCost` でも確認してエラーにする |
| 画面の予期しないエラー | Reactの表示中のエラー | 全体をエラーバウンダリで囲み、「もういちど ひらいてね」と「さいしょから」ボタンを表示する。ポイントは消さない |
| アプリの更新 | 古い版がキャッシュに残る | vite-plugin-pwa の `registerType: 'autoUpdate'` で、次に起動したときに新しい版を使う |

## Testing Strategy
### 単体テスト（Vitest）
- **ProblemGenerator**：各レベル×たしざん/ひきざんの14通りそれぞれで、シード付き乱数を使って1000問以上作り、すべてが次を満たすことを確認する（要件16）。
  - 2つの数の桁数・形（一番上の桁だけ0以外、上2桁だけ0以外など）
  - `answer` が正しいこと（`left ± right`）
  - ひきざんの答えが0以上（レベル2以上は1以上）
  - レベル3：繰り上がり・繰り下がりがない／レベル4：少なくとも1回ある
  - 答えの桁数が `maxAnswerDigits` 以下
  - レベル2〜4で2〜5桁がすべて出題されること（偏りがないこと）
- **QuizSession**：正解でポイントがレベルと同じ数になる、1〜2回ミスのあとに正解しても満額、3回ミスで答え表示・0ポイント、空の入力・桁数オーバー・先頭0の扱い。
- **PointService**：加算、20ポイントちょうど・超え・未満での可否判定、消費後の繰り越し（27→7）。
- **PointStorage**：差し替えたStorageで保存・読み込みできる、壊れたJSON・負の値・別の版のデータは0になる、書き込み失敗時に止まらない。
- **ProfileService**：なまえのチェック（空・空白だけ・8文字ちょうど・9文字・絵文字を1文字と数える）、追加でidが重ならない、6つ目は作れない、最初のなまえに旧版のポイントが引き継がれ2つ目以降は0から、変更でポイントが変わらない、削除、ポイントの書き換えがほかのなまえに影響しない、`suggestIcon`。
- **PointStorage（なまえ機能）**：v2の保存・読み込み、v2が壊れている・形式が違う（id重複、6件以上、9文字以上のなまえなど）と空になる、v2がなくv1があれば `carryOverPoints` に引き継ぐ、v2があればv1は読まない。
- **FishingGame**：スタート前は動かない、時間を進めると魚が速さどおりに動く、池の外に出た魚が反対側から入り直す、糸に重なった魚を釣ると数が増えて魚が入れ替わる、重なっていないと「にげられた」で0.5秒タップできない、60秒で終わり終わったあとは動かない。
- **SoccerGame**：キーパーが速さどおりに動き端で跳ね返る、キックごとに速くなる、キーパーに近い場所はとめられ離れた場所はゴール、結果の表示中はキックできずキーパーも止まる、1.2秒後に次のキック、5回で終わる。
- **BurgerShop**：注文が条件どおり（2人・顔が重ならない・具0〜2つで重ならない・ジュース1つ）、焼け具合が時間で なま→こんがり→こげた と変わる、取り出したときの3通り、トレーにのせたものは焼き直せない、具の付け外し・ジュースの入れ替え・やりなおし、`checkTray` の各違い、2人に渡すとクリア、クリア後は操作を受け付けない。
- **MemoryGame**：16枚・8ペアで各絵柄がちょうど2枚、一致・不一致・3枚目を拒否・クリア判定、同じシードで同じ並びになる。

### 結合テスト（Vitest + @testing-library/react）
- たしざん選択 → レベル選択 → 数字パッドで回答 → 正解表示 → ポイント増加 → 「つぎのもんだい」までの一連の流れ。
- 3回間違えて答えが表示される流れ。
- 20ポイント貯めてごほうびゲームを開始 → ゲームを選ぶ → 確認 → ポイントが20減る → ゲームをクリア → レベル選択へ戻る流れ（えあわせ・つり・サッカー・ハンバーガーやさんそれぞれ）。
- つり・サッカーの記録が、なまえごとに保存され、記録より少ないときは更新されないこと。
- 画面を作り直しても（再読み込み相当）ポイントが残っていること。
- ポイントリセットの確認で「いいえ」を選ぶと消えないこと。
- なまえが0のとき作る画面が出て、作るとスタート画面に進み、旧版のポイントが引き継がれていること。
- なまえを2つ作り、片方で貯めたポイントがもう片方に影響しないこと。「かわる」で切り替えられること。
- 画面を作り直すと（再読み込み相当）、なまえが2つ以上なら「だれが つかう？」が出て、1つなら飛ばされること。
- 設定画面でなまえを変える・消す（確認あり）ことができること。

### パフォーマンステスト
- サーバーを持たないため負荷テストは行わない。代わりに次を確認する。
  - 本番ビルドのJavaScript合計が圧縮後200KB以下（ビルド時にサイズを確認）。
  - 問題生成1万問が100ミリ秒以内に終わる（単体テストで計測）。
  - Chrome の Lighthouse で、モバイル表示の Performance・Accessibility・PWA の評価を確認する。

### 実機確認（手動）
- 自動テストでは確認できない次の点は、iPhone（Safari）・iPad（Safari）で手動確認する。開発中は `npm run dev -- --host` で、同じWi-Fiにつないだ端末から確認する。
  - ホーム画面に追加して全画面で起動する、オフラインでも起動する
  - ダブルタップで拡大しない、計算の答えでは文字入力キーボードが出ない
  - なまえの入力欄で日本語を入力でき、入力時に画面が拡大されない
  - 縦向き・横向きでレイアウトが崩れない、5桁の問題が1行に収まる
