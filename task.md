# Implementation Plan

**状態の記号**: 🔴 未実装 / 🟢 最小実装済（テスト成功） / ✅️ リファクタリング済 / ⚠️ ブロック済
チェックボックスは ✅️ になった時点で `- [x]` にする。

## Phase 1: MVP (Minimum Viable Product)
スマホのブラウザで「計算の種類を選ぶ → レベルを選ぶ → 問題に答える → ポイントが貯まる」が一通り動き、ポイントが保存される状態を目指す。

- [x] 1. ✅️ 開発環境を作る
  - Vite の React + TypeScript テンプレートでプロジェクトを作成する（`npm create vite@latest`）
  - `tsconfig.json` を `strict: true` にする
  - Vitest・@testing-library/react・@testing-library/jest-dom・jsdom を入れ、`vite.config.ts` にテスト設定（`environment: 'jsdom'`）を追加する
  - `package.json` のスクリプトを `dev`（`vite --host`）、`build`、`preview`、`test`（`vitest run`）、`test:watch` にする
  - 入れたライブラリのバージョンを `package.json` に固定する（`^` を外す）
  - テンプレートのサンプルコードを削除し、design.md の File Storage Structure どおりにフォルダを作る
  - 動作確認用の簡単なテストを1つ書き、`npm test` が通ることを確認する
  - `.gitignore` に `node_modules`・`dist` が入っていることを確認する
  - _Requirements: 17_

- [x] 2. ✅️ 型と定数を定義する
  - `src/logic/types.ts` に design.md の Core Interfaces（`Operation`, `Level`, `Rng`, `Problem`, `LevelDefinition`, `QuizState`, `SubmitResult`, `SavedData`, `MemoryCard`, `MemoryGameState`, `Screen`）を定義する
  - `src/logic/constants.ts` に `MAX_MISTAKES = 3`, `REWARD_COST = 20`, `MEMORY_PAIRS = 8`, `MEMORY_SYMBOLS`, `STORAGE_KEY = 'keisan:v1'` を定義する
  - _Requirements: 9, 10, 11, 17_

- [x] 3. ✅️ 乱数の部品（Rng）を作る
  - テスト：同じシードなら同じ並びになる、値が0以上1未満、`randomInt` が min 以上 max 以下の整数を返し両端も出る
  - `src/logic/rng.ts` に `defaultRng`、`createSeededRng(seed)`（mulberry32方式）、`randomInt(rng, min, max)` を実装する
  - _Requirements: 16_

- [x] 4. ✅️ レベル1の出題を作る
  - テスト（たしざん・ひきざん各1000問）：2つの数が1〜9、`answer` が正しい、ひきざんの答えが0〜8
  - `src/logic/levels.ts` に `LEVELS` の土台とレベル1の `LevelDefinition`（例「3+5」「9-4」、ポイント1、最大桁数 たしざん2・ひきざん1）を作る
  - `src/logic/problemGenerator.ts` に `generateProblem` と `getLevelDefinition` を作る
  - 作り直しの上限（1000回）を超えたら例外を投げる補助関数を用意する
  - _Requirements: 3, 16, 17_

- [x] 5. ✅️ レベル2の出題を作る
  - テスト（各1000問）：桁数が2〜5で2つの数が同じ桁数、一番上の桁以外がすべて0、ひきざんの答えが1以上、2〜5桁がすべて出る
  - design.md の表どおり（ひきざんは `x ∈ [2,9]`, `y ∈ [1,x-1]`）に実装する。最大桁数 たしざん6・ひきざん5
  - _Requirements: 4, 16_

- [x] 6. ✅️ レベル3の出題を作る
  - テスト（各1000問）：桁数が2〜5で同じ桁数、上2桁より下がすべて0、各桁で繰り上がり・繰り下がりがない、ひきざんの答えが1以上
  - 桁ごとの繰り上がり・繰り下がりを数えるテスト用の補助関数を作る（レベル4のテストでも使う）
  - 最大桁数 たしざん5・ひきざん5
  - _Requirements: 5, 16_

