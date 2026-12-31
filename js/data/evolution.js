import { FORBIDDEN_MUTATIONS } from './forbidden.js?v=23.0';
// 養成系統核心資料：9 種古神異變器官（含第 2 章專屬 3 種）、3★ 古神化稱號與第 3 格解鎖、4 條召喚師血脈天賦、怪獸解鎖與永久升級表

export const MUTATIONS = {
  thorns: {
    id: 'thorns',
    icon: '🌵',
    img: 'assets/mutations/thorns.jpg',
    name: '荊棘外殼',
    tag: '反傷坦',
    desc: '挨打時將 40% 傷害直接反彈給攻擊者',
    shortDesc: '受擊反彈 40% 傷害'
  },
  aegis: {
    id: 'aegis',
    icon: '🛡️',
    img: 'assets/mutations/aegis.jpg',
    name: '噬魂護盾',
    tag: '全隊盾',
    desc: '開戰瞬間為我方全體附加 +12 護盾',
    shortDesc: '開戰全隊 +12 護盾'
  },
  double_strike: {
    id: 'double_strike',
    icon: '⚡',
    img: 'assets/mutations/double_strike.jpg',
    name: '雙重殘影',
    tag: '連擊輸出',
    desc: '每回合攻擊 2 次！（第 2 擊造成 75% 傷害）',
    shortDesc: '每回合攻擊 2 次'
  },
  frenzy: {
    id: 'frenzy',
    icon: '🩸',
    img: 'assets/mutations/frenzy.jpg',
    name: '斬殺狂潮',
    tag: '連殺追擊',
    desc: '擊殺敵怪後立刻再追擊 1 次（每回合最多連斬 2 次）',
    shortDesc: '擊殺追擊 1 次（上限2）'
  },
  soul_bomb: {
    id: 'soul_bomb',
    icon: '💀',
    img: 'assets/mutations/soul_bomb.jpg',
    name: '怨魂自爆',
    tag: '亡語爆破',
    desc: '陣亡時化作怨魂，直擊敵方召喚師 100% 攻擊力傷害',
    shortDesc: '陣亡直擊敵主 100% 攻'
  },
  gambler_pact: {
    id: 'gambler_pact',
    icon: '🔥',
    img: 'assets/mutations/gambler_pact.jpg',
    name: '賭徒血契',
    tag: '射敵連動',
    desc: '本輪只要發動過「射敵」，登場攻血額外 +35%',
    shortDesc: '發動射敵攻血 +35%'
  },
  // ===== 第二章《極寒列車・雙彈清算》專屬異變器官 =====
  frost_vein: {
    id: 'frost_vein',
    icon: '❄️',
    img: 'assets/mutations/frost_vein.jpg',
    name: '永霜血脈',
    tag: '極寒減攻',
    chapterOnly: 2,
    desc: '攻擊命中敵怪使其凍傷（永久 -20% 攻），並對護盾目標額外 +25% 冰傷',
    shortDesc: '命中凍傷 -20% 攻'
  },
  boiler_core: {
    id: 'boiler_core',
    icon: '⚙️',
    img: 'assets/mutations/boiler_core.jpg',
    name: '鍋爐核心',
    tag: '護盾轉攻',
    chapterOnly: 2,
    desc: '開戰獲得 +18 護盾；攻擊時額外附加「自身當前護盾 50%」的灼熱傷害',
    shortDesc: '開戰 +18 盾並附盾傷'
  },
  ice_shatter: {
    id: 'ice_shatter',
    icon: '💎',
    img: 'assets/mutations/ice_shatter.jpg',
    name: '碎冰共振',
    tag: '破盾貫穿',
    chapterOnly: 2,
    desc: '攻擊護盾或凍傷目標傷害 +45%；擊碎護盾瞬間直擊敵方召喚師 10 傷',
    shortDesc: '對盾/凍傷 +45% 傷'
  },
  // ===== 第三章《猩紅鐘樓・三彈終審》專屬異變器官 =====
  clockwork_gear: {
    id: 'clockwork_gear',
    icon: '⚙️',
    img: 'assets/mutations/boiler_core.jpg',
    name: '鐘樓發條心',
    tag: '反傷護盾',
    chapterOnly: 3,
    desc: '開戰獲得 +20 護盾；受擊時反彈 50% 傷害並替召喚師回復 +4 HP',
    shortDesc: '開戰 +20 盾並反傷回血'
  },
  blood_chalice: {
    id: 'blood_chalice',
    icon: '🍷',
    img: 'assets/mutations/frenzy.jpg',
    name: '猩紅聖杯',
    tag: '吸血處決',
    chapterOnly: 3,
    desc: '攻擊傷害 +25% 並將 35% 傷害轉為召喚師生命值',
    shortDesc: '傷害 +25% 並吸血 35%'
  },
  eclipse_halo: {
    id: 'eclipse_halo',
    icon: '🌘',
    img: 'assets/mutations/soul_bomb.jpg',
    name: '血月審判環',
    tag: '真傷貫穿',
    chapterOnly: 3,
    desc: '每次攻擊無視護盾額外直擊敵方召喚師 12 點真實傷害',
    shortDesc: '每次出手直擊 Boss 12 傷'
  }
};

