import type { Operation, Profile } from '../logic/types';
import styles from './screens.module.css';

interface StartScreenProps {
  /** いま選んでいるなまえ */
  profile: Pick<Profile, 'name' | 'icon'>;
  onSelectOperation: (operation: Operation) => void;
  onOpenSettings: () => void;
  onSwitchProfile: () => void;
}

export function StartScreen({ profile, onSelectOperation, onOpenSettings, onSwitchProfile }: StartScreenProps) {
  return (
    <main className={styles.screen}>
      <div className={styles.currentProfile}>
        <span className={styles.profileIcon} aria-hidden="true">
          {profile.icon}
        </span>
        <span className={styles.currentProfileName}>{profile.name}</span>
        <button type="button" className={styles.backButton} onClick={onSwitchProfile}>
          かわる
        </button>
      </div>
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
