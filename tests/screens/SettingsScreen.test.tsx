import { fireEvent, render, screen } from '@testing-library/react';
import { SettingsScreen } from '../../src/screens/SettingsScreen';
import { StartScreen } from '../../src/screens/StartScreen';

function setup(isPersistent = true) {
  const handlers = { onReset: vi.fn(), onBack: vi.fn() };
  render(<SettingsScreen points={15} isPersistent={isPersistent} {...handlers} />);
  return handlers;
}

describe('SettingsScreen', () => {
  it('スタート画面の小さなボタンから設定を開ける', () => {
    const onOpenSettings = vi.fn();
    render(<StartScreen onSelectOperation={vi.fn()} onOpenSettings={onOpenSettings} />);
    fireEvent.click(screen.getByRole('button', { name: 'せってい' }));
    expect(onOpenSettings).toHaveBeenCalled();
  });

  it('リセットの確認で「はい」なら onReset', () => {
    const h = setup();
    fireEvent.click(screen.getByRole('button', { name: 'ポイントをリセット' }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'はい' }));
    expect(h.onReset).toHaveBeenCalledTimes(1);
  });

  it('リセットの確認で「いいえ」なら何もしない', () => {
    const h = setup();
    fireEvent.click(screen.getByRole('button', { name: 'ポイントをリセット' }));
    fireEvent.click(screen.getByRole('button', { name: 'いいえ' }));
    expect(h.onReset).not.toHaveBeenCalled();
  });

  it('保存できない環境では注意が出る', () => {
    setup(false);
    expect(screen.getByText(/このままでは ポイントが のこりません/)).toBeInTheDocument();
  });

  it('保存できる環境では注意は出ない', () => {
    setup(true);
    expect(screen.queryByText(/このままでは ポイントが のこりません/)).not.toBeInTheDocument();
  });

  it('「もどる」で戻れる', () => {
    const h = setup();
    fireEvent.click(screen.getByRole('button', { name: 'もどる' }));
    expect(h.onBack).toHaveBeenCalled();
  });
});