- [x] 7. ✅️ レベル4の出題を作る
  - テスト（各1000問）：数の形はレベル3と同じ、繰り上がり・繰り下がりが少なくとも1回ある、ひきざんの答えが1以上
  - ひきざんは2番目の桁で必ず繰り下がるように作る（`a₂ ∈ [0,8]`, `b₂ ∈ [a₂+1,9]`, `a₁ ∈ [2,9]`, `b₁ ∈ [1,a₁-1]`）
  - 最大桁数 たしざん6・ひきざん5
  - _Requirements: 6, 16_

- [x] 8. ✅️ レベル5〜7の出題を作る
  - テスト（各レベル・各種類1000問）：2つの数がそれぞれ3桁・4桁・5桁、ひきざんは `left > right` で答えが1以上、答えの桁数が最大桁数以下
  - 最大桁数：レベル5 たしざん4・ひきざん3、レベル6 たしざん5・ひきざん4、レベル7 たしざん6・ひきざん5
  - 全14通りについて「答えの桁数 ≦ 最大桁数」をまとめて確認するテストを追加する
  - _Requirements: 7, 16_

- [x] 9. ✅️ 回答と判定（QuizSession）を作る
  - テスト：数字の入力・削除、最大桁数を超えた入力と先頭の余分な0を無視、空の入力では判定しない、正解でレベルと同じポイント、1〜2回ミスのあとの正解でも満額、3回ミスで `revealed`・0ポイント、正解・答え表示のあとは回答を受け付けない、`nextProblem` で同じ種類・同じレベルの新しい問題になる
  - `src/logic/quizSession.ts` に `startQuiz`, `inputDigit`, `deleteDigit`, `submitAnswer`, `nextProblem` を実装する（状態は書き換えず、新しい状態を返す）
  - _Requirements: 8, 9, 10_

- [x] 10. ✅️ ポイント計算（PointService）を作る
  - テスト：加算、20以上で遊べる・20未満で遊べない、消費して余りを繰り越す（27→7）、20未満で消費するとエラー、`pointsUntilReward`、リセットで0
  - `src/logic/pointService.ts` に実装する
  - _Requirements: 10, 11, 15_

- [x] 11. ✅️ ポイントの保存（PointStorage）を作る
  - テスト（差し替えたStorageを使用）：保存して読み込める、データがない・壊れたJSON・負の値・小数・別の版なら0ポイント、書き込みに失敗しても止まらずメモリ上で保持し `isPersistent()` が `false` になる
  - `src/storage/pointStorage.ts` に `createPointStorage` を実装する
  - 起動時に `navigator.storage.persist()` を呼ぶ（使えない環境では何もしない）
  - _Requirements: 10, 14_

- [x] 12. ✅️ 画面全体の状態管理（App・appReducer）を作る
  - テスト：`SELECT_OPERATION` → `level` 画面、`SELECT_LEVEL` → `quiz` 画面、`EARN_POINTS` でポイント加算、`BACK_TO_LEVEL`・`BACK_TO_START` で戻る
  - `src/app/appReducer.ts` に実装し、`App.tsx` で `useReducer` と画面の切り替えを行う
  - ポイントが変わったら `PointStorage.save` を呼ぶ
  - _Requirements: 1, 2, 10, 17_

- [x] 13. ✅️ 共通の部品と全体のスタイルを作る
  - テスト：NumberPad の各ボタンで対応する操作が呼ばれる、`disabled` のときは呼ばれない。PointGauge が「いま ○ポイント」と進み具合を表示し、20以上で満タンになる
  - `src/components/NumberPad.tsx`（3列×4行：1〜9、けす、0、こたえる。ボタンは縦横56px以上）
  - `src/components/PointGauge.tsx`
  - `src/styles/global.css`：`touch-action: manipulation`、`user-select: none`、`env(safe-area-inset-*)` の余白、`clamp()` による文字の大きさ
  - `index.html` の viewport を `width=device-width, initial-scale=1, viewport-fit=cover` にする
  - _Requirements: 8, 10, 12, 13_

