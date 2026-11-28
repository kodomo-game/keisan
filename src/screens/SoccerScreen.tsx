import { useEffect, useRef, useState } from 'react';
import { useAnimationFrame } from '../hooks/useAnimationFrame';
import { SOCCER_COLUMN_X, SOCCER_KEEPER_HALF_WIDTH, SOCCER_KICKS } from '../logic/constants';
import { defaultRng } from '../logic/rng';
import { createSoccerGame, goalCount, shoot, tickSoccer } from '../logic/soccerGame';
import type { GoalColumn, GoalRow, Rng } from '../logic/types';
import common from './RewardGameScreen.module.css';
import styles from './SoccerScreen.module.css';

interface SoccerScreenProps {
  /** 画面を開いたときの最高記録 */
  best: number;
  /** ゲームが終わったときに1回だけ呼ばれる */
  onFinish: (goals: number) => void;
  onBack: () => void;
  rng?: Rng;
}

const COLUMN_NAMES = ['ひだり', 'まんなか', 'みぎ'] as const;
const ROW_NAMES = ['うえ', 'した'] as const;
const ZONES: readonly { column: GoalColumn; row: GoalRow }[] = ([0, 1] as const).flatMap((row) =>
  ([0, 1, 2] as const).map((column) => ({ column, row })),
);

/** ゴールの中の、縦の場所の中心（ゴールの高さを1とした割合） */
const ROW_Y = [0.28, 0.72];

/* フィールドの中でのゴールの位置（フィールドの幅・高さを1とした割合） */
const GOAL_LEFT = 0.1;
const GOAL_WIDTH = 0.8;
const GOAL_TOP = 0.08;
const GOAL_HEIGHT = 0.5;

export function SoccerScreen({ best, onFinish, onBack, rng = defaultRng }: SoccerScreenProps) {
  const [game, setGame] = useState(() => createSoccerGame(rng));
  // 記録の更新でbestが変わっても、「さいこう きろく！」の判定は開いたときの記録で行う
  const [bestAtStart] = useState(best);
  const finishedRef = useRef(false);
  const goals = goalCount(game);

  useAnimationFrame((dt) => setGame((g) => tickSoccer(g, dt)), game.phase !== 'finished');

  useEffect(() => {
    if (game.phase !== 'finished' || finishedRef.current) return;
    finishedRef.current = true;
    onFinish(goals);
  }, [game.phase, goals, onFinish]);

  const shot = game.lastShot;
  // とめられたときは、キーパーがボールの場所へ飛びつく
  const keeperX = shot && !shot.scored ? SOCCER_COLUMN_X[shot.column] : game.keeperX;
  const ballLeft = shot ? GOAL_LEFT + SOCCER_COLUMN_X[shot.column] * GOAL_WIDTH : 0.5;
  const ballTop = shot ? GOAL_TOP + ROW_Y[shot.row] * GOAL_HEIGHT : 0.86;
  const isNewRecord = goals > bestAtStart && goals > 0;

  return (
    <main className={common.screen}>
      <div className={common.header}>
        <button type="button" className={common.backButton} onClick={onBack}>
          けいさんにもどる
        </button>
        <span className={styles.status}>
          <span>
            {Math.min(game.kickIndex + 1, SOCCER_KICKS)}かいめ / {SOCCER_KICKS}
          </span>
          <span>ゴール {goals}かい</span>
        </span>
      </div>
      <h1 className={common.title}>サッカー</h1>
      <p className={common.hint}>キーパーの いない ところを タップ！</p>

      <div className={styles.field}>
        <div
          className={styles.goal}
          style={{
            left: `${GOAL_LEFT * 100}%`,
            width: `${GOAL_WIDTH * 100}%`,
            top: `${GOAL_TOP * 100}%`,
            height: `${GOAL_HEIGHT * 100}%`,
          }}
        >
          <div
            data-testid="keeper"
            className={`${styles.keeper} ${shot && !shot.scored ? styles.diving : ''}`}
            style={{ left: `${keeperX * 100}%`, width: `${SOCCER_KEEPER_HALF_WIDTH * 200}%` }}
            aria-hidden="true"
          >
            <span className={styles.keeperFace}>😤</span>
            <span className={styles.gloves}>🧤🧤</span>
          </div>
          <div className={styles.zones}>
            {ZONES.map(({ column, row }) => (
              <button
                key={`${column}-${row}`}
                type="button"
                className={styles.zone}
                aria-label={`${COLUMN_NAMES[column]} ${ROW_NAMES[row]}`}
                disabled={game.phase !== 'aiming'}
                onClick={() => setGame((g) => shoot(g, column, row))}
              />
            ))}
          </div>
        </div>

        <span
          className={`${styles.ball} ${shot ? styles.kicked : ''}`}
          style={{ left: `${ballLeft * 100}%`, top: `${ballTop * 100}%` }}
          aria-hidden="true"
        >
          ⚽
        </span>

        {shot && (
          <span className={`${styles.result} ${shot.scored ? styles.scored : styles.saved}`} role="status">
            {shot.scored ? 'ゴール！' : 'とめられた！'}
          </span>
        )}
      </div>

      {game.phase === 'finished' && (
        <div className={common.overlay}>
          <div className={common.clearBox} role="dialog" aria-modal="true" aria-label="おしまい">
            <p className={common.clearTitle}>おしまい！</p>
            <p className={common.clearText}>
              {SOCCER_KICKS}かい中 {goals}かい ゴール！
            </p>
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
