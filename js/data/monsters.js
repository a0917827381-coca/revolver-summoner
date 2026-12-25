// 3-Tier Courage Summon Monsters + Skeletal Rig Configs
// 若之後畫好透明底零件圖，只需把路徑填進 parts（例如 'assets/monsters/golem_body.png'），骨骼引擎就會自動載入！

export const MONSTERS = {
  // ===== 第 1 槍：先鋒 =====
  golem: {
    id: 'golem', tier: 1, icon: '🛡️', name: '深淵石魔', color: '#38bdf8', accent: '#6ee7b7',
    hp: 46, atk: 11, shield: 16, trait: '厚盾前排',
    rigStyle: 'heavy',
    parts: {
      body: 'assets/monsters/golem_body.png',
      head: 'assets/monsters/golem_head.png',
      armL: 'assets/monsters/golem_armL.png',
      armR: 'assets/monsters/golem_armR.png',
      weapon: 'assets/monsters/golem_weapon.png'
    }
  },
  slime: {
    id: 'slime', tier: 1, icon: '🫧', name: '分裂史萊姆', color: '#06b6d4', accent: '#a5f3fc',
    hp: 32, atk: 12, shield: 0, special: 'split', trait: '死後分裂',
    rigStyle: 'blob',
    parts: { body: null, head: null, armL: null, armR: null, weapon: null }
  },
  wolf: {
    id: 'wolf', tier: 1, icon: '🐺', name: '疾風戰狼', color: '#60a5fa', accent: '#dbeafe',
    hp: 30, atk: 16, shield: 0, trait: '高攻先鋒',
    rigStyle: 'beast',
    parts: { body: null, head: null, armL: null, armR: null, weapon: null }
  },

  // ===== 第 2 槍：菁英 =====
  archer: {
    id: 'archer', tier: 2, icon: '🏹', name: '穿透骨弓', color: '#e2e8f0', accent: '#fde047',
    hp: 34, atk: 20, shield: 0, special: 'pierce', trait: '穿透直傷+8',
    rigStyle: 'ranger',
    parts: { body: null, head: null, armL: null, armR: null, weapon: null }
  },
  bomber: {
    id: 'bomber', tier: 2, icon: '💣', name: '自爆哥布林', color: '#f97316', accent: '#fed7aa',
    hp: 28, atk: 18, shield: 0, special: 'boom', trait: '死後爆破22',
    rigStyle: 'imp',
    parts: { body: null, head: null, armL: null, armR: null, weapon: null }
  },
  vampire: {
    id: 'vampire', tier: 2, icon: '🦇', name: '嗜血蝠魔', color: '#c084fc', accent: '#f3e8ff',
    hp: 42, atk: 18, shield: 0, special: 'vamp', trait: '幫你回血50%',
    rigStyle: 'winged',
    parts: { body: null, head: null, armL: null, armR: null, weapon: null }
  },

  // ===== 第 3 槍+：王牌神獸 =====
  dragon: {
    id: 'dragon', tier: 3, icon: '🐉', name: '毀滅巨龍', color: '#f59e0b', accent: '#fef08a',
    hp: 66, atk: 30, shield: 12, special: 'cleave', trait: '龍息貫穿雙打',
    rigStyle: 'dragon',
    parts: { body: null, head: null, armL: null, armR: null, weapon: null }
  },
  titan: {
    id: 'titan', tier: 3, icon: '🦾', name: '星穹機神', color: '#38bdf8', accent: '#fde047',
    hp: 82, atk: 26, shield: 28, special: 'armor', trait: '超厚重裝護盾',
    rigStyle: 'heavy',
    parts: { body: null, head: null, armL: null, armR: null, weapon: null }
  },
  reaper: {
    id: 'reaper', tier: 3, icon: '🔥', name: '血戮戰神', color: '#ef4444', accent: '#fca5a5',
    hp: 56, atk: 36, shield: 0, special: 'vamp', trait: '超高攻＋吸血',
    rigStyle: 'winged',
    parts: { body: null, head: null, armL: null, armR: null, weapon: null }
  },

  // ===== 中實彈血祭保底怪 =====
  blood: {
    id: 'blood', tier: 0, icon: '🩸', name: '狂暴血靈', color: '#f43f5e', accent: '#fda4af',
    hp: 22, atk: 22, shield: 0, trait: '血祭反噬怪',
    rigStyle: 'imp',
    parts: { body: null, head: null, armL: null, armR: null, weapon: null }
  }
};

export const TIER_POOLS = [
  ['golem', 'slime', 'wolf'],
  ['archer', 'bomber', 'vampire'],
  ['dragon', 'titan', 'reaper']
];

export function starMult(star) {
  return star === 3 ? 2.1 : star === 2 ? 1.5 : 1.0;
}

export function starStr(star) {
  return star > 1 ? '★'.repeat(star) : '';
}
