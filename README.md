# Solitaire

Klondike solitaire for your phone. Every deal can be won, and there are no ads, tracking, accounts or pop-ups.

**Play: https://windlej.github.io/solitaire/**

- Draw one card at a time, with unlimited passes through the stock.
- Tap a card to send it to its best move, or drag it.
- Undo as much as you like, ask for a hint, or use the magic wand once per game to free a buried card.
- A daily deal, the same for everyone, with a win streak.
- Three themes: Card room, Poolside and Night lake.
- Your game is saved in your browser, so you can leave and come back.

"Can be won" means a winning path exists. You can still get stuck, and Hint will tell you if it can prove that you are.

## Code

Plain HTML, CSS and JavaScript, with no build step or dependencies. Pushing to `main` updates the site.

| File | What it does |
| --- | --- |
| `rules.js` | Klondike rules |
| `solver.js`, `worker.js` | Finds winning lines in the background |
| `deals.js` | Pre-checked winnable deals, for the daily deal and as an instant fallback |
| `game.js` | The board, menu, saving and controls |
| `style.css`, `themes.js` | Themes: CSS variables, a font and a background scene each |
| `sound.js` | Sound effects made with Web Audio |

Run it locally with `python3 -m http.server`, and test it with `node test.js` (Node 22 or later).

The fonts in `fonts/` are under the SIL Open Font License.
