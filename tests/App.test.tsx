import { render, screen } from '@testing-library/react';
import App from '../src/App';

describe('App', () => {
  it('アプリ名が表示される', () => {
    render(<App />);
    expect(screen.getByRole('heading', { name: 'けいさん' })).toBeInTheDocument();
  });
});
