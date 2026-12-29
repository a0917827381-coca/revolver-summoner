// 第四章〈深海沉城・潮汐暗湧〉熱插拔章節模組（v18.0）
// 特色：3 空 3 實＋空槍額外充能＋解鎖「深淵改膛（萬能潮汐神彈）」＋全體 19 隻召喚獸「2★ 覺醒專屬被動（全章沿用）」

import { state, saveMeta } from '../../core/state.js?v=18.10';

const P = {
  player: 'assets/portraits/player_ch4.png',
  e1: 'assets/portraits/ch4_enemy_1.png',
  e2: 'assets/portraits/ch4_enemy_2.png',
  e3: 'assets/portraits/ch4_enemy_3.png',
  e4: 'assets/portraits/ch4_enemy_4.png',
  e5: 'assets/portraits/ch4_enemy_5.png',
  e6: 'assets/portraits/ch4_enemy_6.png'
};

const fx = {
  ember1: () => { state.embers = Math.min(3, (state.embers || 0) + 1); return '瀕死餘燼 +1'; },
  heal12: () => { state.playerHp = Math.min(state.playerMaxHp, state.playerHp + 12); return '回復 +12 HP'; },
  souls15: () => { state.meta.souls += 15; saveMeta(); return '鎮魂幣 +15 🕯️'; }
};

export const STAGES_CH4 = [
  {
    name: '溺光燈塔守・歐文',
    icon: '🏮',
    avatarImg: 'assets/avatars/ch4_enemy_1.jpg',
    summonerSprite: 'assets/sprites/summoners/ch4_enemy_1.png',
    hp: 310,
    aiGreed: 0.48,
    roster: ['abyss_anchor', 'archer', 'titan'],
    quotes: {
      intro: '「海蝕棧橋的提燈亮了……既然活著穿過猩紅鐘樓，就先試試深海的『深淵改膛』吧！」',
      onPlayerTier3: '「好狠的算牌……你連海溝裡的暗流都看透了嗎？！」',
      onPlayerBang: '「潮水會替你收屍，旅人。」',
      onSelfBang: '「咳……提燈裡的幽火竟被你打滅了！」'
    }
  },
  {
    name: '珊瑚收藏家・瑪麗',
    icon: '🪸',
    avatarImg: 'assets/avatars/ch4_enemy_2.jpg',
    summonerSprite: 'assets/sprites/summoners/ch4_enemy_2.png',
    hp: 365,
    aiGreed: 0.52,
    roster: ['abyss_anchor', 'abyss_jelly', 'vampire'],
    quotes: {
      intro: '「多麼漂亮的眼神……輸給我的人，都會長出永不枯萎的血珊瑚喔。」',
      onPlayerTier3: '「討厭！我的珊瑚展廳被你的怪獸砸碎了！」',
      onPlayerBang: '「別掙扎了，成為我最美的藏品吧。」',
      onSelfBang: '「呀！我的珍珠面紗被硝煙燻黑了！」'
    }
  },
  {
    name: '利維坦船長・亞哈',
    icon: '⚓',
    avatarImg: 'assets/avatars/ch4_enemy_3.jpg',
    summonerSprite: 'assets/sprites/summoners/ch4_enemy_3.png',
    hp: 420,
    aiGreed: 0.56,
    roster: ['abyss_anchor', 'wolf', 'leviathan'],
    quotes: {
      intro: '「無名小子！全大陸七座賭城抽乾的餘燼全沉在這片海溝——敢上我的甲板就拿命來換！」',
      onPlayerTier3: '「哈哈哈！好久沒遇到敢跟海淵利維坦對轟的瘋子了！」',
      onPlayerBang: '「魚叉貫穿！這就是深海的規矩！」',
      onSelfBang: '「啐！老子的船骨還硬著呢！」'
    }
  },
  {
    name: '深淵歌姬・蘿蕾萊',
    icon: '🐚',
    avatarImg: 'assets/avatars/ch4_enemy_4.jpg',
    summonerSprite: 'assets/sprites/summoners/ch4_enemy_4.png',
    hp: 475,
    aiGreed: 0.60,
    roster: ['abyss_jelly', 'crimson_nun', 'reaper'],
    quotes: {
      intro: '「聽見這首泡沫詠嘆調了嗎？在深海裡，越猶豫的人溺得越快……」',
      onPlayerTier3: '「你的怪獸竟然覺醒了深淵之力……真是失禮的聽眾呢。」',
      onPlayerBang: '「在歌聲裡安靜沉睡吧。」',
      onSelfBang: '「唔……貝殼面具裂開了！」'
    }
  },
  {
    name: '潮汐審判官・海德',
    icon: '🔱',
    avatarImg: 'assets/avatars/ch4_enemy_5.jpg',
    summonerSprite: 'assets/sprites/summoners/ch4_enemy_5.png',
    hp: 535,
    aiGreed: 0.64,
    roster: ['abyss_anchor', 'abyss_jelly', 'leviathan'],
    quotes: {
      intro: '「大聖堂已沉入海淵千年。凡觸碰源頭者，皆須受潮汐三叉戟審判！」',
      onPlayerTier3: '「連潮汐神彈與 2★ 覺醒都駕馭得如此純熟……你果然是荷官等待之人！」',
      onPlayerBang: '「潮汐已定，罪人伏法。」',
      onSelfBang: '「不可能……潮汐時鐘竟然倒轉了？！」'
    }
  },
  {
    name: '【第四章終極Boss】無臉真身・深淵荷官',
    icon: '🌊',
    avatarImg: 'assets/avatars/ch4_enemy_6.jpg',
    summonerSprite: 'assets/sprites/summoners/ch4_enemy_6.png',
    hp: 620,
    aiGreed: 0.68,
    roster: ['abyss_anchor', 'abyss_jelly', 'leviathan'],
    quotes: {
      intro: '「歡迎回到最初的賭桌，無名召喚師。六膛、極寒、鐘樓……一切都只是為了把你引到我面前。」',
      onPlayerTier3: '「哈哈哈哈！對，就是這股連舊神都能吞噬的餘燼！再多燒一點吧！」',
      onPlayerBang: '「面具之下沒有名字——你很快也會明白的。」',
      onSelfBang: '「瓷面碎裂了……原來你真的能擊穿深淵本身嗎？！」'
    }
  }
];

