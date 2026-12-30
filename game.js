import {
  STOCK, WASTE, FOUNDATION, rank, suit, red, deal, legal, apply, replay, won, allFaceUp, bestMove, finishMove, usefulMove, drawMove,
  CHIPS, COST, ante, home,
} from './rules.js';
import { wandMoves } from './solver.js';
import deals from './deals.js';
import themes from './themes.js';
import playSound from './sound.js';

const $ = id => document.getElementById(id);
const use = (id, cls = '') => `<svg class="${cls}" aria-hidden="true"><use href="#${id}"/></svg>`;
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const table = $('table');

// ---- Saved data ----
const save = { theme: 'card', sound: true, stats: { wins: 0, best: 0, streak: 0, lastDaily: 0 }, game: null, run: null, inRun: false };
try { Object.assign(save, JSON.parse(localStorage.getItem('solitaire'))); } catch { /* damaged or blocked storage: start clean */ }
const store = () => { try { localStorage.setItem('solitaire', JSON.stringify(save)); } catch { /* storage blocked or full: keep playing */ } };

// ---- Current game ----
// The deal's seed plus the list of moves is the whole game. Undo drops a move and replays.
let game = null, state = null;
let plan = null; // winning moves from here, when known
let turn = 0; // changes on every move, so late worker answers can be ignored
let busy = false; // finishing or celebrating: board input is off
let timer;

const sound = (name, arg) => { if (save.sound) playSound(name, arg); };
const idle = () => !busy && !won(state);
const slot = () => game.run ? save.run : save; // where the current game is saved: a run keeps its own beside the normal one

// ---- Worker ----
let worker, jobs = 0;
const waiting = new Map();
const ask = (job, state) => new Promise(done => {
  if (!worker) return done({});
  waiting.set(++jobs, done);
  worker.postMessage({ id: jobs, job, state });
});
try {
  worker = new Worker(new URL('worker.js', import.meta.url), { type: 'module' });
  worker.onmessage = ({ data }) => { waiting.get(data.id)(data); waiting.delete(data.id); };
  worker.onerror = () => { worker = null; waiting.forEach(done => done({})); waiting.clear(); };
} catch { /* no workers: bundled deals and simple hints still work */ }

// One confirmed random deal is always kept ready; a bundled one covers the gap.
let ready = null;
const prepare = async () => { const r = await ask('deal'); if (r.plan) ready = r; };

function start(d) {
  game = { seed: d.seed, moves: [], time: 0, daily: d.daily, run: d.run };
  slot().game = game;
  state = deal(d.seed);
  plan = d.plan ?? null;
  store();
  show('board', true);
  sound('flip');
}
function freshDeal(run) {
  start({ ...ready ?? { seed: deals[Math.random() * deals.length | 0] }, run });
  ready = null;
  prepare();
}

// Puts a saved game back on the table, from save or save.run.
function resume(from) {
  if (from?.game && from.game !== game) {
    try { state = replay(from.game.seed, from.game.moves); } catch { state = null; }
    plan = null;
    game = from.game = state && from.game;
  }
  show(from?.game ? 'board' : 'menu');
}

// Days since 1970 on the player's own calendar, so a date means the same deal everywhere.
const today = () => { const d = new Date(); return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5; };

// ---- Run ----
const chips = n => `${n} ${n === 1 ? 'chip' : 'chips'}`;
const runOver = () => !save.run || !save.run.game && save.run.chips < ante(save.run.deal);
let hinted; // the turn whose hint is already paid for
const canPay = tool => !game.run || save.run.chips >= COST[tool] || tool === 'hint' && hinted === turn;
function pay(tool) {
  if (!game.run || tool === 'hint' && hinted === turn) return;
  if (tool === 'hint') hinted = turn;
  save.run.chips -= COST[tool];
  store();
  showChips();
}

function runDeal() {
  save.run.chips -= ante(save.run.deal++);
  freshDeal(true);
}
function newRun() {
  save.run = { chips: CHIPS, deal: 0, won: 0, game: null };
  runDeal();
}
function cashOut() {
  save.run.chips += home(state);
  save.run.game = null;
  store();
}

