import styles from './ConfirmDialog.module.css';

interface ConfirmDialogProps {
  message: string;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDialog({ message, onConfirm, onCancel }: ConfirmDialogProps) {
  return (
    <div className={styles.overlay}>
      <div className={styles.dialog} role="dialog" aria-modal="true" aria-label={message}>
        <p className={styles.message}>{message}</p>
        <div className={styles.buttons}>
          <button type="button" className={`${styles.button} ${styles.no}`} onClick={onCancel}>
            いいえ
          </button>
          <button type="button" className={`${styles.button} ${styles.yes}`} onClick={onConfirm}>
            はい
          </button>
        </div>
      </div>
    </div>
  );
}
