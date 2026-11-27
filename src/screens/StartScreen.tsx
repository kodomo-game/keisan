import type { Operation } from '../logic/types';
import styles from './screens.module.css';

interface StartScreenProps {
  onSelectOperation: (operation: Operation) => void;
  onOpenSettings: () => void;
}

export function StartScreen({ onSelectOperation, onOpenSettings }: StartScreenProps) {
  return (
    <main className={styles.screen}>
      <h1 className={styles.title}>けいさん</h1>
      <p className={styles.heading}>どっちを れんしゅうする？</p>
      <div className={styles.operationButtons}>
        <button
          type="button"
          className={`${styles.operationButton} ${styles.add}`}
          onClick={() => onSelectOperation('add')}
        >
          <span className={styles.operationSymbol} aria-hidden="true">
            ＋
          </span>
          たしざん
        </button>
        <button
          type="button"
          className={`${styles.operationButton} ${styles.sub}`}
          onClick={() => onSelectOperation('sub')}
        >
          <span className={styles.operationSymbol} aria-hidden="true">
            −
          </span>
          ひきざん
        </button>
      </div>
      <button type="button" className={styles.settingsLink} onClick={onOpenSettings}>
        せってい
      </button>
    </main>
  );
}