// Between deals: buy the next one, or find out the run is over.
function runSheet(text = '') {
  const { run, stats } = save, cost = ante(run.deal), menu = ['Main menu'];
  show('menu');
  if (runOver()) sheet(`${text}You have ${chips(run.chips)} and the next deal costs ${cost}. You’re bust!\nDeals won: ${run.won} · Best run: ${stats.bestRun ?? 0}`, [['New run', newRun], menu]);
  else sheet(`${text}You have ${chips(run.chips)}. The next deal costs ${cost}.`, [['Deal me in', runDeal], menu]);
}
const giveUpSheet = () => sheet(`Give up this deal? You collect ${chips(home(state))} for the cards on the foundations.`, [
  ['Give up', () => { const n = home(state); cashOut(); runSheet(`You collected ${chips(n)}.\n`); }], ['Keep playing']]);

$('run').onclick = () => {
  if (!runOver()) return save.run.game ? resume(save.run) : runSheet();
  sheet(`You start with ${chips(CHIPS)}. The first deal costs ${ante(0)}, and each one after costs ${ante(1) - ante(0)} more.\nEvery card on the foundations pays 1 chip when the deal ends. Undo, hints and the wand cost chips.\nIf you can’t pay for the next deal, you’re bust.`,
    [['Deal me in', newRun], ['Cancel']]);
};

// ---- Moves ----
function play(move) {
  const [from, to, n] = move;
  apply(state, move);
  game.moves.push(move);
  plan = plan && String(plan[0]) === String(move) ? plan.slice(1) : null;
  turn++;
  clearGlow();
  if (to >= FOUNDATION) sound('foundation', state.piles[to].length);
  else sound(from === STOCK || to === STOCK ? 'flip' : 'place');
  store();
  render();
  if (!n) say(`The wand freed the ${name(move[3])}.`);
  settle();
}

function settle() {
  clearTimeout(timer);
  if (won(state)) return slot().game && win();
  busy = allFaceUp(state);
  if (busy) timer = setTimeout(() => play(finishMove(state)), 110);
}

function undo() {
  if (!idle() || !game.moves.length || !canPay('undo')) return;
  pay('undo');
  game.moves.pop();
  state = replay(game.seed, game.moves);
  plan = null;
  turn++;
  clearGlow();
  sound('flip');
  store();
  render();
  settle();
}

async function think(button, job) {
  const now = turn;
  button.classList.add('thinking');
  const answer = await ask(job, state);
  button.classList.remove('thinking');
  return now === turn && idle() ? answer : null;
}

async function hint() {
  if (!idle() || !canPay('hint')) return;
  if (!plan) {
    const answer = await think($('hint'), 'hint');
    if (!answer) return;
    plan = answer.plan ?? null;
    if (answer.result === 'lost') {
      pay('hint');
      return stuck('This game can’t be won from here.');
    }
  }
  if (plan) pay('hint'); // without a plan the hint is only a guess, so it is free
  const move = plan?.[0] ?? usefulMove(state);
  if (!move) return stuck('There are no moves left.');
  const [from, to, n] = move;
  clearGlow();
  if (from === STOCK || to === STOCK) glow(STOCK, 1);
  else { glow(from, n); glow(to, 1); }
  const target = state.piles[to].at(-1);
  say(from === STOCK ? 'Hint: draw a card.' : to === STOCK ? 'Hint: turn the stock over.'
    : `Hint: move the ${name(state.piles[from].at(-n))} to ${to >= FOUNDATION ? 'its foundation' : target === undefined ? 'the empty column' : 'the ' + name(target)}.`);
}
const stuck = text => sheet(text, [
  ...canPay('undo') ? [[game.run ? `Undo last move (${chips(COST.undo)})` : 'Undo last move', undo]] : [],
  ...game.run ? [['Give up this deal', giveUpSheet]] : [],
  ['Keep playing']]);

