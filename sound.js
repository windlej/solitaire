// Short synthesised effects. The context is created on first use, which is always inside a tap.
let ctx;

function envelope(source, volume, start, length) {
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(volume, start);
  gain.gain.exponentialRampToValueAtTime(.0001, start + length);
  source.connect(gain).connect(ctx.destination);
  return gain;
}
function tone(freq, length, volume, delay = 0, type = 'sine') {
  const o = ctx.createOscillator(), start = ctx.currentTime + delay;
  o.type = type;
  o.frequency.value = freq;
  envelope(o, volume, start, length);
  o.start(start);
  o.stop(start + length);
}
function swish(freq, length, volume) {
  const buffer = ctx.createBuffer(1, ctx.sampleRate * length, ctx.sampleRate);
  buffer.getChannelData(0).forEach((_, i, a) => { a[i] = Math.random() * 2 - 1; });
  const noise = ctx.createBufferSource(), filter = ctx.createBiquadFilter();
  noise.buffer = buffer;
  filter.type = 'bandpass';
  filter.frequency.value = freq;
  noise.connect(filter);
  envelope(filter, volume, ctx.currentTime, length);
  noise.start();
}
const effects = {
  flip: () => swish(2600, .06, .25),
  place: () => { swish(900, .05, .35); tone(170, .08, .12); },
  foundation: rank => { tone(440 * 2 ** (rank / 12), .22, .1); tone(880 * 2 ** (rank / 12), .16, .04, .04); },
  illegal: () => { tone(160, .1, .1, 0, 'triangle'); tone(130, .14, .1, .09, 'triangle'); },
  win: () => [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, .5, .09, i * .11, 'triangle')),
};
export default function play(name, arg) {
  if (!globalThis.AudioContext) return;
  ctx ??= new AudioContext();
  if (ctx.state !== 'running') ctx.resume();
  effects[name](arg);
}
