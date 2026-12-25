// 全域狀態管理 + 瀕死餘燼、孤注一擲、祭壇異變、站位集火與特效池

const SAVE_KEY = 'revolver_summoner_save_v1';

export const state = {
  phase: 'LOADING', // LOADING | PROLOGUE | ROULETTE | BATTLE | REWARD | STORY | GAMEOVER
  stage: 1,
  roundNum: 1,
  clearedMain: false,
  playerHp: 100,
  playerMaxHp: 100,
  enemyHp: 75,
  enemyMaxHp: 75,
  stageSpec: null,
  altarAffix: null,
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
  // Tactical Depth Systems
  embers: 0,             // 0..3 瀕死餘燼（滿 3 格發動 3 選 1 古神禁術）
  allIn: false,          // 🔥 孤注一擲（中實彈 -25 HP，空彈額外 +1★）
  selectedUnitUid: null, // 點擊我方怪獸交換站位
  focusEnemyUid: null,   // 點擊敵方怪獸設為集火目標
  // Units & Battle
  myUnits: [],
  enemyUnits: [],
  battleQueue: [],
  activeAnim: null,
  shotSeq: null,
  // Visual FX & Combat Juice
  cylAngle: 0,
  cylTargetAngle: 0,
  flashColor: null,
  flashAlpha: 0,
  bloodVignette: 0,
  shake: 0,
  hitstop: 0,
  shockwaves: [],
  slashes: [],
  projectiles: [],
  debris: [],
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
    const sp = 55 + Math.random() * 190;
    state.particles.push({
      x, y,
      vx: Math.cos(a) * sp,
      vy: Math.sin(a) * sp,
      life: 0.38 + Math.random() * 0.34,
      maxLife: 0.72,
      size: 2.5 + Math.random() * 3.5,
      color
    });
  }
}

export function spawnShock(x, y, color, maxR = 85) {
  state.shockwaves.push({ x, y, r: 10, maxR, color, life: 0.42, maxLife: 0.42 });
}

export function spawnSlash(x, y, color, dir = -1, scale = 1) {
  state.slashes.push({
    x, y, color,
    angle: dir < 0 ? -0.65 : 2.45,
    scale,
    life: 0.44,
    maxLife: 0.44
  });
}

export function spawnProjectile(x0, y0, x1, y1, color, style = 'orb', dur = 0.2) {
  state.projectiles.push({
    x0, y0, x1, y1,
    x: x0, y: y0,
    color, style,
    t: 0, dur
  });
}

export function spawnFloat(x, y, text, color, size = 16) {
  state.floats.push({ x, y, text, color, size, life: 1.55, vy: -28 });
}
