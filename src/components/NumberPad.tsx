import styles from './NumberPad.module.css';

interface NumberPadProps {
  onDigit: (digit: number) => void;
  onDelete: () => void;
  onSubmit: () => void;
  /** 「こたえる」だけを押せなくする（入力が空のときなど） */
  submitDisabled?: boolean;
  /** すべてのボタンを押せなくする（正解・答え表示のあと） */
  disabled?: boolean;
}

const DIGIT_ROWS = [
  [7, 8, 9],
  [4, 5, 6],
  [1, 2, 3],
];

export function NumberPad({ onDigit, onDelete, onSubmit, submitDisabled = false, disabled = false }: NumberPadProps) {
  return (
    <div className={styles.pad}>
      {DIGIT_ROWS.flat().map((d) => (
        <button key={d} type="button" className={styles.key} onClick={() => onDigit(d)} disabled={disabled}>
          {d}
        </button>
      ))}
      <button type="button" className={`${styles.key} ${styles.delete}`} onClick={onDelete} disabled={disabled}>
        けす
      </button>
      <button type="button" className={styles.key} onClick={() => onDigit(0)} disabled={disabled}>
        0
      </button>
      <button
        type="button"
        className={`${styles.key} ${styles.submit}`}
        onClick={onSubmit}
        disabled={disabled || submitDisabled}
      >
        こたえる
      </button>
    </div>
  );
}
