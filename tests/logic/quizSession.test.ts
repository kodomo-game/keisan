import { createSeededRng } from '../../src/logic/rng';
import { deleteDigit, inputDigit, nextProblem, startQuiz, submitAnswer } from '../../src/logic/quizSession';
import type { Problem, QuizState } from '../../src/logic/types';

function stateWith(problem: Problem, input = ''): QuizState {
  return { problem, input, mistakes: 0, status: 'answering', lastWasWrong: false };
}

function typeNumber(state: QuizState, value: string): QuizState {
  return value.split('').reduce((s, ch) => inputDigit(s, Number(ch)), state);
}

const level3Problem: Problem = { operation: 'add', level: 3, left: 420, right: 230, answer: 650 };

describe('startQuiz', () => {
  it('指定した種類・レベルの問題で、回答中の状態から始まる', () => {
    const s = startQuiz('sub', 4, createSeededRng(1));
    expect(s.problem.operation).toBe('sub');
    expect(s.problem.level).toBe(4);
    expect(s).toMatchObject({ input: '', mistakes: 0, status: 'answering', lastWasWrong: false });
  });
});

describe('inputDigit / deleteDigit', () => {
  it('数字を追加し、最後の1文字を消せる', () => {
    let s = typeNumber(stateWith(level3Problem), '65');
    expect(s.input).toBe('65');
    s = deleteDigit(s);
    expect(s.input).toBe('6');
    s = deleteDigit(deleteDigit(s));
    expect(s.input).toBe('');
  });

  it('最大桁数を超える入力は無視する（レベル3たしざんは5桁まで）', () => {
    expect(typeNumber(stateWith(level3Problem), '1234567').input).toBe('12345');
  });

  it('先頭の余分な0は受け付けない（「0」だけは入力できる）', () => {
    let s = inputDigit(stateWith(level3Problem), 0);
    expect(s.input).toBe('0');
    s = inputDigit(s, 5);
    expect(s.input).toBe('0');
  });

  it('0〜9以外は無視する', () => {
    expect(inputDigit(stateWith(level3Problem), 10).input).toBe('');
    expect(inputDigit(stateWith(level3Problem), -1).input).toBe('');
  });

  it('入力すると「おしい！」表示が消える', () => {
    const s = { ...stateWith(level3Problem), lastWasWrong: true };
    expect(inputDigit(s, 1).lastWasWrong).toBe(false);
  });

  it('元の状態を書き換えない', () => {
    const s = stateWith(level3Problem);
    inputDigit(s, 1);
    expect(s.input).toBe('');
  });
});

describe('submitAnswer', () => {
  it('入力が空なら何もしない', () => {
    const s = stateWith(level3Problem);
    expect(submitAnswer(s)).toEqual({ state: s, earnedPoints: 0 });
  });

  it('正解ならレベルと同じポイントがもらえる', () => {
    const r = submitAnswer(typeNumber(stateWith(level3Problem), '650'));
    expect(r.state.status).toBe('correct');
    expect(r.earnedPoints).toBe(3);
  });

  it('不正解なら入力が空になり、ミスが1増える', () => {
    const r = submitAnswer(typeNumber(stateWith(level3Problem), '640'));
    expect(r.earnedPoints).toBe(0);
    expect(r.state).toMatchObject({ status: 'answering', input: '', mistakes: 1, lastWasWrong: true });
  });

  it('2回間違えたあとに正解しても満額もらえる', () => {
    let s = submitAnswer(typeNumber(stateWith(level3Problem), '1')).state;
    s = submitAnswer(typeNumber(s, '2')).state;
    const r = submitAnswer(typeNumber(s, '650'));
    expect(r.state.status).toBe('correct');
    expect(r.earnedPoints).toBe(3);
  });

  it('3回間違えると答えを表示し、ポイントは0', () => {
    let s = stateWith(level3Problem);
    for (let i = 0; i < 2; i++) s = submitAnswer(typeNumber(s, '1')).state;
    const r = submitAnswer(typeNumber(s, '1'));
    expect(r.state).toMatchObject({ status: 'revealed', mistakes: 3 });
    expect(r.earnedPoints).toBe(0);
  });

  it('正解・答え表示のあとは回答も入力も受け付けない', () => {
    const correct = submitAnswer(typeNumber(stateWith(level3Problem), '650')).state;
    expect(submitAnswer(correct)).toEqual({ state: correct, earnedPoints: 0 });
    expect(inputDigit(correct, 1)).toBe(correct);
    expect(deleteDigit(correct)).toBe(correct);
  });
});

describe('nextProblem', () => {
  it('同じ種類・同じレベルの新しい問題で回答中に戻る', () => {
    const rng = createSeededRng(9);
    const done = submitAnswer(typeNumber(stateWith(level3Problem), '650')).state;
    const next = nextProblem(done, rng);
    expect(next.problem.operation).toBe('add');
    expect(next.problem.level).toBe(3);
    expect(next).toMatchObject({ input: '', mistakes: 0, status: 'answering', lastWasWrong: false });
  });
});

describe('出題で例外が起きたとき', () => {
  // いつも同じ値を返す乱数では、レベル3のひきざんは答え0の問題しか作れず、作り直しの上限で例外になる
  const stuckRng = () => 0.99999;

  it('問題を作る部品そのものは例外を投げる（前提の確認）', async () => {
    const { generateProblem } = await import('../../src/logic/problemGenerator');
    expect(() => generateProblem('sub', 3, stuckRng)).toThrow();
  });

  it('startQuiz は別の乱数で作り直して、正しい問題を返す', () => {
    const s = startQuiz('sub', 3, stuckRng);
    expect(s.problem.level).toBe(3);
    expect(s.problem.answer).toBeGreaterThanOrEqual(1);
    expect(s.problem.left - s.problem.right).toBe(s.problem.answer);
  });

  it('nextProblem も同じように作り直す', () => {
    const s = nextProblem(stateWith({ operation: 'sub', level: 3, left: 650, right: 230, answer: 420 }), stuckRng);
    expect(s.problem.answer).toBeGreaterThanOrEqual(1);
  });
});
