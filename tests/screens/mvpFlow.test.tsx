import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import App from '../../src/App';
import { createSeededRng } from '../../src/logic/rng';
import { createPointStorage } from '../../src/storage/pointStorage';

function memoryBackend(): Storage {
  const data = new Map<string, string>();
  return {
    get length() {
      return data.size;
    },
    clear: () => data.clear(),
    getItem: (k) => data.get(k) ?? null,
    key: (i) => [...data.keys()][i] ?? null,
    removeItem: (k) => void data.delete(k),
    setItem: (k, v) => void data.set(k, String(v)),
  };
}

function click(name: string | RegExp) {
  fireEvent.click(screen.getByRole('button', { name }));
}

function currentAnswer(): number {
  const text = screen.getByTestId('problem').textContent ?? '';
  const [, l, op, r] = text.match(/^(\d+) ([+−]) (\d+)/)!;
  return op === '+' ? Number(l) + Number(r) : Number(l) - Number(r);
}

function answerWith(value: number) {
  for (const ch of String(value)) click(ch);
  click('こたえる');
}

describe('MVPの流れ', () => {
  it('たしざん → レベル選択 → 正解 → ポイント増加 → つぎのもんだい', () => {
    render(<App storage={createPointStorage(memoryBackend())} rng={createSeededRng(3)} />);
    click(/たしざん/);
    expect(screen.getByText('いま 0ポイント')).toBeInTheDocument();
    click(/レベル4/);
    answerWith(currentAnswer());
    expect(screen.getByText('せいかい！')).toBeInTheDocument();
    expect(screen.getByText('いま 4ポイント')).toBeInTheDocument();
    click('つぎのもんだい');
    answerWith(currentAnswer());
    expect(screen.getByText('いま 8ポイント')).toBeInTheDocument();
  });

  it('ひきざんで3回まちがえると答えが出て、ポイントは増えない', () => {
    render(<App storage={createPointStorage(memoryBackend())} rng={createSeededRng(4)} />);
    click(/ひきざん/);
    click(/レベル1/);
    const answer = currentAnswer();
    const wrong = answer === 9 ? 8 : answer + 1;
    for (let i = 0; i < 3; i++) answerWith(wrong);
    expect(screen.getByText(`こたえは ${answer} だよ`)).toBeInTheDocument();
    expect(screen.getByText('いま 0ポイント')).toBeInTheDocument();
  });

  it('アプリを開き直してもポイントが残る', () => {
    const backend = memoryBackend();
    render(<App storage={createPointStorage(backend)} rng={createSeededRng(5)} />);
    click(/たしざん/);
    click(/レベル7/);
    answerWith(currentAnswer());
    cleanup();

    render(<App storage={createPointStorage(backend)} />);
    click(/たしざん/);
    expect(screen.getByText('いま 7ポイント')).toBeInTheDocument();
  });

  it('もどるボタンでレベル選択・スタート画面に戻れる', () => {
    render(<App storage={createPointStorage(memoryBackend())} />);
    click(/たしざん/);
    click(/レベル1/);
    click('もどる');
    expect(screen.getByText('レベルを えらんでね')).toBeInTheDocument();
    click('もどる');
    expect(screen.getByRole('heading', { name: 'けいさん' })).toBeInTheDocument();
  });
});
