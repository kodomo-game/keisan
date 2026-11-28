import { useState } from 'react';
import { useAnimationFrame } from '../hooks/useAnimationFrame';
import { BURGER_CUSTOMERS, COOK_TIMES, DRINKS, TOPPINGS } from '../logic/constants';
import {
  clearTray,
  cookStage,
  createBurgerShop,
  handOver,
  selectDrink,
  startCooking,
  takeOut,
  tickBurgerShop,
  toggleTopping,
} from '../logic/burgerShop';
import { defaultRng } from '../logic/rng';
import type { BurgerOrder, CookItem, Drink, HandOverProblem, Rng, ShopMessage, Topping } from '../logic/types';
import common from './RewardGameScreen.module.css';
import styles from './BurgerShopScreen.module.css';

interface BurgerShopScreenProps {
  onBack: () => void;
  rng?: Rng;
}

export const TOPPING_INFO: Record<Topping, { icon: string; name: string }> = {
  cheese: { icon: '🧀', name: 'チーズ' },
  lettuce: { icon: '🥬', name: 'レタス' },
  tomato: { icon: '🍅', name: 'トマト' },
};

export const DRINK_INFO: Record<Drink, { icon: string; name: string }> = {
  orange: { icon: '🍊', name: 'オレンジ' },
  apple: { icon: '🍎', name: 'りんご' },
  grape: { icon: '🍇', name: 'ぶどう' },
};

const COOKER_INFO: Record<CookItem, { machine: string; icon: string; name: string; verb: string }> = {
  bun: { machine: 'トースター', icon: '🍞', name: 'バンズ', verb: 'やく' },
  patty: { machine: 'てっぱん', icon: '🥩', name: 'おにく', verb: 'やく' },
  potato: { machine: 'フライヤー', icon: '🍟', name: 'ポテト', verb: 'あげる' },
};
const COOK_ITEMS: readonly CookItem[] = ['bun', 'patty', 'potato'];

const PROBLEM_TEXT: Record<HandOverProblem, string> = {
  noBun: 'バンズが ないよ',
  noPatty: 'おにくが ないよ',
  toppings: 'はさむ ものが ちがうよ',
  noPotato: 'ポテトが ないよ',
  extraPotato: 'ポテトは たのんで ないよ',
  noDrink: 'ジュースが ないよ',
  wrongDrink: 'ジュースが ちがうよ',
};

function messageText(message: ShopMessage): string {
  switch (message.kind) {
    case 'notYet':
      return 'まだだよ';
    case 'good':
      return 'こんがり！';
    case 'burnt':
      return 'こげちゃった…';
    case 'thanks':
      return 'ありがとう！';
    case 'wrong':
      return PROBLEM_TEXT[message.problem];
  }
}

function OrderBubble({ order }: { order: BurgerOrder }) {
  const toppings = order.toppings.map((t) => `${TOPPING_INFO[t].icon}${TOPPING_INFO[t].name}`).join('・');
  const drink = DRINK_INFO[order.drink];
  return (
    <div className={styles.bubble} data-testid="order">
      <p className={styles.orderLine}>
        🍔 ハンバーガー
        <span className={styles.orderDetail}>（{toppings || 'なにも はさまない'}）</span>
      </p>
      {order.potato && <p className={styles.orderLine}>🍟 ポテト</p>}
      <p className={styles.orderLine}>
        {drink.icon} {drink.name}ジュース
      </p>
      <p className={styles.please}>ください！</p>
    </div>
  );
}

/** 焼け具合のバーの長さ（こげたあとも少し見えるよう、こげる時間より長めにとる） */
function barMax(item: CookItem): number {
  return COOK_TIMES[item].burntMs * 1.2;
}

