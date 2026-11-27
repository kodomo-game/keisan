import type { Profile } from '../logic/types';
import styles from './screens.module.css';

interface ProfileSelectScreenProps {
  profiles: Profile[];
  /** なまえをまだ作れるか（上限未満か） */
  canAdd: boolean;
  onSelect: (id: number) => void;
  onAdd: () => void;
}

export function ProfileSelectScreen({ profiles, canAdd, onSelect, onAdd }: ProfileSelectScreenProps) {
  return (
    <main className={styles.screen}>
      <p className={styles.title}>けいさん</p>
      <h1 className={styles.heading}>だれが つかう？</h1>
      <div className={styles.profileList}>
        {profiles.map((profile) => (
          <button
            key={profile.id}
            type="button"
            className={styles.profileButton}
            onClick={() => onSelect(profile.id)}
          >
            <span className={styles.profileIcon} aria-hidden="true">
              {profile.icon}
            </span>
            <span className={styles.profileName}>{profile.name}</span>
          </button>
        ))}
        {canAdd && (
          <button type="button" className={styles.addProfileButton} onClick={onAdd}>
            ＋ ふやす
          </button>
        )}
      </div>
    </main>
  );
}
