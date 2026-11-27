import type { Level, Operation, Problem } from '../../src/logic/types';
import { generateProblem } from '../../src/logic/problemGenerator';
import { createSeededRng } from '../../src/logic/rng';

export const SAMPLE_SIZE = 1000;

/** シード付き乱数で同じ条件の問題をたくさん作る */
export function sampleProblems(operation: Operation, level: Level, count = SAMPLE_SIZE, seed = 2026): Problem[] {
  const rng = createSeededRng(seed);
  return Array.from({ length: count }, () => generateProblem(operation, level, rng));
}

/** 桁数 */
export function digitCount(n: number): number {
  return String(Math.abs(n)).length;
}

/** 下の位から順に並べた各桁の数字 */
export function digitsFromLowest(n: number): number[] {
  return String(n).split('').reverse().map(Number);
}

/** 筆算したときの繰り上がりの回数 */
export function countCarries(a: number, b: number): number {
  const da = digitsFromLowest(a);
  const db = digitsFromLowest(b);
  let carry = 0;
  let count = 0;
  for (let i = 0; i < Math.max(da.length, db.length); i++) {
    const sum = (da[i] ?? 0) + (db[i] ?? 0) + carry;
    carry = sum >= 10 ? 1 : 0;
    count += carry;
  }
  return count;
}

/** 筆算したときの繰り下がりの回数（a ≧ b を前提とする） */
export function countBorrows(a: number, b: number): number {
  const da = digitsFromLowest(a);
  const db = digitsFromLowest(b);
  let borrow = 0;
  let count = 0;
  for (let i = 0; i < da.length; i++) {
    const diff = da[i] - (db[i] ?? 0) - borrow;
    borrow = diff < 0 ? 1 : 0;
    count += borrow;
  }
  return count;
}

/** 一番上の桁から数えて keep 桁より下がすべて0か */
export function onlyTopDigitsNonZero(n: number, keep: number): boolean {
  const s = String(n);
  return /^[1-9]/.test(s) && /^0*$/.test(s.slice(keep));
}

export function expectCorrectAnswer(p: Problem): void {
  const expected = p.operation === 'add' ? p.left + p.right : p.left - p.right;
  if (p.answer !== expected) {
    throw new Error(`答えが違う: ${JSON.stringify(p)}`);
  }
}