async function wand() {
  if (!idle() || state.wandUsed || !wandMoves(state).length || !canPay('wand')) return;
  const answer = await think($('wand'), 'wand');
  if (!answer) return;
  pay('wand');
  play(answer.move ?? wandMoves(state)[0]);
  plan = answer.plan ?? null;
}

// ---- Winning ----
async function win() {
  const { stats } = save;
  busy = true;
  if (game.run) {
    cashOut();
    stats.bestRun = Math.max(stats.bestRun ?? 0, ++save.run.won);
  } else save.game = null;
  stats.wins++;
  const best = !stats.best || game.time < stats.best;
  if (best) stats.best = game.time;
  if (game.daily > stats.lastDaily) {
    stats.streak = stats.lastDaily === game.daily - 1 ? stats.streak + 1 : 1;
    stats.lastDaily = game.daily;
  }
  store();
  sound('win');
  const now = turn;
  await celebrate();
  if (now !== turn) return;
  if (game.run) return runSheet(`You won in ${clock(game.time)} and collected ${chips(home(state))}!\n`);
  busy = false;
  render(false);
  sheet(`You won in ${clock(game.time)}!\n${best ? 'That’s your best time.' : `Your best is ${clock(stats.best)}.`}${game.daily ? `\nDaily streak: ${stats.streak}` : ''}`,
    [['New game', freshDeal], ['Main menu', () => show('menu')]]);
}

// The foundations empty out as bouncing cards. A tap skips to the end.
function celebrate() {
  if (calm.matches) return;
  return new Promise(done => {
    const box = table.getBoundingClientRect(), { offsetWidth: w, offsetHeight: h } = cards[0];
    const floor = innerHeight - box.top - h, left = -box.left - w, right = innerWidth - box.left;
    const flying = [];
    for (let r = 12; r >= 0; r--) for (let s = 0; s < 4; s++) {
      const { x, y } = place[s * 13 + r], side = Math.random() < .5 ? -1 : 1;
      flying.push({ el: cards[s * 13 + r], x, y, vx: side * (.14 + Math.random() * .3) * w / 47, vy: -Math.random() * .4, at: flying.length * 90 });
    }
    table.classList.add('still');
    const begin = performance.now(), stop = new AbortController(), now = turn;
    let last = begin, skip = false;
    addEventListener('pointerdown', () => { skip = true; }, { signal: stop.signal });
    addEventListener('keydown', () => { skip = true; }, { signal: stop.signal });
    requestAnimationFrame(function frame(time) {
      const dt = Math.min(32, time - last);
      last = time;
      let active = false;
      for (const c of flying) {
        if (c.gone) continue;
        active = true;
        if (time - begin < c.at) continue;
        c.vy += .0022 * dt;
        c.x += c.vx * dt;
        c.y += c.vy * dt;
        if (c.y > floor) { c.y = floor; c.vy *= -.82; }
        c.gone = c.x < left || c.x > right;
        c.el.style.zIndex = 200;
        c.el.style.visibility = c.gone ? 'hidden' : 'visible';
        c.el.style.transform = `translate(${c.x}px,${c.y}px)`;
      }
      if (active && !skip && now === turn) return requestAnimationFrame(frame);
      stop.abort();
      table.classList.remove('still');
      cards.forEach(el => { el.style.visibility = ''; });
      done();
    });
  });
}

// ---- Drawing the board ----
const NAMES = ['ace', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'jack', 'queen', 'king'];
const name = c => `${NAMES[rank(c)]} of ${['spades', 'hearts', 'diamonds', 'clubs'][suit(c)]}`;
const AREA = i => i < 7 ? `column ${i + 1}` : i === WASTE ? 'waste' : 'foundation';
const clock = s => `${s / 60 | 0}:${String(s % 60).padStart(2, '0')}`;
const say = text => { $('say').textContent = text; };

