import { fireEvent, render, screen } from '@testing-library/react';
import { ConfirmDialog } from '../../src/components/ConfirmDialog';

describe('ConfirmDialog', () => {
  it('メッセージと「はい」「いいえ」が出て、それぞれ呼ばれる', () => {
    const onConfirm = vi.fn();
    const onCancel = vi.fn();
    render(<ConfirmDialog message="ほんとうに いい？" onConfirm={onConfirm} onCancel={onCancel} />);
    expect(screen.getByRole('dialog')).toHaveTextContent('ほんとうに いい？');
    fireEvent.click(screen.getByRole('button', { name: 'はい' }));
    fireEvent.click(screen.getByRole('button', { name: 'いいえ' }));
    expect(onConfirm).toHaveBeenCalledTimes(1);
    expect(onCancel).toHaveBeenCalledTimes(1);
  });
});