- [x] 14. ✅️ スタート画面とレベル選択画面を作る
  - テスト：「たしざん」「ひきざん」で選んだ種類がレベル選択画面に反映される、レベル1〜7のボタンに例とポイント数が出る、すべてのレベルが押せる、「もどる」でスタート画面に戻る
  - `src/screens/StartScreen.tsx`、`src/screens/LevelSelectScreen.tsx`
  - レベルボタンの例は `LEVELS` の `example` から表示する
  - 文言はひらがな・カタカナと小学1年生で習う漢字のみにする
  - _Requirements: 1, 2, 10, 12_

- [x] 15. ✅️ 問題画面を作る
  - テスト：問題が「420 + 230 = ?」の形で出る、数字パッドで入力できる、入力が空のときは「こたえる」が押せない、正解で「せいかい！」と「+○ポイント」、不正解で「おしい！もういちど」と入力が空になる、3回ミスで答えが出る、「つぎのもんだい」で次の問題が出る、「もどる」でレベル選択に戻る
  - `src/screens/QuizScreen.tsx`
  - 入力欄は `<input>` を使わず表示専用の要素にする（文字入力キーボードを出さないため）
  - 正解・不正解の色とアニメーション（CSS）を付ける
  - _Requirements: 8, 9, 10, 12, 13_

- [x] 16. ✅️ MVPの結合テストを書き、実機で確認する
  - 結合テスト：たしざん → レベル選択 → 回答 → 正解 → ポイント増加 → つぎのもんだい の流れ、3回ミスで答えが出る流れ、画面を作り直してもポイントが残る
  - `npm run dev` で起動し、同じWi-Fiの iPhone・iPad で、表示（5桁の問題が1行に収まるか）・タップ操作・ダブルタップで拡大しないことを確認する（ユーザーに確認を依頼する）
  - _Requirements: 1, 2, 8, 9, 10, 12, 13_

## Phase 2: ごほうびゲームとポイントリセット

- [x] 17. ✅️ えあわせゲームのロジック（MemoryGame）を作る
  - テスト：16枚で各絵柄がちょうど2枚、同じシードで同じ並び、1枚目・2枚目をめくれる、2枚目で `moves` が1増える、一致したら `isMatched`、表のカード・そろったカード・3枚目はめくれない、`resolveMismatch` で裏に戻る、全ペアでクリア
  - `src/logic/memoryGame.ts` に実装する（シャッフルは Fisher–Yates法、乱数は `Rng` を使う）
  - _Requirements: 11, 16_

- [x] 18. ✅️ 確認ダイアログの部品を作る
  - テスト：メッセージと「はい」「いいえ」が出る、それぞれ対応する関数が呼ばれる
  - `src/components/ConfirmDialog.tsx`（ごほうびゲームの開始とポイントリセットで使う）
  - _Requirements: 11, 15_

- [x] 19. ✅️ ごほうびゲームの入り口を作る
  - テスト：20ポイント未満では「ごほうびゲーム」ボタンが押せず「あと○ポイント」が出る、20以上で押せる、確認で「はい」→ポイントが20減ってゲーム画面へ、「いいえ」→何も変わらない
  - レベル選択画面にボタンを追加し、20以上のときは光る演出（CSSアニメーション）を付ける
  - appReducer に `START_REWARD` を追加する（`consumeRewardCost` を使う）
  - _Requirements: 11, 10_

- [x] 20. ✅️ ごほうびゲーム画面を作る
  - テスト：16枚のカードが4列×4行で並ぶ、タップでめくれる、一致しない2枚は約1秒後に裏に戻る（偽のタイマーで確認）、全部そろうと「クリア！」と手数が出る、「けいさんにもどる」でレベル選択画面に戻る
  - `src/screens/RewardGameScreen.tsx`
  - カードの大きさはスマホの縦向きでも16枚が画面に収まるようにする
  - _Requirements: 11, 12_

