import { getLoopConfig } from '../data/reincarnation.js?v=23.7';
import { TITLE_MAP, getTitleSlotLimit } from '../data/titles.js?v=23.7';

// 全域狀態管理 + 局外永久養成存檔（鎮魂幣、解鎖怪獸、永久等級、自選梯隊、召喚師血脈、劇情已讀紀錄）

const SAVE_KEY = 'revolver_summoner_save_v1';
const META_KEY = 'revolver_summoner_meta_v5';
const RUN_KEY = 'revolver_summoner_run_v1';

const DEFAULT_META = {
  souls: 45, // 新手贈送 45 鎮魂幣，進培育室就能立刻體驗升級或解鎖！
  unlocked: ['golem', 'archer', 'dragon'],
  monLevels: { golem: 1, archer: 1, dragon: 1 },
  loadout: ['golem', 'archer', 'dragon'],
  talents: { vitality: 0, ember_soul: 0, blood_lord: 0, reroll_eye: 0 },
  seenStories: [],
  guidedSanctum: false,
  seenQuickHelp: false,
  unlockedChapters: [1],
  unlockedCh2: false,
  unlockedCh3: false,
  unlockedCh4: false,
  unlockedCh5: false,
  unlockedStages: { 1: 1, 2: 1, 3: 1, 4: 1, 5: 1 },
  loop: 0,
  lastLoopBackupCode: '',
  seenLoopPrologueFor: 0,
  unlockedTitles: [],
  equippedTitles: [],
  unlockedEndings: [],
  career: {
    totalWins: 0,
    bestZeroBangBlanks: 0,
    maxStageSnipeHits: 0,
    totalTripleBlanks: 0,
    totalEjectLives: 0,
    maxSelfBangsCleared: 0,
    maxStageParries: 0,
    totalSoulLinks: 0,
    maxStageShieldBreaks: 0,
    seenMutations: [],
    seenEvents: [],
    clearedLoops: 0
  }
};

const DEFAULT_CAREER = DEFAULT_META.career;

function normalizeUnlockedChapters(rawMeta = {}) {
  const set = new Set([1]);
  if (Array.isArray(rawMeta.unlockedChapters)) {
    rawMeta.unlockedChapters.forEach(n => {
      const num = Math.floor(Number(n));
      if (num >= 1) set.add(num);
    });
  }
  if (rawMeta.unlockedCh2) set.add(2);
  if (rawMeta.unlockedCh3 || (Array.isArray(rawMeta.seenStories) && rawMeta.seenStories.includes('ch2_ending'))) {
    set.add(2);
    set.add(3);
  }
  if (rawMeta.unlockedCh4 || (Array.isArray(rawMeta.seenStories) && rawMeta.seenStories.includes('ch3_ending'))) {
    set.add(2);
    set.add(3);
    set.add(4);
  }
  if (rawMeta.unlockedCh5 || (Array.isArray(rawMeta.seenStories) && rawMeta.seenStories.includes('ch4_ending'))) {
    set.add(2);
    set.add(3);
    set.add(4);
    set.add(5);
  }
  return Array.from(set).sort((a, b) => a - b);
}

