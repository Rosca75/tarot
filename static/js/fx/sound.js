// Every sound is synthesised with WebAudio (offline, no files). Paper and cards are filtered
// noise, metal is a stack of inharmonic partials, wood is a short resonant knock.
// play(name) never throws, and does nothing where AudioContext is unavailable.

let ctx = null;
let master = null;
let noise = null;
let enabled = true;
let volume = 0.7;

export function configureSound({ sound, volume: v } = {}) {
  if (typeof sound === 'boolean') enabled = sound;
  if (Number.isFinite(v)) volume = Math.min(1, Math.max(0, v));
  if (master) master.gain.value = enabled ? volume : 0;
}
export const setVolume = (v) => configureSound({ volume: v });
export const setMuted = (muted) => configureSound({ sound: !muted });

function setup() {
  const Ctor = globalThis.AudioContext || globalThis.webkitAudioContext;
  if (ctx || !Ctor) return ctx;
  ctx = new Ctor();
  const comp = ctx.createDynamicsCompressor();
  comp.connect(ctx.destination);
  master = ctx.createGain();
  master.gain.value = enabled ? volume : 0;
  master.connect(comp);
  noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const data = noise.getChannelData(0);
  for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
  return ctx;
}

/** Browsers only start audio after a user gesture. */
export function unlock() {
  try {
    if (setup() && ctx.state === 'suspended') ctx.resume().catch(() => {});
  } catch (err) {
    console.warn('sound unlock', err);
  }
}
for (const type of ['pointerdown', 'keydown']) {
  globalThis.addEventListener?.(type, unlock, { capture: true, passive: true });
}

function envelope(at, peak, attack, decay, dest = master) {
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, at);
  gain.gain.exponentialRampToValueAtTime(peak, at + attack);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + attack + decay);
  gain.connect(dest);
  return gain;
}

/** A burst of filtered noise sweeping from `from` to `to` Hz. */
function hiss(at, { from, to = from, q = 1, type = 'bandpass', peak = 0.3, attack = 0.005, decay = 0.1 }) {
  const src = ctx.createBufferSource();
  src.buffer = noise;
  const filter = ctx.createBiquadFilter();
  filter.type = type;
  filter.Q.value = q;
  filter.frequency.setValueAtTime(from, at);
  filter.frequency.exponentialRampToValueAtTime(to, at + attack + decay);
  src.connect(filter).connect(envelope(at, peak, attack, decay));
  src.start(at, Math.random() * 0.5);
  src.stop(at + attack + decay + 0.05);
}

function tone(at, freq, { type = 'sine', peak = 0.2, attack = 0.004, decay = 0.2, to = freq, dest } = {}) {
  const osc = ctx.createOscillator();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, at);
  osc.frequency.exponentialRampToValueAtTime(to, at + attack + decay);
  osc.connect(envelope(at, peak, attack, decay, dest || master));
  osc.start(at);
  osc.stop(at + attack + decay + 0.05);
}

/** One accordion note: two slightly detuned reeds (the "musette" beating) through a lowpass. */
function reed(at, midi, length, peak = 0.07) {
  const freq = 440 * 2 ** ((midi - 69) / 12);
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 2400;
  filter.connect(master);
  for (const [detune, type] of [[0.992, 'sawtooth'], [1.008, 'sawtooth'], [2.0, 'square']]) {
    tone(at, freq * detune, {
      type, peak: type === 'square' ? peak / 4 : peak, attack: 0.03, decay: length, dest: filter,
    });
  }
}

const knock = (at, freq, peak) => {
  tone(at, freq, { peak, decay: 0.09, to: freq * 0.6 });
  tone(at, freq * 2.7, { type: 'triangle', peak: peak / 3, decay: 0.035 });
  hiss(at, { from: 1800, q: 2, peak: peak / 2, decay: 0.02 });
};

const ting = (at, base, peak) => {
  [1, 2.76, 5.4, 8.93].forEach((ratio, i) =>
    tone(at, base * ratio, { peak: peak / (i + 1), decay: 0.7 / (i + 1) }));
};

