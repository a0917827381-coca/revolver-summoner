// 離線 Web Audio API 音效合成器

let audioCtx = null;
let soundOn = true;

function ensureAudio() {
  if (!audioCtx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) audioCtx = new AC();
  }
  if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
}

function tone(f, type, dur, vol = 0.12, endF = null) {
  if (!soundOn) return;
  ensureAudio();
  if (!audioCtx) return;
  const now = audioCtx.currentTime;
  const o = audioCtx.createOscillator();
  const g = audioCtx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f, now);
  if (endF) o.frequency.exponentialRampToValueAtTime(endF, now + dur);
  g.gain.setValueAtTime(vol, now);
  g.gain.exponentialRampToValueAtTime(0.001, now + dur);
  o.connect(g);
  g.connect(audioCtx.destination);
  o.start(now);
  o.stop(now + dur);
}

export function toggleSound() {
  soundOn = !soundOn;
  return soundOn;
}

export const SFX = {
  reload: () => [0, 65, 130, 195].forEach((d, i) => setTimeout(() => tone(520 + i * 80, 'triangle', 0.04, 0.08, 340), d)),
  blank: () => {
    tone(960, 'square', 0.03, 0.08, 420);
    setTimeout(() => tone(520, 'triangle', 0.13, 0.12, 820), 55);
  },
  bang: () => {
    tone(180, 'sawtooth', 0.28, 0.22, 38);
    setTimeout(() => tone(100, 'square', 0.24, 0.16, 32), 40);
  },
  hit: () => tone(165, 'sawtooth', 0.08, 0.1, 60),
  crit: () => tone(310, 'square', 0.14, 0.14, 85),
  upgrade: () => [440, 660, 880, 1320].forEach((f, i) => setTimeout(() => tone(f, 'triangle', 0.18, 0.13), i * 60)),
  win: () => [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 'triangle', 0.22, 0.13), i * 80)),
  lose: () => [280, 210, 140].forEach((f, i) => setTimeout(() => tone(f, 'sawtooth', 0.24, 0.13), i * 110))
};
