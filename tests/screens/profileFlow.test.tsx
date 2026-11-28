import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import App from '../../src/App';
import { LEGACY_STORAGE_KEY } from '../../src/logic/constants';
import { createSeededRng } from '../../src/logic/rng';
import { createPointStorage } from '../../src/storage/pointStorage';
import { memoryBackend, savedData } from '../helpers/storage';

function click(name: string | RegExp) {
  fireEvent.click(screen.getByRole('button', { name }));
}

function createProfile(name: string, icon?: string) {
  fireEvent.change(screen.getByLabelText(/なまえ/), { target: { value: name } });
  if (icon) click(`マーク ${icon}`);
  click('できた');
}

function answerCorrectly() {
  const text = screen.getByTestId('problem').textContent ?? '';
  const [, l, op, r] = text.match(/^(\d+) ([+−]) (\d+)/)!;
  const answer = op === '+' ? Number(l) + Number(r) : Number(l) - Number(r);
  for (const ch of String(answer)) click(ch);
  click('こたえる');
}

/** スタート画面から、指定したレベルで1問正解してスタート画面に戻る */
function earnAt(level: number) {
  click(/たしざん/);
  click(new RegExp(`レベル${level}`));
  answerCorrectly();
  click('もどる');
  click('もどる');
}

describe('なまえ機能の流れ', () => {
  it('はじめて開くと、なまえを作る画面が出て（もどるはない）、作るとスタート画面になる', () => {
    render(<App storage={createPointStorage(memoryBackend())} />);
    expect(screen.getByRole('heading', { name: 'なまえを つくろう' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'もどる' })).not.toBeInTheDocument();
    createProfile('たろう', '🐻');
    expect(screen.getByRole('heading', { name: 'けいさん' })).toBeInTheDocument();
    expect(screen.getByText('たろう')).toBeInTheDocument();
    expect(screen.getByText('🐻')).toBeInTheDocument();
  });

  it('旧版で貯めたポイントは、最初に作ったなまえに引き継がれる', () => {
    const backend = memoryBackend({ [LEGACY_STORAGE_KEY]: '{"version":1,"points":27}' });
    render(<App storage={createPointStorage(backend)} />);
    createProfile('たろう');
    click(/たしざん/);
    expect(screen.getByText('いま 27ポイント')).toBeInTheDocument();
    cleanup();

    // 開き直しても、二重に引き継がれない
    render(<App storage={createPointStorage(backend)} />);
    click('かわる');
    click(/ふやす/);
    createProfile('はなこ');
    click(/たしざん/);
    expect(screen.getByText('いま 0ポイント')).toBeInTheDocument();
  });

  it('2人のポイントは混ざらず、「かわる」で切り替えられる', () => {
    const backend = memoryBackend();
    render(<App storage={createPointStorage(backend)} rng={createSeededRng(7)} />);
    createProfile('たろう');
    earnAt(7);

    click('かわる');
    expect(screen.getByRole('heading', { name: 'だれが つかう？' })).toBeInTheDocument();
    click(/ふやす/);
    createProfile('はなこ', '🐰');
    earnAt(3);
    click(/たしざん/);
    expect(screen.getByText('いま 3ポイント')).toBeInTheDocument();
    click('もどる');

    click('かわる');
    click(/たろう/);
    click(/たしざん/);
    expect(screen.getByText('いま 7ポイント')).toBeInTheDocument();
  });

  it('開き直すと、なまえが2つ以上なら「だれが つかう？」、1つなら飛ばしてスタート画面', () => {
    const two = memoryBackend();
    createPointStorage(two).save(savedData(['たろう', 7], ['はなこ', 3]));
    render(<App storage={createPointStorage(two)} />);
    expect(screen.getByRole('heading', { name: 'だれが つかう？' })).toBeInTheDocument();
    cleanup();

    const one = memoryBackend();
    createPointStorage(one).save(savedData(['たろう', 7]));
    render(<App storage={createPointStorage(one)} />);
    expect(screen.getByRole('heading', { name: 'けいさん' })).toBeInTheDocument();
    expect(screen.getByText('たろう')).toBeInTheDocument();
  });

  it('5人まで作れて、5人になると「＋ ふやす」が出ない', () => {
    render(<App storage={createPointStorage(memoryBackend())} />);
    createProfile('いち');
    for (const name of ['に', 'さん', 'よん', 'ご']) {
      click('かわる');
      click(/ふやす/);
      createProfile(name);
    }
    click('かわる');
    expect(screen.getAllByRole('button', { name: /いち|に|さん|よん|ご/ })).toHaveLength(5);
    expect(screen.queryByRole('button', { name: /ふやす/ })).not.toBeInTheDocument();
  });

  it('作る途中で「もどる」を押すと「だれが つかう？」に戻り、なまえは増えない', () => {
    const backend = memoryBackend();
    createPointStorage(backend).save(savedData(['たろう', 0]));
    render(<App storage={createPointStorage(backend)} />);
    click('かわる');
    click(/ふやす/);
    click('もどる');
    expect(screen.getByRole('heading', { name: 'だれが つかう？' })).toBeInTheDocument();
    expect(createPointStorage(backend).load().profiles).toHaveLength(1);
  });

  it('設定画面でなまえを変えられる（ポイントはそのまま）', () => {
    const backend = memoryBackend();
    createPointStorage(backend).save(savedData(['たろう', 9]));
    render(<App storage={createPointStorage(backend)} />);
    click('せってい');
    click('なまえを かえる');
    expect(screen.getByLabelText(/なまえ/)).toHaveValue('たろう');
    createProfile('じろう', '🐼');
    expect(screen.getByText('いまの ポイント：9')).toBeInTheDocument();
    click('もどる');
    expect(screen.getByText('じろう')).toBeInTheDocument();
    expect(createPointStorage(backend).load().profiles[0]).toMatchObject({ name: 'じろう', icon: '🐼', points: 9 });
  });

  it('設定画面でなまえを消すと、残りのなまえで画面が決め直される', () => {
    const backend = memoryBackend();
    createPointStorage(backend).save(savedData(['たろう', 9], ['はなこ', 4]));
    render(<App storage={createPointStorage(backend)} />);
    click(/たろう/);
    click('せってい');
    click('なまえを けす');
    click('いいえ');
    expect(createPointStorage(backend).load().profiles).toHaveLength(2);
    click('なまえを けす');
    click('はい');
    // 残りが1人なので、そのままスタート画面
    expect(screen.getByText('はなこ')).toBeInTheDocument();
    expect(createPointStorage(backend).load().profiles.map((p) => p.name)).toEqual(['はなこ']);

    click('せってい');
    click('なまえを けす');
    click('はい');
    // 0人になったので、なまえを作る画面
    expect(screen.getByRole('heading', { name: 'なまえを つくろう' })).toBeInTheDocument();
  });

  it('ごほうびゲームのポイントは、選んでいるなまえから減る', () => {
    const backend = memoryBackend();
    createPointStorage(backend).save(savedData(['たろう', 25], ['はなこ', 30]));
    render(<App storage={createPointStorage(backend)} />);
    click(/はなこ/);
    click(/たしざん/);
    click(/ごほうびゲーム/);
    click(/サッカー/);
    click('はい');
    expect(createPointStorage(backend).load().profiles.map((p) => p.points)).toEqual([25, 10]);
  });
});
