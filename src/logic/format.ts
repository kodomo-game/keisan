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
