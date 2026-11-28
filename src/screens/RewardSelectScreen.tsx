import { useState } from 'react';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { PointGauge } from '../components/PointGauge';
import { REWARD_COST } from '../logic/constants';
import { formatFishCount } from '../logic/format';
import type { BestScores, RewardGame } from '../logic/types';
import styles from './screens.module.css';

interface RewardSelectScreenProps {
  points: number;
  /** いま選んでいるなまえの最高記録 */
  best: BestScores;
  onStart: (game: RewardGame) => void;
  onBack: () => void;
}

interface GameInfo {
  game: RewardGame;
  icon: string;
  name: string;
  description: string;
  /** 最高記録の表示（記録を残さないゲームは null） */
  bestLabel: (best: BestScores) => string | null;
}

const GAMES: readonly GameInfo[] = [
  {
    game: 'memory',
    icon: '🃏',
    name: 'えあわせ',
    description: 'おなじ えを 2まい さがそう',
    bestLabel: () => null,
  },
  {
    game: 'fishing',
    icon: '🎣',
    name: 'つり',
    description: '60びょうで なんびき つれるかな',
    bestLabel: (best) => (best.fishing > 0 ? `さいこう ${formatFishCount(best.fishing)}` : null),
  },
  {
    game: 'soccer',
    icon: '⚽',
    name: 'サッカー',
    description: 'キーパーの すきを ねらおう',
    bestLabel: (best) => (best.soccer > 0 ? `さいこう ${best.soccer}かい` : null),
  },
  {
    game: 'burger',
    icon: '🍔',
    name: 'ハンバーガーやさん',
    description: 'ちゅうもんどおりに つくって わたそう',
    bestLabel: () => null,
  },
];

export function RewardSelectScreen({ points, best, onStart, onBack }: RewardSelectScreenProps) {
  const [confirming, setConfirming] = useState<GameInfo | null>(null);

  return (
    <main className={styles.screen}>
      <div className={styles.header}>
        <button type="button" className={styles.backButton} onClick={onBack}>
          もどる
        </button>
        <h1 className={styles.editHeading}>どれで あそぶ？</h1>
        <span style={{ width: 80 }} aria-hidden="true" />
      </div>
      <PointGauge points={points} />
      <div className={styles.gameList}>
        {GAMES.map((info) => {
          const bestLabel = info.bestLabel(best);
          return (
            <button key={info.game} type="button" className={styles.gameButton} onClick={() => setConfirming(info)}>
              <span className={styles.gameIcon} aria-hidden="true">
                {info.icon}
              </span>
              <span className={styles.gameText}>
                <span className={styles.gameName}>{info.name}</span>
                <span className={styles.gameDescription}>{info.description}</span>
                {bestLabel && <span className={styles.gameBest}>{bestLabel}</span>}
              </span>
            </button>
          );
        })}
      </div>
      {confirming && (
        <ConfirmDialog
          message={`${REWARD_COST}ポイント つかって\n${confirming.name}を する？`}
          onConfirm={() => {
            setConfirming(null);
            onStart(confirming.game);
          }}
          onCancel={() => setConfirming(null)}
        />
      )}
    </main>
  );
}