export const state = {
  phase: 'LOADING', // LOADING | SANCTUM | PROLOGUE | ROULETTE | PRE_BATTLE | BATTLE | REWARD | STORY | GAMEOVER
  chapter: 1,
  stage: 1,
  roundNum: 1,
  thermalState: 'normal',
  enemyThermalState: 'normal',
  clearedMain: false,
  playerHp: 120,
  playerMaxHp: 120,
  enemyHp: 115,
  enemyMaxHp: 115,
  selectedStartStage: 1,
  stageSpec: null,
  altarAffix: null,
  roster: [], // [{ id, star, mutations: [] }]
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
  embers: 0,
  enemyEmbers: 0,
  enemyBlockCharges: 0,
  allIn: false,
  tripleBurstLeft: 0,
  isTripleBurst: false,
  pendingCounterShot: null,
  usedAllInThisRound: false,
  roundSelfLiveTriggered: false,
  nextMatchFirstBlankPity: (() => {
    try { return localStorage.getItem('rs_pity_first_blank') === '1'; } catch { return false; }
  })(),
  selectedUnitUid: null,
  focusEnemyUid: null,
  // Units & Battle
  myUnits: [],
  enemyUnits: [],
  battleQueue: [],
  activeAnim: null,
  shotSeq: null,
  triggerGuardUntil: 0,
  bossPhase2Triggered: false,
  stageStartSnapshot: null,
  lastWinBoardStars: {},
  lastEventHeal: 0,
  prologueEmberBonus: 0,
  battleWeakpoint: null,
  weakpointCooldown: 0,
  snipe: null,
  soulLink: null,
  soulLinkDrag: null,
  myRoundBlanks: 0,
  ch4JellyRefillCount: 0,
  ch4SeraphSaved: false,
  ch4ReaperCleaveRound: 0,
  oldGodCharge: 0,
  oldGod: null,
  stageEndPending: null,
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
  beams: [],
  afterimages: [],
  shieldBursts: [],
  debris: [],
  groundCracks: [],
  ultimateFx: [],
  summonRituals: [],
  aceCutIn: null,
  playerSummonerAnim: { hitFlash: 0, recoil: 0, castGlow: 0, lunge: 0, shake: 0 },
  enemySummonerAnim: { hitFlash: 0, recoil: 0, castGlow: 0, lunge: 0, shake: 0 },
  particles: [],
  floats: [],
  // Run stats & Meta Progression
  stats: { wins: 0, blanks: 0, bangs: 0, allIns: 0 },
  runForbiddenOffered: false,
  runForbiddenEquipped: false,
  runSelfBangs: 0,
  stageParries: 0,
  stageShieldBreaks: 0,
  stageSnipeHits: 0,
  stageFirstBlankTriggered: false,
  stageFirstEjectHealDone: false,
  stageUndyingUsed: false,
  stageMonsterDeaths: 0,
  seenEvents: [],
  bossPanicTriggered: false,
  nextStagePenalty: null,
  nextStageBuff: null,
  bestStage: 1,
  meta: JSON.parse(JSON.stringify(DEFAULT_META))
};

export function loadMeta() {
  try {
    const raw = localStorage.getItem(META_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        state.meta = {
          souls: typeof parsed.souls === 'number' ? parsed.souls : DEFAULT_META.souls,
          unlocked: Array.isArray(parsed.unlocked) && parsed.unlocked.length >= 3 ? parsed.unlocked : [...DEFAULT_META.unlocked],
          monLevels: { ...DEFAULT_META.monLevels, ...(parsed.monLevels || {}) },
          loadout: Array.isArray(parsed.loadout) && parsed.loadout.length === 3 ? parsed.loadout : [...DEFAULT_META.loadout],
          talents: { ...DEFAULT_META.talents, ...(parsed.talents || {}) },
          seenStories: Array.isArray(parsed.seenStories) ? [...parsed.seenStories] : [],
          guidedSanctum: typeof parsed.guidedSanctum === 'boolean'
            ? parsed.guidedSanctum
            : Boolean(parsed.unlockedCh2 || (Number(parsed.unlockedStages?.[1]) || 1) >= 2 || (Array.isArray(parsed.seenStories) && parsed.seenStories.length > 0)),
          seenQuickHelp: typeof parsed.seenQuickHelp === 'boolean'
            ? parsed.seenQuickHelp
            : Boolean(parsed.guidedSanctum || parsed.unlockedCh2 || (Number(parsed.unlockedStages?.[1]) || 1) >= 2),
          unlockedChapters: normalizeUnlockedChapters(parsed),
          unlockedCh2: false,
          unlockedCh3: false,
          unlockedCh4: false,
          unlockedCh5: false,
          unlockedStages: (() => {
            const out = { 1: 1, 2: 1, 3: 1, 4: 1, 5: 1 };
            const src = parsed.unlockedStages && typeof parsed.unlockedStages === 'object' ? parsed.unlockedStages : {};
            Object.keys(src).forEach(k => {
              const num = Math.floor(Number(k));
              if (num >= 1) out[num] = Math.min(6, Math.max(1, Number(src[k]) || 1));
            });
            if (parsed.unlockedCh2 && (out[1] || 1) < 6) out[1] = 6;
            return out;
          })(),
          loop: Math.max(0, Math.floor(Number(parsed.loop) || 0)),
          lastLoopBackupCode: typeof parsed.lastLoopBackupCode === 'string' ? parsed.lastLoopBackupCode : '',
          seenLoopPrologueFor: Math.max(0, Math.floor(Number(parsed.seenLoopPrologueFor) || 0)),
          unlockedTitles: Array.isArray(parsed.unlockedTitles) ? Array.from(new Set(parsed.unlockedTitles)) : [],
          equippedTitles: Array.isArray(parsed.equippedTitles) ? Array.from(new Set(parsed.equippedTitles)) : [],
          unlockedEndings: Array.isArray(parsed.unlockedEndings) ? Array.from(new Set(parsed.unlockedEndings.filter(x => x === 'A' || x === 'B'))) : [],
          career: (() => {
            const c = parsed.career && typeof parsed.career === 'object' ? parsed.career : {};
            return {
              totalWins: Number(c.totalWins) || 0,
              bestZeroBangBlanks: Number(c.bestZeroBangBlanks) || 0,
              maxStageSnipeHits: Number(c.maxStageSnipeHits) || 0,
              totalTripleBlanks: Number(c.totalTripleBlanks) || 0,
              totalEjectLives: Number(c.totalEjectLives) || 0,
              maxSelfBangsCleared: Number(c.maxSelfBangsCleared) || 0,
              maxStageParries: Number(c.maxStageParries) || 0,
              totalSoulLinks: Number(c.totalSoulLinks) || 0,
              maxStageShieldBreaks: Number(c.maxStageShieldBreaks) || 0,
              seenMutations: Array.isArray(c.seenMutations) ? Array.from(new Set(c.seenMutations)) : [],
              seenEvents: Array.isArray(c.seenEvents) ? Array.from(new Set(c.seenEvents)) : [],
              clearedLoops: Number(c.clearedLoops) || 0
            };
          })()
        };
        // v23.7 稱號限定召喚獸完整性檢查：未取得對應稱號時不得提前解鎖或排入出戰
        const TITLE_MON_GUARD = [
          { id: 'ash_hound', title: 'shield_breaker', fallback: 'golem' },
          { id: 'eclipse_automaton', title: 'loop_revolver', fallback: 'archer' },
          { id: 'pale_arbiter', title: 'dual_ending', fallback: 'dragon' }
        ];
        TITLE_MON_GUARD.forEach((g) => {
          if (!state.meta.unlockedTitles.includes(g.title)) {
            state.meta.unlocked = state.meta.unlocked.filter(x => x !== g.id);
            state.meta.loadout = state.meta.loadout.map(x => (x === g.id ? g.fallback : x));
          }
        });

        state.meta.unlockedCh2 = state.meta.unlockedChapters.includes(2);
        state.meta.unlockedCh3 = state.meta.unlockedChapters.includes(3);
        state.meta.unlockedCh4 = state.meta.unlockedChapters.includes(4);
        state.meta.unlockedCh5 = state.meta.unlockedChapters.includes(5);
      }
    }
  } catch (_) {}
}

