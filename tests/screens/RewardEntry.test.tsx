import { fireEvent, render, screen } from '@testing-library/react';
import { LevelSelectScreen } from '../../src/screens/LevelSelectScreen';

function setup(points: number) {
  const handlers = { onSelectLevel: vi.fn(), onBack: vi.fn(), onStartReward: vi.fn() };
  render(<LevelSelectScreen operation="add" points={points} {...handlers} />);
  return handlers;
}

describe('ごほうびゲームの入り口', () => {
  it('20ポイント未満では押せず「あと○ポイント」が出る', () => {
    setup(13);
    expect(screen.getByRole('button', { name: /ごほうびゲーム/ })).toBeDisabled();
    expect(screen.getByText('あと 7ポイント')).toBeInTheDocument();
  });

  it('20以上で押せて、確認で「はい」を選ぶと始まる', () => {
    const h = setup(20);
    fireEvent.click(screen.getByRole('button', { name: /ごほうびゲーム/ }));
    expect(screen.getByRole('dialog')).toHaveTextContent('20ポイント');
    fireEvent.click(screen.getByRole('button', { name: 'はい' }));
    expect(h.onStartReward).toHaveBeenCalledTimes(1);
  });

  it('確認で「いいえ」を選ぶと何も起きない', () => {
    const h = setup(25);
    fireEvent.click(screen.getByRole('button', { name: /ごほうびゲーム/ }));
    fireEvent.click(screen.getByRole('button', { name: 'いいえ' }));
    expect(h.onStartReward).not.toHaveBeenCalled();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});
