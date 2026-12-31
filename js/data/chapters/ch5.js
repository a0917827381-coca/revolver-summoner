// 第五章〈蒼白雲城・最高席終局〉熱插拔章節模組（v19.0）
// 特色：3 空 3 實＋空槍額外充能＋解鎖第四神位「🌟 舊神降臨（守衡者協戰，全章永久沿用）」＋雙重真結局

import { state, saveMeta } from '../../core/state.js?v=24.2';

const P = {
  player: 'assets/portraits/player_ch5.png',
  e1: 'assets/portraits/ch5_enemy_1.png',
  e2: 'assets/portraits/ch5_enemy_2.png',
  e3: 'assets/portraits/ch5_enemy_3.png',
  e4: 'assets/portraits/ch5_enemy_4.png',
  e5: 'assets/portraits/ch5_enemy_5.png',
  e6: 'assets/portraits/ch5_enemy_6.png'
};

const fx = {
  ember1: () => { state.embers = Math.min(3, (state.embers || 0) + 1); return '瀕死灰燼 +1'; },
  charge2: () => { state.oldGodCharge = Math.min(4, (state.oldGodCharge || 0) + 2); return '神性印記 +2 🌟'; },
  heal18: () => { state.playerHp = Math.min(state.playerMaxHp, state.playerHp + 18); return '回復 +18 HP'; },
  souls25: () => { state.meta.souls += 25; saveMeta(); return '鎮魂幣 +25 🕯️'; }
};

export const STAGES_CH5 = [
  {
    name: '黃金大公・邁達斯',
    icon: '⚖️',
    avatarImg: 'assets/avatars/ch5_enemy_1.jpg',
    summonerSprite: 'assets/sprites/summoners/ch5_enemy_1.png',
    hp: 450,
    aiGreed: 0.50,
    roster: ['abyss_anchor', 'archer', 'titan'],
    quotes: {
      intro: '「拿著蒼白邀請函爬上雲端？歡迎來到第五賭城〈黃金天秤城〉——先秤秤你的命值幾枚籌碼！」',
      onPlayerTier3: '「天秤竟往凡人那端傾斜了……你背後究竟站著哪尊舊神？！」',
      onPlayerBang: '「籌碼不足，沒收你的性命。」',
      onSelfBang: '「唔！我鍍金的盲眼冠冕竟被擊碎了！」'
    }
  },
  {
    name: '灰燼鍛造王・赫菲斯',
    icon: '🔨',
    avatarImg: 'assets/avatars/ch5_enemy_2.jpg',
    summonerSprite: 'assets/sprites/summoners/ch5_enemy_2.png',
    hp: 740,
    aiGreed: 0.54,
    roster: ['golem', 'bomber', 'dragon'],
    quotes: {
      intro: '「第六賭城〈灰燼鑄造城〉的熔爐正缺好鐵！把你那把反骨左輪扔進來重鑄吧！」',
      onPlayerTier3: '「好燙的灰燼！連老子的黑曜石鍛錘都在發抖！」',
      onPlayerBang: '「叮噹——你已經變成一顆合格的實彈了。」',
      onSelfBang: '「吼！這股神威居然震裂了我的熔爐甲！」'
    }
  },
  {
    name: '盲眼星占師・阿斯特拉',
    icon: '🌌',
    avatarImg: 'assets/avatars/ch5_enemy_3.jpg',
    summonerSprite: 'assets/sprites/summoners/ch5_enemy_3.png',
    hp: 640,
    aiGreed: 0.58,
    roster: ['abyss_jelly', 'crimson_nun', 'leviathan'],
    quotes: {
      intro: '「第七賭城〈星象觀測城〉早已算到你的到來……可我卻看不透你左輪裡沉睡的那縷神魂。」',
      onPlayerTier3: '「命星偏軌了！你真的在喚醒第七位舊神『守衡者』？！」',
      onPlayerBang: '「星盤早已注定這一發的結果。」',
      onSelfBang: '「不可能……我的星象儀竟然碎成粉末了！」'
    }
  },
  {
    name: '蒼白騎士團長・蘭斯洛',
    icon: '⚜️',
    avatarImg: 'assets/avatars/ch5_enemy_4.jpg',
    summonerSprite: 'assets/sprites/summoners/ch5_enemy_4.png',
    hp: 540,
    aiGreed: 0.62,
    roster: ['clockwork_knight', 'abyss_anchor', 'seraph'],
    quotes: {
      intro: '「雲端三城已全數陷落……此處乃最高席聖殿長廊，凡人止步！」',
      onPlayerTier3: '「竟然連守衡者都願為一個凡人現身協戰……這把槍太危險了！」',
      onPlayerBang: '「蒼白聖槍，貫穿僭越者。」',
      onSelfBang: '「咳……象牙聖甲竟擋不住你的灰燼！」'
    }
  },
  {
    name: '無名契主・阿卡夏',
    icon: '📜',
    avatarImg: 'assets/avatars/ch5_enemy_5.jpg',
    summonerSprite: 'assets/sprites/summoners/ch5_enemy_5.png',
    hp: 850,
    aiGreed: 0.66,
    roster: ['abyss_jelly', 'reaper', 'leviathan'],
    quotes: {
      intro: '「五十年來被七座賭城奪走的所有姓名，全都鎖在我懷中這本黑曜名簿裡——包括你的！」',
      onPlayerTier3: '「住手！鎖鏈要斷了，數十萬個名字正在反噬名簿！」',
      onPlayerBang: '「你的名字將永遠封存在最後一頁。」',
      onSelfBang: '「不——名簿燒起來了！大莊家大人救我！」'
    }
  },
  {
    name: '【最終章Boss】原初大莊家・大枯竭本源',
    icon: '👑',
    avatarImg: 'assets/avatars/ch5_enemy_6.jpg',
    summonerSprite: 'assets/sprites/summoners/ch5_enemy_6.png',
    hp: 960,
    aiGreed: 0.72,
    roster: ['abyss_anchor', 'seraph', 'leviathan'],
    quotes: {
      intro: '「歡迎登上最高席，無名凡人。五十年前我們抽乾世界造出七座賭城——今日就用最後六發子彈，決定誰是新紀元的神！」',
      onPlayerTier3: '「守衡者的殘魂竟真的回應了凡人的扳機？！好！那就把這座蒼白雲城一起押上！」',
      onPlayerBang: '「大枯竭本就是世界的真理，跪下吧！」',
      onSelfBang: '「日蝕王冠裂開了……凡人竟真的敢對原初之神開槍？！」'
    }
  }
];

