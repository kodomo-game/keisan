import { createMemoryGame, flipCard, isCleared, resolveMismatch } from '../../src/logic/memoryGame';
import { createSeededRng } from '../../src/logic/rng';
import { MEMORY_SYMBOLS } from '../../src/logic/constants';
import type { MemoryGameState } from '../../src/logic/types';

function pairOf(state: MemoryGameState, symbol: string): [number, number] {
  const ids = state.cards.filter((c) => c.symbol === symbol).map((c) => c.id);
  return [ids[0], ids[1]];
}

function mismatchPair(state: MemoryGameState): [number, number] {
  const first = state.cards[0];
  const other = state.cards.find((c) => c.symbol !== first.symbol)!;
  return [first.id, other.id];
}

describe('createMemoryGame', () => {
  it('16枚で、各絵柄がちょうど2枚。すべて裏向き', () => {
    const g = createMemoryGame(createSeededRng(1));
    expect(g.cards).toHaveLength(16);
    for (const s of MEMORY_SYMBOLS) {
      expect(g.cards.filter((c) => c.symbol === s)).toHaveLength(2);
    }
    expect(g.cards.every((c) => !c.isFaceUp && !c.isMatched)).toBe(true);
    expect(new Set(g.cards.map((c) => c.id)).size).toBe(16);
    expect(g).toMatchObject({ flippedIds: [], moves: 0, isCleared: false });
  });

  it('同じシードなら同じ並び、違うシードなら違う並び', () => {
    const order = (seed: number) => createMemoryGame(createSeededRng(seed)).cards.map((c) => c.symbol);
    expect(order(1)).toEqual(order(1));
    expect(order(1)).not.toEqual(order(2));
  });
});

describe('flipCard', () => {
  it('1枚目をめくれる（手数はまだ増えない）', () => {
    const g = createMemoryGame(createSeededRng(1));
    const s = flipCard(g, g.cards[0].id);
    expect(s.cards[0].isFaceUp).toBe(true);
    expect(s.flippedIds).toEqual([g.cards[0].id]);
    expect(s.moves).toBe(0);
  });

  it('同じ絵柄の2枚をめくるとそろう', () => {
    const g = createMemoryGame(createSeededRng(1));
    const [a, b] = pairOf(g, MEMORY_SYMBOLS[0]);
    const s = flipCard(flipCard(g, a), b);
    expect(s.moves).toBe(1);
    expect(s.flippedIds).toEqual([]);
    expect(s.cards.filter((c) => c.isMatched).map((c) => c.id).sort()).toEqual([a, b].sort());
  });

  it('違う絵柄の2枚は表のまま残り、3枚目はめくれない', () => {
    const g = createMemoryGame(createSeededRng(1));
    const [a, b] = mismatchPair(g);
    const s = flipCard(flipCard(g, a), b);
    expect(s.moves).toBe(1);
    expect(s.flippedIds).toEqual([a, b]);
    const third = s.cards.find((c) => c.id !== a && c.id !== b)!;
    expect(flipCard(s, third.id)).toBe(s);
  });

  it('表になっているカード・そろったカードはめくれない', () => {
    const g = createMemoryGame(createSeededRng(1));
    const once = flipCard(g, g.cards[0].id);
    expect(flipCard(once, g.cards[0].id)).toBe(once);

    const [a, b] = pairOf(g, MEMORY_SYMBOLS[1]);
    const matched = flipCard(flipCard(g, a), b);
    expect(flipCard(matched, a)).toBe(matched);
  });

  it('存在しないカードは無視する', () => {
    const g = createMemoryGame(createSeededRng(1));
    expect(flipCard(g, 999)).toBe(g);
  });
});

describe('resolveMismatch', () => {
  it('そろわなかった2枚を裏に戻す', () => {
    const g = createMemoryGame(createSeededRng(1));
    const [a, b] = mismatchPair(g);
    const s = resolveMismatch(flipCard(flipCard(g, a), b));
    expect(s.flippedIds).toEqual([]);
    expect(s.cards.every((c) => !c.isFaceUp)).toBe(true);
    expect(s.moves).toBe(1);
  });

  it('2枚めくっていないときは何もしない', () => {
    const g = createMemoryGame(createSeededRng(1));
    expect(resolveMismatch(g)).toBe(g);
  });
});

describe('クリア判定', () => {
  it('全ペアそろえるとクリア', () => {
    let s = createMemoryGame(createSeededRng(1));
    for (const symbol of MEMORY_SYMBOLS) {
      expect(isCleared(s)).toBe(false);
      const [a, b] = pairOf(s, symbol);
      s = flipCard(flipCard(s, a), b);
    }
    expect(isCleared(s)).toBe(true);
    expect(s.isCleared).toBe(true);
    expect(s.moves).toBe(8);
  });
});
