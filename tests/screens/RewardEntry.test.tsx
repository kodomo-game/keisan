import { fireEvent, render, screen } from '@testing-library/react';
import { LevelSelectScreen } from '../../src/screens/LevelSelectScreen';
import { RewardSelectScreen } from '../../src/screens/RewardSelectScreen';

describe('ごほうびゲームの入り口', () => {
  function setup(points: number) {
    const handlers = { onSelectLevel: vi.fn(), onBack: vi.fn(), onOpenRewardSelect: vi.fn() };
    render(<LevelSelectScreen operation="add" points={points} {...handlers} />);
    return handlers;
  }

  it('20ポイント未満では押せず「あと○ポイント」が出る', () => {
    setup(13);
    expect(screen.getByRole('button', { name: /ごほうびゲーム/ })).toBeDisabled();
    expect(screen.getByText('あと 7ポイント')).toBeInTheDocument();
  });

  it('20以上で押せて、押すと「どれで あそぶ？」へ（確認はまだ出ない）', () => {
    const h = setup(20);
    fireEvent.click(screen.getByRole('button', { name: /ごほうびゲーム/ }));
    expect(h.onOpenRewardSelect).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});

describe('RewardSelectScreen', () => {
  function setup(best = { fishing: 0, soccer: 0 }) {
    const handlers = { onStart: vi.fn(), onBack: vi.fn() };
    render(<RewardSelectScreen points={27} best={best} {...handlers} />);
    return handlers;
  }

  it('「どれで あそぶ？」と、4つのゲームが出る', () => {
    setup();
    expect(screen.getByRole('heading', { name: 'どれで あそぶ？' })).toBeInTheDocument();
    for (const name of [/えあわせ/, /つり/, /サッカー/, /ハンバーガー/]) {
      expect(screen.getByRole('button', { name })).toBeInTheDocument();
    }
    expect(screen.getByText('いま 27ポイント')).toBeInTheDocument();
  });

  it.each([
    [/えあわせ/, 'えあわせ', 'memory'],
    [/つり/, 'つり', 'fishing'],
    [/サッカー/, 'サッカー', 'soccer'],
    [/ハンバーガー/, 'ハンバーガーやさん', 'burger'],
  ] as const)('%s を選ぶと確認が出て、「はい」で始まる', (button, label, game) => {
    const h = setup();
    fireEvent.click(screen.getByRole('button', { name: button }));
    expect(screen.getByRole('dialog')).toHaveTextContent(`20ポイント つかって`);
    expect(screen.getByRole('dialog')).toHaveTextContent(`${label}を する？`);
    fireEvent.click(screen.getByRole('button', { name: 'はい' }));
    expect(h.onStart).toHaveBeenCalledWith(game);
  });

  it('確認で「いいえ」なら始まらない', () => {
    const h = setup();
    fireEvent.click(screen.getByRole('button', { name: /つり/ }));
    fireEvent.click(screen.getByRole('button', { name: 'いいえ' }));
    expect(h.onStart).not.toHaveBeenCalled();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('記録があれば、つり・サッカーのボタンに出る。なければ出ない', () => {
    setup({ fishing: 8, soccer: 0 });
    expect(screen.getByRole('button', { name: /つり/ })).toHaveTextContent('さいこう 8ぴき');
    expect(screen.getByRole('button', { name: /サッカー/ })).not.toHaveTextContent('さいこう');
  });

  it('サッカーの記録は「さいこう ○かい」', () => {
    setup({ fishing: 0, soccer: 4 });
    expect(screen.getByRole('button', { name: /サッカー/ })).toHaveTextContent('さいこう 4かい');
  });

  it('「もどる」で onBack', () => {
    const h = setup();
    fireEvent.click(screen.getByRole('button', { name: 'もどる' }));
    expect(h.onBack).toHaveBeenCalled();
  });
});
