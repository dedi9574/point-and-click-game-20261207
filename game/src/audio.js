// Gentle synthesized sound for Wren & the Dark Lighthouse: soft plucked notes,
// a low sea wash, and small UI sounds. Everything is WebAudio, no audio files.
// Sound only starts after the player's first click or key press, as browsers require.

let ctx = null;
let master = null;
let ambientNodes = [];

export function ensureAudio() {
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume();
    return;
  }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = 0.5;
  master.connect(ctx.destination);
  startSeaWash();
  scheduleMusic();
}

function tone(freq, { type = 'sine', gain = 0.15, attack = 0.01, decay = 0.6, when = 0 } = {}) {
  if (!ctx) return;
  const t = ctx.currentTime + when;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(gain, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay);
  osc.connect(g).connect(master);
  osc.start(t);
  osc.stop(t + attack + decay + 0.05);
}

// A slow, sleepy music-box loop in D major pentatonic.
const MELODY = [587.33, 739.99, 880.0, 739.99, 659.25, 587.33, 493.88, 587.33,
                440.0, 587.33, 659.25, 739.99, 880.0, 987.77, 880.0, 739.99];
let noteIndex = 0;
function scheduleMusic() {
  if (!ctx) return;
  const play = () => {
    if (!ctx) return;
    tone(MELODY[noteIndex % MELODY.length], { type: 'triangle', gain: 0.055, decay: 1.6 });
    if (noteIndex % 4 === 0) tone(MELODY[noteIndex % MELODY.length] / 2, { gain: 0.04, decay: 2.4 });
    noteIndex++;
    setTimeout(play, 1150 + (noteIndex % 3) * 140);
  };
  setTimeout(play, 600);
}

// Filtered noise that swells and fades like waves on shingle.
function startSeaWash() {
  const len = ctx.sampleRate * 4;
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) {
    const white = Math.random() * 2 - 1;
    last = last * 0.96 + white * 0.04; // brown-ish
    data[i] = last * 3.2;
  }
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  src.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 420;
  const g = ctx.createGain();
  g.gain.value = 0.05;
  const lfo = ctx.createOscillator();
  lfo.frequency.value = 0.09;
  const lfoGain = ctx.createGain();
  lfoGain.gain.value = 0.028;
  lfo.connect(lfoGain).connect(g.gain);
  src.connect(filter).connect(g).connect(master);
  src.start();
  lfo.start();
  ambientNodes = [src, lfo];
}

export const sfx = {
  step() { tone(180 + Math.random() * 40, { type: 'sine', gain: 0.02, decay: 0.08 }); },
  pickup() { tone(880, { type: 'triangle', gain: 0.09, decay: 0.35 }); tone(1318.5, { type: 'triangle', gain: 0.07, decay: 0.5, when: 0.09 }); },
  blip() { tone(660, { type: 'square', gain: 0.015, decay: 0.05 }); },
  denied() { tone(220, { type: 'triangle', gain: 0.07, decay: 0.25 }); tone(196, { type: 'triangle', gain: 0.07, decay: 0.35, when: 0.12 }); },
  unlock() { tone(523.25, { type: 'triangle', gain: 0.08, decay: 0.3 }); tone(783.99, { type: 'triangle', gain: 0.08, decay: 0.45, when: 0.1 }); },
  pour() {
    if (!ctx) return;
    for (let i = 0; i < 7; i++) tone(300 + Math.random() * 500, { gain: 0.025, decay: 0.12, when: i * 0.09 });
  },
  strike() { tone(1400, { type: 'sawtooth', gain: 0.02, decay: 0.18 }); tone(90, { gain: 0.05, decay: 0.4, when: 0.05 }); },
  meow() {
    if (!ctx) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(620, t);
    osc.frequency.linearRampToValueAtTime(880, t + 0.12);
    osc.frequency.linearRampToValueAtTime(540, t + 0.34);
    const f = ctx.createBiquadFilter();
    f.type = 'bandpass'; f.frequency.value = 1100; f.Q.value = 2.5;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.05, t + 0.06);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.4);
    osc.connect(f).connect(g).connect(master);
    osc.start(t); osc.stop(t + 0.45);
  },
  fanfare() {
    [587.33, 739.99, 880.0, 1174.66].forEach((f, i) =>
      tone(f, { type: 'triangle', gain: 0.1, decay: 1.4, when: i * 0.16 }));
    tone(293.66, { gain: 0.08, decay: 2.2 });
  },
};
