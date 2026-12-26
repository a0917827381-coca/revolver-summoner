// 〈第一卷：六膛鎮魂場〉6 戰對手（含克蘇魯暗黑肖像與即時台詞）＋ 每戰公平祭壇異變詞綴

export const STAGES = [
  {
    name: '鐵膽牛仔・阿傑',
    icon: '🤠',
    avatarImg: 'assets/avatars/enemy_1.jpg',
    hp: 140,
    aiGreed: 0.35,
    roster: ['wolf', 'archer', 'dragon'],
    quotes: {
      intro: '「只敢開一槍的膽小鬼，連門票都贏不回去！」',
      onPlayerTier3: '「喂喂！你居然真的敢開第三槍叫古龍？！」',
      onPlayerBang: '「哈哈！噬魂彈吻上你的額頭了吧！」',
      onSelfBang: '「可惡…手氣真背，血靈給我衝！」'
    }
  },
  {
    name: '鋼鐵馴獸師・老黑',
    icon: '🛡️',
    avatarImg: 'assets/avatars/enemy_2.jpg',
    hp: 175,
    aiGreed: 0.42,
    roster: ['golem', 'bomber', 'titan'],
    quotes: {
      intro: '「在底層酒館活下來的人，靠的不是運氣，是硬骨頭。」',
      onPlayerTier3: '「好膽色…這才像個真正的左輪召喚師。」',
      onPlayerBang: '「記住這股反噬的痛，下次才不會手軟。」',
      onSelfBang: '「哼，一點皮肉傷而已！」'
    }
  },
  {
    name: '猩紅獵手・凱恩',
    icon: '👹',
    avatarImg: 'assets/avatars/enemy_3.jpg',
    hp: 210,
    aiGreed: 0.52,
    roster: ['slime', 'vampire', 'reaper'],
    quotes: {
      intro: '「內環的規矩很簡單：贏了往樓上走，輸了把靈魂留下。」',
      onPlayerTier3: '「裂縫撕得這麼大…你瘋了嗎？！」',
      onPlayerBang: '「鮮血的味道真香啊，血祭吧！」',
      onSelfBang: '「嘖！大莊家可沒說這把槍這麼愛咬人！」'
    }
  },
  {
    name: '狂沙戰將・巴魯',
    icon: '🦁',
    avatarImg: 'assets/avatars/enemy_4.jpg',
    hp: 250,
    aiGreed: 0.56,
    roster: ['golem', 'archer', 'dragon'],
    quotes: {
      intro: '「別想在這張桌上耍花招，用你的命跟我正面換怪！」',
      onPlayerTier3: '「痛快！這才配當我的對手！」',
      onPlayerBang: '「這就是貪心的代價！」',
      onSelfBang: '「哈哈哈！連子彈都擋不住老子！」'
    }
  },
  {
    name: '煉獄召喚師・維恩',
    icon: '😈',
    avatarImg: 'assets/avatars/enemy_5.jpg',
    hp: 295,
    aiGreed: 0.62,
    roster: ['wolf', 'bomber', 'reaper'],
    quotes: {
      intro: '「我曾和你一樣想贏回自由…直到我看見主桌底下的祭壇。」',
      onPlayerTier3: '「停手吧！你每次扣板機都在替大莊家充能！」',
      onPlayerBang: '「放棄吧，沒人能全身而退。」',
      onSelfBang: '「唔…這股餘燼還在燃燒…」'
    }
  },
  {
    name: '【最終Boss】黃金大莊家',
    icon: '👑',
    avatarImg: 'assets/avatars/enemy_6.jpg',
    hp: 360,
    aiGreed: 0.66,
    roster: ['golem', 'vampire', 'dragon'],
    quotes: {
      intro: '「歡迎回到主桌。這把槍裡裝的不是子彈，是你典當給我的名字。」',
      onPlayerTier3: '「美妙的瀕死餘燼！再開一槍吧，古神正在聆聽！」',
      onPlayerBang: '「太可惜了，你的靈魂依然歸這座鎮魂場所有。」',
      onSelfBang: '「不可能…這把槍竟然會反噬它的主人？！」'
    }
  }
];

export const ALTAR_AFFIXES = [
  {
    id: 'blood_moon',
    name: '血月祭壇',
    icon: '🩸',
    desc: '中實彈反噬給對手的狂暴血靈攻血 1.8 倍'
  },
  {
    id: 'brink_grace',
    name: '絕境恩賜',
    icon: '⚡',
    desc: '實彈率 ≥ 50% 時開出空彈，召喚怪直接 +1★'
  },
  {
    id: 'abyss_echo',
    name: '深淵回響',
    icon: '🕯️',
    desc: '每輪首發空彈為開槍者回復 +8 HP'
  },
  {
    id: 'iron_oath',
    name: '古神庇護',
    icon: '🛡️',
    desc: '第 2 槍召喚出的怪獸額外獲得 +14 護盾'
  }
];

