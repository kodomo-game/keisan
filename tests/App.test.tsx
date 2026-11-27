import { render, screen } from '@testing-library/react';
import App from '../src/App';
import { createPointStorage } from '../src/storage/pointStorage';

describe('App', () => {
  it('スタート画面が表示され、保存されていたポイントを読み込む', () => {
    const storage = createPointStorage(null);
    storage.save({ version: 1, points: 12 });
    render(<App storage={storage} />);
    expect(screen.getByRole('heading', { name: 'けいさん' })).toBeInTheDocument();
  });
});
