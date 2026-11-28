import {
  BURGER_CUSTOMERS,
  BURGER_MAX_TOPPINGS,
  COOK_TIMES,
  CUSTOMER_FACES,
  DRINKS,
  TOPPINGS,
} from '../../src/logic/constants';
import {
  checkTray,
  clearTray,
  cookStage,
  createBurgerShop,
  handOver,
  selectDrink,
  startCooking,
  takeOut,
  tickBurgerShop,
  toggleTopping,
} from '../../src/logic/burgerShop';
import { createSeededRng } from '../../src/logic/rng';
import type { BurgerOrder, BurgerShopState, CookItem, Tray } from '../../src/logic/types';

const ORDER: BurgerOrder = { customer: '👦', toppings: ['cheese', 'tomato'], potato: true, drink: 'grape' };
const GOOD_TRAY: Tray = { bun: true, patty: true, toppings: ['cheese', 'tomato'], potato: true, drink: 'grape' };
const EMPTY_TRAY: Tray = { bun: false, patty: false, toppings: [], potato: false, drink: null };

function shopWith(orders: BurgerOrder[] = [ORDER, { ...ORDER, customer: '👧' }]): BurgerShopState {
  return { ...createBurgerShop(createSeededRng(1)), orders };
}

/** 器具で焼いて、こんがりで取り出す */
function cook(state: BurgerShopState, item: CookItem): BurgerShopState {
  return takeOut(tickBurgerShop(startCooking(state, item), COOK_TIMES[item].doneMs), item);
}

/** 注文どおりにトレーをそろえる */
function prepare(state: BurgerShopState): BurgerShopState {
  const order = state.orders[state.orderIndex];
  let s = cook(cook(state, 'bun'), 'patty');
  if (order.potato) s = cook(s, 'potato');
  for (const t of order.toppings) s = toggleTopping(s, t);
  return selectDrink(s, order.drink);
}

describe('createBurgerShop（注文の作り方）', () => {
  it('2人分の注文が条件どおりに作られる', () => {
    let potatoCount = 0;
    const toppingCounts = new Set<number>();
    for (let seed = 0; seed < 500; seed++) {
      const shop = createBurgerShop(createSeededRng(seed));
      expect(shop).toMatchObject({ orderIndex: 0, phase: 'serving', message: null, tray: EMPTY_TRAY });
      expect(shop.orders).toHaveLength(BURGER_CUSTOMERS);
      expect(new Set(shop.orders.map((o) => o.customer)).size).toBe(BURGER_CUSTOMERS);
      for (const order of shop.orders) {
        expect(CUSTOMER_FACES).toContain(order.customer);
        expect(order.toppings.length).toBeLessThanOrEqual(BURGER_MAX_TOPPINGS);
        expect(new Set(order.toppings).size).toBe(order.toppings.length);
        // TOPPINGS の順に並んでいる
        expect(order.toppings).toEqual(TOPPINGS.filter((t) => order.toppings.includes(t)));
        expect(DRINKS).toContain(order.drink);
        toppingCounts.add(order.toppings.length);
        if (order.potato) potatoCount++;
      }
    }
    expect([...toppingCounts].sort()).toEqual([0, 1, 2]);
    expect(potatoCount).toBeGreaterThan(300);
    expect(potatoCount).toBeLessThan(900);
  });

  it('器具はどれも焼いていない', () => {
    const shop = createBurgerShop(createSeededRng(2));
    for (const cooker of Object.values(shop.cookers)) expect(cooker).toEqual({ cooking: false, elapsedMs: 0 });
  });
});

describe('cookStage（焼け具合）', () => {
  it.each(['bun', 'patty', 'potato'] as const)('%s は なま → こんがり → こげた と変わる', (item) => {
    const { doneMs, burntMs } = COOK_TIMES[item];
    expect(cookStage(item, 0)).toBe('raw');
    expect(cookStage(item, doneMs - 1)).toBe('raw');
    expect(cookStage(item, doneMs)).toBe('done');
    expect(cookStage(item, burntMs - 1)).toBe('done');
    expect(cookStage(item, burntMs)).toBe('burnt');
    expect(burntMs - doneMs).toBeGreaterThanOrEqual(4000);
  });
});

describe('焼く・取り出す', () => {
  it('焼き始めると、時間とともに焼けていく。焼いていない器具は進まない', () => {
    let s = startCooking(shopWith(), 'patty');
    expect(s.cookers.patty).toEqual({ cooking: true, elapsedMs: 0 });
    s = tickBurgerShop(s, 1500);
    expect(s.cookers.patty.elapsedMs).toBe(1500);
    expect(s.cookers.bun.elapsedMs).toBe(0);
  });

  it('なまで取り出そうとすると「まだだよ」で、焼き続ける', () => {
    let s = tickBurgerShop(startCooking(shopWith(), 'bun'), 500);
    s = takeOut(s, 'bun');
    expect(s.message).toEqual({ kind: 'notYet', item: 'bun' });
    expect(s.cookers.bun).toEqual({ cooking: true, elapsedMs: 500 });
    expect(s.tray.bun).toBe(false);
  });

  it('こんがりで取り出すと、トレーにのる', () => {
    const s = cook(shopWith(), 'patty');
    expect(s.message).toEqual({ kind: 'good', item: 'patty' });
    expect(s.cookers.patty).toEqual({ cooking: false, elapsedMs: 0 });
    expect(s.tray.patty).toBe(true);
  });

  it('こげてから取り出すと「こげちゃった…」で捨てられ、焼き直せる', () => {
    let s = tickBurgerShop(startCooking(shopWith(), 'potato'), COOK_TIMES.potato.burntMs);
    s = takeOut(s, 'potato');
    expect(s.message).toEqual({ kind: 'burnt', item: 'potato' });
    expect(s.cookers.potato).toEqual({ cooking: false, elapsedMs: 0 });
    expect(s.tray.potato).toBe(false);
    expect(startCooking(s, 'potato').cookers.potato.cooking).toBe(true);
  });

  it('メッセージが変わるたびに messageId が増える', () => {
    const s0 = startCooking(shopWith(), 'bun');
    const s1 = takeOut(s0, 'bun');
    const s2 = takeOut(s1, 'bun');
    expect(s1.messageId).toBe(s0.messageId + 1);
    expect(s2.messageId).toBe(s0.messageId + 2);
  });

  it('焼いている途中や、トレーにのっているものは焼き始められない', () => {
    const cooking = tickBurgerShop(startCooking(shopWith(), 'bun'), 300);
    expect(startCooking(cooking, 'bun')).toBe(cooking);
    const onTray = cook(shopWith(), 'bun');
    expect(startCooking(onTray, 'bun')).toBe(onTray);
  });

  it('焼いていない器具は取り出せない', () => {
    const s = shopWith();
    expect(takeOut(s, 'patty')).toBe(s);
  });
});