export const CH4_AFFIXES = [
  {
    id: 'abyss_tide',
    name: '漲潮高壓',
    icon: '🌊',
    desc: '本戰開局直接獲得 +1 顆餘燼，加速發動「深淵改膛」裝填萬能潮彈'
  },
  {
    id: 'phosphor_surge',
    name: '磷光覺醒',
    icon: '🪼',
    desc: '2★ 召喚獸覺醒被動全數生效（全章沿用），且空彈召怪附帶 +10 護盾'
  },
  {
    id: 'abyss_undertow',
    name: '沉淵暗流',
    icon: '⚓',
    desc: '實彈率 ≥ 50% 時開出空彈，召喚怪直接 +1★ 且回復 +10 HP'
  },
  {
    id: 'trench_echo',
    name: '海溝迴響',
    icon: '🔱',
    desc: '每輪第 2 槍與第 3 槍召喚出的怪獸攻擊力額外 +22%'
  }
];

export const STORY_ORDER_CH4 = [
  'ch4_prologue',
  'ch4_stage1_clear',
  'ch4_stage2_clear',
  'ch4_midAct',
  'ch4_stage4_clear',
  'ch4_stage5_clear',
  'ch4_ending'
];

export const STORY_SCENES_CH4 = {
  ch4_prologue: {
    id: 'ch4_prologue',
    unlockHint: '進入第四章〈深海沉城〉自動解鎖',
    tag: '第四章・序幕 · 深海海溝',
    title: '深海沉城・潮汐暗湧',
    bg: 'assets/bg/story_ch4_abyss.jpg',
    btn: '🌊 踏入沉城棧橋（第 1 戰）',
    beats: [
      {
        side: 'narrator',
        text: '血色日蝕崩碎的瞬間，整片海面裂開一道碧綠雷光峽谷——七座賭城抽乾大陸餘燼的終點，正從漆黑海底緩緩浮升。'
      },
      {
        side: 'left',
        speaker: '溺光燈塔守・歐文',
        portrait: P.e1,
        text: '「歡迎來到七座賭城的源頭——最初的賭城『深海沉城』。在這裡，你的召喚獸升上 2★ 就會覺醒專屬被動——而你也能消耗 2 顆餘燼發動『深淵改膛』，把當前子彈鍛成萬能潮汐神彈！」'
      },
      {
        side: 'right',
        speaker: '你',
        portrait: P.player,
        text: '（海霧纏上左輪槍管，浮現幽青咒文——既然大枯竭的源頭就在海底，那就連同深海一起掀翻。）'
      }
    ],
    choices: [
      {
        label: '「正想試試這招『深淵改膛』。」',
        rewardTag: '+1 餘燼（加速改膛）',
        effect: fx.ember1,
        reply: [
          { side: 'left', speaker: '溺光燈塔守・歐文', portrait: P.e1, text: '「呵……好膽色！就讓我看看你怎麼在三顆實彈裡算穿海潮！」' }
        ]
      },
      {
        label: '「先收下海溝裡的沉船籌碼。」',
        rewardTag: '+15 🕯️ 鎮魂幣',
        effect: fx.souls15,
        reply: [
          { side: 'left', speaker: '溺光燈塔守・歐文', portrait: P.e1, text: '「拿去吧，前面展廳裡那個瘋女人可不會手下留情。」' }
        ]
      }
    ]
  },

  ch4_stage1_clear: {
    id: 'ch4_stage1_clear',
    unlockHint: '擊敗第四章第 1 戰【溺光燈塔守・歐文】解鎖',
    tag: '第四章・第 1 戰後 · 海蝕棧橋',
    title: '熄滅的溺光提燈',
    bg: 'assets/bg/story_ch4_abyss.jpg',
    btn: '前往沉沒展廳',
    beats: [
      {
        side: 'left',
        speaker: '溺光燈塔守・歐文',
        portrait: P.e1,
        text: '「提燈熄了……聽好，沉城裡所有人都認得你腰間那把左輪。那本來就是從大聖堂核心偷出去的東西。」'
      }
    ],
    choices: [
      {
        label: '「偷出去的？把話說清楚。」',
        rewardTag: '+1 餘燼',
        effect: fx.ember1,
        reply: [
          { side: 'left', speaker: '溺光燈塔守・歐文', portrait: P.e1, text: '「去問亞哈船長吧……我只是個看門的。」' }
        ]
      },
      {
        label: '「先整頓氣息，繼續深入。」',
        rewardTag: '+12 HP',
        effect: fx.heal12,
        reply: [
          { side: 'right', speaker: '你', portrait: P.player, text: '（你跨過溺水石橋，推開長滿血珊瑚的展廳大門。）' }
        ]
      }
    ]
  },

  ch4_stage2_clear: {
    id: 'ch4_stage2_clear',
    unlockHint: '擊敗第四章第 2 戰【珊瑚收藏家・瑪麗】解鎖',
    tag: '第四章・第 2 戰後 · 沉沒展廳',
    title: '活體珊瑚的密語',
    bg: 'assets/bg/story_ch4_abyss.jpg',
    btn: '登上斷裂甲板',
    beats: [
      {
        side: 'left',
        speaker: '珊瑚收藏家・瑪麗',
        portrait: P.e2,
        text: '「我的收藏全碎了……不過無所謂，前面斷裂甲板上的利維坦船長，會把你連人帶槍拖進海底！」'
      }
    ],
    choices: [
      {
        label: '「那就連利維坦一起馴服。」',
        rewardTag: '+1 餘燼',
        effect: fx.ember1,
        reply: [
          { side: 'right', speaker: '你', portrait: P.player, text: '（深海傳來低沉鯨鳴，甲板在碧綠雷光下劇烈震顫。）' }
        ]
      },
      {
        label: '「搜刮展櫃裡的鎮魂幣。」',
        rewardTag: '+15 🕯️',
        effect: fx.souls15,
        reply: [
          { side: 'left', speaker: '珊瑚收藏家・瑪麗', portrait: P.e2, text: '「粗魯的傢伙……海溝深處可沒人會原諒你。」' }
        ]
      }
    ]
  },

  ch4_midAct: {
    id: 'ch4_midAct',
    unlockHint: '擊敗第四章第 3 戰【利維坦船長・亞哈】解鎖',
    tag: '第四章・中幕轉折 · 沉船真相',
    title: '無臉荷官的真面目',
    bg: 'assets/bg/story_ch4_abyss.jpg',
    btn: '闖入泡沫歌劇院',
    beats: [
      {
        side: 'left',
        speaker: '利維坦船長・亞哈',
        portrait: P.e3,
        text: '「哈哈咳……打得痛快！告訴你吧，第一章把左輪交給你的『無臉荷官』，根本不是底層小卒——他就是沉城之主！」'
      },
      {
        side: 'narrator',
        text: '亞哈撕開航海圖，七座賭城的血線全部匯聚於眼前這座沉沒大聖堂——你一路上燃燒的每顆餘燼，都在為這場終局充能。'
      }
    ],
    choices: [
      {
        label: '「原來他一直在等我殺過來。」',
        rewardTag: '+1 餘燼',
        effect: fx.ember1,
        reply: [
          { side: 'right', speaker: '你', portrait: P.player, text: '（槍膛裡幽青魂焰暴漲——既然是設好的局，那就親手打碎他的瓷面具！）' }
        ]
      },
      {
        label: '「喝下船長的烈酒回復狀態。」',
        rewardTag: '+12 HP',
        effect: fx.heal12,
        reply: [
          { side: 'left', speaker: '利維坦船長・亞哈', portrait: P.e3, text: '「好酒量！去把那無臉怪物拉下王座吧！」' }
        ]
      }
    ]
  },

  ch4_stage4_clear: {
    id: 'ch4_stage4_clear',
    unlockHint: '擊敗第四章第 4 戰【深淵歌姬・蘿蕾萊】解鎖',
    tag: '第四章・第 4 戰後 · 泡沫歌劇院',
    title: '最後的安魂曲',
    bg: 'assets/bg/story_ch4_abyss.jpg',
    btn: '踏入淹水大聖堂',
    beats: [
      {
        side: 'left',
        speaker: '深淵歌姬・蘿蕾萊',
        portrait: P.e4,
        text: '「歌聲停了……穿過這道海潮拱門，潮汐審判官海德正守著荷官的最後一道門。」'
      }
    ],
    choices: [
      {
        label: '「審判官？照轟不誤。」',
        rewardTag: '+1 餘燼',
        effect: fx.ember1,
        reply: [
          { side: 'right', speaker: '你', portrait: P.player, text: '（你反手彈出空殼，邁步走進淹沒至腳踝的大聖堂。）' }
        ]
      },
      {
        label: '「穩住呼吸，回復體力。」',
        rewardTag: '+12 HP',
        effect: fx.heal12,
        reply: [
          { side: 'left', speaker: '深淵歌姬・蘿蕾萊', portrait: P.e4, text: '「願你的扳機比海潮更快……」' }
        ]
      }
    ]
  },

  ch4_stage5_clear: {
    id: 'ch4_stage5_clear',
    unlockHint: '擊敗第四章第 5 戰【潮汐審判官・海德】解鎖',
    tag: '第四章・最終戰前 · 沉城核心',
    title: '最初的賭桌',
    bg: 'assets/bg/story_ch4_abyss.jpg',
    btn: '🌊 決戰無臉真身・深淵荷官',
    beats: [
      {
        side: 'left',
        speaker: '潮汐審判官・海德',
        portrait: P.e5,
        text: '「潮汐時鐘停擺了……王座就在眼前，無臉荷官早已為你備好最後六發子彈。」'
      },
      {
        side: 'left',
        speaker: '無臉真身・深淵荷官',
        portrait: P.e6,
        text: '「好久不見，我最完美的賭徒。這一次，我們賭上整片大陸的魔力與名字——誰贏，誰就改寫世界規則。」'
      }
    ],
    choices: [
      {
        label: '「廢話少說，直接裝彈！」',
        rewardTag: '+1 餘燼',
        effect: fx.ember1,
        reply: [
          { side: 'left', speaker: '無臉真身・深淵荷官', portrait: P.e6, text: '「呵……跟第一天一模一樣的回答。開局吧！」' }
        ]
      },
      {
        label: '「深吸一口氣，迎戰最終局。」',
        rewardTag: '+12 HP',
        effect: fx.heal12,
        reply: [
          { side: 'right', speaker: '你', portrait: P.player, text: '（碧綠雷光映照黑曜石主桌，你將左輪舉至眉心。）' }
        ]
      }
    ]
  },

  ch4_ending: {
    id: 'ch4_ending',
    unlockHint: '擊敗第四章最終 Boss【無臉真身・深淵荷官】解鎖',
    tag: '第四章・完全通關 · 深海黎明',
    title: '破浪而出・潮汐終結',
    bg: 'assets/bg/story_ch4_abyss.jpg',
    btn: '🕯️ 返回鎮魂殿堂',
    beats: [
      {
        side: 'narrator',
        text: '最後一聲槍響震碎無臉瓷面具，沉城核心積蓄五十年的瀕死餘燼化作金色極光衝破海面，重新灑回乾涸的大陸！'
      },
      {
        side: 'left',
        speaker: '無臉真身・深淵荷官',
        portrait: P.e6,
        text: '「原來……打破大枯竭的從來不是舊神，而是敢在絕境裡把槍口對準命運的人……不過別鬆懈，賭徒——我只是看守『源頭』的荷官。七座賭城還剩三座在雲端之上運轉，而你剛才放出去的餘燼……正把『最高席』徹底喚醒了。」'
      },
      {
        side: 'narrator',
        text: '金色極光直貫蒼穹，雲層深處竟浮現三道交錯的巨型黃金輪盤虛影。一張燃著蒼白火焰的邀請函隨海風飄落到你腳邊——那裡刻著七座賭城從未對凡人公開的最終席位。'
      }
    ],
    choices: [
      {
        label: '「粉碎深淵核心，順著極光直上雲端。」',
        reply: [
          { side: 'right', speaker: '你', portrait: P.player, text: '（你捏住燃燒的蒼白邀請函，左輪槍膛發出前所未有的低鳴——剩下的三座賭城，一併清算。）' }
        ]
      },
      {
        label: '「坐上深海主桌，整軍迎戰最高席。」',
        reply: [
          { side: 'right', speaker: '你', portrait: P.player, text: '（你轉動泛著金光的六膛左輪，抬頭望向雲層裂縫中的黃金輪盤——真正的終局，才剛要發牌。）' }
        ]
      }
    ]
  }
};

