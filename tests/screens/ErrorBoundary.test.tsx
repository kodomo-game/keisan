import { fireEvent, render, screen } from '@testing-library/react';
import { ErrorBoundary } from '../../src/components/ErrorBoundary';
import App from '../../src/App';
import { createPointStorage } from '../../src/storage/pointStorage';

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
    const storage = createPointStorage(null);
    storage.save({ version: 1, points: 12 });
    render(
      <ErrorBoundary>
        <Bomb />
      </ErrorBoundary>,
    );
    expect(storage.load().points).toBe(12);
    shouldThrow = false;
    fireEvent.click(screen.getByRole('button', { name: 'さいしょから' }));
    render(<App storage={storage} />);
    fireEvent.click(screen.getByRole('button', { name: /たしざん/ }));
    expect(screen.getByText('いま 12ポイント')).toBeInTheDocument();
  });
});
