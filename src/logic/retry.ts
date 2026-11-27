/** 作り直しの上限 */
export const MAX_RETRIES = 1000;

/** 条件を満たす値ができるまで作り直す。上限を超えたら例外を投げる */
export function generateWithRetry<T>(create: () => T, accept: (value: T) => boolean): T {
  for (let i = 0; i < MAX_RETRIES; i++) {
    const value = create();
    if (accept(value)) {
      return value;
    }
  }
  throw new Error(`問題を${MAX_RETRIES}回作り直しても条件を満たせませんでした`);
}