- [x] 21. ✅️ 設定画面（ポイントリセット）を作る
  - テスト：スタート画面の右下の小さなボタンから設定画面に行ける、「ポイントをリセット」→確認で「はい」→0ポイント、「いいえ」→変わらない、保存できない環境では「このままでは ポイントが のこりません」と出る
  - `src/screens/SettingsScreen.tsx`、appReducer に `OPEN_SETTINGS`・`RESET_POINTS` を追加する
  - _Requirements: 15, 14_

- [x] 22. ✅️ Phase 2 の結合テストを書く
  - 20ポイント貯める → ごほうびゲーム開始 → ポイントが20減る → クリア → レベル選択に戻る の流れ
  - ポイントリセットの流れ（「いいえ」では消えない）
  - _Requirements: 10, 11, 15_

## Phase 3: スマホ・iPadのアプリ化（PWA）

- [x] 23. ✅️ アプリのアイコンを用意する
  - `public/icons/` に 180px（apple-touch-icon）・192px・512px のアイコンを作る（数字や「＋」をモチーフにした簡単な画像）
  - _Requirements: 18_

- [x] 24. ✅️ PWAの設定をする
  - vite-plugin-pwa を入れ（バージョン固定）、`vite.config.ts` に設定する：`registerType: 'autoUpdate'`、マニフェスト（`name: "けいさん"`, `short_name: "けいさん"`, `display: "standalone"`, アイコン）
  - `index.html` に `apple-touch-icon`、`apple-mobile-web-app-capable`、`apple-mobile-web-app-title` を追加する
  - `src/main.tsx` で Service Worker を登録する
  - `npm run build && npm run preview` で、マニフェストと Service Worker が出力されていることを確認する
  - _Requirements: 18, 13_

- [x] 25. ✅️ 縦向き・横向きのレイアウトを仕上げる
  - iPad の横向きでは問題と数字パッドを左右に並べる（`orientation` のメディアクエリ）
  - 幅360px・768px・1024px・1366px でレイアウトが崩れないことを確認する
  - _Requirements: 12_

- [x] 26. ✅️ 予期しないエラーへの備えを入れる
  - テスト：画面の部品でエラーが起きると「もういちど ひらいてね」と「さいしょから」ボタンが出る、ポイントは消えない、出題で例外が起きたら問題を作り直す
  - `App` 全体をエラーバウンダリで囲む
  - _Requirements: 13, 10_

## Phase 4: 公開と最終確認

- [x] 27. ✅️ GitHub Pages への自動公開を設定する
  - `.github/workflows/deploy.yml` を作る（main に push → テスト → ビルド → GitHub Pages に公開）
  - `vite.config.ts` の `base` をリポジトリ名に合わせる
  - GitHub のリポジトリ作成と Pages の有効化はユーザーに依頼する
  - _Requirements: 18, 14_

- [x] 28. ✅️ 性能を確認する
  - テスト：問題生成1万問が100ミリ秒以内に終わる
  - 本番ビルドの JavaScript の合計が圧縮後200KB以下であることを確認する
  - Lighthouse（モバイル）で Performance・Accessibility・PWA を確認し、指摘があれば直す
  - _Requirements: 13_

- [x] 29. ✅️ 実機で最終確認する（ユーザーに依頼）
  - 公開URLを iPhone・iPad の Safari で開き、ホーム画面に追加する
  - ホーム画面から全画面で起動する、機内モードでも起動して遊べる、アプリを閉じて開き直してもポイントが残る
  - 文字入力キーボードが出ない、ダブルタップで拡大しない、縦向き・横向きで崩れない
  - _Requirements: 12, 13, 18_

- [x] 30. ✅️ README を整える
  - 保護者向け：使い方、ホーム画面への追加手順（iPhone・iPad・Android）、ホーム画面に追加しておくとポイントが消えにくいこと
  - 開発者向け：起動・テスト・公開のコマンド、フォルダ構成
  - _Requirements: 17, 18_

## Phase 5: なまえ機能（兄弟で使い回す）

