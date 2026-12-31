// 章節註冊表（Chapter Registry）v15.0
// 新增第四章或後續 DLC 章節時，只需新增 js/data/chapters/ch4.js 並於此檔 import 呼叫 registerChapter()，
// 核心引擎（main / battle / roulette / canvas / hud / sanctum / skeleton / state）完全不需改動。

import {
  STAGES,
  STAGES_CH2,
  STAGES_CH3,
  ALTAR_AFFIXES,
  CH2_AFFIXES,
  CH3_AFFIXES
} from '../stages.js?v=24.3';

import {
  STORY_ORDER,
  STORY_SCENES,
  STORY_ORDER_CH2,
  STORY_SCENES_CH2,
  STORY_ORDER_CH3,
  STORY_SCENES_CH3
} from '../story.js?v=24.3';
import { CHAPTER_4_CONFIG } from './ch4.js?v=24.3';
import { CHAPTER_5_CONFIG } from './ch5.js?v=24.3';

export const CHAPTERS = {};

/**
 * 註冊一個章節模組（支援熱插拔擴充第四章及後續章節）
 * @param {object} cfg 章節設定物件
 */
export function registerChapter(cfg) {
  if (!cfg || typeof cfg.id !== 'number' || cfg.id < 1) {
    throw new Error('registerChapter: 需要有效的正整數章節 id');
  }
  const id = Math.floor(cfg.id);
  const totalChambers = cfg.chambers?.total || 6;
  const liveChambers = Math.max(1, Math.min(totalChambers - 1, cfg.chambers?.live || 1));
  const blankChambers = totalChambers - liveChambers;
  const defaultShortAmmo = `${blankChambers} 空 ${liveChambers} 實`;
  const defaultCompactAmmo = `${blankChambers}空${liveChambers}實`;

  const normalized = {
    id,
    label: cfg.label || `第 ${id} 章`,
    shortName: cfg.shortName || `第 ${id} 章`,
    title: cfg.title || `${cfg.label || `第 ${id} 章`} · ${cfg.shortName || '深淵篇章'}`,
    iconKey: cfg.iconKey || 'star',
    themeClass: cfg.themeClass !== undefined ? cfg.themeClass : (id > 1 ? `chapter-${id}` : null),
    perk: cfg.perk || '全新左輪試煉',
    lockHint: cfg.lockHint || `通關前一章第 6 戰開啟`,
    chambers: {
      total: totalChambers,
      live: liveChambers,
      label: cfg.chambers?.label || defaultShortAmmo,
      shortLabel: cfg.chambers?.shortLabel || defaultShortAmmo,
      compactLabel: cfg.chambers?.compactLabel || defaultCompactAmmo,
      floatColor: cfg.chambers?.floatColor || '#fde047'
    },
    mechanics: {
      extraBlankEmber: cfg.mechanics?.extraBlankEmber || 0,
      thermalSystem: Boolean(cfg.mechanics?.thermalSystem),
      shieldTierBonus: cfg.mechanics?.shieldTierBonus || 0,
      newbieFirstRoundGuard: Boolean(cfg.mechanics?.newbieFirstRoundGuard)
    },
    jumpStartSupplyMuts: Array.isArray(cfg.jumpStartSupplyMuts) && cfg.jumpStartSupplyMuts.length > 0
      ? cfg.jumpStartSupplyMuts
      : ['aegis', 'thorns'],
    arenaBg: cfg.arenaBg || 'assets/bg/arena_bg.jpg',
    eventBg: cfg.eventBg || 'assets/bg/altar_evolve_bg.jpg',
    ambientTheme: cfg.ambientTheme || 'embers',
    playerSprite: cfg.playerSprite || 'assets/sprites/summoners/summoner_ch3.png',
    playerMood: cfg.playerMood || 'awakened',
    epitaph: cfg.epitaph || '「左輪的硝煙尚未散去，意識已被深淵徹底吞沒…」',
    stages: Array.isArray(cfg.stages) && cfg.stages.length > 0 ? cfg.stages : STAGES,
    affixes: Array.isArray(cfg.affixes) && cfg.affixes.length > 0 ? cfg.affixes : ALTAR_AFFIXES,
    story: {
      prologueKey: cfg.story?.prologueKey || `ch${id}_prologue`,
      endingKey: cfg.story?.endingKey || `ch${id}_ending`,
      stageClearMap: cfg.story?.stageClearMap || {},
      order: Array.isArray(cfg.story?.order) ? cfg.story.order : [],
      scenes: cfg.story?.scenes || {}
    },
    clearScreen: {
      eyebrow: cfg.clearScreen?.eyebrow || `CHAPTER ${id} CLEARED`,
      title: cfg.clearScreen?.title || `${cfg.shortName || `第 ${id} 章`}・制霸`,
      epithet: cfg.clearScreen?.epithet || '深淵征服者',
      bg: cfg.clearScreen?.bg || 'assets/ui/clear_ch1.jpg',
      theme: cfg.clearScreen?.theme || `ch${id}`,
      unlockTitle: cfg.clearScreen?.unlockTitle || '章節制霸榮譽印記',
      unlockDesc: cfg.clearScreen?.unlockDesc || '本章節已成功制霸，隨時可自由重返挑戰！',
      replayLabel: cfg.clearScreen?.replayLabel || `再戰${cfg.shortName || `第 ${id} 章`}`
    },
    banter: cfg.banter || null,
    events: Array.isArray(cfg.events) ? cfg.events : null,
    preloadAssets: Array.isArray(cfg.preloadAssets) ? cfg.preloadAssets : []
  };

  CHAPTERS[id] = normalized;
  return normalized;
}

