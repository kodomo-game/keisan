import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { COOK_TIMES } from '../../src/logic/constants';
import { createBurgerShop } from '../../src/logic/burgerShop';
import { createSeededRng } from '../../src/logic/rng';
import { BurgerShopScreen, DRINK_INFO, TOPPING_INFO } from '../../src/screens/BurgerShopScreen';
import type { CookItem } from '../../src/logic/types';

const FAKE = ['requestAnimationFrame', 'cancelAnimationFrame', 'performance', 'setTimeout', 'clearTimeout', 'Date'] as const;
const SEED = 4;
const COOKER_NAMES: Record<CookItem, RegExp> = { bun: /トースター/, patty: /てっぱん/, potato: /フライヤー/ };

function setup() {
  const onBack = vi.fn();
  render(<BurgerShopScreen rng={createSeededRng(SEED)} onBack={onBack} />);
  return { onBack };
}

/** 画面と同じ乱数の種で作った注文（画面に出る注文と同じになる） */
const orders = createBurgerShop(createSeededRng(SEED)).orders;

function advance(ms: number) {
  act(() => {
    vi.advanceTimersByTime(ms);
  });
}

function click(name: string | RegExp) {
  fireEvent.click(screen.getByRole('button', { name }));
}

function cook(item: CookItem) {
  click(COOKER_NAMES[item]);
  advance(COOK_TIMES[item].doneMs + 100);
  click(COOKER_NAMES[item]);
}

function serve(index: number) {
  const order = orders[index];
  cook('bun');
  cook('patty');
  if (order.potato) cook('potato');
  for (const t of order.toppings) click(new RegExp(TOPPING_INFO[t].name));
  click(new RegExp(DRINK_INFO[order.drink].name));
  click('わたす');
}

describe('BurgerShopScreen', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: [...FAKE] });
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('お客さんの顔と注文が出る', () => {
    setup();
    const bubble = screen.getByTestId('order');
    expect(screen.getByText(orders[0].customer)).toBeInTheDocument();
    expect(bubble).toHaveTextContent('ハンバーガー');
    expect(bubble).toHaveTextContent(`${DRINK_INFO[orders[0].drink].name}ジュース`);
    for (const t of orders[0].toppings) expect(bubble).toHaveTextContent(TOPPING_INFO[t].name);
    expect(bubble.textContent?.includes('ポテト')).toBe(orders[0].potato);
    expect(screen.getByText('1人め / 2')).toBeInTheDocument();
  });

  it('器具を押すと焼き始め、こんがりで取り出すとトレーにのる', () => {
    setup();
    click(COOKER_NAMES.patty);
    expect(screen.getByRole('button', { name: COOKER_NAMES.patty })).toHaveTextContent('やいてる');
    advance(COOK_TIMES.patty.doneMs + 100);
    expect(screen.getByRole('button', { name: COOKER_NAMES.patty })).toHaveTextContent('いまだ！');
    click(COOKER_NAMES.patty);
    expect(screen.getByText('こんがり！')).toBeInTheDocument();
    expect(within(screen.getByTestId('tray')).getByText(/おにく/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: COOKER_NAMES.patty })).toBeDisabled();
  });

  it('なまで押すと「まだだよ」、こげると「こげちゃった…」', () => {
    setup();
    click(COOKER_NAMES.bun);
    advance(500);
    click(COOKER_NAMES.bun);
    expect(screen.getByText('まだだよ')).toBeInTheDocument();
    advance(COOK_TIMES.bun.burntMs);
    expect(screen.getByRole('button', { name: COOKER_NAMES.bun })).toHaveTextContent('こげた！');
    click(COOKER_NAMES.bun);
    expect(screen.getByText('こげちゃった…')).toBeInTheDocument();
    expect(within(screen.getByTestId('tray')).queryByText(/バンズ/)).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: COOKER_NAMES.bun })).toBeEnabled();
  });

  it('具とジュースを選ぶとトレーに出て、やりなおしで空になる', () => {
    setup();
    click(/チーズ/);
    click(/りんご/);
    expect(screen.getByRole('button', { name: /チーズ/ })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: /りんご/ })).toHaveAttribute('aria-pressed', 'true');
    const tray = screen.getByTestId('tray');
    expect(tray).toHaveTextContent('🧀');
    expect(tray).toHaveTextContent('🍎');
    click('やりなおし');
    expect(screen.getByTestId('tray')).not.toHaveTextContent('🧀');
    expect(screen.getByRole('button', { name: /チーズ/ })).toHaveAttribute('aria-pressed', 'false');
  });

  it('違うまま渡すと、違うところを教えてくれる', () => {
    setup();
    click('わたす');
    expect(screen.getByText('バンズが ないよ')).toBeInTheDocument();
  });

  it('2人に注文どおり渡すとクリアになり、「けいさんにもどる」で戻れる', () => {
    const h = setup();
    serve(0);
    expect(screen.getByText('ありがとう！')).toBeInTheDocument();
    expect(screen.getByText('2人め / 2')).toBeInTheDocument();
    expect(screen.getByText(orders[1].customer)).toBeInTheDocument();
    serve(1);
    const dialog = screen.getByRole('dialog');
    expect(dialog).toHaveTextContent('クリア！');
    expect(dialog).toHaveTextContent('2人に わたせたよ');
    fireEvent.click(within(dialog).getByRole('button', { name: 'けいさんにもどる' }));
    expect(h.onBack).toHaveBeenCalled();
  });
});