- [x] 31. ✅️ なまえの型と定数を追加する
  - `types.ts` に `Profile`・`NameError` を追加し、`SavedData` を version 2 にする。`Screen` に `profiles`・`profileEdit` を追加する
  - `constants.ts` に `STORAGE_KEY = 'keisan:v2'`、`LEGACY_STORAGE_KEY`、`MAX_PROFILES`、`MAX_NAME_LENGTH`、`PROFILE_ICONS` を追加する
  - _Requirements: 19_

- [x] 32. ✅️ ProfileService を作る
  - テスト：なまえのチェック（空・空白だけ・8文字・9文字・絵文字）、追加（idが重ならない、6つ目は作れない、旧版のポイントは最初のなまえだけに引き継ぐ）、変更でポイントが変わらない、削除、ポイントの書き換えがほかのなまえに影響しない、`suggestIcon`
  - `src/logic/profileService.ts` を実装する
  - _Requirements: 19_

- [x] 33. ✅️ PointStorage を version 2 にし、旧版のポイントを引き継ぐ
  - テスト：v2の保存と読み込み、壊れた・形式が違うv2は空になる、v2がなくv1があれば `carryOverPoints` に入る、v2があればv1は読まない、書き込み失敗時に止まらない
  - `src/storage/pointStorage.ts` を書き換える
  - _Requirements: 19, 10, 14_

- [x] 34. ✅️ App の状態をなまえごとのポイントに対応させる
  - テスト：起動時の画面の決め方（なまえ0・1・2以上）、なまえの選択・切り替え・追加・変更・削除、ポイントの加算・消費・リセットがいま選んでいるなまえだけに効く
  - `appReducer.ts` と `App.tsx` を書き換える。既存の画面テストを新しい保存形式に合わせる
  - _Requirements: 19, 10, 11, 15_

- [x] 35. ✅️ 「だれが つかう？」画面となまえを作る・かえる画面を作る
  - テスト：なまえのボタンが並ぶ、5つあると「＋ ふやす」が出ない、なまえが正しくないと「できた」が押せない、9文字以上で「8もじまでに してね」、マークを選べる、なまえが0のとき「もどる」が出ない
  - `ProfileSelectScreen.tsx`・`ProfileEditScreen.tsx` を作り、入力欄は16px以上・`user-select: text` にする
  - _Requirements: 19, 12_

- [x] 36. ✅️ スタート画面と設定画面をなまえに対応させる
  - テスト：スタート画面にいまのなまえと「かわる」ボタンが出る、設定画面で「なまえを かえる」「なまえを けす」（確認あり）ができる
  - _Requirements: 19, 15_

- [x] 37. ✅️ なまえ機能の結合テストを書き、実機で確認する
  - テスト：旧版のポイントが最初のなまえに引き継がれる、2人のポイントが混ざらない、再読み込みでなまえの数に応じた画面が出る、なまえを消すと画面が決め直される
  - スマホ・iPad の幅でレイアウトを確認し、README を更新する
  - 実機での確認はユーザーに依頼する（日本語入力ができる、入力時に画面が拡大されない）
  - _Requirements: 19, 12, 18_

## Phase 6: ごほうびゲームを増やす（つり・サッカー）

- [x] 38. ✅️ ごほうびゲームの型・定数と、最高記録の保存を追加する
  - `types.ts` に `RewardGame`・`ScoredGame`・`BestScores`・`Fish`・`FishingState`・`SoccerState` などを追加し、`Profile` に `best` を足す。`Screen` に `rewardSelect` を追加する
  - `constants.ts` に つり・サッカーの定数を追加する
  - テスト：`recordBestScore`（多いときだけ更新、ほかのなまえに影響しない）、新しいなまえの記録は0、`best` がない古いデータも読み込める、`best` が正しくないデータは空になる
  - _Requirements: 22_

- [x] 39. ✅️ FishingGame を作る
  - テスト：スタート前は動かない、魚が速さどおりに動く、池の外に出た魚が入り直す、糸に重なった魚が釣れる、いないと「にげられた」で0.5秒タップできない、60秒で終わる
  - `src/logic/fishingGame.ts` を実装する
  - _Requirements: 20_