export const CH5_AFFIXES = [
  {
    id: 'divine_echo',
    name: '守衡共鳴',
    icon: '🌟',
    desc: '開局獲得 +2 神性印記；⚠️ 最高席威壓：敵方怪獸基礎攻擊 +15%'
  },
  {
    id: 'pale_aurora',
    name: '蒼白極光',
    icon: '🌌',
    desc: '我方召怪全體 +8 盾＆+1 印記；⚠️ 最高席威壓：敵怪進場自帶 +20 護盾'
  },
  {
    id: 'celestial_scales',
    name: '最高席天秤',
    icon: '⚖️',
    desc: '實彈率 ≥ 50% 開空彈回血 +14＆攻防 +18%；⚠️ 最高席威壓：我方中實彈額外 +8 傷'
  },
  {
    id: 'ember_ascension',
    name: '灰燼飛昇',
    icon: '👑',
    desc: '開局 +1 灰燼且舊神在場我方 +15% 攻；⚠️ 最高席威壓：敵軍每回合末攻擊 +10%'
  }
];

export const CH5_EVENTS = [
  {
    id: 'ch5_golden_scale',
    tag: '雲端遭遇 · 第五賭城遺蹟',
    title: '失衡的黃金天秤',
    bg: 'assets/bg/story_ch5_citadel.jpg',
    speaker: '黃金大公的殘影',
    portrait: P.e1,
    beats: [
      {
        side: 'left',
        speaker: '黃金大公的殘影',
        portrait: P.e1,
        text: '「鎖鏈橋盡頭這座黃金天秤，左盤堆滿閃耀的鎮魂幣，右盤跳動著一縷純白神性火種……凡人，你要把哪一邊放進口袋？」'
      }
    ],
    choices: [
      {
        label: '汲取純白神性火種',
        gain: '+2 神性印記 · +1 灰燼',
        cost: '無代價',
        execute: () => {
          state.embers = Math.min(3, (state.embers || 0) + 1);
          state.oldGodCharge = Math.min(4, (state.oldGodCharge || 0) + 2);
          return '純白火種湧入左輪：獲得 +1 灰燼與 +2 神性印記，守衡者隨時準備降臨！';
        }
      },
      {
        label: '橫掃左盤的黃金鎮魂幣',
        gain: '+38 🕯️ · +14 HP',
        cost: '無代價',
        execute: () => {
          state.meta.souls += 38;
          saveMeta();
          state.playerHp = Math.min(state.playerMaxHp, state.playerHp + 14);
          return '你將沉甸甸的鎮魂幣收入行囊：獲得 +38 🕯️ 鎮魂幣並回復 +14 HP！';
        }
      }
    ]
  },
  {
    id: 'ch5_ashen_anvil',
    tag: '雲端遭遇 · 灰燼鍛造所',
    title: '無主的神鐵鐵砧',
    bg: 'assets/bg/arena_ch5_bg.jpg',
    speaker: '灰燼鍛造王的殘火',
    portrait: P.e2,
    beats: [
      {
        side: 'left',
        speaker: '灰燼鍛造王的殘火',
        portrait: P.e2,
        text: '「第六賭城熄滅的熔爐中，仍留著最後一塊滾燙的『星殞神鐵』——拿去重鑄護甲，還是直接熔進你那把反骨左輪？」'
      }
    ],
    choices: [
      {
        label: '以神鐵重鑄全隊護甲',
        gain: '+24 HP · 下戰全員 +18 盾',
        cost: '無代價',
        execute: () => {
          state.playerHp = Math.min(state.playerMaxHp, state.playerHp + 24);
          state.nextStageBuff = 'start_shield';
          return '神鐵化作金青甲冑包覆全隊：回復 +24 HP，下戰我方開局全員 +18 護盾！';
        }
      },
      {
        label: '將神鐵熔入左輪槍膛',
        gain: '灰燼回滿 (3/3)',
        cost: '損失 12 HP',
        execute: () => {
          state.playerHp = Math.max(15, state.playerHp - 12);
          state.embers = 3;
          return '滾燙神鐵與槍膛融為一體：損失 12 HP，瀕死灰燼瞬間回滿（3/3）！';
        }
      }
    ]
  },
  {
    id: 'ch5_astral_tarot',
    tag: '雲端遭遇 · 星象長廊',
    title: '漂浮的破局星牌',
    bg: 'assets/bg/story_ch5_citadel.jpg',
    speaker: '盲眼星占師的星靈',
    portrait: P.e3,
    beats: [
      {
        side: 'left',
        speaker: '盲眼星占師的星靈',
        portrait: P.e3,
        text: '「破碎的星象儀旁飄著兩張命運星牌——『守衡天秤』能瞬間喚醒槍中舊神，『黎明聖杯』則能撫平凡人的傷口。」'
      }
    ],
    choices: [
      {
        label: '翻開「守衡天秤」星牌',
        gain: '神性印記直接全滿 (4/4)',
        cost: '無代價',
        execute: () => {
          state.oldGodCharge = 4;
          return '星光傾注左輪！下一戰開局神性印記直接全滿（4/4），第一回合就能發動【舊神降臨】！';
        }
      },
      {
        label: '翻開「黎明聖杯」星牌',
        gain: '+35 HP · +15 🕯️',
        cost: '無代價',
        execute: () => {
          state.playerHp = Math.min(state.playerMaxHp, state.playerHp + 35);
          state.meta.souls += 15;
          saveMeta();
          return '聖杯灑下柔和極光：回復 +35 HP 並獲得 +15 🕯️ 鎮魂幣！';
        }
      }
    ]
  },
  {
    id: 'ch5_nameless_ledger',
    tag: '雲端遭遇 · 最高席前廳',
    title: '燃燒的姓名殘頁',
    bg: 'assets/bg/arena_ch5_bg.jpg',
    speaker: '無名契主的殘頁低語',
    portrait: P.e5,
    beats: [
      {
        side: 'left',
        speaker: '無名契主的殘頁低語',
        portrait: P.e5,
        text: '「幾張從黑曜名簿脫落的殘頁正燃著蒼白火焰，裡面封印著數百名曾挑戰賭城的凡人最後的祝福……」'
      }
    ],
    choices: [
      {
        label: '釋放殘頁中的凡人姓名',
        gain: '+20 HP · +1 灰燼 · +1 印記',
        cost: '無代價',
        execute: () => {
          state.playerHp = Math.min(state.playerMaxHp, state.playerHp + 20);
          state.embers = Math.min(3, (state.embers || 0) + 1);
          state.oldGodCharge = Math.min(4, (state.oldGodCharge || 0) + 1);
          return '無數金光化作暖流擁抱你的左輪：回復 +20 HP、+1 灰燼、+1 神性印記！';
        }
      },
      {
        label: '吸收殘頁中的誓約之力',
        gain: '+30 🕯️ · +2 神性印記',
        cost: '無代價',
        execute: () => {
          state.meta.souls += 30;
          saveMeta();
          state.oldGodCharge = Math.min(4, (state.oldGodCharge || 0) + 2);
          return '誓約化作蒼白神焰纏繞槍身：獲得 +30 🕯️ 鎮魂幣與 +2 神性印記！';
        }
      }
    ]
  }
];

