// Synthesised WebAudio bells and thuds for Salt & Cinder. No audio files.

let ctx = null;
let muted = false;

export function setMuted(value) { muted = value; }
export function isMuted() { return muted; }

function ensureContext() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) ctx = new AC();
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type = 'sine', gain = 0.12, when = 0) {
  if (muted) return;
  const ac = ensureContext();
  if (!ac) return;
  const t = ac.currentTime + when;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  amp.gain.setValueAtTime(gain, t);
  amp.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

// A struck bell: fundamental plus two inharmonic partials.
export function bellNote(base = 523.25, when = 0) {
  tone(base, 1.1, 'sine', 0.14, when);
  tone(base * 2.76, 0.5, 'sine', 0.05, when);
  tone(base * 5.4, 0.22, 'sine', 0.025, when);
}

export const sfx = {
  play() { bellNote(659.25); },
  draw() { tone(880, 0.12, 'triangle', 0.06); },
  attack() { tone(140, 0.18, 'square', 0.07); tone(72, 0.28, 'sine', 0.16); },
  hurt() { tone(220, 0.2, 'sawtooth', 0.05); },
  heal() { bellNote(783.99); bellNote(1046.5, 0.12); },
  spark() { tone(1244, 0.16, 'square', 0.05); tone(622, 0.24, 'square', 0.04, 0.05); },
  death() { bellNote(392); bellNote(293.66, 0.16); },
  turn() { bellNote(440); },
  win() { [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => bellNote(f, i * 0.16)); },
  loss() { [392, 349.23, 293.66, 220].forEach((f, i) => bellNote(f, i * 0.2)); },
  select() { tone(1046.5, 0.07, 'triangle', 0.05); },
  denied() { tone(185, 0.16, 'square', 0.06); },
};
