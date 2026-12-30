// 離線 Web Audio API 音效合成器（含點擊、心跳、轉輪棘輪、擊錘上膛、空擊、震耳槍聲、斬擊與施法音效）

let audioCtx = null;
let soundOn = true;

function ensureAudio() {
  if (!audioCtx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) audioCtx = new AC();
  }
  if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
}

export function unlockAudio() {
  ensureAudio();
}

function tone(f, type, dur, vol = 0.12, endF = null, delay = 0) {
  if (!soundOn) return;
  ensureAudio();
  if (!audioCtx) return;
  const now = audioCtx.currentTime + delay;
  const o = audioCtx.createOscillator();
  const g = audioCtx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f, now);
  if (endF) o.frequency.exponentialRampToValueAtTime(Math.max(20, endF), now + dur);
  g.gain.setValueAtTime(vol, now);
  g.gain.exponentialRampToValueAtTime(0.001, now + dur);
  o.connect(g);
  g.connect(audioCtx.destination);
  o.start(now);
  o.stop(now + dur + 0.01);
}

function noiseBurst(dur = 0.2, vol = 0.2, hpFreq = 400, delay = 0) {
  if (!soundOn) return;
  ensureAudio();
  if (!audioCtx) return;
  const now = audioCtx.currentTime + delay;
  const bufSize = Math.max(1, Math.floor(audioCtx.sampleRate * dur));
  const buf = audioCtx.createBuffer(1, bufSize, audioCtx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < bufSize; i++) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / bufSize, 1.4);

  const src = audioCtx.createBufferSource();
  src.buffer = buf;
  const filt = audioCtx.createBiquadFilter();
  filt.type = 'bandpass';
  filt.frequency.setValueAtTime(hpFreq, now);
  const g = audioCtx.createGain();
  g.gain.setValueAtTime(vol, now);
  g.gain.exponentialRampToValueAtTime(0.001, now + dur);

  src.connect(filt);
  filt.connect(g);
  g.connect(audioCtx.destination);
  src.start(now);
}

export function toggleSound() {
  soundOn = !soundOn;
  return soundOn;
}

