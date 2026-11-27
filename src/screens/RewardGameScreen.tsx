import { useEffect, useState } from 'react';
import { createMemoryGame, flipCard, resolveMismatch } from '../logic/memoryGame';
import { defaultRng } from '../logic/rng';
import type { Rng } from '../logic/types';
import styles from './RewardGameScreen.module.css';

/** そろわなかった2枚を裏に戻すまでの時間 */
export const MISMATCH_DELAY_MS = 1000;

interface RewardGameScreenProps {
  onBack: () => void;
  rng?: Rng;
}

export function RewardGameScreen({ onBack, rng = defaultRng }: RewardGameScreenProps) {
  const [game, setGame] = useState(() => createMemoryGame(rng));
  const waitingToFlipBack = game.flippedIds.length === 2;

  useEffect(() => {
    if (!waitingToFlipBack) return;
    const timer = setTimeout(() => setGame((g) => resolveMismatch(g)), MISMATCH_DELAY_MS);
    return () => clearTimeout(timer);
  }, [waitingToFlipBack]);

  return (
    <main className={styles.screen}>
      <div className={styles.header}>
        <button type="button" className={styles.backButton} onClick={onBack}>
          けいさんにもどる
        </button>
        <span className={styles.moves}>{game.moves}かい</span>
      </div>
      <h1 className={styles.title}>えあわせ</h1>
      <p className={styles.hint}>おなじ えの カードを 2まい さがそう</p>

      <div className={styles.board}>
        {game.cards.map((card) => {
          const visible = card.isFaceUp || card.isMatched;
          return (
            <button
              key={card.id}
              type="button"
              className={`${styles.card} ${visible ? styles.faceUp : ''} ${card.isMatched ? styles.matched : ''}`}
              aria-label={visible ? `カード ${card.symbol}` : 'カード うら'}
              onClick={() => setGame((g) => flipCard(g, card.id))}
            >
              {visible ? card.symbol : '？'}
            </button>
          );
        })}
      </div>

      {game.isCleared && (
        <div className={styles.overlay}>
          <div className={styles.clearBox} role="dialog" aria-modal="true" aria-label="クリア">
            <p className={styles.clearTitle}>クリア！</p>
            <p className={styles.clearText}>{game.moves}かいで そろえたよ</p>
            <button type="button" className={styles.clearButton} onClick={onBack}>
              けいさんにもどる
            </button>
          </div>
        </div>
      )}
    </main>
  );
}
