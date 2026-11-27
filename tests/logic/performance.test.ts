import { generateProblem } from '../../src/logic/problemGenerator';
import { createSeededRng } from '../../src/logic/rng';
import { LEVELS } from '../../src/logic/levels';
import type { Operation } from '../../src/logic/types';

describe('性能', () => {
  it.each(LEVELS.flatMap((d) => (['add', 'sub'] as Operation[]).map((op) => [d.level, op] as const)))(
    'レベル%i %s：1万問を100ミリ秒以内に作れる',
    (level, operation) => {
      const rng = createSeededRng(1);
      generateProblem(operation, level, rng); // 準備運転
      const start = performance.now();
      for (let i = 0; i < 10000; i++) generateProblem(operation, level, rng);
      expect(performance.now() - start).toBeLessThan(100);
    },
  );
});
