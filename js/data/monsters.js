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
    awakening: { name: '鐵壁先鋒', desc: '第四章 2★ 覺醒：我方中實彈反噬時，替召喚師分攤 40% 傷害' },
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
    awakening: { name: '暗影追獵', desc: '第四章 2★ 覺醒：我方「射敵」命中實彈時，立刻免費追擊殘血敵怪' },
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
    awakening: { name: '不滅遺骨', desc: '第四章 2★ 覺醒：陣亡時原地復活一次（2★ 35% 血 / 3★ 55% 血）' },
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
    awakening: { name: '極寒凝結', desc: '第四章 2★ 覺醒：開戰凍結敵方最高攻怪，使其首回合傷害 -40%' },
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
    awakening: { name: '發條蓄能', desc: '第四章 2★ 覺醒：我方輪盤每開出 1 發空彈，自身護盾永久 +6' },
    skills: [
      { name: '齒輪重槌', desc: '重擊單體破盾雙倍傷＋自身 +10 護盾' },
      { name: '發條反震甲', desc: '猛擊單體並開啟反傷齒輪（挨打反彈 50% 傷）' },
      { name: '鐘擺神聖壁壘', desc: '震擊敵前排 2 體＋全隊 +18 護盾並附加反傷' }
    ]
  },

  abyss_anchor: {
    id: 'abyss_anchor', tier: 1, icon: '⚓', name: '深淵錨衛', color: '#14b8a6', accent: '#99f6e4',
    hp: 54, atk: 13, shield: 20, special: 'abyss_anchor', trait: '★升星：重錨→拖曳→巨錨鎮海',
    rigStyle: 'heavy',
    sprite: 'assets/chibi/abyss_anchor.png',
    parts: makeChibiParts('abyss_anchor'),
    awakening: { name: '沉錨霸體', desc: '第四章 2★ 覺醒：免疫冰凍流血，並替召喚師分攤 35% 敵方直擊傷害' },
    skills: [
      { name: '鏽錨重砸', desc: '重砸單體並自身 +12 護盾' },
      { name: '潮汐鐵鏈拖曳', desc: '重創單體破盾雙倍傷＋自身 +16 護盾並降目標 20% 攻' },
      { name: '巨錨鎮海壁壘', desc: '震擊敵前排 2 體＋全隊 +20 護盾並淨化自身異常' }
    ]
  },

  // ===== 第 2 槍：菁英 =====
  vampire: {
    id: 'vampire', tier: 2, icon: '🦇', name: '吸血鬼女王', color: '#e11d48', accent: '#fda4af',
    hp: 44, atk: 19, shield: 0, special: 'vamp', trait: '★升星：蝠群→血宴→永夜血雨',
    rigStyle: 'winged',
    sprite: 'assets/chibi/vampire.png',
    parts: makeChibiParts('vampire'),
    awakening: { name: '血契汲取', desc: '第四章 2★ 覺醒：攻擊後額外將 15% 造成傷害轉為召喚師回血' },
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
    awakening: { name: '雙膛共振', desc: '第四章 2★ 覺醒：發動「深淵改膛」時，立刻偷射 Boss 12 傷' },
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
    awakening: { name: '殘焰遺爆', desc: '第四章 2★ 覺醒：陣亡時引爆魔藥，對敵全體造成 100% 攻擊真傷' },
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
    awakening: { name: '碎盾冰爆', desc: '第四章 2★ 覺醒：擊破敵方護盾時，追加全體 +10 冰霜濺射' },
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
    awakening: { name: '贖罪聖詠', desc: '第四章 2★ 覺醒：開戰時若召喚師血量低於 50%，淨化全隊並 +12 HP' },
    skills: [
      { name: '猩紅香爐鞭', desc: '鎖鏈香爐鞭擊單體並替召喚師回復 +10 HP' },
      { name: '血淚聖療', desc: '鞭擊敵方前排 2 體＋替最殘血友軍回血 18 點' },
      { name: '血月淨化聖詠', desc: '猩紅聖光席捲敵全體＋召喚師 +18 HP 並解除全隊冰凍流血' }
    ]
  },

  abyss_jelly: {
    id: 'abyss_jelly', tier: 2, icon: '🪼', name: '幽冥水母巫', color: '#2dd4bf', accent: '#a7f3d0',
    hp: 42, atk: 21, shield: 8, special: 'abyss_jelly', trait: '★升星：毒觸→靈能吸吮→深淵電網',
    rigStyle: 'winged',
    sprite: 'assets/chibi/abyss_jelly.png',
    parts: makeChibiParts('abyss_jelly'),
    awakening: { name: '潮汐回充', desc: '第四章 2★ 覺醒：開戰時若我方灰燼為 0，自動回復 +1 顆灰燼（每戰限 2 次）' },
    skills: [
      { name: '磷光毒觸', desc: '電擊單體並附加流血腐蝕' },
      { name: '深海靈能吸吮', desc: '鞭擊敵前排 2 體＋為召喚師回復 +10 HP' },
      { name: '深淵磷光電網', desc: '碧綠雷網覆蓋敵全體＋全體流血＋直傷 Boss 14 點' }
    ]
  },

  // ===== 第 3 槍：王牌全場大招 =====
  dragon: {
    id: 'dragon', tier: 3, icon: '🐉', name: '暗黑火龍', color: '#f97316', accent: '#fde047',
    hp: 68, atk: 30, shield: 12, isAoe: true, special: 'cleave', trait: '全場大招：龍息→火海→☄️隕石雨',
    rigStyle: 'dragon',
    sprite: 'assets/chibi/dragon.png',
    parts: makeChibiParts('dragon'),
    awakening: { name: '龍威焚城', desc: '第四章 2★ 覺醒：開戰引燃敵全場流血，敵方首回合護盾獲取減半' },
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
    awakening: { name: '天雷充能', desc: '第四章 2★ 覺醒：施放大招後立刻回復 +1 顆灰燼（供改膛或禁術）' },
    skills: [
      { name: '雷鳴橫掃', desc: '【全體】鎖鏈閃電貫穿敵全場＋自身 +14 護盾' },
      { name: '天罰落雷', desc: '【全體】敵軍頭頂劈下金紫天雷柱＋敵全體降攻 15%' },
      { name: '⚡ 眾神審判天雷', desc: '【全體】數道超粗藍金天雷連環轟落＋立刻回復 +1 格灰燼' }
    ]
  },
  reaper: {
    id: 'reaper', tier: 3, icon: '🌙', name: '冥界死神王', color: '#ef4444', accent: '#fca5a5',
    hp: 58, atk: 34, shield: 0, isAoe: true, special: 'vamp', trait: '全場大招：收割→處決→🌙血月十字斬',
    rigStyle: 'winged',
    sprite: 'assets/chibi/reaper.png',
    parts: makeChibiParts('reaper'),
    awakening: { name: '收割連斬', desc: '第四章 2★ 覺醒：擊殺敵怪時額外斬擊 Boss 18 傷（每回合最多 1 次）' },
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
    awakening: { name: '掠奪冰甲', desc: '第四章 2★ 覺醒：開戰直接奪取敵全體 50% 護盾加至自身' },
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
    awakening: { name: '六翼庇護', desc: '第四章 2★ 覺醒：替召喚師抵擋一次致命傷並保留 1 HP（每戰 1 次）' },
    skills: [
      { name: '審判黑羽斬', desc: '【全體】黑金聖槍橫掃敵全場＋穿透 Boss 10 傷' },
      { name: '雙翼黑焰灼燒', desc: '【全體】黑焰羽毛灑落全場＋敵全體流血並降攻 15%' },
      { name: '🌟 血月天罰・六翼隕滅', desc: '【全體】黑金天罰光柱貫穿全場＋重創 Boss 24 傷＋全隊 +12 盾' }
    ]
  },

  leviathan: {
    id: 'leviathan', tier: 3, icon: '🐋', name: '海淵利維坦', color: '#0d9488', accent: '#5eead4',
    hp: 80, atk: 34, shield: 20, isAoe: true, special: 'leviathan', trait: '全場大招：暗潮→漩渦→🌊滅世海嘯',
    rigStyle: 'dragon',
    sprite: 'assets/chibi/leviathan.png',
    parts: makeChibiParts('leviathan'),
    awakening: { name: '深海高壓', desc: '第四章 2★ 覺醒：本輪每擊發 1 顆子彈（含潮汐神彈），大招傷害額外 +12%' },
    skills: [
      { name: '暗潮巨浪', desc: '【全體】深海巨浪橫掃敵全場＋削弱敵全體護盾' },
      { name: '深淵漩渦吞噬', desc: '【全體】漩渦撕裂敵全場＋穿透 Boss 16 傷' },
      { name: '🌊 滅世海嘯・歸墟', desc: '【全體】海嘯清光敵方全體護盾＋重創 Boss 26 傷＋全隊 +14 盾' }
    ]
  },

  // ===== v21.0 稱號限定特殊召喚獸（T1 / T2 / T3）=====
  ash_hound: {
    id: 'ash_hound', tier: 1, icon: '🔥', name: '灰燼幽犬・六膛獵手', color: '#f97316', accent: '#fde68a',
    hp: 46, atk: 18, shield: 10, special: 'ash_hound', titleExclusive: true,
    trait: '🏅稱號限定：破盾穿甲＋空彈愈多攻愈狂',
    rigStyle: 'beast',
    sprite: 'assets/chibi/ash_hound.png',
    parts: makeChibiParts('ash_hound'),
    awakening: { name: '六膛追獵', desc: '第四章 2★ 覺醒：每次開出空彈，本戰永久獲得 +12% 破甲攻勢' },
    skills: [
      { name: '灰燼破盾爪', desc: '高速撕裂單體，對護盾目標傷害 +60% 並附加灼燒' },
      { name: '雙肩六膛齊射', desc: '擊碎護盾並對主目標＋隨機 1 敵射出雙發穿透火彈' },
      { name: '🔥 焚城獵魂六連擊', desc: '清光主目標護盾＋按本輪空彈數連射穿透火彈＋全隊 +10 盾' }
    ]
  },

  eclipse_automaton: {
    id: 'eclipse_automaton', tier: 2, icon: '⚙️', name: '日蝕左輪魔偶・零號', color: '#eab308', accent: '#fef08a',
    hp: 62, atk: 24, shield: 16, special: 'eclipse_automaton', titleExclusive: true,
    trait: '🏅稱號限定：空彈充能→開戰穿透連射',
    rigStyle: 'heavy',
    sprite: 'assets/chibi/eclipse_automaton.png',
    parts: makeChibiParts('eclipse_automaton'),
    awakening: { name: '零號超頻', desc: '第四章 2★ 覺醒：開戰直接依本輪空彈次數追加等量真實流彈' },
    skills: [
      { name: '日蝕雙槍點射', desc: '雙臂左輪連射 2 發高穿光彈，命中附帶 8 點真實傷害' },
      { name: '核心彈巢過載', desc: '消耗充能連射 3 發穿透光彈，貫穿護盾直擊敵方前排' },
      { name: '⚙️ 終焉日蝕彈幕', desc: '【全體】雙臂砲火覆蓋全場＋每發空彈額外追加穿透 Boss 傷害' }
    ]
  },

  pale_arbiter: {
    id: 'pale_arbiter', tier: 3, icon: '🌌', name: '蒼白守衡者・星塵遺影', color: '#2dd4bf', accent: '#fde68a',
    hp: 86, atk: 36, shield: 24, isAoe: true, special: 'pale_arbiter', titleExclusive: true,
    trait: '🏅稱號限定：舊神入隊・全體星塵盾＋雙魔增幅',
    rigStyle: 'dragon',
    sprite: 'assets/chibi/pale_arbiter.png',
    parts: makeChibiParts('pale_arbiter'),
    awakening: { name: '星塵天平', desc: '第四章 2★ 覺醒：開戰全隊 +18 護盾，且本戰雙魔合擊傷害額外 +30%' },
    skills: [
      { name: '極光衡斷槍', desc: '【全體】青金槍芒橫掃敵全場＋全隊 +14 護盾' },
      { name: '星塵審判降臨', desc: '【全體】極光星雨貫穿敵全場＋穿透 Boss 18 傷＋回復召喚師 10 HP' },
      { name: '🌌 蒼白終律・萬象歸衡', desc: '【全體】青金審判光柱無視護盾重創全場＋Boss 28 真傷＋全隊 +22 盾' }
    ]
  },

  // ===== 中實彈血祭反噬怪 =====
  blood: {
    id: 'blood', tier: 0, icon: '👹', name: '血刃小鬼', color: '#f43f5e', accent: '#fda4af',
    hp: 26, atk: 22, shield: 0, trait: '★升星：突刺→嗜血→血怒自爆',
    rigStyle: 'imp',
    sprite: 'assets/chibi/blood.png',
    parts: makeChibiParts('blood'),
    awakening: { name: '血債血償', desc: '第四章 2★ 覺醒：攻擊力 +35%，陣亡時對敵 Boss 造成等量反噬傷' },
    skills: [
      { name: '血祭突刺', desc: '高攻直衝單體' },
      { name: '嗜血連斬', desc: '攻擊已受傷敵怪時傷害 +30%' },
      { name: '血怒自爆', desc: '高攻狂斬 +35%＋陣亡時對敵方召喚師造成等量反噬傷' }
    ]
  }
};

export const TIER_POOLS = [
  ['golem', 'wolf', 'slime', 'frost_guard', 'clockwork_knight', 'abyss_anchor', 'ash_hound'],
  ['vampire', 'archer', 'bomber', 'ice_inquisitor', 'crimson_nun', 'abyss_jelly', 'eclipse_automaton'],
  ['dragon', 'titan', 'reaper', 'permafrost_mech', 'fallen_seraph', 'leviathan', 'pale_arbiter']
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
