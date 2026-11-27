import { fireEvent, render, screen } from '@testing-library/react';
import { ErrorBoundary } from '../../src/components/ErrorBoundary';
import App from '../../src/App';
import { storageWithOneChild } from '../helpers/storage';

let shouldThrow = true;
function Bomb() {
  if (shouldThrow) throw new Error('こわれた');
  return <p>なおった</p>;
}

describe('ErrorBoundary', () => {
  beforeEach(() => {
    shouldThrow = true;
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('エラーが起きると案内と「さいしょから」ボタンが出る', () => {
    render(
      <ErrorBoundary>
        <Bomb />
      </ErrorBoundary>,
    );
    expect(screen.getByText('もういちど ひらいてね')).toBeInTheDocument();
    shouldThrow = false;
    fireEvent.click(screen.getByRole('button', { name: 'さいしょから' }));
    expect(screen.getByText('なおった')).toBeInTheDocument();
  });

  it('エラーが起きてもポイントは消えない', () => {
    const storage = storageWithOneChild(12, null);
    render(
      <ErrorBoundary>
        <Bomb />
      </ErrorBoundary>,
    );
    expect(storage.load().profiles[0].points).toBe(12);
    shouldThrow = false;
    fireEvent.click(screen.getByRole('button', { name: 'さいしょから' }));
    render(<App storage={storage} />);
    fireEvent.click(screen.getByRole('button', { name: /たしざん/ }));
    expect(screen.getByText('いま 12ポイント')).toBeInTheDocument();
  });
});