export const SFX = {
  click: () => tone(780, 'triangle', 0.035, 0.075, 420),
  typeTick: () => tone(640 + Math.random() * 140, 'triangle', 0.022, 0.032, 320),
  reload: () => [0, 65, 130, 195].forEach((d, i) => tone(520 + i * 80, 'triangle', 0.04, 0.08, 340, d / 1000)),
  heartbeat: () => {
    tone(68, 'sine', 0.14, 0.24, 34, 0);
    tone(58, 'sine', 0.16, 0.19, 30, 0.16);
  },
  spinTick: () => tone(1180, 'triangle', 0.025, 0.07, 640),
  hammerCock: () => {
    tone(720, 'square', 0.03, 0.09, 980, 0);
    tone(1340, 'triangle', 0.045, 0.11, 860, 0.05);
  },
  dryClick: () => {
    noiseBurst(0.04, 0.18, 2200);
    tone(1480, 'square', 0.028, 0.11, 420);
  },
  blank: () => {
    tone(520, 'triangle', 0.16, 0.13, 880, 0.04);
  },
  bangLoud: () => {
    noiseBurst(0.42, 0.36, 700, 0);
    tone(160, 'sawtooth', 0.38, 0.28, 28, 0);
    tone(95, 'square', 0.34, 0.2, 24, 0.03);
  },
  bang: () => {
    noiseBurst(0.28, 0.26, 650, 0);
    tone(180, 'sawtooth', 0.28, 0.22, 38);
  },
  slash: () => {
    noiseBurst(0.11, 0.18, 1800, 0);
    tone(620, 'sawtooth', 0.1, 0.1, 140, 0);
  },
  cast: () => {
    tone(320, 'sine', 0.14, 0.11, 880, 0);
    tone(480, 'triangle', 0.12, 0.08, 1120, 0.04);
  },
  hit: () => {
    noiseBurst(0.07, 0.14, 520, 0);
    tone(155, 'sawtooth', 0.09, 0.14, 48);
  },
  crit: () => {
    noiseBurst(0.12, 0.2, 900, 0);
    tone(310, 'square', 0.16, 0.16, 75);
  },
  shatter: () => {
    noiseBurst(0.16, 0.16, 1200, 0);
    tone(220, 'sawtooth', 0.14, 0.1, 55, 0.02);
  },
  upgrade: () => [440, 660, 880, 1320].forEach((f, i) => tone(f, 'triangle', 0.18, 0.13, null, i * 0.06)),
  snipeEnter: () => {
    tone(180, 'sine', 0.26, 0.22, 48, 0);
    tone(920, 'triangle', 0.04, 0.11, 1380, 0.02);
  },
  snipeFire: () => {
    noiseBurst(0.34, 0.34, 1100, 0);
    tone(240, 'sawtooth', 0.28, 0.26, 36, 0);
    tone(1180, 'triangle', 0.09, 0.14, 340, 0);
  },
  finisher: () => {
    noiseBurst(0.55, 0.38, 520, 0);
    tone(140, 'sawtooth', 0.55, 0.28, 26, 0);
    tone(86, 'sine', 0.65, 0.26, 22, 0.04);
  },
  summonRitual: (tier = 0) => {
    if (tier >= 2) {
      // 王牌降臨：重低音震撼＋哥德管風琴和弦
      noiseBurst(0.28, 0.26, 520, 0);
      tone(98, 'sawtooth', 0.55, 0.24, 42, 0);
      [220, 330, 440, 659].forEach((f, i) => tone(f, 'triangle', 0.45, 0.12, f * 1.03, 0.04 + i * 0.045));
    } else if (tier === 1) {
      // 菁英降臨：低沉鐘鳴＋紫金升調
      tone(146, 'triangle', 0.36, 0.18, 92, 0);
      [330, 494, 659].forEach((f, i) => tone(f, 'triangle', 0.24, 0.11, null, 0.03 + i * 0.04));
    } else {
      // 先鋒降臨：俐落魂火共鳴
      tone(294, 'triangle', 0.18, 0.12, 440, 0);
      tone(587, 'sine', 0.16, 0.09, 740, 0.04);
    }
  },
  chapterVictory: () => {
    // 莊嚴暗黑管風琴凱旋和弦＋低音聖鐘
    tone(130.8, 'triangle', 1.35, 0.22, 130.8, 0);
    tone(261.6, 'sine', 1.2, 0.14, 261.6, 0.05);
    [261.6, 329.6, 392.0, 523.25, 659.25].forEach((f, i) => {
      tone(f, 'triangle', 0.85, 0.13, null, 0.12 + i * 0.11);
    });
    tone(1046.5, 'sine', 0.9, 0.1, 1046.5, 0.68);
  },
  endingDawn: () => {
    // 破曉溫潤大調分解和弦（Cadd9 -> G）
    tone(130.8, 'sine', 2.4, 0.16, 130.8, 0);
    [261.6, 329.6, 392.0, 493.88, 587.33, 783.99].forEach((f, i) => {
      tone(f, 'triangle', 1.4, 0.1, null, 0.08 + i * 0.18);
    });
    tone(1046.5, 'sine', 1.8, 0.08, 1046.5, 1.25);
  },
  endingThrone: () => {
    // 最高席威嚴管風琴與極光星鐘（Dm9）
    tone(110.0, 'triangle', 2.5, 0.19, 110.0, 0);
    tone(146.83, 'sine', 2.2, 0.14, 146.83, 0.06);
    [293.66, 349.23, 440.0, 523.25, 659.25].forEach((f, i) => {
      tone(f, 'triangle', 1.35, 0.11, null, 0.12 + i * 0.2);
    });
    tone(880.0, 'sine', 1.7, 0.08, 880.0, 1.2);
  },
  win: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, 'triangle', 0.22, 0.13, null, i * 0.08)),
  lose: () => [280, 210, 140].forEach((f, i) => tone(f, 'sawtooth', 0.24, 0.13, null, i * 0.11))
};