// Slots, in reading order: foundations, waste and stock on top, columns below.
const slots = [];
for (const i of [9, 10, 11, 12, WASTE, STOCK, 0, 1, 2, 3, 4, 5, 6]) {
  const slot = document.createElement(i === STOCK ? 'button' : 'div');
  slot.className = 'slot';
  slot.dataset.pile = i;
  slot.style.gridArea = i < 7 ? `2/${i + 1}` : `1/${i >= 9 ? i - 8 : i === STOCK ? 7 : 6}`;
  slot.innerHTML = i >= 9 ? use('SHDC'[i - 9]) : i === STOCK ? use('again') : '';
  if (i === STOCK) slot.ariaLabel = 'Turn the stock over';
  table.append(slots[i] = slot);
}
const cards = Array.from({ length: 52 }, (_, c) => {
  const el = document.createElement('button'), s = 'SHDC'[suit(c)];
  el.className = red(c) ? 'card red' : 'card';
  el.dataset.card = c;
  el.innerHTML = `<span><i class="front"><b>${rank(c) && rank(c) < 10 ? rank(c) + 1 : 'AJQK'[Math.max(0, rank(c) - 9)]}</b>${use(s, 's')}${use(s, 'l')}</i><i class="back"></i></span>`;
  table.append(el);
  return el;
});
const place = cards.map(() => ({ x: 0, y: 0, z: 0 }));
let settleZ, drag = null;

function render(animate = true) {
  if (!state) return;
  drag = null;
  const h = cards[0].offsetHeight, u = h / 68;
  table.classList.toggle('still', !animate);
  state.piles.forEach((pile, i) => {
    const slot = slots[i], hiddenCount = i < 7 ? state.down[i] : 0;
    // Long columns squeeze to fit the space above the toolbar.
    const room = table.clientHeight - slot.offsetTop - h, open = pile.length - hiddenCount - 1;
    const tight = hiddenCount * 9 * u + open * 25 * u > room, small = (tight ? 4 : 9) * u;
    const big = Math.min(25 * u, (room - hiddenCount * small) / Math.max(1, open));
    pile.forEach((c, j) => {
      const el = cards[c], at = place[c], down = i === STOCK || j < hiddenCount, top = j === pile.length - 1;
      const x = slot.offsetLeft, y = slot.offsetTop + (i < 7 ? Math.min(j, hiddenCount) * small + Math.max(0, j - hiddenCount) * big : 0);
      const moved = animate && (x !== at.x || y !== at.y);
      Object.assign(at, { x, y, z: j + 1 });
      el.style.transform = `translate(${x}px,${y}px)`;
      el.style.zIndex = moved ? 100 + j : at.z;
      el.classList.remove('held');
      el.classList.toggle('down', down);
      el.classList.toggle('deep', i > 6 && j < pile.length - 2);
      el.tabIndex = down && i !== STOCK || i > 6 && !top ? -1 : 0;
      el.ariaLabel = i === STOCK ? `Draw a card, ${pile.length} left` : down ? 'Face-down card' : `${name(c)}, ${AREA(i)}`;
    });
  });
  clearTimeout(settleZ);
  settleZ = setTimeout(() => cards.forEach((el, c) => { el.style.zIndex = place[c].z; }), 240);
  slots[STOCK].tabIndex = state.piles[STOCK].length ? -1 : 0;
  slots[STOCK].firstChild.style.visibility = state.piles[WASTE].length ? '' : 'hidden';
  document.body.toggleAttribute('data-run', !!game.run);
  showChips();
  $('time').textContent = clock(game.time);
  if (!animate) { table.offsetWidth; table.classList.remove('still'); }
}

function showChips() {
  $('undo').ariaDisabled = !game.moves.length || won(state) || !canPay('undo');
  $('hint').ariaDisabled = !canPay('hint');
  $('wand').ariaDisabled = state.wandUsed || !wandMoves(state).length || !canPay('wand');
  if (game.run) $('chips').textContent = `${chips(save.run.chips)} · ${home(state)} on the table`;
}

