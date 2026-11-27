import { render, screen } from '@testing-library/react';
import App from '../src/App';
import { storageWithOneChild } from './helpers/storage';

describe('App', () => {
  it('なまえが1つなら、スタート画面が表示される', () => {
    render(<App storage={storageWithOneChild(12, null)} />);
    expect(screen.getByRole('heading', { name: 'けいさん' })).toBeInTheDocument();
  });
});
