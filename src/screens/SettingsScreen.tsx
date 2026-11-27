import { useState } from 'react';
import { ConfirmDialog } from '../components/ConfirmDialog';
import styles from './screens.module.css';

interface SettingsScreenProps {
  points: number;
  /** 端末内にポイントを保存できているか */
  isPersistent: boolean;
  onReset: () => void;
  onBack: () => void;
}

export function SettingsScreen({ points, isPersistent, onReset, onBack }: SettingsScreenProps) {
  const [confirming, setConfirming] = useState(false);

  return (
    <main className={styles.screen}>
      <div className={styles.header}>
        <button type="button" className={styles.backButton} onClick={onBack}>
          もどる
        </button>
        <h1 className={styles.heading}>せってい</h1>
        <span style={{ width: 80 }} aria-hidden="true" />
      </div>

      <p className={styles.settingsText}>いまの ポイント：{points}</p>

      {!isPersistent && (
        <p className={styles.warning}>
          このままでは ポイントが のこりません。
          <br />
          （プライベートブラウズを やめるか、ホームがめんに ついかして つかってください）
        </p>
      )}

      <button type="button" className={styles.resetButton} onClick={() => setConfirming(true)}>
        ポイントをリセット
      </button>

      {confirming && (
        <ConfirmDialog
          message={'ポイントを 0に もどす？\nもとには もどせません'}
          onConfirm={() => {
            setConfirming(false);
            onReset();
          }}
          onCancel={() => setConfirming(false)}
        />
      )}
    </main>
  );
}