function dealOut() {
  const { offsetLeft: x, offsetTop: y } = slots[STOCK];
  table.classList.add('still');
  cards.forEach((el, c) => {
    Object.assign(place[c], { x, y });
    el.classList.add('down');
    el.classList.remove('deep');
    el.style.transform = `translate(${x}px,${y}px)`;
  });
  table.offsetWidth;
  let n = 0;
  if (!calm.matches) for (let row = 0; row < 7; row++) for (const pile of state.piles.slice(row, 7))
    cards[pile[row]].style.transitionDelay = `${n++ * 18}ms`;
  render();
  clearTimeout(settleZ); // keep the flying order until the last card lands
  settleZ = setTimeout(() => cards.forEach((el, c) => { el.style.transitionDelay = ''; el.style.zIndex = place[c].z; }), 760);
}

let glowTimer;
function glow(i, n) {
  const pile = state.piles[i];
  for (const el of pile.length ? pile.slice(-n).map(c => cards[c]) : [slots[i]]) el.classList.add('glow');
  clearTimeout(glowTimer);
  glowTimer = setTimeout(clearGlow, 4000);
}
function clearGlow() { document.querySelectorAll('.glow').forEach(el => el.classList.remove('glow')); }

function shake(els) {
  sound('illegal');
  for (const el of els) el.animate(calm.matches ? { opacity: [1, .5, 1] } : { translate: ['0', '-5px', '5px', '-3px', '3px', '0'] }, 320);
}

// ---- Tap and drag ----
const find = c => { const from = state.piles.findIndex(p => p.includes(c)); return { from, n: state.piles[from].length - state.piles[from].indexOf(c) }; };
let dragged = false;

table.addEventListener('click', e => {
  const el = e.target.closest('.card,.slot');
  if (dragged || !el || !idle()) return;
  const { from, n } = el.dataset.card ? find(+el.dataset.card) : { from: +el.dataset.pile, n: 0 };
  if (from === STOCK) {
    const move = drawMove(state);
    return move ? play(move) : shake([el]);
  }
  if (!n) return;
  const move = bestMove(state, from, n);
  move ? play(move) : shake(state.piles[from].slice(-n).map(c => cards[c]));
});

table.addEventListener('pointerdown', e => {
  if (drag || !e.isPrimary) return;
  dragged = false;
  const el = e.target.closest('.card');
  if (!el || e.button || !idle()) return;
  const { from, n } = find(+el.dataset.card);
  if (el.classList.contains('down') || from > 6 && n > 1) return;
  drag = { id: e.pointerId, x: e.clientX, y: e.clientY, from, n, run: state.piles[from].slice(-n) };
});
addEventListener('pointermove', e => {
  if (e.pointerId !== drag?.id) return;
  const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
  if (!dragged && Math.hypot(dx, dy) < 7) return;
  dragged = true;
  drag.run.forEach((c, i) => {
    cards[c].classList.add('held');
    cards[c].style.zIndex = 200 + i;
    cards[c].style.transform = `translate(${place[c].x + dx}px,${place[c].y + dy}px)`;
  });
  Object.assign(drag, { dx, dy });
});
addEventListener('pointerup', e => {
  if (e.pointerId !== drag?.id) return;
  const { from, n, run, dx, dy } = drag;
  drag = null;
  if (!dragged) return;
  setTimeout(() => { dragged = false; }); // after the click that ends this drag
  const { offsetWidth: w, offsetHeight: h } = cards[0], x = place[run[0]].x + dx, y = place[run[0]].y + dy;
  // Of the legal piles the card touches, take the one it covers most.
  const cover = i => {
    const { offsetLeft: sx, offsetTop: sy } = slots[i], last = i < 7 && state.piles[i].length ? place[state.piles[i].at(-1)].y : sy;
    return Math.max(0, w - Math.abs(x - sx)) * Math.max(0, Math.min(y + h, last + h) - Math.max(y, sy));
  };
  const [to] = state.piles.map((_, i) => i).filter(i => legal(state, [from, i, n]) && cover(i)).sort((a, b) => cover(b) - cover(a));
  if (to !== undefined) return play([from, to, n]);
  render();
  if (!cover(from)) shake(run.map(c => cards[c]));
});
addEventListener('pointercancel', e => { if (e.pointerId === drag?.id) render(); });

