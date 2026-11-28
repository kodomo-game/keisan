import type { Operation } from './types';

export function operatorSymbol(operation: Operation): string {
  return operation === 'add' ? '+' : '−';
}

/** 画面に出す式（例：「420 + 230」「900 − 300」） */
export function formatExpression(left: number, operation: Operation, right: number): string {
  return `${left} ${operatorSymbol(operation)} ${right}`;
}

/** レベル定義の例（「20+30」「900-300」）を画面用の形にする */
export function formatExample(example: string): string {
  return example.replace('+', ' + ').replace('-', ' − ');
}

/** 魚の数（例：「1ぴき」「2ひき」「3びき」）。読み方に合わせて、ひき・びき・ぴき を使い分ける */
export function formatFishCount(count: number): string {
  if (count === 0) return '0ひき';
  const lastDigit = count % 10;
  if (lastDigit === 3) return `${count}びき`;
  if ([0, 1, 6, 8].includes(lastDigit)) return `${count}ぴき`;
  return `${count}ひき`;
}