export function getChapter(id) {
  const num = Number(id);
  return CHAPTERS[num] || CHAPTERS[1];
}

export function listChapters() {
  return Object.values(CHAPTERS).sort((a, b) => a.id - b.id);
}

export function getNextChapter(id) {
  const num = Number(id);
  const sorted = listChapters();
  return sorted.find(c => c.id > num) || null;
}

export function getChapterStages(id) {
  return getChapter(id).stages;
}

export function getChapterAffixes(id) {
  return getChapter(id).affixes;
}

export function getAllStoryOrder() {
  const order = [];
  listChapters().forEach(ch => {
    (ch.story?.order || []).forEach(key => {
      if (!order.includes(key)) order.push(key);
    });
  });
  return order;
}

export function getAllStoryScenes() {
  const merged = {};
  listChapters().forEach(ch => {
    Object.assign(merged, ch.story?.scenes || {});
  });
  return merged;
}

// ============================================================
// 內建章節註冊：第 1 章 ～ 第 3 章
// 未來擴充第 4 章時，只需新建 ch4.js 並於此處 import 即可！
// ============================================================

registerChapter({
  id: 1,
  label: '第一章',
  shortName: '六膛鎮魂場',
  title: '第一章 · 六膛鎮魂場',
  iconKey: 'ch1',
  themeClass: null,
  perk: '心跳 QTE・精準格擋',
  lockHint: '已解鎖',
  chambers: {
    total: 6,
    live: 1,
    label: '5 空 1 實',
    shortLabel: '5 空 1 實',
    compactLabel: '5空1實',
    floatColor: '#fde047'
  },
  mechanics: {
    extraBlankEmber: 0,
    thermalSystem: false,
    shieldTierBonus: 0,
    newbieFirstRoundGuard: true
  },
  jumpStartSupplyMuts: ['aegis', 'thorns'],
  arenaBg: 'assets/bg/arena_bg.jpg',
  eventBg: 'assets/bg/altar_evolve_bg.jpg',
  ambientTheme: 'embers',
  playerSprite: 'assets/sprites/summoners/summoner_ch1.png',
  playerMood: 'exhausted',
  epitaph: '「左輪的硝煙尚未散去，意識已被深淵徹底吞沒…」',
  stages: STAGES,
  affixes: ALTAR_AFFIXES,
  story: {
    prologueKey: 'prologue',
    endingKey: 'ending',
    stageClearMap: {
      1: 'stage1_clear',
      2: 'stage2_clear',
      3: 'midAct',
      4: 'stage4_clear',
      5: 'stage5_clear'
    },
    order: STORY_ORDER,
    scenes: STORY_SCENES
  },
  clearScreen: {
    eyebrow: 'CHAPTER I CLEARED',
    title: '六膛鎮魂場・制霸',
    epithet: '鎮魂場征服者',
    bg: 'assets/ui/clear_ch1.jpg',
    theme: 'ch1',
    unlockTitle: '新章節與系統永久解鎖',
    unlockDesc: '解鎖第二章《極寒列車》 · 永久開放「子彈時間・精準狙擊」',
    replayLabel: '再戰六膛鎮魂場'
  },
  preloadAssets: [
    'assets/bg/story_prologue.jpg',
    'assets/bg/story_midAct.jpg',
    'assets/bg/story_ending.jpg',
    'assets/bg/story_ch1_gate.jpg'
  ]
});

