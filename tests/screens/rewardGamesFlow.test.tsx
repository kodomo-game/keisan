import { act, fireEvent, render, screen } from '@testing-library/react';
import App from '../../src/App';
import { FISHING_DURATION_MS, SOCCER_COLUMN_X, SOCCER_KICKS, SOCCER_RESULT_MS } from '../../src/logic/constants';
import { createSeededRng } from '../../src/logic/rng';
import { createPointStorage } from '../../src/storage/pointStorage';
import { memoryBackend, savedData } from '../helpers/storage';

const FAKE = ['requestAnimationFrame', 'cancelAnimationFrame', 'performance', 'setTimeout', 'clearTimeout', 'Date'] as const;
const COLUMN_NAMES = ['ひだり', 'まんなか', 'みぎ'];

function click(name: string | RegExp) {
  fireEvent.click(screen.getByRole('button', { name }));
}

function advance(ms: number) {
  act(() => {
    vi.advanceTimersByTime(ms);
  });
}

/** 「おしまい」の画面から、けいさん（レベル選択）に戻る */
function backFromResult() {
  const dialog = screen.getByRole('dialog');
  fireEvent.click(dialog.querySelector('button')!);
}

/** サッカーを、キーパーからいちばん離れた場所をねらって5回蹴る（5回ともゴール） */
function playSoccerPerfectly() {
  for (let i = 0; i < SOCCER_KICKS; i++) {
    const x = parseFloat(screen.getByTestId('keeper').style.left) / 100;
    const far = SOCCER_COLUMN_X.map((c, j) => [Math.abs(c - x), j] as const).sort((a, b) => b[0] - a[0])[0][1];
    click(`${COLUMN_NAMES[far]} した`);
    advance(SOCCER_RESULT_MS + 50);
  }
}

/** つりを、0.1秒ごとにタップしながら最後まで遊ぶ */
function playFishing() {
  click('スタート');
  for (let t = 0; t < FISHING_DURATION_MS + 500; t += 100) {
    click(/いけ/);
    advance(100);
  }
}

function openRewardSelect() {
  click(/たしざん/);
  click(/ごほうびゲーム/);
}

describe('ごほうびゲーム（つり・サッカー）の流れ', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: [...FAKE] });
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('サッカー → つり を遊ぶと、ポイントが減り、記録がなまえごとに残る', () => {
    const backend = memoryBackend();
    createPointStorage(backend).save(savedData(['たろう', 45], ['はなこ', 20]));
    render(<App storage={createPointStorage(backend)} rng={createSeededRng(9)} />);
    click(/たろう/);

    // サッカー
    openRewardSelect();
    expect(screen.getByRole('button', { name: /サッカー/ })).not.toHaveTextContent('さいこう');
    click(/サッカー/);
    click('はい');
    expect(screen.getByRole('heading', { name: 'サッカー' })).toBeInTheDocument();
    expect(createPointStorage(backend).load().profiles[0].points).toBe(25);
    playSoccerPerfectly();
    expect(screen.getByRole('dialog')).toHaveTextContent('5かい中 5かい ゴール！');
    expect(screen.getByRole('dialog')).toHaveTextContent('さいこう きろく！');
    backFromResult();
    expect(screen.getByText('いま 25ポイント')).toBeInTheDocument();

    // つり
    click(/ごほうびゲーム/);
    expect(screen.getByRole('button', { name: /サッカー/ })).toHaveTextContent('さいこう 5かい');
    click(/つり/);
    click('はい');
    expect(screen.getByRole('heading', { name: 'つり' })).toBeInTheDocument();
    playFishing();
    const caught = createPointStorage(backend).load().profiles[0].best.fishing;
    expect(caught).toBeGreaterThan(0);
    backFromResult();
    expect(screen.getByText('いま 5ポイント')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /ごほうびゲーム/ })).toBeDisabled();

    expect(createPointStorage(backend).load().profiles.map((p) => p.best)).toEqual([
      { fishing: caught, soccer: 5 },
      { fishing: 0, soccer: 0 },
    ]);

    // はなこ には、たろうの記録は出ない
    click('もどる');
    click('かわる');
    click(/はなこ/);
    openRewardSelect();
    expect(screen.getByRole('button', { name: /つり/ })).not.toHaveTextContent('さいこう');
    expect(screen.getByRole('button', { name: /サッカー/ })).not.toHaveTextContent('さいこう');
  });

  it('記録より少ないときは、記録は変わらない', () => {
    const backend = memoryBackend();
    const data = savedData(['たろう', 20]);
    data.profiles[0].best = { fishing: 0, soccer: 5 };
    createPointStorage(backend).save(data);
    render(<App storage={createPointStorage(backend)} rng={createSeededRng(3)} />);
    openRewardSelect();
    click(/サッカー/);
    click('はい');
    for (let i = 0; i < SOCCER_KICKS; i++) {
      click('まんなか した');
      advance(SOCCER_RESULT_MS + 50);
    }
    expect(screen.getByRole('dialog')).not.toHaveTextContent('さいこう きろく！');
    expect(createPointStorage(backend).load().profiles[0].best.soccer).toBe(5);
  });

  it('「どれで あそぶ？」で「もどる」を押すと、ポイントは減らない', () => {
    const backend = memoryBackend();
    createPointStorage(backend).save(savedData(['たろう', 20]));
    render(<App storage={createPointStorage(backend)} />);
    openRewardSelect();
    click('もどる');
    expect(screen.getByText('いま 20ポイント')).toBeInTheDocument();
    expect(createPointStorage(backend).load().profiles[0].points).toBe(20);
  });
});
