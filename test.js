// Run with: node test.js
import assert from 'node:assert/strict';
import { STOCK, WASTE, FOUNDATION, deal, legal, apply, replay, won, allFaceUp, bestMove, finishMove, usefulMove, drawMove, CHIPS, COST, ante, home } from './rules.js';
import { solve, wand, wandMoves } from './solver.js';
import deals from './deals.js';

const S = 0, H = 13, D = 26, C = 39; // S + 0 is the ace of spades, H + 12 the king of hearts
const board = (columns, rest = {}) => ({
  piles: Array.from({ length: 13 }, (_, i) => columns[i] ?? rest[i] ?? []),
  down: rest.down ?? [0, 0, 0, 0, 0, 0, 0], wandUsed: false,
});
const up = (suit, n) => Array.from({ length: n }, (_, i) => suit + i);
const sorted = s => s.piles.flat().sort((a, b) => a - b);

// Deal
const d = deal(7);
assert.deepEqual(d, deal(7));
assert.notDeepEqual(d, deal(8));
assert.deepEqual(sorted(d), up(0, 52));
assert.deepEqual(d.piles.map(p => p.length), [1, 2, 3, 4, 5, 6, 7, 24, 0, 0, 0, 0, 0]);

// Tableau: opposite colour, one lower, whole face-up runs, kings only to empty columns
const t = board([[S + 7], [H + 6], [D + 7, C + 6], [C + 12], [], [S + 0], [H + 12, S + 11]]);
assert(legal(t, [1, 0, 1]), 'red 7 on black 8');
assert(!legal(t, [2, 0, 1]), 'black 7 not on black 8');
assert(!legal(t, [0, 1, 1]), '8 not on 7');
assert(legal(t, [3, 4, 1]) && legal(t, [6, 4, 2]), 'king, and king with its run, to an empty column');
assert(!legal(t, [0, 4, 1]), 'only kings to an empty column');
assert(!legal(t, [4, 0, 1]) && !legal(t, [0, 0, 1]) && !legal(t, [1, 0, 2]) && !legal(t, [1, 0, -1]) && !legal(t, [1, 0, .5]) && !legal(t, [1, 99, 1]));
const hidden = board([[S + 4, H + 6], [S + 7]], { down: [1, 0, 0, 0, 0, 0, 0] });
assert(!legal(hidden, [0, 1, 2]), 'face-down cards cannot move');
apply(hidden, [0, 1, 1]);
assert.equal(hidden.down[0], 0, 'uncovered card turns over');

// Foundations: own suit, in order, one at a time, and back again
assert(legal(t, [5, FOUNDATION, 1]) && !legal(t, [5, FOUNDATION + 1, 1]) && !legal(t, [1, FOUNDATION + 1, 1]));
const back = board([[S + 3]], { [FOUNDATION + 1]: up(H, 3) });
assert(legal(back, [FOUNDATION + 1, 0, 1]) && !legal(back, [FOUNDATION + 1, 0, 2]));

// Stock: draw one, turn over only when empty, order kept, unlimited passes
const s = deal(3), stock = [...s.piles[STOCK]];
assert(!legal(s, [STOCK, WASTE, 3]) && !legal(s, [STOCK, 0, 1]) && !legal(s, [0, WASTE, 1]) && !legal(s, [0, STOCK, 1]));
for (let pass = 0; pass < 5; pass++) {
  for (let i = 0; i < 24; i++) { assert(!legal(s, [WASTE, STOCK, i])); apply(s, drawMove(s)); }
  assert.equal(s.piles[WASTE].length, 24);
  apply(s, drawMove(s));
  assert.deepEqual(s.piles[STOCK], stock);
}
assert.equal(drawMove(board([])), null);

// Tap: foundation first, then a column before an empty one, and never empty to empty
assert.deepEqual(bestMove(t, 5, 1), [5, FOUNDATION, 1]);
assert.deepEqual(bestMove(t, 1, 1), [1, 0, 1]);
assert.equal(bestMove(t, 3, 1), null);

