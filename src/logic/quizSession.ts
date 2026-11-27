import { MAX_MISTAKES } from './constants';
import { generateProblem, getLevelDefinition } from './problemGenerator';
import { defaultRng } from './rng';
import type { Level, Operation, Problem, QuizState, Rng, SubmitResult } from './types';

/** 問題を作る。万一作れなかったら（設計上は起きない）、標準の乱数で作り直す */
function safeGenerate(operation: Operation, level: Level, rng: Rng): Problem {
  try {
    return generateProblem(operation, level, rng);
  } catch (error) {
    console.error(error);
    return generateProblem(operation, level, defaultRng);
  }
}

export function startQuiz(operation: Operation, level: Level, rng: Rng = defaultRng): QuizState {
  return {
    problem: safeGenerate(operation, level, rng),
    input: '',
    mistakes: 0,
    status: 'answering',
    lastWasWrong: false,
  };
}

function maxInputLength(state: QuizState): number {
  const { level, operation } = state.problem;
  return getLevelDefinition(level).maxAnswerDigits[operation];
}

export function inputDigit(state: QuizState, digit: number): QuizState {
  if (state.status !== 'answering') return state;
  if (!Number.isInteger(digit) || digit < 0 || digit > 9) return state;
  if (state.input === '0') return state; // 先頭の余分な0は受け付けない
  if (state.input.length >= maxInputLength(state)) return state;
  return { ...state, input: state.input + String(digit), lastWasWrong: false };
}

export function deleteDigit(state: QuizState): QuizState {
  if (state.status !== 'answering') return state;
  return { ...state, input: state.input.slice(0, -1) };
}

export function submitAnswer(state: QuizState): SubmitResult {
  if (state.status !== 'answering' || state.input === '') {
    return { state, earnedPoints: 0 };
  }
  if (Number(state.input) === state.problem.answer) {
    return {
      state: { ...state, status: 'correct', lastWasWrong: false },
      earnedPoints: getLevelDefinition(state.problem.level).points,
    };
  }
  const mistakes = state.mistakes + 1;
  return {
    state: {
      ...state,
      input: '',
      mistakes,
      status: mistakes >= MAX_MISTAKES ? 'revealed' : 'answering',
      lastWasWrong: true,
    },
    earnedPoints: 0,
  };
}

export function nextProblem(state: QuizState, rng: Rng = defaultRng): QuizState {
  return startQuiz(state.problem.operation, state.problem.level, rng);
}
