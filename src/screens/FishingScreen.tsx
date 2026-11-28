import { useEffect, useRef, useState } from 'react';
import { useAnimationFrame } from '../hooks/useAnimationFrame';
import { FISH_CATCH_RANGE, FISH_LANES_Y, FISHING_LINE_X } from '../logic/constants';
import { createFishingGame, startFishing, tapFishing, tickFishing } from '../logic/fishingGame';
import { formatFishCount } from '../logic/format';
import { defaultRng } from '../logic/rng';
import type { Rng } from '../logic/types';
import common from './RewardGameScreen.module.css';
import styles from './FishingScreen.module.css';

interface FishingScreenProps {
  /** 画面を開いたときの最高記録 */
  best: number;
  /** ゲームが終わったときに1回だけ呼ばれる */
  onFinish: (caught: number) => void;
  onBack: () => void;
  rng?: Rng;
}

const RESULT_TEXT = { caught: 'つれた！', missed: 'にげられた…' } as const;
/** 糸の下の端（いちばん深い段より少し下） */
const LINE_BOTTOM = FISH_LANES_Y[FISH_LANES_Y.length - 1] + 0.06;

export function FishingScreen({ best, onFinish, onBack, rng = defaultRng }: FishingScreenProps) {
  const [game, setGame] = useState(() => createFishingGame(rng));
  // 記録の更新でbestが変わっても、「さいこう きろく！」の判定は開いたときの記録で行う
  const [bestAtStart] = useState(best);
  // タップするたびに増やし、結果の表示のアニメーションをやり直す
  const [tapCount, setTapCount] = useState(0);
  const finishedRef = useRef(false);

  useAnimationFrame((dt) => setGame((g) => tickFishing(g, dt, rng)), game.phase === 'playing');

  useEffect(() => {
    if (game.phase !== 'finished' || finishedRef.current) return;
    finishedRef.current = true;
    onFinish(game.caught);
  }, [game.phase, game.caught, onFinish]);

  function handleTap() {
    const next = tapFishing(game, rng);
    if (next === game) return;
    setGame(next);
    setTapCount((n) => n + 1);
  }

  const isNewRecord = game.caught > bestAtStart && game.caught > 0;

  return (
    <main className={common.screen}>
      <div className={common.header}>
        <button type="button" className={common.backButton} onClick={onBack}>
          けいさんにもどる
        </button>
        <span className={styles.status}>
          <span>のこり {Math.ceil(game.remainingMs / 1000)}びょう</span>
          <span>
            <span aria-hidden="true">🐟 </span>
            {formatFishCount(game.caught)}
          </span>
        </span>
      </div>
      <h1 className={common.title}>つり</h1>
      <p className={common.hint}>さかなが いとに かさなったら タップ！</p>

      <div className={styles.pondArea}>
        <button type="button" className={styles.pond} aria-label="いけ（タップで つる）" onClick={handleTap}>
          <span className={styles.water} aria-hidden="true" />
          <span
            className={styles.catchZone}
            aria-hidden="true"
            style={{
              left: `${(FISHING_LINE_X - FISH_CATCH_RANGE) * 100}%`,
              width: `${FISH_CATCH_RANGE * 200}%`,
              height: `${(LINE_BOTTOM - 0.15) * 100}%`,
            }}
          />
          <span className={styles.rod} aria-hidden="true">
            🎣
          </span>
          <span
            className={styles.line}
            aria-hidden="true"
            style={{ left: `${FISHING_LINE_X * 100}%`, height: `${(LINE_BOTTOM - 0.08) * 100}%` }}
          />
          <span
            className={styles.hook}
            aria-hidden="true"
            style={{ left: `${FISHING_LINE_X * 100}%`, top: `${LINE_BOTTOM * 100}%` }}
          />
          {game.fish.map((fish) => (
            <span
              key={fish.id}
              className={styles.fish}
              aria-hidden="true"
              style={{
                left: `${fish.x * 100}%`,
                top: `${FISH_LANES_Y[fish.lane] * 100}%`,
                // 絵文字の魚は左を向いているので、右へ泳ぐときは反転する
                transform: `translate(-50%, -50%) scaleX(${fish.direction === 1 ? -1 : 1})`,
              }}
            >
              {fish.symbol}
            </span>
          ))}
          {game.lastResult && (
            <span
              key={tapCount}
              className={`${styles.result} ${game.lastResult === 'caught' ? styles.caught : styles.missed}`}
              role="status"
            >
              {RESULT_TEXT[game.lastResult]}
            </span>
          )}
        </button>

        {game.phase === 'ready' && (
          <div className={styles.startCover}>
            <button type="button" className={styles.startButton} onClick={() => setGame((g) => startFishing(g))}>
              スタート
            </button>
          </div>
        )}
      </div>

      {game.phase === 'finished' && (
        <div className={common.overlay}>
          <div className={common.clearBox} role="dialog" aria-modal="true" aria-label="おしまい">
            <p className={common.clearTitle}>おしまい！</p>
            <p className={common.clearText}>{formatFishCount(game.caught)} つれたよ！</p>
            {isNewRecord && <p className={styles.newRecord}>さいこう きろく！</p>}
            <button type="button" className={common.clearButton} onClick={onBack}>
              けいさんにもどる
            </button>
          </div>
        </div>
      )}
    </main>
  );
}
