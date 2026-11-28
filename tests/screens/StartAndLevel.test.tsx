import { fireEvent, render, screen, within } from '@testing-library/react';
import { StartScreen } from '../../src/screens/StartScreen';
import { LevelSelectScreen } from '../../src/screens/LevelSelectScreen';

describe('StartScreen', () => {
  function setup() {
    const handlers = { onSelectOperation: vi.fn(), onOpenSettings: vi.fn(), onSwitchProfile: vi.fn() };
    render(<StartScreen profile={{ name: 'たろう', icon: '🐶' }} {...handlers} />);
    return handlers;
  }

  it('「たしざん」「ひきざん」で選んだ種類を返す', () => {
    const h = setup();
    fireEvent.click(screen.getByRole('button', { name: /たしざん/ }));
    fireEvent.click(screen.getByRole('button', { name: /ひきざん/ }));
    expect(h.onSelectOperation.mock.calls).toEqual([['add'], ['sub']]);
  });

  it('いま選んでいるなまえとマークが出て、「かわる」で切り替えられる', () => {
    const h = setup();
    expect(screen.getByText('たろう')).toBeInTheDocument();
    expect(screen.getByText('🐶')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'かわる' }));
    expect(h.onSwitchProfile).toHaveBeenCalled();
  });
});

describe('LevelSelectScreen', () => {
  function setup(operation: 'add' | 'sub' = 'add') {
    const handlers = { onSelectLevel: vi.fn(), onBack: vi.fn(), onOpenRewardSelect: vi.fn() };
    render(<LevelSelectScreen operation={operation} points={8} {...handlers} />);
    return handlers;
  }

  it('選んだ計算の種類が表示される', () => {
    setup('sub');
    expect(screen.getByRole('heading', { name: /ひきざん/ })).toBeInTheDocument();
  });

  it('レベル1〜7のボタンに例とポイント数が出て、すべて押せる', () => {
    const h = setup('add');
    for (let level = 1; level <= 7; level++) {
      const button = screen.getByRole('button', { name: new RegExp(`レベル${level}`) });
      expect(button).toBeEnabled();
      expect(within(button).getByText(`${level}ポイント`)).toBeInTheDocument();
      fireEvent.click(button);
    }
    expect(h.onSelectLevel.mock.calls.map((c) => c[0])).toEqual([1, 2, 3, 4, 5, 6, 7]);
    expect(within(screen.getByRole('button', { name: /レベル2/ })).getByText('20 + 30')).toBeInTheDocument();
  });

  it('ひきざんでは引き算の例が出る', () => {
    setup('sub');
    expect(within(screen.getByRole('button', { name: /レベル2/ })).getByText('900 − 300')).toBeInTheDocument();
  });

  it('ポイントが表示される', () => {
    setup();
    expect(screen.getByText('いま 8ポイント')).toBeInTheDocument();
  });

  it('「もどる」でスタート画面へ', () => {
    const h = setup();
    fireEvent.click(screen.getByRole('button', { name: 'もどる' }));
    expect(h.onBack).toHaveBeenCalled();
  });
});
