import { act, fireEvent, render, screen } from '@testing-library/react';
import { RewardGameScreen, MISMATCH_DELAY_MS } from '../../src/screens/RewardGameScreen';
import { createMemoryGame } from '../../src/logic/memoryGame';
import { createSeededRng } from '../../src/logic/rng';
import { MEMORY_SYMBOLS } from '../../src/logic/constants';

const SEED = 11;
/** 画面と同じ並びを作って、カードの絵柄を知る */
const layout = createMemoryGame(createSeededRng(SEED)).cards;

function cards() {
  return screen.getAllByRole('button', { name: /カード/ });
}

function tap(index: number) {
  fireEvent.click(cards()[index]);
}

function setup() {
  const onBack = vi.fn();
  render(<RewardGameScreen onBack={onBack} rng={createSeededRng(SEED)} />);
  return onBack;
}

describe('RewardGameScreen', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('16枚のカードが裏向きで並ぶ', () => {
    setup();
    expect(cards()).toHaveLength(16);
    for (const c of cards()) expect(c).toHaveAccessibleName(/うら/);
  });

  it('タップでめくれて絵柄が見える', () => {
    setup();
    tap(0);
    expect(cards()[0]).toHaveTextContent(layout[0].symbol);
  });

  it('そろわない2枚は少し待つと裏に戻る', () => {
    vi.useFakeTimers();
    setup();
    const other = layout.findIndex((c) => c.symbol !== layout[0].symbol);
    tap(0);
    tap(other);
    expect(cards()[other]).toHaveTextContent(layout[other].symbol);
    expect(screen.getByText('1かい')).toBeInTheDocument();
    act(() => {
      vi.advanceTimersByTime(MISMATCH_DELAY_MS);
    });
    expect(cards()[0]).toHaveAccessibleName(/うら/);
    expect(cards()[other]).toHaveAccessibleName(/うら/);
  });

  it('全部そろえると「クリア！」と手数が出て、「けいさんにもどる」で戻れる', () => {
    const onBack = setup();
    for (const symbol of MEMORY_SYMBOLS) {
      const [a, b] = layout.flatMap((c, i) => (c.symbol === symbol ? [i] : []));
      tap(a);
      tap(b);
    }
    expect(screen.getByText('クリア！')).toBeInTheDocument();
    expect(screen.getByText('8かいで そろえたよ')).toBeInTheDocument();
    fireEvent.click(screen.getAllByRole('button', { name: 'けいさんにもどる' })[0]);
    expect(onBack).toHaveBeenCalled();
  });

  it('とちゅうでも「けいさんにもどる」で戻れる', () => {
    const onBack = setup();
    fireEvent.click(screen.getByRole('button', { name: 'けいさんにもどる' }));
    expect(onBack).toHaveBeenCalled();
  });
});
