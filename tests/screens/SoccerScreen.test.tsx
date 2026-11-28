import { act, fireEvent, render, screen } from '@testing-library/react';
import { SOCCER_COLUMN_X, SOCCER_KICKS, SOCCER_RESULT_MS } from '../../src/logic/constants';
import { createSeededRng } from '../../src/logic/rng';
import { SoccerScreen } from '../../src/screens/SoccerScreen';

const FAKE = ['requestAnimationFrame', 'cancelAnimationFrame', 'performance', 'setTimeout', 'clearTimeout', 'Date'] as const;
const COLUMN_NAMES = ['ひだり', 'まんなか', 'みぎ'];
const ZONES = ['ひだり うえ', 'まんなか うえ', 'みぎ うえ', 'ひだり した', 'まんなか した', 'みぎ した'];

function setup(best = 0) {
  const handlers = { onFinish: vi.fn(), onBack: vi.fn() };
  render(<SoccerScreen best={best} rng={createSeededRng(5)} {...handlers} />);
  return handlers;
}

function advance(ms: number) {
  act(() => {
    vi.advanceTimersByTime(ms);
  });
}

/** 画面に出ているキーパーの位置（0〜1） */
function keeperX(): number {
  return parseFloat(screen.getByTestId('keeper').style.left) / 100;
}

/** キーパーから いちばん離れた場所（ゴールが必ず決まる）と、いちばん近い場所（必ず止められる） */
function zoneFarFromKeeper(): string {
  const x = keeperX();
  const far = SOCCER_COLUMN_X.map((c, i) => [Math.abs(c - x), i] as const).sort((a, b) => b[0] - a[0])[0][1];
  return `${COLUMN_NAMES[far]} した`;
}
function zoneNearKeeper(): string {
  const x = keeperX();
  const near = SOCCER_COLUMN_X.map((c, i) => [Math.abs(c - x), i] as const).sort((a, b) => a[0] - b[0])[0][1];
  return `${COLUMN_NAMES[near]} うえ`;
}

describe('SoccerScreen', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: [...FAKE] });
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('ゴールの6つの場所のボタンと、何回目かが出る', () => {
    setup();
    for (const zone of ZONES) expect(screen.getByRole('button', { name: zone })).toBeEnabled();
    expect(screen.getByText('1かいめ / 5')).toBeInTheDocument();
    expect(screen.getByText('ゴール 0かい')).toBeInTheDocument();
  });

  it('キーパーが動いている', () => {
    setup();
    const before = keeperX();
    advance(500);
    expect(keeperX()).not.toBeCloseTo(before, 3);
  });

  it('キーパーから離れた場所をねらうと「ゴール！」、結果の表示中は蹴れない', () => {
    setup();
    fireEvent.click(screen.getByRole('button', { name: zoneFarFromKeeper() }));
    expect(screen.getByText('ゴール！')).toBeInTheDocument();
    expect(screen.getByText('ゴール 1かい')).toBeInTheDocument();
    for (const zone of ZONES) expect(screen.getByRole('button', { name: zone })).toBeDisabled();
  });

  it('キーパーの近くをねらうと「とめられた！」', () => {
    setup();
    fireEvent.click(screen.getByRole('button', { name: zoneNearKeeper() }));
    expect(screen.getByText('とめられた！')).toBeInTheDocument();
    expect(screen.getByText('ゴール 0かい')).toBeInTheDocument();
  });

  it('結果のあと、次のキックに進む', () => {
    setup();
    fireEvent.click(screen.getByRole('button', { name: 'まんなか した' }));
    advance(SOCCER_RESULT_MS + 50);
    expect(screen.getByText('2かいめ / 5')).toBeInTheDocument();
    expect(screen.queryByText(/ゴール！|とめられた！/)).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'まんなか した' })).toBeEnabled();
  });

  it('5回蹴ると終わり、ゴールの数が出て、onFinish が1回だけ呼ばれる。記録を超えたら「さいこう きろく！」', () => {
    const h = setup(4);
    for (let i = 0; i < SOCCER_KICKS; i++) {
      fireEvent.click(screen.getByRole('button', { name: zoneFarFromKeeper() }));
      advance(SOCCER_RESULT_MS + 50);
    }
    expect(h.onFinish).toHaveBeenCalledTimes(1);
    expect(h.onFinish).toHaveBeenCalledWith(5);
    const dialog = screen.getByRole('dialog');
    expect(dialog).toHaveTextContent('5かい中 5かい ゴール！');
    expect(dialog).toHaveTextContent('さいこう きろく！');
    advance(3000);
    expect(h.onFinish).toHaveBeenCalledTimes(1);
  });

  it('記録を超えなかったときは「さいこう きろく！」が出ない', () => {
    const h = setup(5);
    for (let i = 0; i < SOCCER_KICKS; i++) {
      fireEvent.click(screen.getByRole('button', { name: zoneNearKeeper() }));
      advance(SOCCER_RESULT_MS + 50);
    }
    expect(h.onFinish).toHaveBeenCalledWith(0);
    expect(screen.getByRole('dialog')).toHaveTextContent('5かい中 0かい ゴール！');
    expect(screen.getByRole('dialog')).not.toHaveTextContent('さいこう きろく！');
  });

  it('「けいさんにもどる」で戻れる', () => {
    const h = setup();
    fireEvent.click(screen.getByRole('button', { name: 'けいさんにもどる' }));
    expect(h.onBack).toHaveBeenCalled();
  });
});