registerChapter({
  id: 2,
  label: '第二章',
  shortName: '極寒列車',
  title: '第二章 · 極寒列車',
  iconKey: 'ch2',
  themeClass: 'chapter-2',
  perk: '子彈時間・精準狙擊',
  lockHint: '通關第一章第 6 戰開啟',
  chambers: {
    total: 6,
    live: 2,
    label: '4 空 2 實 · 雙彈清算',
    shortLabel: '4 空 2 實',
    compactLabel: '4空2實',
    floatColor: '#7dd3fc'
  },
  mechanics: {
    extraBlankEmber: 0,
    thermalSystem: true,
    shieldTierBonus: 15,
    newbieFirstRoundGuard: false
  },
  jumpStartSupplyMuts: ['boiler_core', 'frost_vein'],
  arenaBg: 'assets/bg/arena_ch2_bg.jpg',
  eventBg: 'assets/bg/story_ch2_mid.jpg',
  ambientTheme: 'snow',
  playerSprite: 'assets/sprites/summoners/summoner_ch2.png',
  playerMood: 'focused',
  epitaph: '「極寒列車的汽笛漸遠，意識永遠留在了結霜的車廂裡…」',
  stages: STAGES_CH2,
  affixes: CH2_AFFIXES,
  story: {
    prologueKey: 'ch2_prologue',
    endingKey: 'ch2_ending',
    stageClearMap: {
      1: 'ch2_stage1_clear',
      2: 'ch2_stage2_clear',
      3: 'ch2_midAct',
      4: 'ch2_stage4_clear',
      5: 'ch2_stage5_clear'
    },
    order: STORY_ORDER_CH2,
    scenes: STORY_SCENES_CH2
  },
  clearScreen: {
    eyebrow: 'CHAPTER II CLEARED',
    title: '極寒列車・終點破冰',
    epithet: '極寒終點破冰者',
    bg: 'assets/ui/clear_ch2.jpg',
    theme: 'ch2',
    unlockTitle: '新章節與合擊奧義解鎖',
    unlockDesc: '解鎖第三章《猩紅鐘樓》 · 永久開放「一筆劃雙魔合擊」',
    replayLabel: '再戰極寒列車'
  },
  preloadAssets: [
    'assets/bg/story_ch2_intro.jpg',
    'assets/bg/story_ch2_mid.jpg',
    'assets/bg/story_ch2_end.jpg',
    'assets/bg/story_ch2_vip.jpg',
    'assets/portraits/player_ch2.png'
  ]
});

registerChapter({
  id: 3,
  label: '第三章',
  shortName: '猩紅鐘樓',
  title: '第三章 · 猩紅鐘樓',
  iconKey: 'ch3',
  themeClass: 'chapter-3',
  perk: '空槍充能・雙魔合擊',
  lockHint: '通關第二章第 6 戰開啟',
  chambers: {
    total: 6,
    live: 3,
    label: '3 空 3 實 · 三彈終審',
    shortLabel: '3 空 3 實',
    compactLabel: '3空3實',
    floatColor: '#fda4af'
  },
  mechanics: {
    extraBlankEmber: 1,
    thermalSystem: false,
    shieldTierBonus: 15,
    newbieFirstRoundGuard: false
  },
  jumpStartSupplyMuts: ['aegis', 'thorns'],
  arenaBg: 'assets/bg/arena_ch3_bg.jpg',
  eventBg: 'assets/bg/story_ch3_belfry.jpg',
  ambientTheme: 'embers',
  playerSprite: 'assets/sprites/summoners/summoner_ch3.png',
  playerMood: 'awakened',
  epitaph: '「猩紅鐘樓的喪鐘敲響，你的名字成為齒輪上的最後一道刻痕…」',
  stages: STAGES_CH3,
  affixes: CH3_AFFIXES,
  story: {
    prologueKey: 'ch3_prologue',
    endingKey: 'ch3_ending',
    stageClearMap: {
      1: 'ch3_stage1_clear',
      2: 'ch3_stage2_clear',
      3: 'ch3_midAct',
      4: 'ch3_stage4_clear',
      5: 'ch3_stage5_clear'
    },
    order: STORY_ORDER_CH3,
    scenes: STORY_SCENES_CH3
  },
  clearScreen: {
    eyebrow: 'GRAND FINALE CLEARED',
    title: '猩紅鐘樓・終審破滅',
    epithet: '六膛真神',
    bg: 'assets/ui/clear_ch3.jpg',
    theme: 'ch3',
    unlockTitle: '新章節與系統永久解鎖',
    unlockDesc: '解鎖第四章《深海沉城》 · 開放「深淵改膛（萬能潮汐神彈）」與 2★ 覺醒被動！',
    replayLabel: '再戰猩紅鐘樓'
  },
  preloadAssets: [
    'assets/bg/story_ch3_belfry.jpg',
    'assets/portraits/player_ch3.png'
  ]
});

registerChapter(CHAPTER_4_CONFIG);
registerChapter(CHAPTER_5_CONFIG);