export function isChapterUnlocked(ch) {
  const num = Math.floor(Number(ch) || 1);
  if (num <= 1) return true;
  if (Array.isArray(state.meta?.unlockedChapters) && state.meta.unlockedChapters.includes(num)) return true;
  if (num === 2 && state.meta?.unlockedCh2) return true;
  if (num === 3 && state.meta?.unlockedCh3) return true;
  if (num === 4 && state.meta?.unlockedCh4) return true;
  if (num === 5 && state.meta?.unlockedCh5) return true;
  return false;
}

export function unlockChapter(ch) {
  const num = Math.floor(Number(ch) || 1);
  if (num <= 1) return;
  if (!Array.isArray(state.meta.unlockedChapters)) {
    state.meta.unlockedChapters = normalizeUnlockedChapters(state.meta);
  }
  if (!state.meta.unlockedChapters.includes(num)) {
    state.meta.unlockedChapters.push(num);
    state.meta.unlockedChapters.sort((a, b) => a - b);
  }
  if (!state.meta.unlockedStages) state.meta.unlockedStages = { 1: 1 };
  if (!state.meta.unlockedStages[num]) state.meta.unlockedStages[num] = 1;
  state.meta.unlockedCh2 = state.meta.unlockedChapters.includes(2);
  state.meta.unlockedCh3 = state.meta.unlockedChapters.includes(3);
  state.meta.unlockedCh4 = state.meta.unlockedChapters.includes(4);
  state.meta.unlockedCh5 = state.meta.unlockedChapters.includes(5);
  saveMeta();
}

export function getHighestUnlockedChapter() {
  const arr = Array.isArray(state.meta?.unlockedChapters) && state.meta.unlockedChapters.length > 0
    ? state.meta.unlockedChapters
    : normalizeUnlockedChapters(state.meta);
  return arr[arr.length - 1] || 1;
}

