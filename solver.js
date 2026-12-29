import { STOCK, WASTE, FOUNDATION, rank, suit, red, legal, fits, apply, drawMove } from './rules.js';

// Best-first search. With draw 1 and unlimited passes every stock or waste card is always
// reachable, so the search treats them as one set ("talon") and expand() adds the real draws.
// Returns { result: 'win' | 'lost' | 'unknown', plan }. 'lost' means every line was tried.
export function solve(state, limit = 60000) {
  const [stock, waste] = [state.piles[STOCK], state.piles[WASTE]];
  const root = {
    t: state.piles.slice(0, 7), d: state.down, f: state.piles.slice(FOUNDATION).map(p => p.length),
    talon: [...waste.slice(-1), ...stock.toReversed(), ...waste.slice(0, -1)], // soonest reachable first
  };
  const open = [[root]], seen = new Set([key(root)]);
  let best = 0;
  while (best >= 0) {
    const node = open[best]?.pop();
    if (!node) { best--; continue; }
    if (node.d.every(d => !d)) return { result: 'win', plan: expand(state, node) };
    if (seen.size > limit) return { result: 'unknown' };
    for (const [card, to] of moves(node)) {
      const next = step(node, card, to), k = key(next);
      if (seen.has(k)) continue;
      seen.add(k);
      const score = 1 + 2 * next.f.reduce((a, b) => a + b) + 5 * (21 - next.d.reduce((a, b) => a + b)) + 4 * next.t.filter(c => !c.length).length;
      (open[score] ??= []).push(next);
      best = Math.max(best, score);
    }
  }
  return { result: 'lost' };
}

// Column order does not matter, so sorted columns make equal positions share a key.
const key = ({ t, d, f }) => String.fromCharCode(...f) + t.map((c, i) => String.fromCharCode(60 + d[i], ...c)).sort().join('');

const onFoundation = (f, c) => f[suit(c)] === rank(c);

function moves({ t, d, f, talon }) {
  const out = [], ends = t.filter(c => c.length).map(c => c.at(-1));
  for (const c of [...ends, ...talon]) if (onFoundation(f, c)) {
    // Playing it is never wrong once every lower card that could end up on it is already home.
    // The same-colour check matters: that suit can need a card brought back from a foundation.
    const others = red(c) ? [f[0], f[3]] : [f[1], f[2]];
    if (rank(c) < 2 || Math.min(...others, f[3 - suit(c)] + 1) >= rank(c)) return [[c, FOUNDATION + suit(c)]];
    out.push([c, FOUNDATION + suit(c)]);
  }
  const empty = t.findIndex(c => !c.length);
  t.forEach((to, j) => {
    if (!to.length && j !== empty) return; // empty columns are interchangeable
    for (let s = 0; s < 4; s++) if (f[s] > 2 && fits(s * 13 + f[s] - 1, j, to)) out.push([s * 13 + f[s] - 1, j]);
    for (const c of talon) if (fits(c, j, to)) out.push([c, j]);
    t.forEach((from, i) => {
      if (i === j) return;
      for (let k = d[i]; k < from.length; k++) {
        if (!fits(from[k], j, to) || !to.length && !k) continue;
        // Splitting a run only helps when it frees the card above for the foundation.
        if (k === d[i] || onFoundation(f, from[k - 1])) out.push([from[k], j]);
      }
    });
  });
  return out;
}

function step(node, card, to) {
  const t = node.t.slice(), d = node.d.slice(), f = node.f.slice();
  let talon = node.talon, run = [card];
  const i = t.findIndex((c, i) => c.indexOf(card, d[i]) >= 0);
  if (i >= 0) {
    const k = t[i].indexOf(card);
    run = t[i].slice(k);
    t[i] = t[i].slice(0, k);
    if (k && d[i] === k) d[i]--;
  } else if (talon.includes(card)) talon = talon.filter(c => c !== card);
  else f[suit(card)]--;
  if (to >= FOUNDATION) f[to - FOUNDATION]++;
  else t[to] = [...t[to], ...run];
  return { t, d, f, talon, parent: node, move: [card, to] };
}

// Turns the search path into real game moves, then plays out the all-face-up ending.
function expand(state, node) {
  const path = [], plan = [], s = structuredClone(state);
  for (; node.parent; node = node.parent) path.unshift(node.move);
  const play = m => { plan.push(m); apply(s, m); };
  const go = (card, to) => {
    if (s.piles[STOCK].includes(card) || s.piles[WASTE].includes(card))
      while (s.piles[WASTE].at(-1) !== card) play(drawMove(s));
    const from = s.piles.findIndex(p => p.includes(card));
    play([from, to, s.piles[from].length - s.piles[from].indexOf(card)]);
  };
  path.forEach(m => go(...m));
  for (let r = 0; r < 13; r++) for (let c = r; c < 52; c += 13)
    if (s.piles[FOUNDATION + suit(c)].length === r) go(c, FOUNDATION + suit(c));
  return plan;
}

// Every use of the wand, best first: to a foundation, to a column, else to the waste.
export function wandMoves(state) {
  const out = [];
  state.down.forEach((d, from) => state.piles[from].slice(0, d).forEach(card => {
    const to = [9, 10, 11, 12, 0, 1, 2, 3, 4, 5, 6, WASTE].find(to => legal(state, [from, to, 0, card]));
    if (to !== undefined) out.push([from, to, 0, card]);
  }));
  const cost = ([, to]) => to >= FOUNDATION ? 0 : to < 7 ? 1 : 2;
  return out.sort((a, b) => cost(a) - cost(b));
}

// Prefers a wand move that leaves the game winnable.
export function wand(state) {
  const options = wandMoves(state);
  for (const move of options.slice(0, 6)) {
    const { result, plan } = solve(apply(structuredClone(state), move), 20000);
    if (result === 'win') return { move, plan };
  }
  return { move: options[0] };
}
