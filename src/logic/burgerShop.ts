import {
  BURGER_CUSTOMERS,
  BURGER_MAX_TOPPINGS,
  BURGER_POTATO_RATE,
  COOK_TIMES,
  CUSTOMER_FACES,
  DRINKS,
  TOPPINGS,
} from './constants';
import { shuffle } from './memoryGame';
import { randomInt } from './rng';
import type {
  BurgerOrder,
  BurgerShopState,
  CookItem,
  CookStage,
  Drink,
  HandOverProblem,
  Rng,
  ShopMessage,
  Topping,
  Tray,
} from './types';

const COOK_ITEMS: readonly CookItem[] = ['bun', 'patty', 'potato'];

function emptyTray(): Tray {
  return { bun: false, patty: false, toppings: [], potato: false, drink: null };
}

/** 具を TOPPINGS の順に並べる（比べやすく、表示もそろうようにする） */
function sortToppings(toppings: readonly Topping[]): Topping[] {
  return TOPPINGS.filter((t) => toppings.includes(t));
}

function createOrder(customer: string, rng: Rng): BurgerOrder {
  const count = randomInt(rng, 0, BURGER_MAX_TOPPINGS);
  return {
    customer,
    toppings: sortToppings(shuffle(TOPPINGS, rng).slice(0, count)),
    potato: rng() < BURGER_POTATO_RATE,
    drink: DRINKS[randomInt(rng, 0, DRINKS.length - 1)],
  };
}

export function createBurgerShop(rng: Rng): BurgerShopState {
  const faces = shuffle(CUSTOMER_FACES, rng).slice(0, BURGER_CUSTOMERS);
  return {
    orders: faces.map((face) => createOrder(face, rng)),
    orderIndex: 0,
    cookers: {
      bun: { cooking: false, elapsedMs: 0 },
      patty: { cooking: false, elapsedMs: 0 },
      potato: { cooking: false, elapsedMs: 0 },
    },
    tray: emptyTray(),
    message: null,
    messageId: 0,
    phase: 'serving',
  };
}

export function cookStage(item: CookItem, elapsedMs: number): CookStage {
  const { doneMs, burntMs } = COOK_TIMES[item];
  if (elapsedMs < doneMs) return 'raw';
  if (elapsedMs < burntMs) return 'done';
  return 'burnt';
}

function withMessage(state: BurgerShopState, message: ShopMessage): BurgerShopState {
  return { ...state, message, messageId: state.messageId + 1 };
}

function setCooker(state: BurgerShopState, item: CookItem, cooking: boolean): BurgerShopState {
  return { ...state, cookers: { ...state.cookers, [item]: { cooking, elapsedMs: 0 } } };
}

/** 焼き始める。焼いている途中や、トレーにのっているときは何もしない */
export function startCooking(state: BurgerShopState, item: CookItem): BurgerShopState {
  if (state.phase !== 'serving' || state.cookers[item].cooking || state.tray[item]) return state;
  return setCooker(state, item, true);
}

/** 経過時間だけ、焼いている器具を進める */
export function tickBurgerShop(state: BurgerShopState, dtMs: number): BurgerShopState {
  if (state.phase !== 'serving') return state;
  const dt = Math.max(0, dtMs);
  const cookers = { ...state.cookers };
  for (const item of COOK_ITEMS) {
    if (cookers[item].cooking) cookers[item] = { cooking: true, elapsedMs: cookers[item].elapsedMs + dt };
  }
  return { ...state, cookers };
}

/** 焼いている器具から取り出す。なまなら焼き続け、こんがりならトレーへ、こげていたら捨てる */
export function takeOut(state: BurgerShopState, item: CookItem): BurgerShopState {
  const cooker = state.cookers[item];
  if (state.phase !== 'serving' || !cooker.cooking) return state;
  switch (cookStage(item, cooker.elapsedMs)) {
    case 'raw':
      return withMessage(state, { kind: 'notYet', item });
    case 'done': {
      const next = setCooker(state, item, false);
      return withMessage({ ...next, tray: { ...next.tray, [item]: true } }, { kind: 'good', item });
    }
    case 'burnt':
      return withMessage(setCooker(state, item, false), { kind: 'burnt', item });
  }
}

/** 具をはさむ・外す */
export function toggleTopping(state: BurgerShopState, topping: Topping): BurgerShopState {
  if (state.phase !== 'serving') return state;
  const current = state.tray.toppings;
  const toppings = current.includes(topping) ? current.filter((t) => t !== topping) : [...current, topping];
  return { ...state, tray: { ...state.tray, toppings: sortToppings(toppings) } };
}

export function selectDrink(state: BurgerShopState, drink: Drink): BurgerShopState {
  if (state.phase !== 'serving') return state;
  return { ...state, tray: { ...state.tray, drink } };
}

/** トレーを空にする（焼いている途中のものはそのまま） */
export function clearTray(state: BurgerShopState): BurgerShopState {
  if (state.phase !== 'serving') return state;
  return { ...state, tray: emptyTray() };
}

/** トレーが注文と合っているか。違えば、決めた順で最初に見つかった違いを返す */
export function checkTray(order: BurgerOrder, tray: Tray): HandOverProblem | null {
  if (!tray.bun) return 'noBun';
  if (!tray.patty) return 'noPatty';
  if (sortToppings(tray.toppings).join() !== order.toppings.join()) return 'toppings';
  if (order.potato && !tray.potato) return 'noPotato';
  if (!order.potato && tray.potato) return 'extraPotato';
  if (tray.drink === null) return 'noDrink';
  if (tray.drink !== order.drink) return 'wrongDrink';
  return null;
}

/** お客さんに渡す。合っていれば次のお客さんへ（最後ならクリア） */
export function handOver(state: BurgerShopState): BurgerShopState {
  if (state.phase !== 'serving') return state;
  const problem = checkTray(state.orders[state.orderIndex], state.tray);
  if (problem) return withMessage(state, { kind: 'wrong', problem });
  const isLast = state.orderIndex + 1 >= state.orders.length;
  return withMessage(
    {
      ...state,
      tray: emptyTray(),
      orderIndex: isLast ? state.orderIndex : state.orderIndex + 1,
      phase: isLast ? 'cleared' : 'serving',
    },
    { kind: 'thanks' },
  );
}
