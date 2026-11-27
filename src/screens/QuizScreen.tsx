import { useState } from 'react';
import { NumberPad } from '../components/NumberPad';
import { PointGauge } from '../components/PointGauge';
import { formatExpression } from '../logic/format';
import { deleteDigit, inputDigit, nextProblem, startQuiz, submitAnswer } from '../logic/quizSession';
import { defaultRng } from '../logic/rng';
import type { Level, Operation, QuizState, Rng } from '../logic/types';
import styles from './screens.module.css';

interface QuizScreenProps {
  operation: Operation;
  level: Level;
  points: number;
  onEarnPoints: (points: number) => void;
  onBack: () => void;
  rng?: Rng;
}

export function QuizScreen({ operation, level, points, onEarnPoints, onBack, rng = defaultRng }: QuizScreenProps) {
  const [quiz, setQuiz] = useState<QuizState>(() => startQuiz(operation, level, rng));
  const [earned, setEarned] = useState(0);
  const { problem, input, status, lastWasWrong } = quiz;
  const finished = status !== 'answering';

  function handleSubmit() {
    const result = submitAnswer(quiz);
    setQuiz(result.state);
    setEarned(result.earnedPoints);
    if (result.earnedPoints > 0) onEarnPoints(result.earnedPoints);
  }

  function handleNext() {
    setQuiz(nextProblem(quiz, rng));
    setEarned(0);
  }

  return (
    <main className={styles.screen}>
      <div className={styles.header}>
        <button type="button" className={styles.backButton} onClick={onBack}>
          もどる
        </button>
        <span className={styles.heading}>レベル{level}</span>
        <span style={{ width: 80 }} aria-hidden="true" />
      </div>
      <PointGauge points={points} />

      <div className={styles.quizBody}>
        <div className={styles.quizMain}>
          <p className={styles.problem} data-testid="problem">
            {formatExpression(problem.left, problem.operation, problem.right)} = ?
          </p>
          {/* 文字入力キーボードを出さないよう、input ではなく表示専用の要素にする */}
          <div
            key={quiz.mistakes}
            className={`${styles.answerBox} ${lastWasWrong ? styles.shake : ''}`}
            data-testid="answer-input"
            aria-label="こたえ"
            aria-live="polite"
          >
            {input}
          </div>
          <div className={styles.feedback} aria-live="polite">
            {status === 'correct' && (
              <span className={styles.correct}>
                せいかい！
                <span className={styles.earned}>+{earned}ポイント</span>
              </span>
            )}
            {status === 'revealed' && <span className={styles.revealed}>こたえは {problem.answer} だよ</span>}
            {status === 'answering' && lastWasWrong && <span className={styles.wrong}>おしい！もういちど</span>}
          </div>
        </div>

        {/* 答えが決まったら、数字パッドの場所に「つぎのもんだい」を出す（画面の大きさを変えないため） */}
        {finished ? (
          <div className={styles.nextArea}>
            <button type="button" className={styles.nextButton} onClick={handleNext}>
              つぎのもんだい
            </button>
          </div>
        ) : (
          <NumberPad
            onDigit={(d) => setQuiz((q) => inputDigit(q, d))}
            onDelete={() => setQuiz((q) => deleteDigit(q))}
            onSubmit={handleSubmit}
            submitDisabled={input === ''}
          />
        )}
      </div>
    </main>
  );
}
