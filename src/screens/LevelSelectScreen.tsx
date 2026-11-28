import { PointGauge } from '../components/PointGauge';
import { canPlayReward, pointsUntilReward } from '../logic/pointService';
import { formatExample } from '../logic/format';
import { LEVELS } from '../logic/levels';
import type { Level, Operation } from '../logic/types';
import styles from './screens.module.css';

interface LevelSelectScreenProps {
  operation: Operation;
  points: number;
  onSelectLevel: (level: Level) => void;
  onBack: () => void;
  /** ごほうびゲームを選ぶ画面へ */
  onOpenRewardSelect: () => void;
}

const OPERATION_NAMES: Record<Operation, string> = { add: 'たしざん', sub: 'ひきざん' };

export function LevelSelectScreen({
  operation,
  points,
  onSelectLevel,
  onBack,
  onOpenRewardSelect,
}: LevelSelectScreenProps) {
  const rewardReady = canPlayReward(points);

  return (
    <main className={styles.screen}>
      <div className={styles.header}>
        <button type="button" className={styles.backButton} onClick={onBack}>
          もどる
        </button>
        <h1 className={styles.heading}>{OPERATION_NAMES[operation]}</h1>
        <span style={{ width: 80 }} aria-hidden="true" />
      </div>
      <PointGauge points={points} />
      <div className={styles.rewardArea}>
        <button
          type="button"
          className={`${styles.rewardButton} ${rewardReady ? styles.rewardReady : ''}`}
          disabled={!rewardReady}
          onClick={onOpenRewardSelect}
        >
          🎁 ごほうびゲーム
        </button>
        {!rewardReady && <span className={styles.rewardHint}>あと {pointsUntilReward(points)}ポイント</span>}
      </div>
      <p className={styles.heading}>レベルを えらんでね</p>
      <div className={styles.levelGrid}>
        {LEVELS.map((def) => (
          <button
            key={def.level}
            type="button"
            className={styles.levelButton}
            onClick={() => onSelectLevel(def.level)}
          >
            <span className={styles.levelName}>レベル{def.level}</span>
            <span className={styles.levelExample}>{formatExample(def.example[operation])}</span>
            <span className={styles.levelPoints}>{def.points}ポイント</span>
          </button>
        ))}
      </div>
    </main>
  );
}
