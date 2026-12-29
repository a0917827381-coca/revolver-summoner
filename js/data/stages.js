// 〈第一卷：六膛鎮魂場〉6 戰對手（含克蘇魯暗黑肖像與即時台詞）＋ 每戰公平祭壇異變詞綴

export const STAGES = [
  {
    name: '鐵膽牛仔・阿傑',
    icon: '🤠',
    avatarImg: 'assets/avatars/enemy_1.jpg',
    summonerSprite: 'assets/sprites/summoners/enemy_1.png',
    hp: 115,
    aiGreed: 0.26,
    roster: ['wolf', 'archer', 'dragon'],
    quotes: {
      intro: '「只敢開一槍的膽小鬼，連門票都贏不回去！」',
      onPlayerTier3: '「喂喂！你居然真的敢開第三槍叫古龍？！」',
      onPlayerBang: '「哈哈！噬魂彈的反噬滋味不好受吧！」',
      onSelfBang: '「可惡…手氣真背，血靈給我衝！」'
    }
  },
  {
    name: '鋼鐵馴獸師・老黑',
    icon: '🛡️',
    avatarImg: 'assets/avatars/enemy_2.jpg',
    summonerSprite: 'assets/sprites/summoners/enemy_2.png',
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
    summonerSprite: 'assets/sprites/summoners/enemy_3.png',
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
    summonerSprite: 'assets/sprites/summoners/enemy_4.png',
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
    summonerSprite: 'assets/sprites/summoners/enemy_5.png',
    hp: 295,
    aiGreed: 0.62,
    roster: ['wolf', 'bomber', 'reaper'],
    quotes: {
      intro: '「我曾和你一樣想贏回自由…直到我看見主桌底下的祭壇。」',
      onPlayerTier3: '「停手吧！你每次扣扳機都在替大莊家充能！」',
      onPlayerBang: '「放棄吧，沒人能全身而退。」',
      onSelfBang: '「唔…這股餘燼還在燃燒…」'
    }
  },
  {
    name: '【最終Boss】黃金大莊家',
    icon: '👑',
    avatarImg: 'assets/avatars/enemy_6.jpg',
    summonerSprite: 'assets/sprites/summoners/enemy_6.png',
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
    summonerSprite: 'assets/sprites/summoners/enemy_ch2_1.png',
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
    summonerSprite: 'assets/sprites/summoners/enemy_ch2_2.png',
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
    summonerSprite: 'assets/sprites/summoners/enemy_ch2_3.png',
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
    summonerSprite: 'assets/sprites/summoners/enemy_ch2_4.png',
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
    summonerSprite: 'assets/sprites/summoners/enemy_ch2_5.png',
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
    summonerSprite: 'assets/sprites/summoners/enemy_ch2_6.png',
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
    desc: '發動「射敵」命中實彈時，額外回復 +15 HP'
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

// ===== 第三章〈猩紅鐘樓・三彈終審〉6 戰 Boss 與專屬詞綴 =====
export const STAGES_CH3 = [
  {
    name: '敲鐘傀儡・多米尼克',
    icon: '🔔',
    avatarImg: 'assets/avatars/ch3_enemy_1.jpg',
    summonerSprite: 'assets/sprites/summoners/ch3_enemy_1.png',
    hp: 220,
    aiGreed: 0.42,
    roster: ['clockwork_knight', 'archer', 'titan'],
    quotes: {
      intro: '「鐺——三發實彈已入膛。膽敢踏入鐘樓者，先聽喪鐘三響！」',
      onPlayerTier3: '「齒輪都在哀鳴…三彈局裡你竟敢連開三槍？！」',
      onPlayerBang: '「鐺——審判已下，你的靈魂歸齒輪所有。」',
      onSelfBang: '「嘎吱…青銅外殼竟裂開了！」'
    }
  },
  {
    name: '血淚修女・維羅妮卡',
    icon: '🩸',
    avatarImg: 'assets/avatars/ch3_enemy_2.jpg',
    summonerSprite: 'assets/sprites/summoners/ch3_enemy_2.png',
    hp: 265,
    aiGreed: 0.48,
    roster: ['golem', 'crimson_nun', 'vampire'],
    quotes: {
      intro: '「可憐的旅人，把左輪放下吧……讓我用血淚替你洗淨罪孽。」',
      onPlayerTier3: '「主啊…這名賭徒眼中毫無畏懼！」',
      onPlayerBang: '「願這發實彈帶你安息於血月之下。」',
      onSelfBang: '「嗚…連我也逃不過三彈的試煉嗎…」'
    }
  },
  {
    name: '齒輪處刑人・莫德雷德',
    icon: '⚙️',
    avatarImg: 'assets/avatars/ch3_enemy_3.jpg',
    summonerSprite: 'assets/sprites/summoners/ch3_enemy_3.png',
    hp: 315,
    aiGreed: 0.54,
    roster: ['clockwork_knight', 'wolf', 'reaper'],
    quotes: {
      intro: '「每一個在極寒列車上僥倖生還的人，最後都會在這裡被剪斷時針。」',
      onPlayerTier3: '「好快的決斷！你的心跳比鐘擺還穩！」',
      onPlayerBang: '「時辰已到，處刑完畢。」',
      onSelfBang: '「哼！一點廢鐵火花罷了！」'
    }
  },
  {
    name: '猩紅魅影・塞壬',
    icon: '🎭',
    avatarImg: 'assets/avatars/ch3_enemy_4.jpg',
    summonerSprite: 'assets/sprites/summoners/ch3_enemy_4.png',
    hp: 365,
    aiGreed: 0.58,
    roster: ['crimson_nun', 'bomber', 'reaper'],
    quotes: {
      intro: '「歡迎來到午夜最終幕！三空三實，每一聲槍響都是最美的詠嘆調。」',
      onPlayerTier3: '「太精彩了！全場觀眾都在為你的瘋狂起立鼓掌！」',
      onPlayerBang: '「謝幕囉，親愛的召喚師～」',
      onSelfBang: '「哎呀，面具被硝煙燻黑了呢！」'
    }
  },
  {
    name: '墮落審判翼・路西法爾',
    icon: '🌟',
    avatarImg: 'assets/avatars/ch3_enemy_5.jpg',
    summonerSprite: 'assets/sprites/summoners/ch3_enemy_5.png',
    hp: 420,
    aiGreed: 0.62,
    roster: ['clockwork_knight', 'crimson_nun', 'fallen_seraph'],
    quotes: {
      intro: '「跨過極寒來到鐘樓頂層……就讓我用六翼黑焰稱量你的靈魂！」',
      onPlayerTier3: '「竟然在三彈絕境喚出王牌……你確實配見大主教！」',
      onPlayerBang: '「凡人終究會折翼於血月之前。」',
      onSelfBang: '「唔…這把左輪的因果竟凌駕於天罰之上！」'
    }
  },
  {
    name: '【第三章終極Boss】鐘樓大主教・索倫',
    icon: '👑',
    avatarImg: 'assets/avatars/ch3_enemy_6.jpg',
    summonerSprite: 'assets/sprites/summoners/ch3_enemy_6.png',
    hp: 490,
    aiGreed: 0.65,
    roster: ['clockwork_knight', 'crimson_nun', 'fallen_seraph'],
    quotes: {
      intro: '「六膛鎮魂場、極寒列車、猩紅鐘樓……皆是吾手鑄成的靈魂篩網。扣下扳機吧，終審開始！」',
      onPlayerTier3: '「不可思議……你在三顆實彈的凝視下，反而燃起比血月更耀眼的餘燼！」',
      onPlayerBang: '「歸位吧，你將成為鐘樓最完美的最後一枚齒輪。」',
      onSelfBang: '「不可能！！身為規則制定者，吾竟也會被三彈吞噬？！」'
    }
  }
];

export const CH3_AFFIXES = [
  {
    id: 'belfry_toll',
    name: '喪鐘迴響',
    icon: '🔔',
    desc: '每輪首發空彈為開槍者回復 +12 HP 並召喚怪 +12 護盾'
  },
  {
    id: 'blood_eclipse',
    name: '血月終審',
    icon: '🌘',
    desc: '實彈率 ≥ 50% 開出空彈，召喚怪直接 +1★ 且額外 +1 餘燼'
  },
  {
    id: 'clockwork_accel',
    name: '齒輪超頻',
    icon: '⚙️',
    desc: '第 2 槍與第 3 槍召喚出的怪獸攻擊力額外 +20%'
  },
  {
    id: 'blood_moon',
    name: '猩紅反噬',
    icon: '🩸',
    desc: '中實彈反噬給對手的血刃小鬼攻血 1.8 倍'
  }
];

export function getStagesForChapter(ch) {
  if (ch === 3) return STAGES_CH3;
  return ch === 2 ? STAGES_CH2 : STAGES;
}

export function getAffixesForChapter(ch) {
  if (ch === 3) return CH3_AFFIXES;
  return ch === 2 ? CH2_AFFIXES : ALTAR_AFFIXES;
}