/** 打通第一章（解鎖第二章）後永久解鎖「子彈時間・拖曳狙擊」，回頭重打第一章亦可沿用 */
export function isSnipeUnlocked() {
  return Boolean(isChapterUnlocked(2) || state.chapter >= 2);
}

/** 打通第二章（解鎖第三章）後永久解鎖「一筆劃雙魔合擊（靈魂血契）」，前兩章亦可沿用 */
export function isSoulLinkUnlocked() {
  return Boolean(isChapterUnlocked(3) || state.chapter >= 3);
}

/** 雙魔合擊充能條件：已解鎖且本回合自己至少開過 1 發空槍 */
export function isSoulLinkReady() {
  return isSoulLinkUnlocked() && (state.myRoundBlanks || 0) >= 1;
}

/** 打通第三章（解鎖第四章）後永久解鎖「深淵改膛（消耗 2 灰燼改裝萬能潮汐神彈）」 */
export function isBlindEjectUnlocked() {
  return Boolean(isChapterUnlocked(4) || state.chapter >= 4);
}

/** 打通第三章（解鎖第四章）後永久解鎖「2★ 召喚獸覺醒專屬被動」，回頭重打前三章亦可沿用 */
export function isCh4AwakeningActive() {
  return Boolean(isChapterUnlocked(4) || state.chapter >= 4);
}

/** 打通第四章（解鎖第五章）後永久解鎖第四神位「🌟 舊神降臨（守衡者協戰）」，前四章亦可沿用 */
export function isOldGodUnlocked() {
  return Boolean(isChapterUnlocked(5) || state.chapter >= 5);
}

export function getMaxUnlockedStage(chapter = state.chapter) {
  const ch = Math.max(1, Math.floor(Number(chapter) || 1));
  if (!isChapterUnlocked(ch)) return 1;
  const raw = Number(state.meta.unlockedStages?.[ch]) || 1;
  return Math.min(6, Math.max(1, raw));
}

export function unlockNextStage(chapter, clearedStage) {
  const ch = Math.max(1, Math.floor(Number(chapter) || 1));
  if (!state.meta.unlockedStages) state.meta.unlockedStages = { 1: 1 };
  const next = Math.min(6, Math.max(1, (clearedStage || 1) + 1));
  if (next > (state.meta.unlockedStages[ch] || 1)) {
    state.meta.unlockedStages[ch] = next;
    saveMeta();
  }
}

export function saveMeta() {
  try {
    localStorage.setItem(META_KEY, JSON.stringify(state.meta));
  } catch (_) {}
}

export function hasSeenStory(id) {
  return Array.isArray(state.meta.seenStories) && state.meta.seenStories.includes(id);
}

export function markStorySeen(id) {
  if (!Array.isArray(state.meta.seenStories)) state.meta.seenStories = [];
  if (!state.meta.seenStories.includes(id)) {
    state.meta.seenStories.push(id);
    saveMeta();
  }
}

export function resetSeenStories() {
  state.meta.seenStories = [];
  saveMeta();
}

/** 依本局勝場、勇氣空槍與射敵決鬥次數結算並發放永久「🕯️ 鎮魂幣」 */
export function grantRunSouls(isVictory = false) {
  const fromWins = state.stats.wins * 22;
  const fromBlanks = state.stats.blanks * 4;
  const fromAllIns = (state.stats.allIns || 0) * 8;
  const bonus = isVictory ? 50 : 10;
  const total = Math.max(15, fromWins + fromBlanks + fromAllIns + bonus);
  state.meta.souls += total;
  saveMeta();
  return { total, fromWins, fromBlanks, fromAllIns, bonus };
}

export function loadBestStage() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (raw) {
      const data = JSON.parse(raw);
      if (data && typeof data.bestStage === 'number') state.bestStage = data.bestStage;
    }
  } catch (_) {}
  loadMeta();
}