export const STORY_ORDER_CH5 = [
  'ch5_prologue',
  'ch5_stage1_clear',
  'ch5_stage2_clear',
  'ch5_midAct',
  'ch5_stage4_clear',
  'ch5_stage5_clear',
  'ch5_ending'
];

export const STORY_SCENES_CH5 = {
  ch5_prologue: {
    id: 'ch5_prologue',
    unlockHint: '進入第五章〈蒼白雲城〉自動解鎖',
    tag: '第五章・序幕 · 蒼白雲海',
    title: '雲端三城・最高席邀請函',
    bg: 'assets/bg/story_ch5_citadel.jpg',
    btn: '⚖️ 踏入黃金天秤城（第 1 戰）',
    beats: [
      {
        side: 'narrator',
        text: '燃著蒼白火焰的邀請函化作光橋，牽引你順著金色極光直衝雲霄——三座以巨型鎖鏈相連的雲端賭城正拱衛著中央的「最高席聖殿」。'
      },
      {
        side: 'left',
        speaker: '黃金大公・邁達斯',
        portrait: P.e1,
        text: '「呵，一個凡人竟真敢走進雲端三城……你腰間那把左輪正在發燙呢。每開一發空彈或燃燒灰燼，都會累積『神性印記』——集滿 4 點，你甚至能把沉睡在槍裡的舊神直接喚醒協戰！」'
      },
      {
        side: 'right',
        speaker: '你',
        portrait: P.player,
        text: '（左輪槍膛傳出低沉而莊嚴的鐘鳴，金青極光在你身後隱隱勾勒出雙翼輪廓——剩下的三座賭城與最高席，今日一次了結。）'
      }
    ],
    choices: [
      {
        label: '「正想試試喚醒槍裡那位舊神。」',
        rewardTag: '+2 神性印記 🌟',
        effect: fx.charge2,
        reply: [
          { side: 'left', speaker: '黃金大公・邁達斯', portrait: P.e1, text: '「狂妄的凡人！那就先讓我秤秤你的份量！」' }
        ]
      },
      {
        label: '「先把雲端籌碼收進口袋。」',
        rewardTag: '+25 🕯️ 鎮魂幣',
        effect: fx.souls25,
        reply: [
          { side: 'left', speaker: '黃金大公・邁達斯', portrait: P.e1, text: '「胃口倒是不小，就怕你有命拿沒命花！」' }
        ]
      }
    ]
  },

  ch5_stage1_clear: {
    id: 'ch5_stage1_clear',
    unlockHint: '擊敗第五章第 1 戰【黃金大公・邁達斯】解鎖',
    tag: '第五章・第 1 戰後 · 黃金天秤城',
    title: '傾覆的貪婪天秤',
    bg: 'assets/bg/story_ch5_citadel.jpg',
    btn: '跨往灰燼鑄造城',
    beats: [
      {
        side: 'left',
        speaker: '黃金大公・邁達斯',
        portrait: P.e1,
        text: '「天秤斷了……第五賭城居然輸給一個無名凡人。前面的灰燼鍛造王赫菲斯，會把你連人帶槍一起熔成實彈！」'
      }
    ],
    choices: [
      {
        label: '「那我就連他的熔爐一起打穿。」',
        rewardTag: '+1 灰燼',
        effect: fx.ember1,
        reply: [
          { side: 'right', speaker: '你', portrait: P.player, text: '（你踏上懸空鐵索橋，第六賭城熾熱的火星撲面而來。）' }
        ]
      },
      {
        label: '「穩住呼吸，整理裝備。」',
        rewardTag: '+18 HP',
        effect: fx.heal18,
        reply: [
          { side: 'right', speaker: '你', portrait: P.player, text: '（極光微風拂過傷口，你的眼神愈發冷靜。）' }
        ]
      }
    ]
  },

  ch5_stage2_clear: {
    id: 'ch5_stage2_clear',
    unlockHint: '擊敗第五章第 2 戰【灰燼鍛造王・赫菲斯】解鎖',
    tag: '第五章・第 2 戰後 · 灰燼鑄造城',
    title: '熄滅的實彈熔爐',
    bg: 'assets/bg/story_ch5_citadel.jpg',
    btn: '踏入星象觀測城',
    beats: [
      {
        side: 'left',
        speaker: '灰燼鍛造王・赫菲斯',
        portrait: P.e2,
        text: '「哈哈咳……好一把硬骨頭左輪！第六賭城歸你了，前面第七城那個盲眼女人，正等著揭開你那把槍的秘密呢！」'
      }
    ],
    choices: [
      {
        label: '「走吧，去聽聽最後的真相。」',
        rewardTag: '+2 神性印記 🌟',
        effect: fx.charge2,
        reply: [
          { side: 'right', speaker: '你', portrait: P.player, text: '（左輪與頭頂星海共振，第七座賭城的拱門在你眼前緩緩敞開。）' }
        ]
      },
      {
        label: '「收下熔爐裡的精煉籌碼。」',
        rewardTag: '+25 🕯️ 鎮魂幣',
        effect: fx.souls25,
        reply: [
          { side: 'left', speaker: '灰燼鍛造王・赫菲斯', portrait: P.e2, text: '「拿去吧！別在星象城裡被命運看穿了！」' }
        ]
      }
    ]
  },

  ch5_midAct: {
    id: 'ch5_midAct',
    unlockHint: '擊敗第五章第 3 戰【盲眼星占師・阿斯特拉】解鎖',
    tag: '第五章・中幕真相 · 第七賭城',
    title: '第七位舊神・守衡者',
    bg: 'assets/bg/story_ch5_citadel.jpg',
    btn: '踏上最高席聖殿長廊',
    beats: [
      {
        side: 'left',
        speaker: '盲眼星占師・阿斯特拉',
        portrait: P.e3,
        text: '「我終於看清了……你根本不是什麼神祇轉世，你只是一個徹頭徹尾的凡人賭徒。真正封印在你左輪裡的，是五十年前拒絕參與『大枯竭』而被打碎流放的第七位舊神——『守衡者』！」'
      },
      {
        side: 'narrator',
        text: '星盤化作漫天金塵。原來從第一章開始，你賭命榨出的每一縷灰燼都沒有被賭場抽走，而是被左輪裡的守衡者吸收；無臉荷官看穿七城遲早腐朽，才故意把這把原初左輪塞進你手裡，等待一個敢把槍口對準命運的凡人喚醒祂。'
      }
    ],
    choices: [
      {
        label: '「凡人又如何？我和祂一起掀翻最高席！」',
        rewardTag: '+2 神性印記 🌟',
        effect: fx.charge2,
        reply: [
          { side: 'right', speaker: '你', portrait: P.player, text: '（守衡者的金青羽翼在你身後閃過一瞬，七座賭城的鎖鏈全數震碎——前方只剩最高席聖殿！）' }
        ]
      },
      {
        label: '「借星光療癒傷勢，直面最高席。」',
        rewardTag: '+18 HP',
        effect: fx.heal18,
        reply: [
          { side: 'left', speaker: '盲眼星占師・阿斯特拉', portrait: P.e3, text: '「去吧，凡人……寫下星盤上從未存在過的結局。」' }
        ]
      }
    ]
  },

  ch5_stage4_clear: {
    id: 'ch5_stage4_clear',
    unlockHint: '擊敗第五章第 4 戰【蒼白騎士團長・蘭斯洛】解鎖',
    tag: '第五章・第 4 戰後 · 最高席長廊',
    title: '折斷的蒼白聖槍',
    bg: 'assets/bg/story_ch5_citadel.jpg',
    btn: '闖入姓名檔案殿',
    beats: [
      {
        side: 'left',
        speaker: '蒼白騎士團長・蘭斯洛',
        portrait: P.e4,
        text: '「單膝跪地……這是我五十年來第一次敗給凡人。穿過這道門，無名契主阿卡夏正守著全大陸被奪走的姓名簿。」'
      }
    ],
    choices: [
      {
        label: '「去把所有人的名字搶回來！」',
        rewardTag: '+1 灰燼',
        effect: fx.ember1,
        reply: [
          { side: 'right', speaker: '你', portrait: P.player, text: '（你推開高聳的象牙聖門，數十萬張漂浮的姓名契紙在殿內呼嘯。）' }
        ]
      },
      {
        label: '「重整氣息，迎戰契主。」',
        rewardTag: '+18 HP',
        effect: fx.heal18,
        reply: [
          { side: 'left', speaker: '蒼白騎士團長・蘭斯洛', portrait: P.e4, text: '「願守衡者的光，庇佑你走到最後。」' }
        ]
      }
    ]
  },

  ch5_stage5_clear: {
    id: 'ch5_stage5_clear',
    unlockHint: '擊敗第五章第 5 戰【無名契主・阿卡夏】解鎖',
    tag: '第五章・最終決戰前 · 蒼白王座',
    title: '燃盡的黑曜名簿',
    bg: 'assets/bg/story_ch5_citadel.jpg',
    btn: '👑 終極決戰：原初大莊家',
    beats: [
      {
        side: 'narrator',
        text: '鎖鏈崩斷，黑曜名簿在蒼白火焰中化為灰燼——無數失去名字的靈魂化作漫天金雨飛回大地，而你自己的名字，也終於重新浮現在記憶深處。'
      },
      {
        side: 'left',
        speaker: '原初大莊家・大枯竭本源',
        portrait: P.e6,
        text: '「連七城與名簿都燒掉了嗎……精彩。來吧，帶著你的名字與守衡者坐上最高席——這最後六發子彈，賭的是整個世界的下一個五十年！」'
      }
    ],
    choices: [
      {
        label: '「不廢話——守衡者，陪我開這最後一局！」',
        rewardTag: '+2 神性印記 🌟',
        effect: fx.charge2,
        reply: [
          { side: 'right', speaker: '你', portrait: P.player, text: '（六膛轉輪發出清脆金屬咬合聲，極光在你身後展開璀璨雙翼。）' }
        ]
      },
      {
        label: '「調整呼吸，將狀態拉回巔峰。」',
        rewardTag: '+18 HP',
        effect: fx.heal18,
        reply: [
          { side: 'left', speaker: '原初大莊家・大枯竭本源', portrait: P.e6, text: '「很好，就讓我親眼見證凡人的極限吧！」' }
        ]
      }
    ]
  },

  ch5_ending: {
    id: 'ch5_ending',
    unlockHint: '擊敗第五章最終 Boss【原初大莊家・大枯竭本源】解鎖',
    tag: '第五章・真結局 · 大枯竭終結',
    title: '破曉之槍・蒼白王座崩裂',
    bg: 'assets/ui/clear_ch5.jpg',
    btn: '🕯️ 返回鎮魂殿堂',
    beats: [
      {
        side: 'narrator',
        text: '最後一聲震天槍響中，你與身後的守衡者同時扣下扳機——原初大莊家的日蝕王冠轟然碎裂，五十年的大枯竭枷鎖在雲端之上徹底崩解！'
      },
      {
        side: 'left',
        speaker: '原初大莊家・大枯竭本源',
        portrait: P.e6,
        text: '「呵……竟真的輸給了凡人的六發左輪……王座空出來了。你要徹底毀掉這一切，還是親自坐上最高席？」'
      },
      {
        side: 'narrator',
        text: '守衡者在你身後微微頷首，化作溫暖的金青星塵融入晨光。破碎的蒼白王座近在咫尺，這場橫跨七座賭城的漫長賭局，最後一槍由你決定世界的模樣——'
      }
    ],
    choices: [
      {
        label: '【真結局 A・破曉：無槍之世】擊碎王座，讓魔力徹底回歸大地',
        reply: [
          { side: 'narrator', text: '你對準蒼白王座扣下最後一槍。七座賭城化作金色暴雨傾瀉回枯竭的大陸，荒原重新開出魔力之花。你微笑著將滾燙的左輪沉入雲海——帶著失而復得的名字，以凡人之身走入真正的黎明。' }
        ]
      },
      {
        label: '【真結局 B・新神紀元：永恆執槍者】坐上最高席，由你改寫世界鐵律',
        reply: [
          { side: 'narrator', text: '你沒有毀掉王座，而是披上極光大氅坐上最高席，將抽乾凡人的舊規矩徹底焚毀。從此世間魔力自由流轉，唯獨企圖再造大枯竭的貪婪神明與野心家，會在午夜收到你親手寄出的蒼白邀請函。' }
        ]
      }
    ]
  }
};