const card = (at, peak) => {
  hiss(at, { from: 5200, to: 1500, q: 0.8, peak, attack: 0.012, decay: 0.07 });
  hiss(at + 0.07, { from: 900, type: 'lowpass', peak: peak * 0.9, decay: 0.045 });
};

/** A phrase of [beat offset, midi notes, length] on the accordion. */
const phrase = (at, beat, notes) => {
  for (const [start, chord, length] of notes) {
    for (const midi of chord) reed(at + start * beat, midi, length * beat, 0.09 / chord.length ** 0.5);
  }
};

const SOUNDS = {
  deal: (at) => hiss(at, { from: 6500, to: 2200, q: 1.2, peak: 0.34, attack: 0.02, decay: 0.09 }),
  play: (at) => card(at, 0.35),
  /** A trick is swept up. value (0..1) is what it is worth; mine: a bright note, higher when it is rich. */
  collect: (at, { value = 0, mine = false } = {}) => {
    for (let i = 0; i < 4; i += 1) {
      hiss(at + i * 0.045, { from: 3800 - i * 500, to: 1200, q: 0.9, peak: 0.2, decay: 0.08 });
    }
    knock(at + 0.21, 150, 0.18);
    if (mine) ting(at + 0.2, 520 * 2 ** value, 0.05 + 0.05 * value);
    else if (value > 0.5) tone(at + 0.2, 200, { type: 'triangle', peak: 0.08, decay: 0.25, to: 150 });
  },
  /** A high trump lands on the table. */
  thump: (at) => { knock(at, 82, 0.6); hiss(at, { from: 500, type: 'lowpass', peak: 0.25, decay: 0.09 }); },
  /** Something good for the player in the middle of a deal. */
  gain: (at) => phrase(at, 0.11, [[0, [67], 1], [1, [72], 1], [2, [76, 79], 3]]),
  flip: (at) => {
    hiss(at, { from: 1500, to: 6000, q: 1.5, peak: 0.18, attack: 0.05, decay: 0.05 });
    card(at + 0.11, 0.22);
  },
  plaque: (at) => { ting(at, 620, 0.09); ting(at + 0.17, 655, 0.04); },
  select: (at) => {
    hiss(at, { from: 3200, q: 3, peak: 0.3, decay: 0.025 });
    tone(at, 880, { peak: 0.08, decay: 0.05 });
  },
  error: (at) => { knock(at, 190, 0.2); knock(at + 0.11, 150, 0.16); },
  bid: (at) => { knock(at, 240, 0.45); knock(at + 0.14, 225, 0.35); },
  petitCaught: (at) => {
    knock(at, 130, 0.4);
    tone(at + 0.05, 740, { type: 'triangle', peak: 0.16, decay: 0.45, to: 185 });
    ting(at + 0.4, 420, 0.08);
  },
  win: (at) => phrase(at, 0.15, [[0, [67], 1], [1, [72], 1], [2, [76], 1], [3, [79], 2],
    [5, [77], 1], [6, [60, 64, 67, 72], 5]]),
  lose: (at) => phrase(at, 0.22, [[0, [67], 1], [1, [63], 1], [2, [60], 1.5], [3.5, [48, 55, 63], 4]]),
  slam: (at) => {
    knock(at, 110, 0.5);
    ting(at, 520, 0.1);
    phrase(at + 0.1, 0.1, [[0, [60], 1], [1, [64], 1], [2, [67], 1], [3, [72], 1], [4, [76], 1],
      [5, [79], 1], [6, [72, 76, 79, 84], 8]]);
  },
  tick: (at) => hiss(at, { from: 4200, q: 4, peak: 0.6, decay: 0.018 }),
};
export const SOUND_NAMES = Object.keys(SOUNDS);

/** options: only for the sounds that have some (see SOUNDS). */
export function play(name, options) {
  if (!enabled || volume <= 0 || !SOUNDS[name]) return;
  try {
    if (!setup()) return;
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    SOUNDS[name](ctx.currentTime + 0.005, options);
  } catch (err) {
    console.warn('sound', name, err);
  }
}
export default { play, unlock, configureSound, setVolume, setMuted };
