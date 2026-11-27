import { fireEvent, render, screen } from '@testing-library/react';
import { NumberPad } from '../../src/components/NumberPad';

function setup(props: Partial<Parameters<typeof NumberPad>[0]> = {}) {
  const handlers = { onDigit: vi.fn(), onDelete: vi.fn(), onSubmit: vi.fn() };
  render(<NumberPad {...handlers} {...props} />);
  return handlers;
}

describe('NumberPad', () => {
  it('0〜9 のボタンで onDigit が呼ばれる', () => {
    const h = setup();
    for (let d = 0; d <= 9; d++) fireEvent.click(screen.getByRole('button', { name: String(d) }));
    expect(h.onDigit.mock.calls.map((c) => c[0])).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
  });

  it('「けす」「こたえる」で対応する関数が呼ばれる', () => {
    const h = setup();
    fireEvent.click(screen.getByRole('button', { name: 'けす' }));
    fireEvent.click(screen.getByRole('button', { name: 'こたえる' }));
    expect(h.onDelete).toHaveBeenCalledTimes(1);
    expect(h.onSubmit).toHaveBeenCalledTimes(1);
  });

  it('submitDisabled のとき「こたえる」は押せない', () => {
    const h = setup({ submitDisabled: true });
    const button = screen.getByRole('button', { name: 'こたえる' });
    expect(button).toBeDisabled();
    fireEvent.click(button);
    expect(h.onSubmit).not.toHaveBeenCalled();
  });

  it('disabled のときはすべてのボタンが押せない', () => {
    const h = setup({ disabled: true });
    for (const b of screen.getAllByRole('button')) {
      expect(b).toBeDisabled();
      fireEvent.click(b);
    }
    expect(h.onDigit).not.toHaveBeenCalled();
    expect(h.onDelete).not.toHaveBeenCalled();
    expect(h.onSubmit).not.toHaveBeenCalled();
  });
});