export const CHAPTER_5_CONFIG = {
  id: 5,
  label: '第五章',
  shortName: '蒼白雲城',
  title: '第五章 · 蒼白雲城',
  iconKey: 'ch5',
  themeClass: 'chapter-5',
  perk: '舊神降臨・第四神位協戰',
  lockHint: '通關第四章第 6 戰開啟',
  chambers: {
    total: 6,
    live: 3,
    label: '3 空 3 實 · 最高席終局',
    shortLabel: '3 空 3 實',
    compactLabel: '3空3實',
    floatColor: '#fef08a'
  },
  mechanics: {
    extraBlankEmber: 1,
    thermalSystem: false,
    shieldTierBonus: 20,
    newbieFirstRoundGuard: false,
    blindEjectEnabled: true,
    ch4AwakeningEnabled: true,
    oldGodEnabled: true
  },
  jumpStartSupplyMuts: ['aegis', 'blood_chalice'],
  arenaBg: 'assets/bg/arena_ch5_bg.jpg',
  eventBg: 'assets/bg/story_ch5_citadel.jpg',
  ambientTheme: 'aurora',
  playerSprite: 'assets/sprites/summoners/summoner_ch5.png',
  playerMood: 'awakened',
  epitaph: '「蒼白雲海吞沒了最後一絲星火，你的左輪在雲端靜靜墜落…」',
  stages: STAGES_CH5,
  affixes: CH5_AFFIXES,
  events: CH5_EVENTS,
  story: {
    prologueKey: 'ch5_prologue',
    endingKey: 'ch5_ending',
    stageClearMap: {
      1: 'ch5_stage1_clear',
      2: 'ch5_stage2_clear',
      3: 'ch5_midAct',
      4: 'ch5_stage4_clear',
      5: 'ch5_stage5_clear'
    },
    order: STORY_ORDER_CH5,
    scenes: STORY_SCENES_CH5
  },
  clearScreen: {
    eyebrow: 'TRUE FINALE CLEARED',
    title: '蒼白雲城・大枯竭終結',
    epithet: '破曉執槍之神',
    bg: 'assets/ui/clear_ch5.jpg',
    theme: 'ch5',
    unlockTitle: '全五章制霸 · 舊神降臨永久解鎖',
    unlockDesc: '已徹底終結大枯竭！第四神位「舊神降臨（守衡者協戰）」現已永久解鎖，可於所有章節自由召喚！',
    replayLabel: '再戰蒼白雲城'
  },
  preloadAssets: [
    'assets/bg/arena_ch5_bg.jpg',
    'assets/bg/story_ch5_citadel.jpg',
    'assets/ui/clear_ch5.jpg',
    'assets/portraits/player_ch5.png',
    'assets/sprites/summoners/summoner_ch5.png',
    'assets/sprites/summoners/old_god_arbiter.png',
    'assets/sprites/summoners/ch5_enemy_1.png',
    'assets/sprites/summoners/ch5_enemy_2.png',
    'assets/sprites/summoners/ch5_enemy_3.png',
    'assets/sprites/summoners/ch5_enemy_4.png',
    'assets/sprites/summoners/ch5_enemy_5.png',
    'assets/sprites/summoners/ch5_enemy_6.png'
  ]
};
