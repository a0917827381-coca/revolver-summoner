// v21.0 鎮魂勳章＆18 枚稱號系統（含稱號被動能力與 3 隻稱號限定召喚獸解鎖）

export const TITLE_CATEGORIES = [
  { id: 'gamble', label: '左輪賭局' },
  { id: 'combat', label: '操作戰鬥' },
  { id: 'explore', label: '探索收藏' },
  { id: 'endgame', label: '終局輪迴' }
];

export const TITLES = [
  // ===== 一、左輪賭局類（5 枚）=====
  {
    id: 'blank_god',
    cat: 'gamble',
    icon: '🎲',
    name: '空彈之神',
    cond: '單輪累計 8 次空彈且 0 次自傷實彈',
    passive: '每戰首次開出空彈額外 +1 灰燼',
    rewardSouls: 200,
    progress: (meta, st) => {
      const cur = (st && st.runSelfBangs === 0) ? (st.stats?.blanks || 0) : 0;
      const best = Math.max(cur, meta?.career?.bestZeroBangBlanks || 0);
      return { cur: Math.min(8, best), max: 8, text: `無自傷空彈 ${Math.min(8, best)}/8` };
    }
  },
  {
    id: 'cold_sniper',
    cat: 'gamble',
    icon: '🎯',
    name: '冷血神槍手',
    cond: '單場以「射敵」或「狙擊」命中敵人累計 3 次',
    passive: '射敵與狙擊傷害 +25%',
    rewardSouls: 180,
    progress: (meta, st) => {
      const cur = Math.max(st?.stageSnipeHits || 0, meta?.career?.maxStageSnipeHits || 0);
      return { cur: Math.min(3, cur), max: 3, text: `單戰命中 ${Math.min(3, cur)}/3` };
    }
  },
  {
    id: 'fate_gambler',
    cat: 'gamble',
    icon: '🔥',
    name: '命運豪賭客',
    cond: '生涯累計「單回合連開 3 空彈」達 10 次',
    passive: '連開第 2 發空彈起，下隻召喚魔獸攻 +15%',
    rewardSouls: 220,
    progress: (meta) => {
      const cur = meta?.career?.totalTripleBlanks || 0;
      return { cur: Math.min(10, cur), max: 10, text: `三連空彈 ${Math.min(10, cur)}/10` };
    }
  },
  {
    id: 'chamber_trickster',
    cat: 'gamble',
    icon: '⚙️',
    name: '改膛詭術師',
    cond: '使用「深淵改膛」成功退掉實彈累計 10 次',
    passive: '每場首次退彈成功時回復召喚師 +25 HP',
    rewardSouls: 180,
    progress: (meta) => {
      const cur = meta?.career?.totalEjectLives || 0;
      return { cur: Math.min(10, cur), max: 10, text: `退掉實彈 ${Math.min(10, cur)}/10` };
    }
  },
  {
    id: 'scarred_walker',
    cat: 'gamble',
    icon: '🩸',
    name: '帶傷前行者',
    cond: '單輪吃下 3 次以上自傷實彈仍通關該章節',
    passive: '自傷實彈傷害降低 25%，並贈送 +1 灰燼',
    rewardSouls: 200,
    progress: (meta, st) => {
      const cur = Math.max(st?.runSelfBangs || 0, meta?.career?.maxSelfBangsCleared || 0);
      return { cur: Math.min(3, cur), max: 3, text: `帶傷通關 ${Math.min(3, cur)}/3` };
    }
  },

  // ===== 二、操作與戰鬥類（5 枚）=====
  {
    id: 'iron_parry',
    cat: 'combat',
    icon: '🛡️',
    name: '鋼鐵彈反者',
    cond: '單場戰鬥觸發 3 次破綻彈反',
    passive: '破綻彈反額外回血 +10 HP，且格擋減傷 +10%',
    rewardSouls: 200,
    progress: (meta, st) => {
      const cur = Math.max(st?.stageParries || 0, meta?.career?.maxStageParries || 0);
      return { cur: Math.min(3, cur), max: 3, text: `單戰彈反 ${Math.min(3, cur)}/3` };
    }
  },
  {
    id: 'clutch_miracle',
    cat: 'combat',
    icon: '💓',
    name: '殘血奇蹟',
    cond: 'HP ≤ 15% 擊敗任一章節第 6 戰 Boss',
    passive: 'HP 低於 35% 時，我方全體魔獸攻擊 +25%',
    rewardSouls: 250,
    progress: (meta) => {
      const ok = (meta?.unlockedTitles || []).includes('clutch_miracle') ? 1 : 0;
      return { cur: ok, max: 1, text: ok ? '已達成' : 'HP ≤ 15% 勝 Boss' };
    }
  },
  {
    id: 'flawless_summoner',
    cat: 'combat',
    icon: '✨',
    name: '無瑕鎮魂師',
    cond: '單場 Boss 戰我方 0 魔獸陣亡取勝',
    passive: '每戰首次我方魔獸瀕死時鎖血 1 HP 並 +15 護盾',
    rewardSouls: 220,
    progress: (meta) => {
      const ok = (meta?.unlockedTitles || []).includes('flawless_summoner') ? 1 : 0;
      return { cur: ok, max: 1, text: ok ? '已達成' : '0 陣亡通關 Boss' };
    }
  },
  {
    id: 'soul_resonator',
    cat: 'combat',
    icon: '⚡',
    name: '雙魔共鳴師',
    cond: '生涯累計發動「雙魔合擊」15 次',
    passive: '雙魔合擊傷害與附加護盾效果 +25%',
    rewardSouls: 200,
    progress: (meta) => {
      const cur = meta?.career?.totalSoulLinks || 0;
      return { cur: Math.min(15, cur), max: 15, text: `雙魔合擊 ${Math.min(15, cur)}/15` };
    }
  },
  {
    id: 'shield_breaker',
    cat: 'combat',
    icon: '💥',
    name: '破盾粉碎機',
    cond: '單場戰鬥擊碎敵方護盾累計 4 次',
    passive: '我方對有護盾敵人造成傷害 +30%',
    rewardSouls: 180,
    unlockMonster: 'ash_hound',
    unlockMonsterLabel: 'T1 限定【灰燼幽犬・六膛獵手】',
    progress: (meta, st) => {
      const cur = Math.max(st?.stageShieldBreaks || 0, meta?.career?.maxStageShieldBreaks || 0);
      return { cur: Math.min(4, cur), max: 4, text: `單戰破盾 ${Math.min(4, cur)}/4` };
    }
  },

  // ===== 三、探索與收藏類（4 枚）=====
  {
    id: 'forbidden_pact',
    cat: 'explore',
    icon: '🜂',
    name: '禁忌契約者',
    cond: '裝備任一金框禁忌異變並通關該章節',
    passive: '祭壇出現金框禁忌異變機率 +12%',
    rewardSouls: 250,
    progress: (meta) => {
      const ok = (meta?.unlockedTitles || []).includes('forbidden_pact') ? 1 : 0;
      return { cur: ok, max: 1, text: ok ? '已達成' : '攜禁忌異變通關' };
    }
  },
  {
    id: 'abyss_collector',
    cat: 'explore',
    icon: '📜',
    name: '深淵收藏家',
    cond: '圖鑑累計裝備／見過 12 種以上異變',
    passive: '魔獸升星時額外獲得 +10% 基礎血量',
    rewardSouls: 300,
    progress: (meta) => {
      const cur = (meta?.career?.seenMutations || []).length;
      return { cur: Math.min(12, cur), max: 12, text: `異變圖鑑 ${Math.min(12, cur)}/12` };
    }
  },
  {
    id: 'beast_lord',
    cat: 'explore',
    icon: '🐾',
    name: '百獸之主',
    cond: '解鎖殿堂內 12 隻以上魔獸',
    passive: '每場開戰時我方全體獲得 +8 基礎護盾',
    rewardSouls: 260,
    progress: (meta) => {
      const cur = (meta?.unlocked || []).length;
      return { cur: Math.min(12, cur), max: 12, text: `已解鎖魔獸 ${Math.min(12, cur)}/12` };
    }
  },
  {
    id: 'event_connoisseur',
    cat: 'explore',
    icon: '🃏',
    name: '詭局老饕',
    cond: '生涯完成 10 種不同戰間詭異賭局事件',
    passive: '戰間事件獲得的正面治療／數值增益 +25%',
    rewardSouls: 200,
    progress: (meta) => {
      const cur = (meta?.career?.seenEvents || []).length;
      return { cur: Math.min(10, cur), max: 10, text: `詭異事件 ${Math.min(10, cur)}/10` };
    }
  },

  // ===== 四、終局與輪迴類（4 枚）=====
  {
    id: 'dawn_witness',
    cat: 'endgame',
    icon: '🌅',
    name: '破曉見證者',
    cond: '通關第五章並選擇真結局 A（無槍之世）',
    passive: '每戰勝利後額外回復召喚師 +8 HP',
    rewardSouls: 300,
    progress: (meta) => {
      const ok = (meta?.unlockedEndings || []).includes('A') ? 1 : 0;
      return { cur: ok, max: 1, text: ok ? '已見證破曉' : '未解鎖結局 A' };
    }
  },
  {
    id: 'throne_sovereign',
    cat: 'endgame',
    icon: '👑',
    name: '最高席代行者',
    cond: '通關第五章並選擇真結局 B（永恆執槍者）',
    passive: '我方全體魔獸基礎攻擊力 +12%',
    rewardSouls: 300,
    progress: (meta) => {
      const ok = (meta?.unlockedEndings || []).includes('B') ? 1 : 0;
      return { cur: ok, max: 1, text: ok ? '已登基最高席' : '未解鎖結局 B' };
    }
  },
  {
    id: 'dual_ending',
    cat: 'endgame',
    icon: '🌌',
    name: '雙真結局制霸',
    cond: '經輪迴／二周目解鎖真結局 A 與真結局 B',
    passive: '每場開局自帶 +1 顆灰燼',
    rewardSouls: 400,
    unlockMonster: 'pale_arbiter',
    unlockMonsterLabel: 'T3 限定【蒼白守衡者・星塵遺影】',
    progress: (meta) => {
      const cur = (meta?.unlockedEndings || []).length;
      return { cur: Math.min(2, cur), max: 2, text: `真結局 ${Math.min(2, cur)}/2` };
    }
  },
  {
    id: 'loop_walker',
    cat: 'endgame',
    icon: '↻',
    name: '六膛輪迴者',
    cond: '通關第 1 次「夢魘輪迴（NG+1）」第五章 Boss',
    passive: '每輪祭壇免費重骰 +1 次，且全戰鎮魂幣收益 +15%',
    rewardSouls: 500,
    unlockMonster: 'eclipse_automaton',
    unlockMonsterLabel: 'T2 限定【日蝕左輪魔偶・零號】',
    progress: (meta) => {
      const cur = meta?.career?.clearedLoops || 0;
      return { cur: Math.min(1, cur), max: 1, text: cur >= 1 ? '已通關 NG+1' : '待通關二周目' };
    }
  }
];

export const TITLE_MAP = Object.fromEntries(TITLES.map(t => [t.id, t]));

export function getTitleSlotLimit(meta) {
  const loop = meta?.loop || 0;
  if (loop >= 3) return 3;
  if (loop >= 1) return 2;
  return 1;
}

export function getEquippedTitleIds(meta) {
  const limit = getTitleSlotLimit(meta);
  const unlocked = new Set(meta?.unlockedTitles || []);
  const eq = Array.isArray(meta?.equippedTitles) ? meta.equippedTitles : [];
  return eq.filter(id => unlocked.has(id) && TITLE_MAP[id]).slice(0, limit);
}

export function hasEquippedTitle(meta, titleId) {
  return getEquippedTitleIds(meta).includes(titleId);
}

export function getMonsterUnlockTitle(monId) {
  return TITLES.find(t => t.unlockMonster === monId) || null;
}
