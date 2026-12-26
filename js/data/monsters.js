// 3-Tier Courage Summon Monsters + Full Lovecraftian Cthulhu 2D Skeletal Rig Configs
// 全部 10 隻怪獸均已對接 5 張透明底骨骼零件 PNG（body / head / armL / armR / weapon）

function makeParts(id) {
  return {
    body: `assets/monsters/${id}_body.png`,
    head: `assets/monsters/${id}_head.png`,
    armL: `assets/monsters/${id}_armL.png`,
    armR: `assets/monsters/${id}_armR.png`,
    weapon: `assets/monsters/${id}_weapon.png`
  };
}

function makeSubParts(id) {
  return {
    body: `assets/monsters/${id}/body.png`,
    head: `assets/monsters/${id}/head.png`,
    armL: `assets/monsters/${id}/armL.png`,
    armR: `assets/monsters/${id}/armR.png`,
    weapon: `assets/monsters/${id}/weapon.png`
  };
}

export const MONSTERS = {
  // ===== 第 1 槍：先鋒 =====
  golem: {
    id: 'golem', tier: 1, icon: '🛡️', name: '深淵石魔', color: '#38bdf8', accent: '#6ee7b7',
    hp: 46, atk: 11, shield: 16, trait: '厚盾前排',
    rigStyle: 'heavy',
    parts: makeParts('golem')
  },
  slime: {
    id: 'slime', tier: 1, icon: '🫧', name: '深淵黏魔', color: '#06b6d4', accent: '#67e8f9',
    hp: 32, atk: 12, shield: 0, special: 'split', trait: '死後分裂',
    rigStyle: 'blob',
    parts: makeParts('slime')
  },
  wolf: {
    id: 'wolf', tier: 1, icon: '🐺', name: '廷達羅斯獵犬', color: '#60a5fa', accent: '#bae6fd',
    hp: 30, atk: 16, shield: 0, trait: '高攻先鋒',
    rigStyle: 'beast',
    parts: makeParts('wolf')
  },

  // ===== 第 2 槍：菁英 =====
  archer: {
    id: 'archer', tier: 2, icon: '🏹', name: '古神骨弓', color: '#e2e8f0', accent: '#fde047',
    hp: 34, atk: 20, shield: 0, special: 'pierce', trait: '穿透直傷+8',
    rigStyle: 'ranger',
    parts: makeParts('archer')
  },
  bomber: {
    id: 'bomber', tier: 2, icon: '💣', name: '自爆侍從', color: '#f97316', accent: '#fdba74',
    hp: 28, atk: 18, shield: 0, special: 'boom', trait: '死後爆破22',
    rigStyle: 'imp',
    parts: makeParts('bomber')
  },
  vampire: {
    id: 'vampire', tier: 2, icon: '🦇', name: '夜魘蝠魔', color: '#c084fc', accent: '#e9d5ff',
    hp: 42, atk: 18, shield: 0, special: 'vamp', trait: '幫你回血50%',
    rigStyle: 'winged',
    parts: makeParts('vampire')
  },

  // ===== 第 3 槍+：王牌神獸 =====
  dragon: {
    id: 'dragon', tier: 3, icon: '🐉', name: '星海古龍', color: '#f59e0b', accent: '#fde68a',
    hp: 66, atk: 30, shield: 12, isAoe: true, special: 'cleave', trait: '全體龍息焚燒',
    rigStyle: 'dragon',
    parts: makeParts('dragon')
  },
  titan: {
    id: 'titan', tier: 3, icon: '🦾', name: '星穹古神機', color: '#38bdf8', accent: '#fde047',
    hp: 82, atk: 26, shield: 28, isAoe: true, special: 'armor', trait: '全體震地重裝',
    rigStyle: 'heavy',
    parts: makeParts('titan')
  },
  reaper: {
    id: 'reaper', tier: 3, icon: '🔥', name: '血月戰神', color: '#ef4444', accent: '#fca5a5',
    hp: 56, atk: 36, shield: 0, isAoe: true, special: 'vamp', trait: '全體血月收割',
    rigStyle: 'winged',
    parts: makeParts('reaper')
  },

  // ===== 第二章〈極寒列車〉專屬極寒古神怪獸 =====
  frost_guard: {
    id: 'frost_guard', tier: 1, icon: '🧊', name: '霜骸盾衛', color: '#38bdf8', accent: '#bae6fd',
    hp: 44, atk: 12, shield: 14, special: 'chill', trait: '挨打反凍降攻20%',
    rigStyle: 'heavy',
    parts: makeSubParts('frost_guard')
  },
  ice_inquisitor: {
    id: 'ice_inquisitor', tier: 2, icon: '❄️', name: '冰晶審判官', color: '#60a5fa', accent: '#e0f2fe',
    hp: 36, atk: 21, shield: 0, special: 'shatter', trait: '對護盾目標雙倍傷',
    rigStyle: 'ranger',
    parts: makeSubParts('ice_inquisitor')
  },
  permafrost_mech: {
    id: 'permafrost_mech', tier: 3, icon: '🚂', name: '永凍機神', color: '#0ea5e9', accent: '#fde047',
    hp: 78, atk: 28, shield: 20, isAoe: true, special: 'steal_shield', trait: '全體暴雪＋奪盾',
    rigStyle: 'heavy',
    parts: makeSubParts('permafrost_mech')
  },

  // ===== 中實彈血祭保底怪 =====
  blood: {
    id: 'blood', tier: 0, icon: '🩸', name: '狂暴血靈', color: '#f43f5e', accent: '#fda4af',
    hp: 22, atk: 22, shield: 0, trait: '血祭反噬怪',
    rigStyle: 'imp',
    parts: makeParts('blood')
  }
};

export const TIER_POOLS = [
  ['golem', 'slime', 'wolf', 'frost_guard'],
  ['archer', 'bomber', 'vampire', 'ice_inquisitor'],
  ['dragon', 'titan', 'reaper', 'permafrost_mech']
];

export function starMult(star) {
  return star === 3 ? 2.1 : star === 2 ? 1.5 : 1.0;
}

export function starStr(star) {
  return star > 1 ? '★'.repeat(star) : '';
}
