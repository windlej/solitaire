import { deal } from './rules.js';
import { solve, wand } from './solver.js';

const jobs = {
  deal() { // keep dealing until one is confirmed winnable
    for (;;) {
      const [seed] = crypto.getRandomValues(new Uint32Array(1));
      const { result, plan } = solve(deal(seed));
      if (result === 'win') return { seed, plan };
    }
  },
  hint: state => solve(state, 200000),
  wand,
};
onmessage = ({ data: { id, job, state } }) => postMessage({ id, ...jobs[job](state) });
