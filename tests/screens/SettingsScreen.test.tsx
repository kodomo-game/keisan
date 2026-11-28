import { fireEvent, render, screen } from '@testing-library/react';
import { SettingsScreen } from '../../src/screens/SettingsScreen';
import { StartScreen } from '../../src/screens/StartScreen';

function setup(isPersistent = true) {
  const handlers = { onReset: vi.fn(), onBack: vi.fn(), onEditProfile: vi.fn(), onDeleteProfile: vi.fn() };
  render(
    <SettingsScreen
      profile={{ id: 1, name: 'たろう', icon: '🐶', points: 15, best: { fishing: 0, soccer: 0 } }}
      isPersistent={isPersistent}
      {...handlers}
    />,
  );
  return handlers;
}

describe('SettingsScreen', () => {
  it('スタート画面の小さなボタンから設定を開ける', () => {
    const onOpenSettings = vi.fn();
    render(
      <StartScreen
        profile={{ name: 'たろう', icon: '🐶' }}
        onSelectOperation={vi.fn()}
        onOpenSettings={onOpenSettings}
        onSwitchProfile={vi.fn()}
      />,
    );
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

  it('いまのなまえとポイントが出る', () => {
    setup();
    expect(screen.getByText(/たろう/)).toBeInTheDocument();
    expect(screen.getByText('いまの ポイント：15')).toBeInTheDocument();
  });

  it('「なまえを かえる」で onEditProfile', () => {
    const h = setup();
    fireEvent.click(screen.getByRole('button', { name: 'なまえを かえる' }));
    expect(h.onEditProfile).toHaveBeenCalled();
  });

  it('「なまえを けす」の確認で「はい」なら onDeleteProfile', () => {
    const h = setup();
    fireEvent.click(screen.getByRole('button', { name: 'なまえを けす' }));
    expect(screen.getByRole('dialog')).toHaveTextContent('たろう を けす？');
    expect(screen.getByRole('dialog')).toHaveTextContent('ポイントも きえます');
    fireEvent.click(screen.getByRole('button', { name: 'はい' }));
    expect(h.onDeleteProfile).toHaveBeenCalledTimes(1);
    expect(h.onReset).not.toHaveBeenCalled();
  });

  it('「なまえを けす」の確認で「いいえ」なら何もしない', () => {
    const h = setup();
    fireEvent.click(screen.getByRole('button', { name: 'なまえを けす' }));
    fireEvent.click(screen.getByRole('button', { name: 'いいえ' }));
    expect(h.onDeleteProfile).not.toHaveBeenCalled();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('「もどる」で戻れる', () => {
    const h = setup();
    fireEvent.click(screen.getByRole('button', { name: 'もどる' }));
    expect(h.onBack).toHaveBeenCalled();
  });
});