/** 局內自動續關存檔（每戰開局自動寫入，陣亡或開新局自動清除；防 SL 躲子彈） */
export function saveRunProgress() {
  try {
    if (!state.roster || state.roster.length !== 3 || state.playerHp <= 0) return;
    const payload = {
      chapter: Math.max(1, Math.floor(Number(state.chapter) || 1)),
      stage: Math.max(1, state.stage || 1),
      clearedMain: !!state.clearedMain,
      playerHp: Math.max(1, Math.round(state.playerHp)),
      playerMaxHp: Math.max(50, Math.round(state.playerMaxHp)),
      embers: Math.max(0, Math.min(3, state.embers || 0)),
      roster: state.roster.map(r => ({
        id: r.id,
        star: Math.max(1, r.star || 1),
        mutations: Array.isArray(r.mutations) ? [...r.mutations] : []
      })),
      stats: {
        wins: state.stats?.wins || 0,
        blanks: state.stats?.blanks || 0,
        bangs: state.stats?.bangs || 0,
        allIns: state.stats?.allIns || 0
      },
      seenEvents: Array.isArray(state.seenEvents) ? [...state.seenEvents] : [],
      nextStagePenalty: state.nextStagePenalty || null,
      nextStageBuff: state.nextStageBuff || null,
      savedAt: Date.now()
    };
    localStorage.setItem(RUN_KEY, JSON.stringify(payload));
  } catch (_) {}
}


/** v23.7 在聖殿切換「設為出戰」時，同步更新當前進行中／暫存遠征的對應梯隊召喚獸（保留星數與異變器官） */
export function syncLoadoutSlotToActiveRun(tIdx, monId) {
  if (typeof tIdx !== 'number' || tIdx < 0 || tIdx > 2 || !monId) return;
  if (Array.isArray(state.roster) && state.roster[tIdx]) {
    state.roster[tIdx].id = monId;
  }
  try {
    const raw = localStorage.getItem(RUN_KEY);
    if (raw) {
      const p = JSON.parse(raw);
      if (p && Array.isArray(p.roster) && p.roster[tIdx]) {
        p.roster[tIdx].id = monId;
        localStorage.setItem(RUN_KEY, JSON.stringify(p));
      }
    }
  } catch (_) {}
}

export function loadRunProgress() {
  try {
    const raw = localStorage.getItem(RUN_KEY);
    if (!raw) return null;
    const p = JSON.parse(raw);
    if (!p || typeof p !== 'object') return null;
    if (!Array.isArray(p.roster) || p.roster.length !== 3) return null;
    if (typeof p.stage !== 'number' || p.stage < 1) return null;
    if (typeof p.playerHp !== 'number' || p.playerHp <= 0) return null;
    const reqCh = Math.max(1, Math.floor(Number(p.chapter) || 1));
    const ch = isChapterUnlocked(reqCh) ? reqCh : getHighestUnlockedChapter();
    return { ...p, chapter: ch };
  } catch (_) {
    return null;
  }
}

export function hasSavedRun() {
  return loadRunProgress() !== null;
}

export function clearRunProgress() {
  try {
    localStorage.removeItem(RUN_KEY);
  } catch (_) {}
}

/** 匯出純文字存檔碼（含永久養成與目前續關進度，零伺服器跨裝置備份） */
export function exportSaveCode() {
  const bundle = {
    v: 1,
    bestStage: state.bestStage || 1,
    meta: state.meta,
    run: loadRunProgress()
  };
  const json = JSON.stringify(bundle);
  const b64 = typeof btoa === 'function'
    ? btoa(unescape(encodeURIComponent(json)))
    : Buffer.from(json, 'utf8').toString('base64');
  return `RS1:${b64}`;
}

/** 貼上存檔碼還原進度 */
export function importSaveCode(rawCode) {
  try {
    const clean = String(rawCode || '').trim();
    if (!clean.startsWith('RS1:')) return { ok: false, msg: '存檔碼格式錯誤（須以 RS1: 開頭）' };
    const b64 = clean.slice(4);
    const json = typeof atob === 'function'
      ? decodeURIComponent(escape(atob(b64)))
      : Buffer.from(b64, 'base64').toString('utf8');
    const parsed = JSON.parse(json);
    if (!parsed || typeof parsed !== 'object' || !parsed.meta) {
      return { ok: false, msg: '存檔碼內容損毀或格式不符' };
    }
    localStorage.setItem(META_KEY, JSON.stringify(parsed.meta));
    if (typeof parsed.bestStage === 'number') {
      localStorage.setItem(SAVE_KEY, JSON.stringify({ bestStage: parsed.bestStage }));
    }
    if (parsed.run) {
      localStorage.setItem(RUN_KEY, JSON.stringify(parsed.run));
    } else {
      localStorage.removeItem(RUN_KEY);
    }
    loadBestStage();
    if (!isChapterUnlocked(state.chapter)) state.chapter = getHighestUnlockedChapter();
    return { ok: true, msg: '✅ 存檔還原成功！所有養成與續關進度已載入。' };
  } catch (_) {
    return { ok: false, msg: '存檔碼解碼失敗，請確認是否完整複製。' };
  }
}