// ---- Menu, sheet and controls ----
function show(view, dealing) {
  clearTimeout(timer);
  busy = false;
  turn++;
  clearGlow();
  document.body.dataset.view = view;
  if (view === 'board') {
    save.inRun = !!game.run;
    dealing ? dealOut() : render(false);
    settle();
  } else {
    const { wins, best, streak, lastDaily, bestRun } = save.stats;
    $('continue').hidden = !save.game;
    $('run').textContent = runOver() ? 'Start a run' : 'Continue run';
    $('daily').textContent = lastDaily === today() ? 'Daily deal (won today)' : 'Daily deal';
    $('stats').textContent = wins ? `${wins} ${wins === 1 ? 'win' : 'wins'} · Best ${clock(best)} · Daily streak ${lastDaily >= today() - 1 ? streak : 0}${bestRun ? ` · Best run ${bestRun}` : ''}` : 'Every deal can be won';
  }
}

function sheet(text, options) {
  $('sheet-text').textContent = text;
  $('sheet-buttons').replaceChildren(...options.map(([label, action]) => {
    const b = document.createElement('button');
    b.textContent = label;
    b.onclick = () => { $('sheet').close(); action?.(); };
    return b;
  }));
  $('sheet').showModal();
}
$('sheet').onclick = e => { if (e.target === $('sheet')) $('sheet').close(); };

const newSheet = ({ seed, daily }) => sheet('Start a new game?', [['Fresh deal', freshDeal], ['Restart this one', () => start({ seed, daily })], ['Cancel']]);
$('new').onclick = () => { if (!busy) game.run ? giveUpSheet() : newSheet(game); };
for (const tool in COST) $(tool).querySelector('.run').textContent = ` · ${COST[tool]}`;
$('undo').onclick = undo;
$('hint').onclick = hint;
$('wand').onclick = wand;
$('to-menu').onclick = () => show('menu');
$('continue').onclick = () => resume(save);
$('new-game').onclick = () => save.game?.moves.length ? newSheet(save.game) : freshDeal();
$('daily').onclick = () => {
  const day = today(), begin = () => start({ seed: deals[day % deals.length], daily: day });
  if (save.game?.daily === day) resume(save);
  else if (save.game?.moves.length) sheet('Start the daily deal? It replaces the game you have going.', [['Start daily deal', begin], ['Cancel']]);
  else begin();
};

function setSound() { $('sound').ariaPressed = save.sound; }
$('sound').onclick = () => { save.sound = !save.sound; setSound(); store(); sound('place'); };

$('pick').innerHTML = Object.entries(themes).map(([id, t]) =>
  `<button data-theme="${id}"><i data-t="${id}"><u>${use('H')}</u><u></u></i>${t.name}</button>`).join('');
function setTheme(id) {
  save.theme = themes[id] ? id : 'card';
  document.documentElement.dataset.t = save.theme;
  $('scene').innerHTML = themes[save.theme].scene;
  for (const b of $('pick').children) b.ariaPressed = b.dataset.theme === save.theme;
}
$('pick').onclick = e => { const b = e.target.closest('button'); if (b) { setTheme(b.dataset.theme); store(); } };

setInterval(() => {
  if (document.body.dataset.view !== 'board' || document.hidden || !game.moves.length || !idle()) return;
  $('time').textContent = clock(++game.time);
}, 1000);
// Only when leaving, so an old tab coming back or closing cannot overwrite a newer save.
addEventListener('visibilitychange', () => { if (document.hidden) store(); });
new ResizeObserver(() => { if (!busy) render(false); }).observe(table);

// ---- Begin ----
setTheme(save.theme);
setSound();
resume(save.inRun ? save.run : save);
prepare();
