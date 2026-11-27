import { useState } from 'react';
import { ConfirmDialog } from '../components/ConfirmDialog';
import type { Profile } from '../logic/types';
import styles from './screens.module.css';

interface SettingsScreenProps {
  /** いま選んでいるなまえ */
  profile: Profile;
  /** 端末内にポイントを保存できているか */
  isPersistent: boolean;
  onReset: () => void;
  onEditProfile: () => void;
  onDeleteProfile: () => void;
  onBack: () => void;
}

export function SettingsScreen({
  profile,
  isPersistent,
  onReset,
  onEditProfile,
  onDeleteProfile,
  onBack,
}: SettingsScreenProps) {
  const [confirming, setConfirming] = useState<'reset' | 'delete' | null>(null);

  return (
    <main className={styles.screen}>
      <div className={styles.header}>
        <button type="button" className={styles.backButton} onClick={onBack}>
          もどる
        </button>
        <h1 className={styles.heading}>せってい</h1>
        <span style={{ width: 80 }} aria-hidden="true" />
      </div>

      <p className={styles.settingsText}>
        <span aria-hidden="true">{profile.icon} </span>
        {profile.name}
      </p>
      <p className={styles.settingsText}>いまの ポイント：{profile.points}</p>

      {!isPersistent && (
        <p className={styles.warning}>
          このままでは ポイントが のこりません。
          <br />
          （プライベートブラウズを やめるか、ホームがめんに ついかして つかってください）
        </p>
      )}

      <button type="button" className={styles.backButton} onClick={onEditProfile}>
        なまえを かえる
      </button>

      <button type="button" className={styles.resetButton} onClick={() => setConfirming('reset')}>
        ポイントをリセット
      </button>

      <button type="button" className={styles.resetButton} onClick={() => setConfirming('delete')}>
        なまえを けす
      </button>

      {confirming === 'reset' && (
        <ConfirmDialog
          message={'ポイントを 0に もどす？\nもとには もどせません'}
          onConfirm={() => {
            setConfirming(null);
            onReset();
          }}
          onCancel={() => setConfirming(null)}
        />
      )}

      {confirming === 'delete' && (
        <ConfirmDialog
          message={`${profile.name} を けす？\nポイントも きえます`}
          onConfirm={() => {
            setConfirming(null);
            onDeleteProfile();
          }}
          onCancel={() => setConfirming(null)}
        />
      )}
    </main>
  );
}