export function resetAllSaves() {
  try {
    localStorage.removeItem(SAVE_KEY);
    localStorage.removeItem(META_KEY);
    localStorage.removeItem(RUN_KEY);
  } catch (_) {}
  state.bestStage = 1;
  state.chapter = 1;
  state.meta = JSON.parse(JSON.stringify(DEFAULT_META));
}

/** 隱藏防連敗保底：輸掉一場後，下一場第 1 回合第 1 槍必為空彈（跨重試／回大廳保留，不顯示於介面） */
export function setFirstBlankPity(enabled) {
  state.nextMatchFirstBlankPity = Boolean(enabled);
  try {
    if (enabled) localStorage.setItem('rs_pity_first_blank', '1');
    else localStorage.removeItem('rs_pity_first_blank');
  } catch { /* ignore */ }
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

export function spawnSlash(x, y, color, dir = -1, scale = 1, style = 'arc') {
  state.slashes.push({
    x, y, color,
    angle: dir < 0 ? -0.65 : 2.45,
    scale,
    style, // 'arc' | 'cross' | 'heavy'
    life: style === 'cross' ? 0.50 : 0.44,
    maxLife: style === 'cross' ? 0.50 : 0.44
  });
}

export function spawnProjectile(x0, y0, x1, y1, color, style = 'orb', dur = 0.24, opts = {}) {
  state.projectiles.push({
    x0, y0, x1, y1,
    x: x0, y: y0,
    color, style,
    t: -(opts.delay || 0),
    dur,
    arcH: opts.arcH || 0,
    curveX: opts.curveX || 0,
    trail: []
  });
}

export function spawnBeam(x0, y0, x1, y1, color, coreColor = '#fef08a', width = 18, dur = 0.42, style = 'laser') {
  state.beams.push({
    x0, y0, x1, y1,
    color, coreColor, width,
    style, // 'laser' | 'siphon'
    life: dur,
    maxLife: dur
  });
}

export function spawnAfterimage(x, y, color, radius = 26) {
  state.afterimages.push({
    x, y, color, radius,
    life: 0.26,
    maxLife: 0.26
  });
}

export function spawnShieldBurst(x, y, shattered = false) {
  state.shieldBursts.push({
    x, y, shattered,
    life: shattered ? 0.42 : 0.28,
    maxLife: shattered ? 0.42 : 0.28
  });
}

export function spawnFloat(x, y, text, color, size = 18, opts = null) {
  const vy = (opts && typeof opts.vy === 'number') ? opts.vy : -48;
  const life = (opts && typeof opts.life === 'number') ? opts.life : 1.0;
  let adjY = y;
  let adjX = x;
  for (let tries = 0; tries < 8; tries++) {
    const clash = state.floats.some(f => f.life > 0.25 && Math.abs(f.x - adjX) < 150 && Math.abs(f.y - adjY) < 30);
    if (!clash) break;
    adjY = adjY < 104 ? adjY + 30 : adjY - 30;
    if (tries === 3) adjX = x + (Math.random() < 0.5 ? -36 : 36);
  }
  // Cap simultaneous floating labels so battles stay crisp and readable
  if (state.floats.length >= 10) {
    state.floats.shift();
  }
  state.floats.push({ x: adjX, y: adjY, text, color, size: Math.min(size, 20), vy, life });
}

export function spawnGroundCrack(x, y, color = '#fbbf24', radius = 56) {
  const rays = [];
  const count = 7;
  for (let i = 0; i < count; i++) {
    const baseAng = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.35;
    const len = radius * (0.65 + Math.random() * 0.5);
    const midBend = (Math.random() - 0.5) * 0.45;
    rays.push({ ang: baseAng, len, midBend });
  }
  state.groundCracks = state.groundCracks || [];
  state.groundCracks.push({ x, y, color, radius, rays, life: 1.15, maxLife: 1.15 });
}

export function spawnUltimateFx(type, targetY, opts = {}) {
  const dur = opts.dur || 0.85;
  state.ultimateFx.push({
    type,
    targetX: typeof opts.targetX === 'number' ? opts.targetX : null,
    targetY,
    count: opts.count || 5,
    color: opts.color || '#f97316',
    t: 0,
    dur,
    seed: Math.random() * 100
  });
}

export function spawnSummonRitual(unit, opts = {}) {
  if (!unit) return;
  const tier = opts.tier ?? 0; // 0=先鋒, 1=菁英, 2=王牌
  const isCrown = !!opts.isCrown;
  const isUpgrade = !!opts.isUpgrade;
  const dur = isCrown ? 1.15 : (tier >= 2 ? 0.95 : (tier === 1 ? 0.65 : 0.45));
  const color = isCrown
    ? '#fbbf24'
    : (tier >= 2 ? '#f43f5e' : (tier === 1 ? '#c084fc' : '#34d399'));
  state.summonRituals = state.summonRituals || [];
  state.summonRituals.push({
    x: unit.homeX,
    y: unit.homeY,
    side: unit.side,
    tier,
    isCrown,
    isUpgrade,
    color,
    t: 0,
    dur
  });
  if (unit.side === 'mine' && (tier >= 2 || isCrown || opts.forceCutIn)) {
    state.aceCutIn = {
      monId: unit.monId,
      name: unit.name,
      tag: opts.tag || (isCrown ? '👑 古神化覺醒' : '🔥 賭命直召・王牌降臨'),
      color: isCrown ? '#fbbf24' : '#f43f5e',
      accent: isCrown ? '#fef08a' : '#fda4af',
      t: 0,
      dur: 0.88
    };
  }
}

/** 觸發戰場召喚師骨骼立繪互動演出（cast=施法召喚 / shoot=開槍前傾 / hit=受擊後仰閃光 / heal=回血微光） */
export function triggerSummonerAnim(side, type = 'cast', strength = 1) {
  const anim = side === 'enemy' ? state.enemySummonerAnim : state.playerSummonerAnim;
  if (!anim) return;
  const s = Math.max(0.2, Math.min(1.6, strength));
  if (type === 'hit') {
    anim.hitFlash = Math.max(anim.hitFlash, s);
    anim.recoil = Math.max(anim.recoil, s);
    anim.shake = Math.max(anim.shake, s);
  } else if (type === 'shoot') {
    anim.lunge = Math.max(anim.lunge, s);
    anim.castGlow = Math.max(anim.castGlow, s * 0.85);
  } else if (type === 'heal') {
    anim.castGlow = Math.max(anim.castGlow, s * 0.7);
  } else {
    anim.castGlow = Math.max(anim.castGlow, s);
    anim.lunge = Math.max(anim.lunge, s * 0.55);
  }
}


// ===== v21.0 稱號、生涯紀錄與真結局單次鎖定 API =====
let titleToastCb = null;
export function setTitleToastHandler(fn) {
  titleToastCb = typeof fn === 'function' ? fn : null;
}

export function ensureCareer() {
  if (!state.meta.career || typeof state.meta.career !== 'object') {
    state.meta.career = JSON.parse(JSON.stringify(DEFAULT_CAREER));
  }
  if (!Array.isArray(state.meta.unlockedTitles)) state.meta.unlockedTitles = [];
  if (!Array.isArray(state.meta.equippedTitles)) state.meta.equippedTitles = [];
  if (!Array.isArray(state.meta.unlockedEndings)) state.meta.unlockedEndings = [];
  return state.meta.career;
}

export function unlockTitle(titleId) {
  const def = TITLE_MAP[titleId];
  if (!def) return false;
  ensureCareer();
  if (state.meta.unlockedTitles.includes(titleId)) return false;

  state.meta.unlockedTitles.push(titleId);
  if (def.rewardSouls > 0) {
    state.meta.souls = (state.meta.souls || 0) + def.rewardSouls;
  }
  // 若此稱號綁定限定召喚獸，同步永久解鎖
  if (def.unlockMonster && !state.meta.unlocked.includes(def.unlockMonster)) {
    state.meta.unlocked.push(def.unlockMonster);
    state.meta.monLevels[def.unlockMonster] = state.meta.monLevels[def.unlockMonster] || 1;
  }
  // 若玩家目前尚有空稱號槽且未裝備滿，貼心自動幫他掛上第 1 個解鎖稱號
  const limit = getTitleSlotLimit(state.meta);
  if (state.meta.equippedTitles.length < limit && !state.meta.equippedTitles.includes(titleId)) {
    state.meta.equippedTitles.push(titleId);
  }
  saveMeta();
  if (titleToastCb) {
    try { titleToastCb(def); } catch (_) {}
  }
  return true;
}

export function toggleEquipTitle(titleId) {
  ensureCareer();
  if (!state.meta.unlockedTitles.includes(titleId)) return { ok: false, reason: 'locked' };
  const idx = state.meta.equippedTitles.indexOf(titleId);
  if (idx >= 0) {
    state.meta.equippedTitles.splice(idx, 1);
    saveMeta();
    return { ok: true, equipped: false };
  }
  const limit = getTitleSlotLimit(state.meta);
  if (state.meta.equippedTitles.length >= limit) {
    if (limit === 1) {
      state.meta.equippedTitles = [titleId];
      saveMeta();
      return { ok: true, equipped: true };
    }
    return { ok: false, reason: 'full', limit };
  }
  state.meta.equippedTitles.push(titleId);
  saveMeta();
  return { ok: true, equipped: true };
}

export function recordCareerMutation(mutId) {
  if (!mutId) return;
  const c = ensureCareer();
  if (!c.seenMutations.includes(mutId)) {
    c.seenMutations.push(mutId);
    saveMeta();
  }
  if (c.seenMutations.length >= 12) unlockTitle('abyss_collector');
}

export function recordCareerEvent(evId) {
  if (!evId) return;
  const c = ensureCareer();
  if (!c.seenEvents.includes(evId)) {
    c.seenEvents.push(evId);
    saveMeta();
  }
  if (c.seenEvents.length >= 10) unlockTitle('event_connoisseur');
}

export function recordEndingUnlocked(branchId) {
  if (branchId !== 'A' && branchId !== 'B') return;
  ensureCareer();
  if (!state.meta.unlockedEndings.includes(branchId)) {
    state.meta.unlockedEndings.push(branchId);
  }
  state.meta.clearedCh5ThisLoop = true;
  saveMeta();
  if (branchId === 'A') unlockTitle('dawn_witness');
  if (branchId === 'B') unlockTitle('throne_sovereign');
  if (state.meta.unlockedEndings.includes('A') && state.meta.unlockedEndings.includes('B')) {
    unlockTitle('dual_ending');
  }
}

export function checkCollectionTitles() {
  ensureCareer();
  if ((state.meta.unlocked || []).length >= 12) unlockTitle('beast_lord');
  if ((state.meta.career.seenMutations || []).length >= 12) unlockTitle('abyss_collector');
  if ((state.meta.career.seenEvents || []).length >= 10) unlockTitle('event_connoisseur');
}


// ===== v22.0 夢魘輪迴入口檢定與執行（重置基礎養成、永久保留稱號／限定魔獸／生涯並自動備份存檔碼）=====
export function canEnterReincarnation() {
  ensureCareer();
  if ((state.meta.loop || 0) >= 1) {
    return Boolean(state.meta.clearedCh5ThisLoop);
  }
  const seenCh5 = Array.isArray(state.meta.seenStories) && state.meta.seenStories.includes('ch5_ending');
  const hasEnding = Array.isArray(state.meta.unlockedEndings) && state.meta.unlockedEndings.length > 0;
  const maxCh5Stage = Number(state.meta.unlockedStages?.[5]) || 1;
  return Boolean(state.meta.clearedCh5ThisLoop || seenCh5 || hasEnding || maxCh5Stage >= 6);
}

export function performReincarnation() {
  ensureCareer();
  const backupCode = exportSaveCode();
  const nextLoop = (state.meta.loop || 0) + 1;

  // 重置基礎等級、天賦、章節進度與鎮魂幣
  const resetLevels = {};
  (state.meta.unlocked || []).forEach(id => { resetLevels[id] = 1; });

  state.meta.loop = nextLoop;
  state.meta.clearedCh5ThisLoop = false;
  state.meta.lastLoopBackupCode = backupCode;
  state.meta.souls = 45;
  state.meta.monLevels = resetLevels;
  state.meta.talents = { vitality: 0, ember_soul: 0, blood_lord: 0, reroll_eye: 0 };
  state.meta.unlockedChapters = [1];
  state.meta.unlockedCh2 = false;
  state.meta.unlockedCh3 = false;
  state.meta.unlockedCh4 = false;
  state.meta.unlockedCh5 = false;
  state.meta.unlockedStages = { 1: 1, 2: 1, 3: 1, 4: 1, 5: 1 };

  clearRunProgress();
  state.chapter = 1;
  state.stage = 1;
  state.selectedStartStage = 1;
  saveMeta();

  return { loop: nextLoop, backupCode, cfg: getLoopConfig(nextLoop) };
}