describe('具・ジュース・やりなおし', () => {
  it('具は押すたびに はさむ・外す。並びは TOPPINGS の順', () => {
    let s = toggleTopping(shopWith(), 'tomato');
    s = toggleTopping(s, 'cheese');
    expect(s.tray.toppings).toEqual(['cheese', 'tomato']);
    s = toggleTopping(s, 'tomato');
    expect(s.tray.toppings).toEqual(['cheese']);
  });

  it('ジュースは選んだものに入れ替わる', () => {
    let s = selectDrink(shopWith(), 'apple');
    s = selectDrink(s, 'orange');
    expect(s.tray.drink).toBe('orange');
  });

  it('やりなおしでトレーが空になる。焼いている途中のものはそのまま', () => {
    let s = toggleTopping(cook(shopWith(), 'bun'), 'lettuce');
    s = tickBurgerShop(startCooking(s, 'patty'), 1000);
    s = clearTray(s);
    expect(s.tray).toEqual(EMPTY_TRAY);
    expect(s.cookers.patty).toEqual({ cooking: true, elapsedMs: 1000 });
  });
});

describe('checkTray（渡したときの判定）', () => {
  it('注文どおりなら null', () => {
    expect(checkTray(ORDER, GOOD_TRAY)).toBeNull();
  });

  it.each([
    ['バンズがない', { bun: false }, 'noBun'],
    ['おにくがない', { patty: false }, 'noPatty'],
    ['具が足りない', { toppings: ['cheese'] }, 'toppings'],
    ['具が多い', { toppings: ['cheese', 'lettuce', 'tomato'] }, 'toppings'],
    ['具が違う', { toppings: ['cheese', 'lettuce'] }, 'toppings'],
    ['ポテトがない', { potato: false }, 'noPotato'],
    ['ジュースがない', { drink: null }, 'noDrink'],
    ['ジュースが違う', { drink: 'apple' }, 'wrongDrink'],
  ] as const)('%s', (_label, change, problem) => {
    expect(checkTray(ORDER, { ...GOOD_TRAY, ...(change as Partial<Tray>) })).toBe(problem);
  });

  it('ポテトを頼んでいないのにあると extraPotato', () => {
    expect(checkTray({ ...ORDER, potato: false }, GOOD_TRAY)).toBe('extraPotato');
  });

  it('違いが2つ以上なら、決めた順で最初のものを返す', () => {
    expect(checkTray(ORDER, EMPTY_TRAY)).toBe('noBun');
    expect(checkTray(ORDER, { ...GOOD_TRAY, potato: false, drink: null })).toBe('noPotato');
  });
});

describe('handOver（わたす）', () => {
  it('違っていれば理由を出し、トレーはそのまま', () => {
    const s = handOver(selectDrink(cook(cook(shopWith(), 'bun'), 'patty'), 'grape'));
    expect(s.message).toEqual({ kind: 'wrong', problem: 'toppings' });
    expect(s.orderIndex).toBe(0);
    expect(s.tray.bun).toBe(true);
  });

  it('合っていれば「ありがとう！」で、トレーが空になり次のお客さんへ', () => {
    const s = handOver(prepare(shopWith()));
    expect(s.message).toEqual({ kind: 'thanks' });
    expect(s).toMatchObject({ orderIndex: 1, phase: 'serving', tray: EMPTY_TRAY });
  });

  it('2人に渡すとクリアで、そのあとは操作を受け付けない', () => {
    let s = handOver(prepare(shopWith()));
    s = handOver(prepare(s));
    expect(s.phase).toBe('cleared');
    expect(s.message).toEqual({ kind: 'thanks' });
    expect(startCooking(s, 'bun')).toBe(s);
    expect(toggleTopping(s, 'cheese')).toBe(s);
    expect(selectDrink(s, 'apple')).toBe(s);
    expect(handOver(s)).toBe(s);
    expect(clearTray(s)).toBe(s);
    expect(tickBurgerShop(s, 1000)).toBe(s);
  });

  it('いろいろな注文でも、注文どおりにそろえれば渡せる', () => {
    for (let seed = 0; seed < 100; seed++) {
      let s = createBurgerShop(createSeededRng(seed));
      s = handOver(prepare(s));
      s = handOver(prepare(s));
      expect(s.phase).toBe('cleared');
    }
  });
});
