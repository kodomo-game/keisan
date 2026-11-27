import { PointGauge } from '../components/PointGauge';
import { formatExample } from '../logic/format';
import { LEVELS } from '../logic/levels';
import type { Level, Operation } from '../logic/types';
import styles from './screens.module.css';

interface LevelSelectScreenProps {
  operation: Operation;
  points: number;
  onSelectLevel: (level: Level) => void;
  onBack: () => void;
}

const OPERATION_NAMES: Record<Operation, string> = { add: 'たしざん', sub: 'ひきざん' };

export function LevelSelectScreen({ operation, points, onSelectLevel, onBack }: LevelSelectScreenProps) {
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