export const MUTATION_LIST = Object.values(MUTATIONS);

/** 取得當前章節可用的古神異變池 */
Object.assign(MUTATIONS, FORBIDDEN_MUTATIONS);

export function getMutationsForChapter(chapter = 1) {
  return MUTATION_LIST.filter(m => !m.chapterOnly || m.chapterOnly === chapter);
}

/** 異變器官槽上限：預設 2 格，升至 3★ 古神化覺醒後解鎖第 3 格！ */
export function getMaxMutationSlots(star = 1) {
  return star >= 3 ? 3 : 2;
}

/** 3★ 古神化專屬加冕稱號（含第 2 章 3 隻極寒怪獸） */
export const EVOLVED_TITLES = {
  golem: '👑 暗黑騎士王',
  wolf: '👑 幽冥狼王',
  slime: '👑 不滅骸骨王',
  frost_guard: '👑 極地狼將',
  vampire: '👑 永夜血后',
  archer: '👑 煉獄神銃手',
  bomber: '👑 賢者災星',
  ice_inquisitor: '👑 絕對零度法王',
  dragon: '👑 滅世魔龍',
  titan: '👑 審判女武神',
  reaper: '👑 血月冥王',
  permafrost_mech: '👑 永凍龍騎皇',
  clockwork_knight: '👑 黃金發條聖皇',
  crimson_nun: '👑 血月大修女長',
  fallen_seraph: '👑 六翼終焉熾天使',
  abyss_anchor: '👑 鎮海巨錨皇',
  abyss_jelly: '👑 深淵磷光聖母',
  leviathan: '👑 歸墟古神利維坦',
  blood: '👑 猩紅惡魔皇'
};

/** 4 條召喚師永久血脈天賦 */
export const TALENTS = [
  {
    id: 'vitality',
    icon: '❤️',
    img: 'assets/talents/vitality.jpg',
    name: '不滅血脈',
    maxLv: 5,
    costs: [25, 45, 70, 100, 140],
    desc: lv => lv >= 5 ? '最大血量 +75（滿級）' : `最大血量 +${lv * 15} → +${(lv + 1) * 15}`
  },
  {
    id: 'ember_soul',
    icon: '🔥',
    img: 'assets/talents/ember_soul.jpg',
    name: '灰燼之瞳',
    maxLv: 2,
    costs: [50, 110],
    desc: lv => lv >= 2 ? '開局灰燼 +2（滿級）' : `開局灰燼 +${lv} → +${lv + 1}`
  },
  {
    id: 'blood_lord',
    icon: '🩸',
    img: 'assets/talents/blood_lord.jpg',
    name: '血靈契約',
    maxLv: 4,
    costs: [30, 55, 85, 120],
    desc: lv => lv >= 4 ? '全隊召喚獸攻血 +32%（滿級）' : `全隊召喚獸攻血 +${lv * 8}% → +${(lv + 1) * 8}%`
  },
  {
    id: 'reroll_eye',
    icon: '👁️',
    img: 'assets/talents/reroll_eye.jpg',
    name: '深淵凝視',
    maxLv: 3,
    costs: [35, 65, 100],
    desc: lv => lv >= 3 ? '祭壇重骰 3 次（滿級）' : `祭壇重骰 ${lv} → ${lv + 1} 次`
  }
];

/** 可出戰怪獸的解鎖費用（0 = 初始解鎖） */
export const MONSTER_UNLOCK_COSTS = {
  golem: 0,
  slime: 35,
  wolf: 45,
  archer: 0,
  bomber: 55,
  vampire: 65,
  dragon: 0,
  titan: 80,
  reaper: 90,
  frost_guard: 35,
  ice_inquisitor: 50,
  permafrost_mech: 75,
  clockwork_knight: 45,
  crimson_nun: 65,
  fallen_seraph: 95,
  abyss_anchor: 50,
  abyss_jelly: 70,
  leviathan: 100,
  ash_hound: 0,
  eclipse_automaton: 0,
  pale_arbiter: 0
};

export function getMonsterLevelMult(lv = 1) {
  return 1 + Math.max(0, lv - 1) * 0.12;
}

export function getMonsterUpgradeCost(curLv = 1) {
  return 20 + (curLv - 1) * 25; // Lv1->2: 20, Lv2->3: 45, Lv3->4: 70, Lv4->5: 95
}

export function getTalentCost(talent, curLv) {
  if (curLv >= talent.maxLv) return null;
  return talent.costs[curLv];
}
