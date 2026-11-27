import { fireEvent, render, screen } from '@testing-library/react';
import { PROFILE_ICONS } from '../../src/logic/constants';
import { ProfileEditScreen } from '../../src/screens/ProfileEditScreen';
import { ProfileSelectScreen } from '../../src/screens/ProfileSelectScreen';
import { savedData } from '../helpers/storage';

describe('ProfileSelectScreen', () => {
  function setup(names: string[], canAdd = true) {
    const handlers = { onSelect: vi.fn(), onAdd: vi.fn() };
    const { profiles } = savedData(...names.map((n): [string, number] => [n, 0]));
    render(<ProfileSelectScreen profiles={profiles} canAdd={canAdd} {...handlers} />);
    return handlers;
  }

  it('「だれが つかう？」と、なまえのボタンがマークつきで並ぶ', () => {
    setup(['たろう', 'はなこ']);
    expect(screen.getByRole('heading', { name: 'だれが つかう？' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /たろう/ })).toHaveTextContent('🐶');
    expect(screen.getByRole('button', { name: /はなこ/ })).toHaveTextContent('🐱');
  });

  it('なまえを押すと、そのidを返す', () => {
    const h = setup(['たろう', 'はなこ']);
    fireEvent.click(screen.getByRole('button', { name: /はなこ/ }));
    expect(h.onSelect).toHaveBeenCalledWith(2);
  });

  it('「＋ ふやす」で onAdd', () => {
    const h = setup(['たろう']);
    fireEvent.click(screen.getByRole('button', { name: /ふやす/ }));
    expect(h.onAdd).toHaveBeenCalled();
  });

  it('上限のときは「＋ ふやす」が出ない', () => {
    setup(['あ', 'い', 'う', 'え', 'お'], false);
    expect(screen.queryByRole('button', { name: /ふやす/ })).not.toBeInTheDocument();
  });
});

describe('ProfileEditScreen', () => {
  function setup(props: Partial<Parameters<typeof ProfileEditScreen>[0]> = {}) {
    const handlers = { onSave: vi.fn(), onCancel: vi.fn() };
    render(
      <ProfileEditScreen mode="create" initialName="" initialIcon="🐰" canCancel {...handlers} {...props} />,
    );
    return handlers;
  }

  const input = () => screen.getByLabelText(/なまえ/);
  const saveButton = () => screen.getByRole('button', { name: 'できた' });

  it('作るときは「なまえを つくろう」、変えるときは「なまえを かえる」', () => {
    setup();
    expect(screen.getByRole('heading', { name: 'なまえを つくろう' })).toBeInTheDocument();
  });

  it('変えるときは、いまのなまえとマークが入っている', () => {
    setup({ mode: 'edit', initialName: 'たろう', initialIcon: '🐻' });
    expect(screen.getByRole('heading', { name: 'なまえを かえる' })).toBeInTheDocument();
    expect(input()).toHaveValue('たろう');
    expect(screen.getByRole('button', { name: 'マーク 🐻' })).toHaveAttribute('aria-pressed', 'true');
  });

  it('入力欄は文字を入力できる text 入力', () => {
    setup();
    expect(input()).toHaveAttribute('type', 'text');
  });

  it('なまえが空・空白だけのときは「できた」を押せない', () => {
    setup();
    expect(saveButton()).toBeDisabled();
    fireEvent.change(input(), { target: { value: '   ' } });
    expect(saveButton()).toBeDisabled();
  });

  it('9文字以上だと「8もじまでに してね」と出て、押せない', () => {
    setup();
    fireEvent.change(input(), { target: { value: 'あいうえおかきくけ' } });
    expect(screen.getByText('8もじまでに してね')).toBeInTheDocument();
    expect(saveButton()).toBeDisabled();
    fireEvent.change(input(), { target: { value: 'あいうえおかきく' } });
    expect(screen.queryByText('8もじまでに してね')).not.toBeInTheDocument();
    expect(saveButton()).toBeEnabled();
  });

  it('マーク8種類から選んで「できた」で、なまえとマークを返す', () => {
    const h = setup();
    for (const icon of PROFILE_ICONS) expect(screen.getByRole('button', { name: `マーク ${icon}` })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'マーク 🐰' })).toHaveAttribute('aria-pressed', 'true');
    fireEvent.click(screen.getByRole('button', { name: 'マーク 🐸' }));
    expect(screen.getByRole('button', { name: 'マーク 🐸' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: 'マーク 🐰' })).toHaveAttribute('aria-pressed', 'false');
    fireEvent.change(input(), { target: { value: ' はなこ ' } });
    fireEvent.click(saveButton());
    expect(h.onSave).toHaveBeenCalledWith('はなこ', '🐸');
  });

  it('キーボードの「完了」（送信）でも保存できる。正しくなければ保存しない', () => {
    const h = setup();
    fireEvent.submit(input());
    expect(h.onSave).not.toHaveBeenCalled();
    fireEvent.change(input(), { target: { value: 'たろう' } });
    fireEvent.submit(input());
    expect(h.onSave).toHaveBeenCalledWith('たろう', '🐰');
  });

  it('「もどる」で onCancel', () => {
    const h = setup();
    fireEvent.click(screen.getByRole('button', { name: 'もどる' }));
    expect(h.onCancel).toHaveBeenCalled();
  });

  it('canCancel=false なら「もどる」が出ない', () => {
    setup({ canCancel: false });
    expect(screen.queryByRole('button', { name: 'もどる' })).not.toBeInTheDocument();
  });
});
