let ctx: AudioContext | undefined;
let muted = false;

export const isMuted = () => muted;
export const toggleMute = () => (muted = !muted);

/** Les navigateurs n'autorisent le son qu'après une action du joueur. */
export function unlockAudio() {
  ctx ??= new AudioContext();
  void ctx.resume();
}

/** Une note qui glisse de `from` à `to` Hz. */
function note(from: number, to: number, start: number, duration: number, type: OscillatorType = 'square', volume = 0.07) {
  if (!ctx || muted) return;
  const t = ctx.currentTime + start;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(from, t);
  osc.frequency.exponentialRampToValueAtTime(to, t + duration);
  gain.gain.setValueAtTime(volume, t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + duration);
  osc.connect(gain).connect(ctx.destination);
  osc.start(t);
  osc.stop(t + duration);
}

const melody = (freqs: number[], step: number) =>
  freqs.forEach((f, i) => note(f, f, i * step, step * (i === freqs.length - 1 ? 3 : 0.95)));

export const sfx = {
  click: () => note(500, 700, 0, 0.06),
  jump: () => note(260, 780, 0, 0.22),
  kick: () => {
    note(220, 45, 0, 0.25, 'sawtooth', 0.12);
    note(900, 160, 0.12, 0.7, 'triangle', 0.1);
  },
  shieldReady: () => melody([660, 880, 1100], 0.07),
  shield: () => note(180, 720, 0, 0.35, 'triangle', 0.14),
  win: () => melody([523, 659, 784, 659, 784, 1047], 0.13),
  gameOver: () => melody([392, 330, 262, 196], 0.2),
};
