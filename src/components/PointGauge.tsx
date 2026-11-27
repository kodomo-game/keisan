import { REWARD_COST } from '../logic/constants';
import styles from './PointGauge.module.css';

interface PointGaugeProps {
  points: number;
}

export function PointGauge({ points }: PointGaugeProps) {
  const filled = Math.min(points, REWARD_COST);
  return (
    <div className={styles.gauge}>
      <div className={styles.label}>
        <span aria-hidden="true">⭐ </span>
        <span>いま {points}ポイント</span>
      </div>
      <div
        className={styles.track}
        role="progressbar"
        aria-label="ごほうびゲームまで"
        aria-valuemin={0}
        aria-valuemax={REWARD_COST}
        aria-valuenow={filled}
      >
        <div
          className={`${styles.fill} ${filled === REWARD_COST ? styles.full : ''}`}
          style={{ width: `${(filled / REWARD_COST) * 100}%` }}
        />
      </div>
    </div>
  );
}