- [x] 40. ✅️ SoccerGame を作る
  - テスト：キーパーが動き端で跳ね返る、キックごとに速くなる、とめられた・ゴールの判定、結果の表示中はキックできない、1.2秒後に次へ、5回で終わる
  - `src/logic/soccerGame.ts` を実装する
  - _Requirements: 21_

- [x] 41. ✅️ 「どれで あそぶ？」画面と、App の流れを作る
  - テスト：ごほうびゲームボタンで「どれで あそぶ？」へ（ポイントは減らない）、ゲームを選ぶと確認が出て「はい」で20ポイント減って始まる、「いいえ」「もどる」では減らない、記録があればボタンに出る
  - `RewardSelectScreen.tsx` を作り、`appReducer`（`OPEN_REWARD_SELECT`・`START_REWARD { game }`・`RECORD_SCORE`）と `App.tsx` を書き換える
  - _Requirements: 11, 22_

- [x] 42. ✅️ つりの画面を作る
  - テスト：スタートを押すまで時間が減らない、のこり時間と釣れた数が出る、池をタップすると「つれた！」または「にげられた…」、60秒で「○ひき つれたよ！」と onFinish が1回だけ呼ばれる、記録を超えたら「さいこう きろく！」
  - `useAnimationFrame` と `FishingScreen.tsx` を作る
  - _Requirements: 20, 22, 12_

- [x] 43. ✅️ サッカーの画面を作る
  - テスト：ゴールの6つの場所のボタンがある、押すと「ゴール！」または「とめられた！」、結果のあと次のキックへ、5回で「5かい中 ○かい ゴール！」と onFinish が1回だけ呼ばれる、記録を超えたら「さいこう きろく！」
  - `SoccerScreen.tsx` を作る
  - _Requirements: 21, 22, 12_

- [x] 44. ✅️ ごほうびゲームの結合テストを書き、実機で確認する
  - テスト：20ポイント貯めて つり・サッカーを選んで遊び、終わると記録が保存されて「どれで あそぶ？」に出る、なまえごとに記録が別々
  - スマホ・iPad の縦向き・横向きでレイアウトを確認し、README を更新する
  - 実機での確認はユーザーに依頼する（魚やキーパーがなめらかに動く、タップの反応、遊びやすさ）
  - _Requirements: 11, 20, 21, 22, 12_

## Phase 7: ごほうびゲーム「ハンバーガーやさん」

- [x] 45. ✅️ BurgerShop を作る
  - `types.ts` に `Topping`・`Drink`・`CookItem`・`BurgerOrder`・`BurgerShopState` などを追加し、`RewardGame` に `burger` を足す。`constants.ts` に定数を追加する
  - テスト：注文の作り方、焼け具合の変化、取り出したときの3通り、具とジュース、やりなおし、`checkTray` の各違い、2人に渡すとクリア
  - `src/logic/burgerShop.ts` を実装する
  - _Requirements: 23_

- [x] 46. ✅️ ハンバーガーやさんの画面を作る
  - テスト：注文の吹き出しが出る、器具を押すと焼き始め時間で「こんがり」になる、なまで押すと「まだだよ」、こげると「こげちゃった…」、具とジュースを選ぶとトレーに出る、違うと理由が出る、2人に渡すと「クリア！」
  - `BurgerShopScreen.tsx` を作る
  - _Requirements: 23, 12_

- [x] 47. ✅️ 「どれで あそぶ？」と App に、ハンバーガーやさんを加える
  - テスト：4つ目のボタンが出て、確認で「はい」を押すと20ポイント減って始まる
  - _Requirements: 11, 23_

- [x] 48. ✅️ ハンバーガーやさんの結合テストを書き、実機で確認する
  - テスト：20ポイント貯めて選び、2人に渡してクリアし、レベル選択に戻る
  - スマホ・iPad の縦向き・横向きでレイアウトを確認し、README を更新する
  - 実機での確認はユーザーに依頼する（1画面に収まる、焼け具合がわかりやすい、遊びやすさ）
  - _Requirements: 23, 11, 12_
