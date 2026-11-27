import { fireEvent, render, screen } from '@testing-library/react';
import { QuizScreen } from '../../src/screens/QuizScreen';
import { createSeededRng } from '../../src/logic/rng';

/** 画面に出ている問題を読み取り、正しい答えを計算する */
function readProblem() {
  const text = screen.getByTestId('problem').textContent ?? '';
  const m = text.match(/^(\d+) ([+−]) (\d+) = \?$/);
  if (!m) throw new Error(`問題の形が違う: ${text}`);
  const [left, op, right] = [Number(m[1]), m[2], Number(m[3])];
  return { text, answer: op === '+' ? left + right : left - right };
}

function type(value: string) {
  for (const ch of value) fireEvent.click(screen.getByRole('button', { name: ch }));
}

function submit() {
  fireEvent.click(screen.getByRole('button', { name: 'こたえる' }));
}

function setup(level: 1 | 3 = 3) {
  const handlers = { onEarnPoints: vi.fn(), onBack: vi.fn() };
  render(<QuizScreen operation="add" level={level} points={0} rng={createSeededRng(5)} {...handlers} />);
  return handlers;
}

describe('QuizScreen', () => {
  it('問題が「左 + 右 = ?」の形で出る', () => {
    setup();
    expect(readProblem().text).toMatch(/^\d+ \+ \d+ = \?$/);
  });

  it('数字パッドで入力でき、空のときは「こたえる」が押せない', () => {
    setup();
    expect(screen.getByRole('button', { name: 'こたえる' })).toBeDisabled();
    type('12');
    expect(screen.getByTestId('answer-input')).toHaveTextContent('12');
    fireEvent.click(screen.getByRole('button', { name: 'けす' }));
    expect(screen.getByTestId('answer-input')).toHaveTextContent('1');
  });

  it('正解で「せいかい！」と「+3ポイント」、ポイントが通知される', () => {
    const h = setup(3);
    type(String(readProblem().answer));
    submit();
    expect(screen.getByText('せいかい！')).toBeInTheDocument();
    expect(screen.getByText('+3ポイント')).toBeInTheDocument();
    expect(h.onEarnPoints).toHaveBeenCalledWith(3);
  });

  it('不正解で「おしい！もういちど」と入力が空になる', () => {
    const h = setup();
    type(String(readProblem().answer + 1));
    submit();
    expect(screen.getByText('おしい！もういちど')).toBeInTheDocument();
    expect(screen.getByTestId('answer-input')).toHaveTextContent('');
    expect(h.onEarnPoints).not.toHaveBeenCalled();
  });

  it('3回まちがえると答えが出て、ポイントはもらえない', () => {
    const h = setup();
    const { answer } = readProblem();
    for (let i = 0; i < 3; i++) {
      type(String(answer + 1));
      submit();
    }
    expect(screen.getByText(`こたえは ${answer} だよ`)).toBeInTheDocument();
    expect(h.onEarnPoints).not.toHaveBeenCalled();
    // 数字パッドのかわりに「つぎのもんだい」が出る
    expect(screen.queryByRole('button', { name: '1' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'つぎのもんだい' })).toBeInTheDocument();
  });

  it('「つぎのもんだい」で次の問題が出る', () => {
    setup();
    const first = readProblem();
    type(String(first.answer));
    submit();
    fireEvent.click(screen.getByRole('button', { name: 'つぎのもんだい' }));
    expect(screen.queryByText('せいかい！')).not.toBeInTheDocument();
    expect(screen.getByTestId('answer-input')).toHaveTextContent('');
    expect(readProblem().text).toMatch(/^\d+ \+ \d+ = \?$/);
  });

  it('「もどる」でレベル選択へ', () => {
    const h = setup();
    fireEvent.click(screen.getByRole('button', { name: 'もどる' }));
    expect(h.onBack).toHaveBeenCalled();
  });
});
