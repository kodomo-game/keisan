import { act, fireEvent, render, screen, within } from '@testing-library/react';
import App from '../../src/App';
import { createBurgerShop } from '../../src/logic/burgerShop';
import { COOK_TIMES } from '../../src/logic/constants';
import { createSeededRng } from '../../src/logic/rng';
import type { CookItem } from '../../src/logic/types';
import { DRINK_INFO, TOPPING_INFO } from '../../src/screens/BurgerShopScreen';
import { createPointStorage } from '../../src/storage/pointStorage';
import { memoryBackend, savedData } from '../helpers/storage';

const FAKE = ['requestAnimationFrame', 'cancelAnimationFrame', 'performance', 'setTimeout', 'clearTimeout', 'Date'] as const;
const COOKER_NAMES: Record<CookItem, RegExp> = { bun: /トースター/, patty: /てっぱん/, potato: /フライヤー/ };
const SEED = 12;

function click(name: string | RegExp) {
  fireEvent.click(screen.getByRole('button', { name }));
}

function advance(ms: number) {
  act(() => {
    vi.advanceTimersByTime(ms);
  });
}

function cook(item: CookItem) {
  click(COOKER_NAMES[item]);
  advance(COOK_TIMES[item].doneMs + 100);
  click(COOKER_NAMES[item]);
}

describe('ハンバーガーやさんの流れ', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: [...FAKE] });
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('20ポイント使って始め、まちがいを直しながら2人に渡してクリアし、レベル選択に戻る', () => {
    const backend = memoryBackend();
    createPointStorage(backend).save(savedData(['たろう', 23]));
    // App は、ゲームを作るときにこの乱数を最初に使う（出題はまだしていないため）
    const orders = createBurgerShop(createSeededRng(SEED)).orders;
    render(<App storage={createPointStorage(backend)} rng={createSeededRng(SEED)} />);

    click(/たしざん/);
    click(/ごほうびゲーム/);
    click(/ハンバーガー/);
    click('はい');
    expect(createPointStorage(backend).load().profiles[0].points).toBe(3);

    for (const [index, order] of orders.entries()) {
      expect(screen.getByText(`${index + 1}人め / 2`)).toBeInTheDocument();
      cook('bun');
      cook('patty');
      if (order.potato) cook('potato');
      for (const t of order.toppings) click(new RegExp(TOPPING_INFO[t].name));

      // ジュースを入れ忘れて渡すと、教えてくれる
      click('わたす');
      expect(screen.getByText('ジュースが ないよ')).toBeInTheDocument();

      // ちがうジュースを選ぶと、ちがうと教えてくれる
      const wrong = (['orange', 'apple', 'grape'] as const).find((d) => d !== order.drink)!;
      click(new RegExp(DRINK_INFO[wrong].name));
      click('わたす');
      expect(screen.getByText('ジュースが ちがうよ')).toBeInTheDocument();

      click(new RegExp(DRINK_INFO[order.drink].name));
      click('わたす');
    }

    const dialog = screen.getByRole('dialog');
    expect(dialog).toHaveTextContent('2人に わたせたよ');
    fireEvent.click(within(dialog).getByRole('button', { name: 'けいさんにもどる' }));
    expect(screen.getByText('いま 3ポイント')).toBeInTheDocument();
  });
});