// ===== 第二章〈極寒列車・雙彈清算〉6 節車廂 Boss 與專屬詞綴 =====
export const STAGES_CH2 = [
  {
    name: '凍傷檢票員・哈克',
    icon: '🎫',
    avatarImg: 'assets/avatars/enemy_ch2_1.jpg',
    hp: 170,
    aiGreed: 0.40,
    roster: ['frost_guard', 'archer', 'wolf'],
    quotes: {
      intro: '「沒買票？那就在雙彈左輪上拿命補票吧，逃票客！」',
      onPlayerTier3: '「瘋子！兩顆實彈你還敢連開第三槍？！」',
      onPlayerBang: '「喀嚓！車票剪好了，下一站是停屍間。」',
      onSelfBang: '「呃啊…我的手指凍僵了才誤觸扳機！」'
    }
  },
  {
    name: '霜刃流浪漢・艾琳',
    icon: '❄️',
    avatarImg: 'assets/avatars/enemy_ch2_2.jpg',
    hp: 210,
    aiGreed: 0.52,
    roster: ['wolf', 'ice_inquisitor', 'frost_guard'],
    quotes: {
      intro: '「別只開一槍就縮手，這節車廂裡怕冷的人全都凍成冰雕了。」',
      onPlayerTier3: '「哈哈！這股槍火的熱度真讓人懷念！」',
      onPlayerBang: '「至少這發實彈能讓你的血稍微熱一點。」',
      onSelfBang: '「嘖，運氣真差…但我還沒冷掉呢！」'
    }
  },
  {
    name: '血宴主廚・莫里斯',
    icon: '🔪',
    avatarImg: 'assets/avatars/enemy_ch2_3.jpg',
    hp: 250,
    aiGreed: 0.46,
    roster: ['frost_guard', 'bomber', 'reaper'],
    quotes: {
      intro: '「歡迎光臨餐車！新鮮的瀕死餘燼，正好拿來燉湯。」',
      onPlayerTier3: '「哦呀，好濃郁的焦香…這塊肉很有嚼勁！」',
      onPlayerBang: '「血花濺得真漂亮，該送進冷凍庫熟成囉！」',
      onSelfBang: '「可惡！居然把高湯灑在自己圍裙上！」'
    }
  },
  {
    name: '焦炭火夫・巴爾',
    icon: '🔥',
    avatarImg: 'assets/avatars/enemy_ch2_4.jpg',
    hp: 295,
    aiGreed: 0.58,
    roster: ['frost_guard', 'ice_inquisitor', 'permafrost_mech'],
    quotes: {
      intro: '「鍋爐快熄火了！把你的膽量塞進槍膛，替列車添柴吧！」',
      onPlayerTier3: '「就是這把火！！讓整節鍋爐車廂燒起來！」',
      onPlayerBang: '「噗哈哈！燒焦的味道比煤炭還香！」',
      onSelfBang: '「咳咳…鍋爐超壓反噬了！」'
    }
  },
  {
    name: '蒼白伯爵夫人・薇拉',
    icon: '👑',
    avatarImg: 'assets/avatars/enemy_ch2_5.jpg',
    hp: 340,
    aiGreed: 0.55,
    roster: ['frost_guard', 'ice_inquisitor', 'vampire'],
    quotes: {
      intro: '「黃金大莊家只是看門狗。雙彈清算的規則，可是我親手訂下的。」',
      onPlayerTier3: '「令人愉悅的狂妄……讓我看看你能撐幾輪。」',
      onPlayerBang: '「優雅的退場。你的餘燼我收下了。」',
      onSelfBang: '「放肆！這把銀槍怎敢弄髒我的冰紗？！」'
    }
  },
  {
    name: '【第二章Boss】冰棺列車長・克羅諾斯',
    icon: '🚂',
    avatarImg: 'assets/avatars/enemy_ch2_6.jpg',
    hp: 410,
    aiGreed: 0.62,
    roster: ['frost_guard', 'ice_inquisitor', 'permafrost_mech'],
    quotes: {
      intro: '「終點站到了，無名召喚師。兩顆實彈，一顆送你上路，一顆獻給冰棺古神。」',
      onPlayerTier3: '「齒輪都在震顫……你的瘋狂竟能融化永凍的時針！」',
      onPlayerBang: '「時間靜止了。成為列車永遠的燃料吧。」',
      onSelfBang: '「不可能…永凍齒輪竟然出現了裂痕？！」'
    }
  }
];

export const CH2_AFFIXES = [
  {
    id: 'blizzard_car',
    name: '暴風雪車廂',
    icon: '❄️',
    desc: '每輪開局雙方最前排怪獸凍傷（本輪 -25% 攻）'
  },
  {
    id: 'boiler_overdrive',
    name: '鍋爐超載車廂',
    icon: '🔥',
    desc: '發動賭命三連且生還，額外回復 +15 HP'
  },
  {
    id: 'ice_mirror_car',
    name: '冰鏡車廂',
    icon: '🪞',
    desc: '每輪首發空彈為召喚怪額外附加 +16 護盾'
  },
  {
    id: 'brink_grace',
    name: '雙彈失壓車廂',
    icon: '⚡',
    desc: '實彈率 ≥ 50% 時開出空彈，召喚怪直接 +1★'
  }
];

export function getStagesForChapter(ch) {
  return ch === 2 ? STAGES_CH2 : STAGES;
}

export function getAffixesForChapter(ch) {
  return ch === 2 ? CH2_AFFIXES : ALTAR_AFFIXES;
}
