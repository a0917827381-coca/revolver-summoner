// v9.0 二頭身暗黑奇幻怪獸與「每升一星招式實質進化」資料表
// 全部 13 隻改用高精細透明底二頭身立繪（含完整雙腳站姿）與三段招式進化（★1 → ★2 → ★3）

function makeChibiParts(id) {
  const url = `assets/chibi/${id}.png`;
  return { sprite: url, head: url, body: url };
}

export const MONSTERS = {
  // ===== 第 1 槍：先鋒 =====
  golem: {
    id: 'golem', tier: 1, icon: '⚔️', name: '暗黑騎士', color: '#ef4444', accent: '#fbbf24',
    hp: 48, atk: 12, shield: 16, trait: '★升星：重斬→盾衝→十字裁決',
    rigStyle: 'heavy',
    sprite: 'assets/chibi/golem.png',
    parts: makeChibiParts('golem'),
    skills: [
      { name: '暗影重斬', desc: '衝刺劈砍單體，自身 +8 護盾' },
      { name: '黑鋼盾衝', desc: '重擊主目標＋濺射敵全體 35%＋全隊 +10 盾' },
      { name: '深淵十字裁決', desc: '黑金十字劍氣破盾雙倍傷＋濺射全體 50%＋自身 +24 盾' }
    ]
  },
  wolf: {
    id: 'wolf', tier: 1, icon: '🐺', name: '影狼刺客', color: '#60a5fa', accent: '#bae6fd',
    hp: 34, atk: 16, shield: 0, trait: '★升星：雙刃→背刺流血→影分身',
    rigStyle: 'beast',
    sprite: 'assets/chibi/wolf.png',
    parts: makeChibiParts('wolf'),
    skills: [
      { name: '疾影雙刃', desc: '瞬移連砍單體兩刀' },
      { name: '背刺流血', desc: '鎖定敵方最殘血目標，附加流血（回合結束扣血）' },
      { name: '幽冥影分身', desc: '鎖定敵方最高攻目標，召喚分身狂砍三連擊' }
    ]
  },
  slime: {
    id: 'slime', tier: 1, icon: '💀', name: '骨甲盾兵', color: '#22d3ee', accent: '#a5f3fc',
    hp: 44, atk: 11, shield: 14, trait: '★升星：盾擊→反震→不滅復活',
    rigStyle: 'heavy',
    sprite: 'assets/chibi/slime.png',
    parts: makeChibiParts('slime'),
    skills: [
      { name: '碎骨盾擊', desc: '猛撞單體並自身 +12 護盾' },
      { name: '亡靈反震', desc: '撞擊並開啟反傷光環（挨打反彈 45% 傷害）' },
      { name: '不滅骸骨壁壘', desc: '全隊 +16 護盾；陣亡時原地復活一次（45% 血）' }
    ]
  },
  frost_guard: {
    id: 'frost_guard', tier: 1, icon: '❄️', name: '霜狼槍兵', color: '#38bdf8', accent: '#bae6fd',
    hp: 46, atk: 13, shield: 14, special: 'chill', trait: '★升星：寒刺→貫穿→冰牢全體',
    rigStyle: 'heavy',
    sprite: 'assets/chibi/frost_guard.png',
    parts: makeChibiParts('frost_guard'),
    skills: [
      { name: '寒冰突刺', desc: '長槍直刺並降低目標 20% 攻擊' },
      { name: '霜槍貫穿', desc: '貫穿敵方前排 2 體並雙目標降攻 20%' },
      { name: '極地冰牢槍陣', desc: '全場冰刺重擊＋凍結敵方 1 號位 1 回合' }
    ]
  },
  clockwork_knight: {
    id: 'clockwork_knight', tier: 1, icon: '⚙️', name: '齒輪聖騎', color: '#f59e0b', accent: '#fde68a',
    hp: 52, atk: 13, shield: 18, special: 'clockwork', trait: '★升星：重槌→齒輪反震→鐘擺全隊盾',
    rigStyle: 'heavy',
    sprite: 'assets/chibi/clockwork_knight.png',
    parts: makeChibiParts('clockwork_knight'),
    skills: [
      { name: '齒輪重槌', desc: '重擊單體破盾雙倍傷＋自身 +10 護盾' },
      { name: '發條反震甲', desc: '猛擊單體並開啟反傷齒輪（挨打反彈 50% 傷）' },
      { name: '鐘擺神聖壁壘', desc: '震擊敵前排 2 體＋全隊 +18 護盾並附加反傷' }
    ]
  },

  // ===== 第 2 槍：菁英 =====
  vampire: {
    id: 'vampire', tier: 2, icon: '🦇', name: '吸血鬼女王', color: '#e11d48', accent: '#fda4af',
    hp: 44, atk: 19, shield: 0, special: 'vamp', trait: '★升星：蝠群→血宴→永夜血雨',
    rigStyle: 'winged',
    sprite: 'assets/chibi/vampire.png',
    parts: makeChibiParts('vampire'),
    skills: [
      { name: '鮮血蝠群', desc: '放出蝠群吸取單體並幫召喚師回血' },
      { name: '猩紅血宴', desc: '同時吸取敵方前排 2 體，幫召喚師與最傷友軍回血' },
      { name: '永夜血雨', desc: '全場血雨覆蓋敵軍＋全體吸血＋直傷敵 Boss 15 點' }
    ]
  },
  archer: {
    id: 'archer', tier: 2, icon: '🔫', name: '烈焰銃手', color: '#f97316', accent: '#fde047',
    hp: 36, atk: 20, shield: 0, special: 'pierce', trait: '★升星：連射→燃燒彈→六連審判',
    rigStyle: 'ranger',
    sprite: 'assets/chibi/archer.png',
    parts: makeChibiParts('archer'),
    skills: [
      { name: '雙槍連射', desc: '連發火彈並穿透敵方召喚師 8 傷' },
      { name: '燃燒彈幕', desc: '命中炸開波及相鄰敵怪＋穿透 12 傷' },
      { name: '午夜六連審判', desc: '凌空掃射 6 發烈焰彈轟炸全場＋必中穿透 Boss 18 傷' }
    ]
  },
  bomber: {
    id: 'bomber', tier: 2, icon: '🧪', name: '煉金爆彈師', color: '#a855f7', accent: '#fb923c',
    hp: 34, atk: 19, shield: 0, special: 'boom', trait: '★升星：燒瓶→連鎖爆→賢者核彈',
    rigStyle: 'imp',
    sprite: 'assets/chibi/bomber.png',
    parts: makeChibiParts('bomber'),
    skills: [
      { name: '烈焰燒瓶', desc: '投擲爆彈轟擊單體（死後仍會自爆）' },
      { name: '連鎖毒爆', desc: '炸傷主目標並波及全場 40%；擊殺再引發二次爆炸' },
      { name: '末日賢者之火', desc: '巨型紫金魔藥核彈轟炸全場＋敵全體陷入易傷' }
    ]
  },
  ice_inquisitor: {
    id: 'ice_inquisitor', tier: 2, icon: '🧊', name: '極寒法師', color: '#60a5fa', accent: '#e0f2fe',
    hp: 38, atk: 21, shield: 0, special: 'shatter', trait: '★升星：冰錐→碎冰爆→絕對零度',
    rigStyle: 'ranger',
    sprite: 'assets/chibi/ice_inquisitor.png',
    parts: makeChibiParts('ice_inquisitor'),
    skills: [
      { name: '冰錐齊射', desc: '三連冰錐，對護盾目標雙倍傷' },
      { name: '碎冰爆裂', desc: '擊碎護盾觸發全場冰爆 +14 傷並直擊 Boss 12 傷' },
      { name: '絕對零度星環', desc: '巨大冰晶法陣壓下轟擊全場＋隨機冰封 1 隻敵怪' }
    ]
  },
  crimson_nun: {
    id: 'crimson_nun', tier: 2, icon: '🩸', name: '猩紅修女', color: '#dc2626', accent: '#fecaca',
    hp: 46, atk: 20, shield: 6, special: 'blood_hymn', trait: '★升星：血鏈→聖療→血月聖詠',
    rigStyle: 'winged',
    sprite: 'assets/chibi/crimson_nun.png',
    parts: makeChibiParts('crimson_nun'),
    skills: [
      { name: '猩紅香爐鞭', desc: '鎖鏈香爐鞭擊單體並替召喚師回復 +10 HP' },
      { name: '血淚聖療', desc: '鞭擊敵方前排 2 體＋替最殘血友軍回血 18 點' },
      { name: '血月淨化聖詠', desc: '猩紅聖光席捲敵全體＋召喚師 +18 HP 並解除全隊冰凍流血' }
    ]
  },

  // ===== 第 3 槍：王牌全場大招 =====
  dragon: {
    id: 'dragon', tier: 3, icon: '🐉', name: '暗黑火龍', color: '#f97316', accent: '#fde047',
    hp: 68, atk: 30, shield: 12, isAoe: true, special: 'cleave', trait: '全場大招：龍息→火海→☄️隕石雨',
    rigStyle: 'dragon',
    sprite: 'assets/chibi/dragon.png',
    parts: makeChibiParts('dragon'),
    skills: [
      { name: '焦土龍息', desc: '【全體】暗紅龍息橫掃敵全場＋灼燒 Boss' },
      { name: '煉獄火海', desc: '【全體】烈焰席捲全場＋敵全體灼燒流血＋重傷 Boss' },
      { name: '☄️ 滅世隕石雨', desc: '【全體】天降 4 顆巨型燃燒隕石砸爆敵全場＋巨額爆燒 Boss' }
    ]
  },
  titan: {
    id: 'titan', tier: 3, icon: '⚡', name: '雷霆瓦爾基里', color: '#38bdf8', accent: '#fde047',
    hp: 76, atk: 27, shield: 24, isAoe: true, special: 'armor', trait: '全場大招：雷掃→落雷→⚡審判天雷',
    rigStyle: 'heavy',
    sprite: 'assets/chibi/titan.png',
    parts: makeChibiParts('titan'),
    skills: [
      { name: '雷鳴橫掃', desc: '【全體】鎖鏈閃電貫穿敵全場＋自身 +14 護盾' },
      { name: '天罰落雷', desc: '【全體】敵軍頭頂劈下金紫天雷柱＋敵全體降攻 15%' },
      { name: '⚡ 眾神審判天雷', desc: '【全體】數道超粗藍金天雷連環轟落＋立刻回復 +1 格餘燼' }
    ]
  },
  reaper: {
    id: 'reaper', tier: 3, icon: '🌙', name: '冥界死神王', color: '#ef4444', accent: '#fca5a5',
    hp: 58, atk: 34, shield: 0, isAoe: true, special: 'vamp', trait: '全場大招：收割→處決→🌙血月十字斬',
    rigStyle: 'winged',
    sprite: 'assets/chibi/reaper.png',
    parts: makeChibiParts('reaper'),
    skills: [
      { name: '冥河收割', desc: '【全體】殘影巨鐮橫切敵全場＋自身吸血' },
      { name: '死兆印記', desc: '【全體】血刃斬擊，血量低於 35% 敵怪直接處決秒殺' },
      { name: '🌙 血月終焉十字斬', desc: '【全體】升起巨型血月全屏十字斬＋40% 處決＋每斬殺再劈 Boss' }
    ]
  },
  permafrost_mech: {
    id: 'permafrost_mech', tier: 3, icon: '❄️', name: '冰霜龍騎將', color: '#0ea5e9', accent: '#e0f2fe',
    hp: 76, atk: 28, shield: 20, isAoe: true, special: 'steal_shield', trait: '全場大招：暴雪→碎冰→❄️天隕冰槍',
    rigStyle: 'heavy',
    sprite: 'assets/chibi/permafrost_mech.png',
    parts: makeChibiParts('permafrost_mech'),
    skills: [
      { name: '極寒風暴', desc: '【全體】冰藍暴雪橫掃全場（登場吸取敵全體盾）' },
      { name: '冰川碎裂', desc: '【全體】暴雪＋把自身 50% 護盾轉為額外全體真傷' },
      { name: '❄️ 永凍天隕冰槍', desc: '【全體】天降寒冰巨槍齊射＋強制凍結敵方最高攻怪 1 回合' }
    ]
  },
  fallen_seraph: {
    id: 'fallen_seraph', tier: 3, icon: '🌟', name: '墮落熾天使', color: '#f43f5e', accent: '#fde047',
    hp: 74, atk: 33, shield: 16, isAoe: true, special: 'seraph_judgment', trait: '全場大招：黑羽→黑焰→🌟六翼天罰',
    rigStyle: 'winged',
    sprite: 'assets/chibi/fallen_seraph.png',
    parts: makeChibiParts('fallen_seraph'),
    skills: [
      { name: '審判黑羽斬', desc: '【全體】黑金聖槍橫掃敵全場＋穿透 Boss 10 傷' },
      { name: '雙翼黑焰灼燒', desc: '【全體】黑焰羽毛灑落全場＋敵全體流血並降攻 15%' },
      { name: '🌟 血月天罰・六翼隕滅', desc: '【全體】黑金天罰光柱貫穿全場＋重創 Boss 24 傷＋全隊 +12 盾' }
    ]
  },

  // ===== 中實彈血祭反噬怪 =====
  blood: {
    id: 'blood', tier: 0, icon: '👹', name: '血刃小鬼', color: '#f43f5e', accent: '#fda4af',
    hp: 26, atk: 22, shield: 0, trait: '★升星：突刺→嗜血→血怒自爆',
    rigStyle: 'imp',
    sprite: 'assets/chibi/blood.png',
    parts: makeChibiParts('blood'),
    skills: [
      { name: '血祭突刺', desc: '高攻直衝單體' },
      { name: '嗜血連斬', desc: '攻擊已受傷敵怪時傷害 +30%' },
      { name: '血怒自爆', desc: '高攻狂斬 +35%＋陣亡時對敵方召喚師造成等量反噬傷' }
    ]
  }
};

export const TIER_POOLS = [
  ['golem', 'wolf', 'slime', 'frost_guard', 'clockwork_knight'],
  ['vampire', 'archer', 'bomber', 'ice_inquisitor', 'crimson_nun'],
  ['dragon', 'titan', 'reaper', 'permafrost_mech', 'fallen_seraph']
];

export function getMonsterSkill(monId, star = 1) {
  const def = MONSTERS[monId] || MONSTERS.blood;
  const idx = Math.max(0, Math.min(2, (star || 1) - 1));
  return (def.skills && def.skills[idx]) || { name: '暗影襲擊', desc: '' };
}

export function starMult(star) {
  return star === 3 ? 2.05 : star === 2 ? 1.48 : 1.0;
}

export function starStr(star) {
  return star > 1 ? '★'.repeat(star) : '';
}
