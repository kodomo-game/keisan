import { useId, useState, type FormEvent } from 'react';
import { MAX_NAME_LENGTH, PROFILE_ICONS } from '../logic/constants';
import { normalizeName, validateName } from '../logic/profileService';
import styles from './screens.module.css';

interface ProfileEditScreenProps {
  /** create：新しく作る、edit：いまのなまえを変える */
  mode: 'create' | 'edit';
  initialName: string;
  initialIcon: string;
  /** 「もどる」を出すか（なまえが0のときは出さない） */
  canCancel: boolean;
  onSave: (name: string, icon: string) => void;
  onCancel: () => void;
}

export function ProfileEditScreen({
  mode,
  initialName,
  initialIcon,
  canCancel,
  onSave,
  onCancel,
}: ProfileEditScreenProps) {
  const [name, setName] = useState(initialName);
  const [icon, setIcon] = useState(initialIcon);
  const inputId = useId();
  const error = validateName(name);

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (error === null) onSave(normalizeName(name), icon);
  }

  return (
    <main className={styles.screen}>
      <div className={styles.header}>
        {canCancel ? (
          <button type="button" className={styles.backButton} onClick={onCancel}>
            もどる
          </button>
        ) : (
          <span style={{ width: 80 }} aria-hidden="true" />
        )}
        <h1 className={styles.editHeading}>{mode === 'create' ? 'なまえを つくろう' : 'なまえを かえる'}</h1>
        <span style={{ width: 80 }} aria-hidden="true" />
      </div>

      <form className={styles.profileForm} onSubmit={handleSubmit}>
        <label className={styles.fieldLabel} htmlFor={inputId}>
          なまえ（{MAX_NAME_LENGTH}もじまで）
        </label>
        <input
          id={inputId}
          className={styles.nameInput}
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          autoComplete="off"
          enterKeyHint="done"
        />
        <p className={styles.nameError} aria-live="polite">
          {error === 'tooLong' ? `${MAX_NAME_LENGTH}もじまでに してね` : ''}
        </p>

        <p className={styles.fieldLabel}>マークを えらんでね</p>
        <div className={styles.iconGrid}>
          {PROFILE_ICONS.map((candidate) => (
            <button
              key={candidate}
              type="button"
              className={styles.iconButton}
              aria-label={`マーク ${candidate}`}
              aria-pressed={candidate === icon}
              onClick={() => setIcon(candidate)}
            >
              {candidate}
            </button>
          ))}
        </div>

        <button type="submit" className={styles.saveButton} disabled={error !== null}>
          できた
        </button>
      </form>
    </main>
  );
}