export function BurgerShopScreen({ onBack, rng = defaultRng }: BurgerShopScreenProps) {
  const [shop, setShop] = useState(() => createBurgerShop(rng));
  const order = shop.orders[shop.orderIndex];
  const anyCooking = COOK_ITEMS.some((item) => shop.cookers[item].cooking);

  useAnimationFrame((dt) => setShop((s) => tickBurgerShop(s, dt)), anyCooking && shop.phase === 'serving');

  function handleCooker(item: CookItem) {
    setShop((s) => (s.cookers[item].cooking ? takeOut(s, item) : startCooking(s, item)));
  }

  function cookerStatus(item: CookItem): string {
    const cooker = shop.cookers[item];
    const info = COOKER_INFO[item];
    if (shop.tray[item]) return 'トレーに のせたよ';
    if (!cooker.cooking) return `おして ${info.verb}`;
    switch (cookStage(item, cooker.elapsedMs)) {
      case 'raw':
        return item === 'potato' ? 'あげてる…' : 'やいてる…';
      case 'done':
        return 'いまだ！';
      case 'burnt':
        return 'こげた！';
    }
  }

  const tray = shop.tray;
  const message = shop.message;

  return (
    <main className={`${common.screen} ${styles.shop}`}>
      <div className={common.header}>
        <button type="button" className={common.backButton} onClick={onBack}>
          けいさんにもどる
        </button>
        <span className={styles.count}>
          {shop.orderIndex + 1}人め / {BURGER_CUSTOMERS}
        </span>
      </div>

      <section className={styles.counter}>
        <span className={styles.customer}>{order.customer}</span>
        <OrderBubble order={order} />
      </section>

      <p className={styles.messageLine} role="status">
        {message && (
          <span
            key={shop.messageId}
            className={`${styles.message} ${message.kind === 'wrong' || message.kind === 'burnt' ? styles.bad : ''} ${
              message.kind === 'good' || message.kind === 'thanks' ? styles.goodMessage : ''
            }`}
          >
            {messageText(message)}
          </span>
        )}
      </p>

      <section className={styles.kitchen}>
        {COOK_ITEMS.map((item) => {
          const cooker = shop.cookers[item];
          const info = COOKER_INFO[item];
          const stage = cooker.cooking ? cookStage(item, cooker.elapsedMs) : null;
          const { doneMs, burntMs } = COOK_TIMES[item];
          return (
            <button
              key={item}
              type="button"
              className={`${styles.cooker} ${stage === 'done' ? styles.ready : ''}`}
              aria-label={`${info.machine} ${info.name} ${cookerStatus(item)}`}
              disabled={tray[item] || shop.phase !== 'serving'}
              onClick={() => handleCooker(item)}
            >
              <span className={styles.machine}>{info.machine}</span>
              <span className={`${styles.food} ${stage ? styles[stage] : ''}`} aria-hidden="true">
                {info.icon}
              </span>
              <span className={styles.bar} aria-hidden="true">
                <span
                  className={styles.doneZone}
                  style={{
                    left: `${(doneMs / barMax(item)) * 100}%`,
                    width: `${((burntMs - doneMs) / barMax(item)) * 100}%`,
                  }}
                />
                {cooker.cooking && (
                  <span
                    className={styles.marker}
                    style={{ left: `${Math.min(1, cooker.elapsedMs / barMax(item)) * 100}%` }}
                  />
                )}
              </span>
              <span className={styles.cookerStatus}>{cookerStatus(item)}</span>
            </button>
          );
        })}
      </section>

      <section className={styles.choices}>
        {TOPPINGS.map((t) => (
          <button
            key={t}
            type="button"
            className={styles.choice}
            aria-pressed={tray.toppings.includes(t)}
            onClick={() => setShop((s) => toggleTopping(s, t))}
          >
            <span aria-hidden="true">{TOPPING_INFO[t].icon}</span> {TOPPING_INFO[t].name}
          </button>
        ))}
        {DRINKS.map((d) => (
          <button
            key={d}
            type="button"
            className={`${styles.choice} ${styles.drink}`}
            aria-pressed={tray.drink === d}
            onClick={() => setShop((s) => selectDrink(s, d))}
          >
            <span aria-hidden="true">{DRINK_INFO[d].icon}</span> {DRINK_INFO[d].name}
          </button>
        ))}
      </section>

      <section className={styles.trayArea}>
        <div className={styles.tray} data-testid="tray" aria-label="トレー">
          {tray.bun && <span className={styles.trayItem}>🍞バンズ</span>}
          {tray.patty && <span className={styles.trayItem}>🥩おにく</span>}
          {tray.toppings.map((t) => (
            <span key={t} className={styles.trayItem}>
              {TOPPING_INFO[t].icon}
            </span>
          ))}
          {tray.potato && <span className={styles.trayItem}>🍟</span>}
          {tray.drink && <span className={styles.trayItem}>🥤{DRINK_INFO[tray.drink].icon}</span>}
          {!tray.bun && !tray.patty && tray.toppings.length === 0 && !tray.potato && !tray.drink && (
            <span className={styles.trayEmpty}>トレー（まだ なにも ないよ）</span>
          )}
        </div>
        <div className={styles.actions}>
          <button type="button" className={styles.resetButton} onClick={() => setShop((s) => clearTray(s))}>
            やりなおし
          </button>
          <button type="button" className={styles.handButton} onClick={() => setShop((s) => handOver(s))}>
            わたす
          </button>
        </div>
      </section>

      {shop.phase === 'cleared' && (
        <div className={common.overlay}>
          <div className={common.clearBox} role="dialog" aria-modal="true" aria-label="クリア">
            <p className={common.clearTitle}>クリア！</p>
            <p className={common.clearText}>{BURGER_CUSTOMERS}人に わたせたよ</p>
            <button type="button" className={common.clearButton} onClick={onBack}>
              けいさんにもどる
            </button>
          </div>
        </div>
      )}
    </main>
  );
}
