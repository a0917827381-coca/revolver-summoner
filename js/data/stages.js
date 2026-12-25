// 〈第一卷：六膛鎮魂場〉6 戰對手（含克蘇魯暗黑肖像與即時台詞）＋ 每戰公平祭壇異變詞綴

export const STAGES = [
  {
    name: '鐵膽牛仔・阿傑',
    icon: '🤠',
    avatarImg: 'assets/avatars/enemy_1.jpg',
    hp: 75,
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
    hp: 95,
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
    hp: 115,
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
    hp: 140,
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
    hp: 165,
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
    hp: 210,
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
    desc: '雙方中實彈血祭出的狂暴血靈攻血 1.8 倍'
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
