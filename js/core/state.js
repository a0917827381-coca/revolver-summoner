// 全域狀態管理 + localStorage 存檔

const SAVE_KEY = 'revolver_summoner_save_v1';

export const state = {
  phase: 'PROLOGUE', // PROLOGUE | ROULETTE | BATTLE | REWARD | STORY | GAMEOVER
  stage: 1,
  roundNum: 1,
  clearedMain: false,
  playerHp: 100,
  playerMaxHp: 100,
  enemyHp: 75,
  enemyMaxHp: 75,
  stageSpec: null,
  roster: [],
  chambers: [],
  chamberIdx: 0,
  turn: 'mine',
  nextFirstTurn: 'mine',
  myShotsThisTurn: 0,
  enemyShotsThisTurn: 0,
  myPassed: false,
  enemyPassed: false,
  busy: false,
  aiTimer: 0,
  myUnits: [],
  enemyUnits: [],
  battleQueue: [],
  activeAnim: null,
  // Visual FX
  cylAngle: 0,
  cylTargetAngle: 0,
  flashColor: null,
  flashAlpha: 0,
  shake: 0,
  shockwaves: [],
  particles: [],
  floats: [],
  // Run stats
  stats: { wins: 0, blanks: 0, bangs: 0 },
  bestStage: 1
};

export function loadBestStage() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (raw) {
      const data = JSON.parse(raw);
      if (data && typeof data.bestStage === 'number') state.bestStage = data.bestStage;
    }
  } catch (_) {}
}

export function saveBestStage() {
  if (state.stage > state.bestStage) {
    state.bestStage = state.stage;
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify({ bestStage: state.bestStage }));
    } catch (_) {}
  }
}

export function spawnBurst(x, y, color, count = 20) {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const sp = 40 + Math.random() * 160;
    state.particles.push({
      x, y,
      vx: Math.cos(a) * sp,
      vy: Math.sin(a) * sp,
      life: 0.4 + Math.random() * 0.3,
      maxLife: 0.7,
      size: 2.5 + Math.random() * 3,
      color
    });
  }
}

export function spawnShock(x, y, color, maxR = 85) {
  state.shockwaves.push({ x, y, r: 12, maxR, color, life: 0.45, maxLife: 0.45 });
}

export function spawnFloat(x, y, text, color, size = 16) {
  state.floats.push({ x, y, text, color, size, life: 1.2, vy: -32 });
}
