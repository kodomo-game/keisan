import { MEMORY_PAIRS, MEMORY_SYMBOLS } from './constants';
import { defaultRng, randomInt } from './rng';
import type { MemoryCard, MemoryGameState, Rng } from './types';

/** Fisher–Yates法で並べ替えた新しい配列を返す */
export function shuffle<T>(items: readonly T[], rng: Rng): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = randomInt(rng, 0, i);
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

export function createMemoryGame(rng: Rng = defaultRng): MemoryGameState {
  const symbols = MEMORY_SYMBOLS.slice(0, MEMORY_PAIRS);
  const cards: MemoryCard[] = shuffle([...symbols, ...symbols], rng).map((symbol, id) => ({
    id,
    symbol,
    isFaceUp: false,
    isMatched: false,
  }));
  return { cards, flippedIds: [], moves: 0, isCleared: false };
}

export function isCleared(state: MemoryGameState): boolean {
  return state.cards.every((c) => c.isMatched);
}

export function flipCard(state: MemoryGameState, cardId: number): MemoryGameState {
  const card = state.cards.find((c) => c.id === cardId);
  if (!card || card.isFaceUp || card.isMatched || state.flippedIds.length >= 2) {
    return state;
  }

  const cards = state.cards.map((c) => (c.id === cardId ? { ...c, isFaceUp: true } : c));
  const flippedIds = [...state.flippedIds, cardId];
  if (flippedIds.length < 2) {
    return { ...state, cards, flippedIds };
  }

  // 2枚目：手数を1増やし、同じ絵柄ならそろえる
  const [firstId] = flippedIds;
  const first = cards.find((c) => c.id === firstId)!;
  const moves = state.moves + 1;
  if (first.symbol !== card.symbol) {
    return { ...state, cards, flippedIds, moves };
  }
  const matchedCards = cards.map((c) => (flippedIds.includes(c.id) ? { ...c, isMatched: true } : c));
  const next = { cards: matchedCards, flippedIds: [], moves, isCleared: false };
  return { ...next, isCleared: isCleared(next) };
}

export function resolveMismatch(state: MemoryGameState): MemoryGameState {
  if (state.flippedIds.length < 2) return state;
  const cards = state.cards.map((c) => (state.flippedIds.includes(c.id) ? { ...c, isFaceUp: false } : c));
  return { ...state, cards, flippedIds: [] };
}
