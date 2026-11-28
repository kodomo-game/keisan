import { act, fireEvent, render, screen } from '@testing-library/react';
import App from '../../src/App';
import { createSeededRng } from '../../src/logic/rng';
import { MISMATCH_DELAY_MS } from '../../src/screens/RewardGameScreen';
import { storageWithOneChild } from '../helpers/storage';

function click(name: string | RegExp) {
  fireEvent.click(screen.getByRole('button', { name }));
}

function currentAnswer(): number {
  const text = screen.getByTestId('problem').textContent ?? '';
  const [, l, op, r] = text.match(/^(\d+) ([+−]) (\d+)/)!;
  return op === '+' ? Number(l) + Number(r) : Number(l) - Number(r);
}

function answerCorrectly() {
  for (const ch of String(currentAnswer())) click(ch);
  click('こたえる');
}

/** カードの絵柄（裏なら null） */
function symbolAt(index: number): string | null {
  const label = screen.getAllByRole('button', { name: /カード/ })[index].getAttribute('aria-label') ?? '';
  return label === 'カード うら' ? null : label.replace('カード ', '');
}

function flip(index: number): string {
  fireEvent.click(screen.getAllByRole('button', { name: /カード/ })[index]);
  return symbolAt(index)!;
}

/** 子供と同じように、めくって覚えながらすべての組をそろえる */
function solveMemoryGame() {
  const total = screen.getAllByRole('button', { name: /カード/ }).length;
  const seen = new Map<number, string>();
  const matched = new Set<number>();
  const findPartner = (symbol: string, self: number) =>
    [...seen].find(([i, s]) => s === symbol && i !== self && !matched.has(i))?.[0];

  while (matched.size < total) {
    const a = [...Array(total).keys()].find((i) => !matched.has(i) && !seen.has(i))
      ?? [...seen.keys()].find((i) => !matched.has(i))!;
    const sa = flip(a);
    seen.set(a, sa);
    let b = findPartner(sa, a);
    if (b === undefined) {
      b = [...Array(total).keys()].find((i) => !matched.has(i) && !seen.has(i))!;
    }
    const sb = flip(b);
    seen.set(b, sb);
    if (sa === sb) {
      matched.add(a).add(b);
    } else {
      act(() => {
        vi.advanceTimersByTime(MISMATCH_DELAY_MS);
      });
    }
  }
}

describe('Phase 2 の流れ', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('20ポイント貯める → ごほうびゲーム → ポイントが20減る → クリア → レベル選択へ', () => {
    vi.useFakeTimers();
    const storage = storageWithOneChild(0, null);
    render(<App storage={storage} rng={createSeededRng(21)} />);
    click(/たしざん/);
    click(/レベル7/);
    for (let i = 0; i < 3; i++) {
      answerCorrectly();
      click('つぎのもんだい');
    }
    click('もどる');
    expect(screen.getByText('いま 21ポイント')).toBeInTheDocument();

    click(/ごほうびゲーム/);
    expect(screen.getByRole('heading', { name: 'どれで あそぶ？' })).toBeInTheDocument();
    expect(storage.load().profiles[0].points).toBe(21);
    click(/えあわせ/);
    click('はい');
    expect(screen.getByRole('heading', { name: 'えあわせ' })).toBeInTheDocument();
    expect(storage.load().profiles[0].points).toBe(1);

    solveMemoryGame();
    expect(screen.getByText('クリア！')).toBeInTheDocument();
    fireEvent.click(screen.getAllByRole('button', { name: 'けいさんにもどる' })[0]);
    expect(screen.getByText('いま 1ポイント')).toBeInTheDocument();
    expect(screen.getByText('あと 19ポイント')).toBeInTheDocument();
  });

  it('ポイントリセット：「いいえ」では消えず、「はい」で0になる', () => {
    const storage = storageWithOneChild(15, null);
    render(<App storage={storage} />);
    click('せってい');
    click('ポイントをリセット');
    click('いいえ');
    expect(screen.getByText('いまの ポイント：15')).toBeInTheDocument();
    click('ポイントをリセット');
    click('はい');
    expect(screen.getByText('いまの ポイント：0')).toBeInTheDocument();
    expect(storage.load().profiles[0].points).toBe(0);
    click('もどる');
    click(/たしざん/);
    expect(screen.getByText('いま 0ポイント')).toBeInTheDocument();
  });
});
