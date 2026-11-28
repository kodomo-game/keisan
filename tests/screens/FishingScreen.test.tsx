import { act, fireEvent, render, screen } from '@testing-library/react';
import { FISHING_DURATION_MS } from '../../src/logic/constants';
import { createSeededRng } from '../../src/logic/rng';
import { FishingScreen } from '../../src/screens/FishingScreen';

const FAKE = ['requestAnimationFrame', 'cancelAnimationFrame', 'performance', 'setTimeout', 'clearTimeout', 'Date'] as const;

function setup(best = 0) {
  const handlers = { onFinish: vi.fn(), onBack: vi.fn() };
  render(<FishingScreen best={best} rng={createSeededRng(11)} {...handlers} />);
  return handlers;
}

function advance(ms: number) {
  act(() => {
    vi.advanceTimersByTime(ms);
  });
}

const pond = () => screen.getByRole('button', { name: /いけ/ });

/** 60秒のあいだ、0.1秒ごとに池をタップし続ける */
function playThrough() {
  for (let t = 0; t < FISHING_DURATION_MS + 500; t += 100) {
    fireEvent.click(pond());
    advance(100);
  }
}

describe('FishingScreen', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: [...FAKE] });
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('スタートを押すまで、時間は減らない', () => {
    setup();
    expect(screen.getByText('のこり 60びょう')).toBeInTheDocument();
    expect(screen.getByText('0ひき')).toBeInTheDocument();
    advance(3000);
    expect(screen.getByText('のこり 60びょう')).toBeInTheDocument();
  });

  it('スタートを押すと時間が減っていく', () => {
    setup();
    fireEvent.click(screen.getByRole('button', { name: 'スタート' }));
    expect(screen.queryByRole('button', { name: 'スタート' })).not.toBeInTheDocument();
    advance(2100);
    expect(screen.getByText('のこり 58びょう')).toBeInTheDocument();
  });

  it('池をタップすると「つれた！」か「にげられた…」が出る', () => {
    setup();
    fireEvent.click(screen.getByRole('button', { name: 'スタート' }));
    fireEvent.click(pond());
    expect(screen.getByText(/つれた！|にげられた…/)).toBeInTheDocument();
  });

  it('60秒で終わり、釣れた数が出て、onFinish が1回だけ呼ばれる', () => {
    const h = setup();
    fireEvent.click(screen.getByRole('button', { name: 'スタート' }));
    playThrough();
    expect(h.onFinish).toHaveBeenCalledTimes(1);
    const caught: number = h.onFinish.mock.calls[0][0];
    expect(caught).toBeGreaterThan(0);
    const dialog = screen.getByRole('dialog');
    expect(dialog).toHaveTextContent('おしまい！');
    expect(dialog).toHaveTextContent(/\d+(ひき|びき|ぴき) つれたよ！/);
    expect(dialog).toHaveTextContent('さいこう きろく！');

    advance(5000);
    expect(h.onFinish).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getAllByRole('button', { name: 'けいさんにもどる' })[1]);
    expect(h.onBack).toHaveBeenCalled();
  });

  it('記録を超えなかったときは「さいこう きろく！」が出ない', () => {
    setup(999);
    fireEvent.click(screen.getByRole('button', { name: 'スタート' }));
    playThrough();
    expect(screen.getByRole('dialog')).not.toHaveTextContent('さいこう きろく！');
  });

  it('途中で「けいさんにもどる」を押すと戻れる（記録は残らない）', () => {
    const h = setup();
    fireEvent.click(screen.getByRole('button', { name: 'スタート' }));
    advance(1000);
    fireEvent.click(screen.getByRole('button', { name: 'けいさんにもどる' }));
    expect(h.onBack).toHaveBeenCalled();
    expect(h.onFinish).not.toHaveBeenCalled();
  });
});
