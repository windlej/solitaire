// Klondike rules, shared by the page, the worker and the tests.
// Card = 0..51: suit * 13 + rank, suits S H D C, rank 0 = ace.
// Piles: 0-6 tableau, then stock, waste, and one foundation per suit. The last card is the top.
export const STOCK = 7, WASTE = 8, FOUNDATION = 9;
export const rank = c => c % 13;
export const suit = c => c / 13 | 0;
export const red = c => suit(c) % 3 > 0;

export function deal(seed) {
  const deck = Array.from({ length: 52 }, (_, i) => i);
  for (let i = 51; i > 0; i--) { // mulberry32 + Fisher-Yates: the same seed gives the same deal everywhere
    seed = seed + 0x6D2B79F5 | 0;
    let r = Math.imul(seed ^ seed >>> 15, 1 | seed);
    r = r + Math.imul(r ^ r >>> 7, 61 | r) ^ r;
    const j = ((r ^ r >>> 14) >>> 0) % (i + 1);
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  const piles = Array.from({ length: 13 }, (_, i) => i < 7 ? deck.splice(0, i + 1) : []);
  piles[STOCK] = deck;
  return { piles, down: [0, 1, 2, 3, 4, 5, 6], wandUsed: false };
}

export function fits(card, to, pile) {
  if (to >= FOUNDATION) return suit(card) === to - FOUNDATION && rank(card) === pile.length;
  if (!pile.length) return rank(card) === 12;
  const top = pile.at(-1);
  return red(card) !== red(top) && rank(card) === rank(top) - 1;
}

// A move is [from, to, count]. The wand is [from, to, 0, card]: one face-down card pulled out.
export function legal({ piles, down, wandUsed }, [from, to, n, card]) {
  const a = piles[from], b = piles[to];
  if (!a || !b || from === to) return false;
  if (n === 0) {
    const i = a.indexOf(card);
    return !wandUsed && from < 7 && i >= 0 && i < down[from] && (to === WASTE || to !== STOCK && fits(card, to, b));
  }
  if (from === STOCK) return to === WASTE && n === 1 && a.length > 0;
  if (to === STOCK) return from === WASTE && !b.length && n > 0 && n === a.length;
  const movable = from < 7 ? a.length - down[from] : Math.min(1, a.length);
  if (to === WASTE || !Number.isInteger(n) || n < 1 || n > movable || to >= FOUNDATION && n > 1) return false;
  return fits(a.at(-n), to, b);
}

export function apply(state, [from, to, n, card]) {
  const a = state.piles[from];
  const cards = n ? a.splice(-n) : a.splice(a.indexOf(card), 1);
  state.piles[to].push(...to === STOCK ? cards.reverse() : cards);
  if (!n) state.wandUsed = true;
  if (!n || from < 7 && a.length && state.down[from] === a.length) state.down[from]--;
  return state;
}

export const drawMove = ({ piles }) =>
  piles[STOCK].length ? [STOCK, WASTE, 1] : piles[WASTE].length ? [WASTE, STOCK, piles[WASTE].length] : null;

// Rebuilds a position from its history. Returns null if any move is illegal (a damaged save).
export function replay(seed, moves) {
  const state = deal(seed);
  for (const m of moves) {
    if (!legal(state, m)) return null;
    apply(state, m);
  }
  return state;
}

// Run mode: each deal costs an ante, help costs chips, and every card home pays one chip when the deal ends.
export const CHIPS = 100, COST = { undo: 2, hint: 5, wand: 15 };
export const ante = dealsPlayed => 20 + 10 * dealsPlayed;
export const home = ({ piles }) => piles.slice(FOUNDATION).reduce((n, p) => n + p.length, 0);

export const won = ({ piles }) => piles.slice(FOUNDATION).every(p => p.length === 13);
export const allFaceUp = ({ piles, down }) => !piles[STOCK].length && down.every(d => !d);

// Where a tapped stack goes: foundation, then another column, then an empty column.
export function bestMove(state, from, n) {
  const { piles } = state;
  const order = [9, 10, 11, 12, ...[0, 1, 2, 3, 4, 5, 6].sort((a, b) => !piles[a].length - !piles[b].length)];
  const to = order.find(to => legal(state, [from, to, n]) &&
    !(to < 7 && !piles[to].length && from < 7 && n === piles[from].length)); // empty to empty is pointless
  return to === undefined ? null : [from, to, n];
}

// Next step once every card is face up.
export function finishMove(state) {
  for (const from of [0, 1, 2, 3, 4, 5, 6, WASTE]) {
    const m = bestMove(state, from, 1);
    if (m && m[1] >= FOUNDATION) return m;
  }
  return drawMove(state);
}

// A sensible move without the solver: foundation, uncover a card, play the waste, else draw.
export function usefulMove(state) {
  const { piles, down } = state;
  const tries = [0, 1, 2, 3, 4, 5, 6, WASTE].map(i => bestMove(state, i, 1)).filter(m => m && m[1] >= FOUNDATION);
  for (let i = 0; i < 7; i++) if (piles[i].length) {
    const m = bestMove(state, i, piles[i].length - down[i]);
    if (m && down[i]) tries.push(m);
  }
  return tries[0] ?? bestMove(state, WASTE, 1) ?? drawMove(state);
}