// Undo: replaying a shorter history gives exactly the earlier position, and bad saves are refused
{
  const { plan } = solve(deal(deals[0])), live = deal(deals[0]), before = [];
  for (const m of plan) { before.push(structuredClone(live)); apply(live, m); }
  for (let i = plan.length - 1; i >= 0; i--) assert.deepEqual(replay(deals[0], plan.slice(0, i)), before[i]);
  assert.equal(replay(deals[0], [[0, 12, 1], [0, 12, 1]]), null);
  assert.equal(replay(deals[0], [[STOCK, WASTE, 1], [WASTE, STOCK, 5]]), null);
}

// Solver: every solution is played through the real rules, move by move
function check(start, plan) {
  const g = structuredClone(start);
  for (const m of plan) { assert(legal(g, m), `illegal ${m}`); apply(g, m); }
  assert(won(g));
}
assert(new Set(deals).size === 366);
for (const seed of deals) check(deal(seed), solve(deal(seed)).plan);
let random = 0;
for (let i = 0; i < 60; i++) {
  const seed = Math.random() * 2 ** 32 >>> 0, r = solve(deal(seed));
  if (r.plan) { check(deal(seed), r.plan); random++; }
}
assert(random > 30, 'most random deals are solved');

// Lost positions are recognised
for (const seed of [401, 710, 1285, 1596]) assert.equal(solve(deal(seed)).result, 'lost');

// Regressions: winnable positions the solver once called lost
for (const [why, state] of Object.entries({
  'a card was sent home while still needed as a landing spot': {
    piles: [[51, 37, 10, 22, 8], [38], [], [25, 11, 23, 9, 21, 7, 19, 5], [12, 36, 49], [18, 1, 20, 35, 45], [32, 48, 0, 4, 2],
      [34, 24, 47, 46, 3, 33, 6, 44, 50], [], [], up(H, 5), up(D, 6), up(C, 5)],
    down: [0, 0, 0, 0, 2, 4, 4], wandUsed: false,
  },
  'a king has to come back from its foundation to an empty column': {
    piles: [[38], [14], [51, 24], [42, 30, 47, 20, 45, 18, 43, 16], [25, 50, 23], [19, 44, 17], [49, 35, 13, 31, 15, 36, 48, 21, 46, 32],
      [33, 37, 34, 22], [], up(S, 13), [], up(D, 4), up(C, 3)],
    down: [0, 0, 0, 2, 0, 0, 5], wandUsed: false,
  },
})) {
  assert.deepEqual(sorted(state), up(0, 52));
  const { result, plan } = solve(state);
  assert.equal(result, 'win', why);
  check(state, plan);
}

// Wand: only face-down cards, once, always to a legal place, and winnable where possible
for (const seed of deals.slice(0, 40)) {
  const g = deal(seed), { move, plan } = wand(g);
  assert(wandMoves(g).every(m => legal(g, m)));
  assert(!legal(g, [6, WASTE, 0, g.piles[6][6]]), 'face-up card refused');
  assert(move);
  apply(g, move);
  assert.deepEqual(sorted(g), up(0, 52));
  assert(g.wandUsed && !legal(g, [6, WASTE, 0, g.piles[6][0]]), 'second use refused');
  if (plan) check(g, plan);
}

// Auto-finish wins from any position with every card face up, and usefulMove is always legal
for (const seed of deals.slice(0, 40)) {
  const g = deal(seed);
  for (const m of solve(g).plan) {
    if (allFaceUp(g)) break;
    assert(legal(g, usefulMove(g)));
    apply(g, m);
  }
  assert(allFaceUp(g) || won(g));
  for (let i = 0; i < 1500 && !won(g); i++) apply(g, finishMove(g));
  assert(won(g));
}
// Run: winning every deal without buying help lasts eight deals, and only foundation cards pay
{
  let chips = CHIPS, deals = 0;
  while (chips >= ante(deals)) chips += 52 - ante(deals++);
  assert.equal(deals, 8);
  assert.equal(home(deal(1)), 0);
  assert.equal(home(back), 3);
  assert(Object.values(COST).every(c => c > 0 && c < CHIPS - ante(0)), 'help is affordable on the first deal');
}
console.log(`All tests passed. ${deals.length + random} winning lines replayed through the rules.`);