export const CHAPTER_4_CONFIG = {
  id: 4,
  label: '第四章',
  shortName: '深海沉城',
  title: '第四章 · 深海沉城',
  iconKey: 'ch4',
  themeClass: 'chapter-4',
  perk: '深淵改膛・2★覺醒被動',
  lockHint: '通關第三章第 6 戰開啟',
  chambers: {
    total: 6,
    live: 3,
    label: '3 空 3 實 · 潮汐暗湧',
    shortLabel: '3 空 3 實',
    compactLabel: '3空3實',
    floatColor: '#5eead4'
  },
  mechanics: {
    extraBlankEmber: 1,
    thermalSystem: false,
    shieldTierBonus: 18,
    newbieFirstRoundGuard: false,
    blindEjectEnabled: true,
    ch4AwakeningEnabled: true
  },
  jumpStartSupplyMuts: ['aegis', 'blood_chalice'],
  arenaBg: 'assets/bg/arena_ch4_bg.jpg',
  eventBg: 'assets/bg/story_ch4_abyss.jpg',
  ambientTheme: 'snow',
  playerSprite: 'assets/sprites/summoners/summoner_ch4.png',
  playerMood: 'awakened',
  epitaph: '「深海沉城的鐘聲迴盪，你的左輪緩緩沉入無盡海溝…」',
  stages: STAGES_CH4,
  affixes: CH4_AFFIXES,
  story: {
    prologueKey: 'ch4_prologue',
    endingKey: 'ch4_ending',
    stageClearMap: {
      1: 'ch4_stage1_clear',
      2: 'ch4_stage2_clear',
      3: 'ch4_midAct',
      4: 'ch4_stage4_clear',
      5: 'ch4_stage5_clear'
    },
    order: STORY_ORDER_CH4,
    scenes: STORY_SCENES_CH4
  },
  clearScreen: {
    eyebrow: 'ABYSSAL FINALE CLEARED',
    title: '深海沉城・破浪制霸',
    epithet: '深海破局之神',
    bg: 'assets/ui/clear_ch4.jpg',
    theme: 'ch4',
    unlockTitle: '第四章制霸榮譽印記',
    unlockDesc: '已徹底征服深海沉城與 2★ 覺醒系統，「深淵改膛」與覺醒被動可於所有章節自由沿用！',
    replayLabel: '再戰深海沉城'
  },
  preloadAssets: [
    'assets/bg/arena_ch4_bg.jpg',
    'assets/bg/story_ch4_abyss.jpg',
    'assets/ui/clear_ch4.jpg',
    'assets/portraits/player_ch4.png',
    'assets/sprites/summoners/summoner_ch4.png',
    'assets/sprites/summoners/ch4_enemy_1.png',
    'assets/sprites/summoners/ch4_enemy_2.png',
    'assets/sprites/summoners/ch4_enemy_3.png',
    'assets/sprites/summoners/ch4_enemy_4.png',
    'assets/sprites/summoners/ch4_enemy_5.png',
    'assets/sprites/summoners/ch4_enemy_6.png'
  ]
};
