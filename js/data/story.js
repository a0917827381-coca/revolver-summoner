// 〈第一卷：六膛鎮魂場〉＆〈第二卷：極寒列車〉選單對話式主線劇本（v8.4）
// 每段皆為「半身立繪對戲 ＋ 玩家態度選單 ＋ 專屬反饋台詞」，於首次解鎖播放，並可於培育室重溫不同回應分支

import { state, saveMeta } from '../core/state.js?v=18.10';

const P = {
  player: 'assets/portraits/player.png',
  playerCh2: 'assets/portraits/player_ch2.png',
  playerCh3: 'assets/portraits/player_ch3.png',
  dealer: 'assets/portraits/npc_dealer.png',
  e1: 'assets/portraits/enemy_1.png',
  e2: 'assets/portraits/enemy_2.png',
  e3: 'assets/portraits/enemy_3.png',
  e4: 'assets/portraits/enemy_4.png',
  e5: 'assets/portraits/enemy_5.png',
  e6: 'assets/portraits/enemy_6.png',
  c1: 'assets/portraits/enemy_ch2_1.png',
  c2: 'assets/portraits/enemy_ch2_2.png',
  c3: 'assets/portraits/enemy_ch2_3.png',
  c4: 'assets/portraits/enemy_ch2_4.png',
  c5: 'assets/portraits/enemy_ch2_5.png',
  c6: 'assets/portraits/enemy_ch2_6.png'
};

const fx = {
  ember1: () => { state.embers = Math.min(3, (state.embers || 0) + 1); return '瀕死餘燼 +1'; },
  heal10: () => { state.playerHp = Math.min(state.playerMaxHp, state.playerHp + 10); return '回復 +10 HP'; },
  souls10: () => { state.meta.souls += 10; saveMeta(); return '鎮魂幣 +10 🕯️'; }
};

export const STORY_ORDER = [
  'prologue',
  'stage1_clear',
  'stage2_clear',
  'midAct',
  'stage4_clear',
  'stage5_clear',
  'ending'
];

export const STORY_SCENES = {
  prologue: {
    id: 'prologue',
    unlockHint: '開局自動解鎖',
    tag: '序幕 · 大枯竭後第五十年',
    title: '六膛鎮魂場',
    bg: 'assets/bg/story_prologue.jpg',
    btn: '坐上第一張賭桌',
    beats: [
      {
        side: 'narrator',
        text: '自然魔力乾涸已久，唯有轉動魂膛、直面實彈風險時迸發的「瀕死餘燼」，才能撕開古神裂縫。'
      },
      {
        side: 'left',
        speaker: '無臉荷官',
        portrait: P.dealer,
        text: '「你的名字與自由，就壓在頂層黃金大莊家的桌底。五空一實，絕不出千——連贏六戰，才能贖身。」'
      },
      {
        side: 'right',
        speaker: '你',
        portrait: P.player,
        text: '（黑曜石賭桌泛著寒光，你將冰冷的魔導左輪抵上自己太陽穴……）'
      }
    ],
    choices: [
      {
        label: '「廢話少說，直接裝彈。」',
        rewardTag: '+1 餘燼（集滿放大招）',
        effect: fx.ember1,
        reply: [
          { side: 'left', speaker: '無臉荷官', portrait: P.dealer, text: '「呵……好濃的殺氣。看來今晚這把左輪不會寂寞了。」' }
        ]
      },
      {
        label: '「這座賭場吞了多少人？」',
        rewardTag: '+10 🕯️ 鎮魂幣（強化用）',
        effect: fx.souls10,
        reply: [
          { side: 'left', speaker: '無臉荷官', portrait: P.dealer, text: '「數不清了。這枚無主籌碼先借你——活過第一桌再問吧。」' }
        ]
      },
      {
        label: '「我不會死在底層。」',
        rewardTag: '+10 HP',
        effect: fx.heal10,
        reply: [
          { side: 'left', speaker: '無臉荷官', portrait: P.dealer, text: '「穩住呼吸是好事。請吧，第一位對手已經等不及了。」' }
        ]
      }
    ]
  },

  stage1_clear: {
    id: 'stage1_clear',
    unlockHint: '擊敗第 1 戰【鐵膽牛仔・阿傑】解鎖',
    tag: '第一章・第 1 戰後 · 門檻之外',
    title: '染血的籌碼',
    bg: 'assets/bg/story_prologue.jpg',
    btn: '前往深淵祭壇',
    beats: [
      {
        side: 'left',
        speaker: '鐵膽牛仔・阿傑',
        portrait: P.e1,
        text: '「咳……左輪摔在桌上的聲音真難聽。你居然真敢連轉魂膛試運，連眉頭都不皺一下。」'
      },
      {
        side: 'left',
        speaker: '鐵膽牛仔・阿傑',
        portrait: P.e1,
        text: '「下一個『老黑』可不只靠運氣。在這座賭場活下來的從來不是最聰明的人，而是最瘋的。」'
      }
    ],
    choices: [
      {
        label: '「瘋子才配拿回自己的名字。」',
        rewardTag: '+1 餘燼',
        effect: fx.ember1,
        reply: [
          { side: 'left', speaker: '鐵膽牛仔・阿傑', portrait: P.e1, text: '「哈哈！有種！那我等著看你把頂層掀個底朝天。」' }
        ]
      },
      {
        label: '「收下你口袋裡那枚鎮魂幣。」',
        rewardTag: '+10 🕯️',
        effect: fx.souls10,
        reply: [
          { side: 'left', speaker: '鐵膽牛仔・阿傑', portrait: P.e1, text: '「拿去吧，反正我也用不上了……去祭壇餵飽你的怪物。」' }
        ]
      }
    ]
  },

  stage2_clear: {
    id: 'stage2_clear',
    unlockHint: '擊敗第 2 戰【鋼鐵馴獸師・老黑】解鎖',
    tag: '第一章・第 2 戰後 · 獸籠低語',
    title: '馴獸師的警告',
    bg: 'assets/bg/story_prologue.jpg',
    btn: '深入內環賭桌',
    beats: [
      {
        side: 'left',
        speaker: '鋼鐵馴獸師・老黑',
        portrait: P.e2,
        text: '「鐵鍊全斷了……等等，你左輪槍膛裡的餘燼怎麼沒有流進地板，反而被你的古神吞掉了？」'
      },
      {
        side: 'left',
        speaker: '鋼鐵馴獸師・老黑',
        portrait: P.e2,
        text: '「內環的『猩紅獵手』已經聞到味道了。你再往樓上走，就不再只是賭錢那麼簡單。」'
      }
    ],
    choices: [
      {
        label: '「地板為什麼會吸走餘燼？」',
        rewardTag: '+10 🕯️',
        effect: fx.souls10,
        reply: [
          { side: 'left', speaker: '鋼鐵馴獸師・老黑', portrait: P.e2, text: '「我也不敢細看……打倒凱恩後，翻翻他的黑市帳本吧。」' }
        ]
      },
      {
        label: '「管他什麼味道，照打不誤。」',
        rewardTag: '+10 HP',
        effect: fx.heal10,
        reply: [
          { side: 'left', speaker: '鋼鐵馴獸師・老黑', portrait: P.e2, text: '「哼，硬骨頭。拿好傷藥，內環見血不眨眼。」' }
        ]
      }
    ]
  },

  midAct: {
    id: 'midAct',
    unlockHint: '擊敗第 3 戰【猩紅獵手・凱恩】解鎖',
    tag: '中幕轉折 · 內環密檔',
    title: '祭壇的真相',
    bg: 'assets/bg/story_midAct.jpg',
    btn: '殺往頂層主桌',
    beats: [
      {
        side: 'left',
        speaker: '猩紅獵手・凱恩',
        portrait: P.e3,
        text: '「呃哈哈……你終於翻開我的帳本了？沒錯，黃金大莊家根本不在乎金幣。」'
      },
      {
        side: 'narrator',
        text: '帳本夾層畫著主桌底下的古老法陣——每次扣響魂膛，散逸的餘燼都在餵養沉睡的舊神。'
      },
      {
        side: 'left',
        speaker: '猩紅獵手・凱恩',
        portrait: P.e3,
        text: '「整個六膛鎮魂場就是一座活祭熔爐！而你……正是最肥美的柴火。」'
      }
    ],
    choices: [
      {
        label: '「那我就連爐帶神一起炸了。」',
        rewardTag: '+1 餘燼',
        effect: fx.ember1,
        reply: [
          { side: 'right', speaker: '你', portrait: P.player, text: '（你一把燒毀帳本，左輪槍膛因怒火泛起熾亮金紋。）' }
        ]
      },
      {
        label: '「撕下帳本座標，留作後路。」',
        rewardTag: '+10 🕯️',
        effect: fx.souls10,
        reply: [
          { side: 'left', speaker: '猩紅獵手・凱恩', portrait: P.e3, text: '「嘖……冷靜得令人作嘔。上面那個叫巴魯的瘋子可不好糊弄。」' }
        ]
      }
    ]
  },

  stage4_clear: {
    id: 'stage4_clear',
    unlockHint: '擊敗第 4 戰【狂沙戰將・巴魯】解鎖',
    tag: '第一章・第 4 戰後 · 沙塵與舊神',
    title: '沉睡的底座',
    bg: 'assets/bg/story_midAct.jpg',
    btn: '迎戰頂層守門人',
    beats: [
      {
        side: 'left',
        speaker: '狂沙戰將・巴魯',
        portrait: P.e4,
        text: '「哇哈哈！痛快！你以為大莊家躲在頂層是在怕你嗎？聽聽腳底下的聲音！」'
      },
      {
        side: 'narrator',
        text: '腳下的黑曜石地板傳來一陣低沉如巨獸心臟般的搏動——樓梯盡頭，一道蒼白提燈正靜靜搖曳。'
      }
    ],
    choices: [
      {
        label: '「不管門後是誰，開門就對了。」',
        rewardTag: '+1 餘燼',
        effect: fx.ember1,
        reply: [
          { side: 'left', speaker: '狂沙戰將・巴魯', portrait: P.e4, text: '「好！維恩那傢伙最怕的就是你這種不怕死的瘋勁！」' }
        ]
      },
      {
        label: '「趁現在包紮傷口，穩住狀態。」',
        rewardTag: '+10 HP',
        effect: fx.heal10,
        reply: [
          { side: 'left', speaker: '狂沙戰將・巴魯', portrait: P.e4, text: '「聰明。別還沒摸到主桌就先失血倒地了！」' }
        ]
      }
    ]
  },

  stage5_clear: {
    id: 'stage5_clear',
    unlockHint: '擊敗第 5 戰【煉獄召喚師・維恩】解鎖',
    tag: '終幕前夕 · 頂層黑門',
    title: '最後的守門人',
    bg: 'assets/bg/story_ch1_gate.jpg',
    btn: '挑戰黃金大莊家',
    beats: [
      {
        side: 'left',
        speaker: '煉獄召喚師・維恩',
        portrait: P.e5,
        text: '「我的提燈熄了……青銅黑門正在為你打開。你真的決定要踏進去嗎？」'
      },
      {
        side: 'narrator',
        text: '刺眼金光從門縫傾瀉而出，鑲滿人骨與金幣的主桌後，黃金大莊家正懶洋洋地轉著純金左輪。'
      },
      {
        side: 'left',
        speaker: '黃金大莊家',
        portrait: P.e6,
        text: '「歡迎來到主桌。來吧，看看是你的命硬，還是我的規矩硬。」'
      }
    ],
    choices: [
      {
        label: '「把我的名字還來，莊家。」',
        rewardTag: '+1 餘燼',
        effect: fx.ember1,
        reply: [
          { side: 'left', speaker: '黃金大莊家', portrait: P.e6, text: '「呵，有意思。那就拿你的頭蓋骨當最後籌碼吧！」' }
        ]
      },
      {
        label: '「維恩，你的這場債我也一起討。」',
        rewardTag: '+10 HP',
        effect: fx.heal10,
        reply: [
          { side: 'left', speaker: '煉獄召喚師・維恩', portrait: P.e5, text: '「……願深淵庇佑你的扳機。去吧。」' }
        ]
      }
    ]
  },

  ending: {
    id: 'ending',
    unlockHint: '擊敗最終 Boss【黃金大莊家】解鎖',
    tag: '第一卷完結 · 鎮魂場崩塌',
    title: '掀翻主桌',
    bg: 'assets/bg/story_ending.jpg',
    btn: '🚂 躍上極寒列車（進入第二章）',
    beats: [
      {
        side: 'narrator',
        text: '純金左輪碎落滿地，你當著大莊家的面撕毀典當契約，熊熊金焰吞沒了整張主桌。'
      },
      {
        side: 'left',
        speaker: '黃金大莊家',
        portrait: P.e6,
        text: '「別得意太早……全大陸有七座這樣的賭城，你只是掀翻了最小的一張桌子。」'
      },
      {
        side: 'left',
        speaker: '黃金大莊家',
        portrait: P.e6,
        text: '「聽見北方的汽笛聲了嗎？下一批餘燼正要運往永夜冰原——〈極寒列車・雙彈清算〉馬上發車了……」'
      },
      {
        side: 'narrator',
        text: '你從焦黑的帳本裡抽出一張結滿霜花的黑鐵車票，窗外暴風雪中傳來沉重而刺耳的鐵軌轟鳴。'
      }
    ],
    choices: [
      {
        label: '「有幾張桌子，我就掀幾張。」',
        reply: [
          { side: 'right', speaker: '你', portrait: P.player, text: '（你將染血左輪插回腰間，迎著北方暴風雪與汽笛聲躍出窗外！）' }
        ]
      },
      {
        label: '「收好這張結霜車票，追上去。」',
        reply: [
          { side: 'right', speaker: '你', portrait: P.player, text: '（指尖傳來刺骨寒意——遠方冰原盡頭，一列哥德黑鐵列車正噴吐白煙駛來。）' }
        ]
      }
    ]
  }
};

export const STORY_ORDER_CH2 = [
  'ch2_prologue',
  'ch2_stage1_clear',
  'ch2_stage2_clear',
  'ch2_midAct',
  'ch2_stage4_clear',
  'ch2_stage5_clear',
  'ch2_ending'
];

export const STORY_SCENES_CH2 = {
  ch2_prologue: {
    id: 'ch2_prologue',
    unlockHint: '進入第二章〈極寒列車〉自動解鎖',
    tag: '第二卷序幕 · 永夜冰原',
    title: '極寒列車・雙彈清算',
    bg: 'assets/bg/story_ch2_intro.jpg',
    btn: '闖入末節貨廂',
    beats: [
      {
        side: 'narrator',
        text: '握緊從大莊家主桌奪來的結霜車票，你在暴風雪夜迎著汽笛聲躍上永不停靠的哥德黑鐵列車——寒氣瞬間結霜槍管。'
      },
      {
        side: 'left',
        speaker: '凍傷檢票員・哈克',
        portrait: P.c1,
        text: '「無票者上車，規矩改為『四空兩實・雙彈清算』。只開一槍就縮手會遭凍傷，連開兩槍以上才能點燃灼熱過載！」'
      }
    ],
    choices: [
      {
        label: '「兩顆實彈？正合我意。」',
        rewardTag: '+1 餘燼',
        effect: fx.ember1,
        reply: [
          { side: 'left', speaker: '凍傷檢票員・哈克', portrait: P.c1, text: '「呵，嘴硬的逃票客。希望你進貨廂後手還扣得動板機！」' }
        ]
      },
      {
        label: '「先暖手，再拿你的鑰匙。」',
        rewardTag: '+10 HP',
        effect: fx.heal10,
        reply: [
          { side: 'right', speaker: '你', portrait: P.playerCh2, text: '（你拉緊風衣推開結冰鐵門，迎面捲來刺骨白霧。）' }
        ]
      }
    ]
  },

  ch2_stage1_clear: {
    id: 'ch2_stage1_clear',
    unlockHint: '擊敗第二章第 1 戰【凍傷檢票員・哈克】解鎖',
    tag: '第二章・第 1 戰後 · 末節貨廂',
    title: '無票者的代價',
    bg: 'assets/bg/story_ch2_intro.jpg',
    btn: '前往三等客廂',
    beats: [
      {
        side: 'left',
        speaker: '凍傷檢票員・哈克',
        portrait: P.c1,
        text: '「銅鉗斷了……鑰匙給你。但別怪我沒提醒，前面三等客廂關的全是被七座賭城淘汰的瘋子。」'
      }
    ],
    choices: [
      {
        label: '「瘋子對瘋子，剛好公平。」',
        rewardTag: '+1 餘燼',
        effect: fx.ember1,
        reply: [
          { side: 'right', speaker: '你', portrait: P.playerCh2, text: '（齒輪鑰匙轉開鐵門，前方傳來左輪上膛的清脆響聲。）' }
        ]
      },
      {
        label: '「順手摸走他口袋裡的車票錢。」',
        rewardTag: '+10 🕯️',
        effect: fx.souls10,
        reply: [
          { side: 'left', speaker: '凍傷檢票員・哈克', portrait: P.c1, text: '「咳……連死人的銅板都搜，你比列車長還狠。」' }
        ]
      }
    ]
  },

  ch2_stage2_clear: {
    id: 'ch2_stage2_clear',
    unlockHint: '擊敗第二章第 2 戰【霜刃流浪漢・艾琳】解鎖',
    tag: '第二章・第 2 戰後 · 三等客廂',
    title: '槍火即體溫',
    bg: 'assets/bg/story_ch2_intro.jpg',
    btn: '推開餐車鐵門',
    beats: [
      {
        side: 'left',
        speaker: '霜刃流浪漢・艾琳',
        portrait: P.c2,
        text: '「呼……好久沒見過在雙彈規則下還敢硬開的傢伙了。你比我想的更能扛。」'
      },
      {
        side: 'left',
        speaker: '霜刃流浪漢・艾琳',
        portrait: P.c2,
        text: '「前面就是餐車和冷凍庫。想停下這班車，就去看看血宴主廚在冰庫裡藏了什麼。」'
      }
    ],
    choices: [
      {
        label: '「謝了，別凍死在這裡。」',
        rewardTag: '+10 HP',
        effect: fx.heal10,
        reply: [
          { side: 'left', speaker: '霜刃流浪漢・艾琳', portrait: P.c2, text: '「這壺烈酒給你暖身。要是真能掀翻車頭，算我欠你一次。」' }
        ]
      },
      {
        label: '「主廚的弱點是什麼？」',
        rewardTag: '+10 🕯️',
        effect: fx.souls10,
        reply: [
          { side: 'left', speaker: '霜刃流浪漢・艾琳', portrait: P.c2, text: '「他貪嘴又愛留後手——別讓他靠雙彈把你拖進冷凍庫。」' }
        ]
      }
    ]
  },

  ch2_midAct: {
    id: 'ch2_midAct',
    unlockHint: '擊敗第二章第 3 戰【血宴主廚・莫里斯】解鎖',
    tag: '第二卷中幕轉折 · 冷凍貨庫',
    title: '冰封的古神心臟',
    bg: 'assets/bg/story_ch2_mid.jpg',
    btn: '殺向鍋爐車廂',
    beats: [
      {
        side: 'narrator',
        text: '撞開冷凍庫重門，數百個裝滿橘紅「瀕死餘燼」的玻璃罐排滿鐵架，黑鐵導管全部輸往車頭深處。'
      },
      {
        side: 'left',
        speaker: '血宴主廚・莫里斯',
        portrait: P.c3,
        text: '「呵呵呵……壯觀吧？大枯竭哪裡是什麼天災——七座賭城和這班列車，正在抽乾全大陸的生命火種！」'
      }
    ],
    choices: [
      {
        label: '「砸碎主導管，讓他們斷氣！」',
        rewardTag: '+1 餘燼',
        effect: fx.ember1,
        reply: [
          { side: 'right', speaker: '你', portrait: P.playerCh2, text: '（一槍托砸裂餘燼導管，滾燙的橘紅火花瞬間湧入你的槍膛！）' }
        ]
      },
      {
        label: '「回收散落的高純度餘燼晶。」',
        rewardTag: '+10 🕯️',
        effect: fx.souls10,
        reply: [
          { side: 'left', speaker: '血宴主廚・莫里斯', portrait: P.c3, text: '「嘖，真沒品味……前面鍋爐房的巴爾會把你烤成焦炭！」' }
        ]
      }
    ]
  },

  ch2_stage4_clear: {
    id: 'ch2_stage4_clear',
    unlockHint: '擊敗第二章第 4 戰【焦炭火夫・巴爾】解鎖',
    tag: '第二章・第 4 戰後 · 鍋爐與貴賓廊',
    title: '沸騰的餘燼',
    bg: 'assets/bg/story_ch2_vip.jpg',
    btn: '踏入貴賓臥廂',
    beats: [
      {
        side: 'left',
        speaker: '焦炭火夫・巴爾',
        portrait: P.c4,
        text: '「咳咳……爐火滅了。穿過這道結霜絲絨廊，就是蒼白伯爵夫人的貴賓臥廂。」'
      },
      {
        side: 'narrator',
        text: '紅熱蒸汽與刺骨寒氣在走廊交匯，門後傳來清脆而冷酷的銀色懷錶滴答聲。'
      }
    ],
    choices: [
      {
        label: '「借你鍋爐最後一點餘溫。」',
        rewardTag: '+10 HP',
        effect: fx.heal10,
        reply: [
          { side: 'left', speaker: '焦炭火夫・巴爾', portrait: P.c4, text: '「拿去吧！用這股熱氣融化那女人的冰紗！」' }
        ]
      },
      {
        label: '「直接踹開絲絨拉門。」',
        rewardTag: '+1 餘燼',
        effect: fx.ember1,
        reply: [
          { side: 'right', speaker: '你', portrait: P.playerCh2, text: '（門鎖碎裂，寒光映照出伯爵夫人冷冽的雙眼。）' }
        ]
      }
    ]
  },

  ch2_stage5_clear: {
    id: 'ch2_stage5_clear',
    unlockHint: '擊敗第二章第 5 戰【蒼白伯爵夫人・薇拉】解鎖',
    tag: '第二卷終幕前夕 · 車頭駕駛室',
    title: '時針與永凍',
    bg: 'assets/bg/story_ch2_vip.jpg',
    btn: '決戰冰棺列車長',
    beats: [
      {
        side: 'left',
        speaker: '蒼白伯爵夫人・薇拉',
        portrait: P.c5,
        text: '「冰紗碎了……你確實比黃金大莊家有趣得多。可惜，聯動閥我已經按下了。」'
      },
      {
        side: 'narrator',
        text: '車頂在暴風雪中掀開，青銅巨輪轟然轉動——冰棺列車長克羅諾斯緩緩舉起結霜懷錶。'
      },
      {
        side: 'left',
        speaker: '冰棺列車長・克羅諾斯',
        portrait: P.c6,
        text: '「終點站到了，無名召喚師。兩顆實彈，一顆送你上路，一顆獻給永凍古神。」'
      }
    ],
    choices: [
      {
        label: '「那我就把你的時鐘打停。」',
        rewardTag: '+1 餘燼',
        effect: fx.ember1,
        reply: [
          { side: 'left', speaker: '冰棺列車長・克羅諾斯', portrait: P.c6, text: '「狂妄……那就讓永夜見證誰先倒下！」' }
        ]
      },
      {
        label: '「調整呼吸，迎接雙彈終局。」',
        rewardTag: '+10 HP',
        effect: fx.heal10,
        reply: [
          { side: 'right', speaker: '你', portrait: P.playerCh2, text: '（暴雪中，你反手扣緊轉輪，眼神比寒鐵更冷。）' }
        ]
      }
    ]
  },

  ch2_ending: {
    id: 'ch2_ending',
    unlockHint: '擊敗第二章最終 Boss【冰棺列車長・克羅諾斯】解鎖',
    tag: '第二卷完結 · 冰牆崩裂',
    title: '極寒列車全破',
    bg: 'assets/bg/story_ch2_end.jpg',
    btn: '🕯️ 返回鎮魂培育室',
    beats: [
      {
        side: 'narrator',
        text: '冰晶骷髏應聲碎裂，失控的永動列車噴吐烈焰，狠狠撞穿前方千丈冰牆！'
      },
      {
        side: 'left',
        speaker: '冰棺列車長・克羅諾斯',
        portrait: P.c6,
        text: '「齒輪停了……但終點站的血月鐘聲已經響起。你逃不出七座賭城的命運……」'
      },
      {
        side: 'narrator',
        text: '失控的列車衝破暴雪與終點鐵閘，濃霧盡頭一輪血色日蝕高懸天際，直插雲霄的哥德式巨塔正敲響喪鐘——〈第三卷：猩紅鐘樓・三彈終審〉。'
      }
    ],
    choices: [
      {
        label: '「下一站，猩紅鐘樓。」',
        reply: [
          { side: 'right', speaker: '你', portrait: P.playerCh2, text: '（你在殘破車頭重新裝滿六發槍膛，直視血月之下那座敲響喪鐘的巨塔。）' }
        ]
      },
      {
        label: '「先回培育室整裝，再登鐘樓。」',
        reply: [
          { side: 'right', speaker: '你', portrait: P.playerCh2, text: '（你收起仍在發燙的左輪，遠方傳來沉重的青銅鐘鳴，在暴雪中久久不散。）' }
        ]
      }
    ]
  }
};


// ===== 第三章〈猩紅鐘樓・三彈終審〉主線劇情 =====
export const STORY_ORDER_CH3 = [
  'ch3_prologue',
  'ch3_stage1_clear',
  'ch3_stage2_clear',
  'ch3_midAct',
  'ch3_stage4_clear',
  'ch3_stage5_clear',
  'ch3_ending'
];

export const STORY_SCENES_CH3 = {
  ch3_prologue: {
    id: 'ch3_prologue',
    tag: '第三章・序幕',
    title: '猩紅鐘樓・三彈終審',
    bg: 'assets/bg/story_ch3_belfry.jpg',
    btn: '🔔 踏入猩紅鐘樓（第 1 戰）',
    beats: [
      {
        side: 'right',
        speaker: '你',
        portrait: P.playerCh3,
        text: '（極寒列車撞開終點鐵閘，車外不是黎明，而是一輪把整座哥德高塔染成血紅的日蝕。）'
      },
      {
        side: 'left',
        speaker: '鐘樓大主教・索倫',
        portrait: 'assets/portraits/ch3_enemy_6.png',
        text: '「歡迎抵達終點，無名召喚師。六膛鎮魂場與極寒列車不過是篩選——這裡的左輪，從第一發就是三空三實。」'
      },
      {
        side: 'right',
        speaker: '你',
        portrait: P.playerCh3,
        text: '「三顆實彈？剛好。把這場遊戲的帳，在這裡一次算清。」'
      }
    ]
  },
  ch3_stage1_clear: {
    id: 'ch3_stage1_clear',
    tag: '第三章・第 1 戰後',
    title: '青銅喪鐘停擺',
    bg: 'assets/bg/story_ch3_belfry.jpg',
    btn: '繼續登塔',
    beats: [
      {
        side: 'left',
        speaker: '敲鐘傀儡・多米尼克',
        portrait: 'assets/portraits/ch3_enemy_1.png',
        text: '「鐺……齒輪卡死了。上層的血淚修女已聽見你的槍聲……」'
      },
      {
        side: 'right',
        speaker: '你',
        portrait: P.playerCh3,
        text: '（戰前將兩隻怪獸一筆劃連成靈魂血契的感覺越來越清晰——這座塔的力量，我也能拿來用。）'
      }
    ]
  },
  ch3_stage2_clear: {
    id: 'ch3_stage2_clear',
    tag: '第三章・第 2 戰後',
    title: '血淚祭壇的真相',
    bg: 'assets/bg/story_ch3_belfry.jpg',
    btn: '前往齒輪刑場',
    beats: [
      {
        side: 'left',
        speaker: '血淚修女・維羅妮卡',
        portrait: 'assets/portraits/ch3_enemy_2.png',
        text: '「這座鐘樓每轉動一圈，就吞噬一名輸家的名字。你贏得越多，大主教越想把你鑄進核心……」'
      }
    ]
  },
  ch3_midAct: {
    id: 'ch3_midAct',
    tag: '第三章・中盤轉折',
    title: '齒輪刑場崩裂',
    bg: 'assets/bg/story_ch3_belfry.jpg',
    btn: '闖入猩紅歌劇廳',
    beats: [
      {
        side: 'left',
        speaker: '齒輪處刑人・莫德雷德',
        portrait: 'assets/portraits/ch3_enemy_3.png',
        text: '「連三彈輪盤都斬不斷你的命線……前方是歌劇魅影與六翼審判者，別死在半路了！」'
      }
    ]
  },
  ch3_stage4_clear: {
    id: 'ch3_stage4_clear',
    tag: '第三章・第 4 戰後',
    title: '午夜詠嘆調謝幕',
    bg: 'assets/bg/story_ch3_belfry.jpg',
    btn: '迎戰墮落熾天使',
    beats: [
      {
        side: 'left',
        speaker: '猩紅魅影・塞壬',
        portrait: 'assets/portraits/ch3_enemy_4.png',
        text: '「呵呵……面具碎了。下一個站在血月前的，是連天使都墮落的六翼守門人。」'
      }
    ]
  },
  ch3_stage5_clear: {
    id: 'ch3_stage5_clear',
    tag: '第三章・最終戰前',
    title: '鐘樓之巔・血月降臨',
    bg: 'assets/bg/story_ch3_belfry.jpg',
    btn: '👑 決戰鐘樓大主教・索倫',
    beats: [
      {
        side: 'left',
        speaker: '墮落審判翼・路西法爾',
        portrait: 'assets/portraits/ch3_enemy_5.png',
        text: '「我的黑焰也攔不住你……去吧，大主教索倫就在鐘樓最高處等你扣下最後一發扳機。」'
      },
      {
        side: 'right',
        speaker: '你',
        portrait: P.playerCh3,
        text: '（推開最後一道彩繪玻璃門，血月正懸在巨型左輪權杖之後。）'
      }
    ]
  },
  ch3_ending: {
    id: 'ch3_ending',
    tag: '第三章・完全通關',
    title: '血月崩碎・鎮魂終結',
    bg: 'assets/bg/story_ch3_belfry.jpg',
    btn: '🕯️ 返回鎮魂培育室',
    beats: [
      {
        side: 'left',
        speaker: '鐘樓大主教・索倫',
        portrait: 'assets/portraits/ch3_enemy_6.png',
        text: '「三顆實彈竟全數偏向吾身……咳呵……別以為敲碎鐘樓就結束了。這裡不過是七座賭城的中繼審判所——真正的『最初賭桌』正在深海海溝底下等你，連你腰間那把左輪都是從那裡流出去的！」'
      },
      {
        side: 'narrator',
        text: '巨型青銅齒輪轟然停轉，血色日蝕應聲崩碎。遠方漆黑海面在碧綠雷光中劈開深淵峽谷，一座沉沒的哥德大聖堂正緩緩升起——〈第四卷：深海沉城・潮汐暗湧〉。'
      }
    ],
    choices: [
      {
        label: '「那就潛進海底，把源頭一起掀翻。」',
        reply: [
          { side: 'right', speaker: '你', portrait: P.playerCh3, text: '（你拂去槍管上的血月灰燼，迎著夾帶海霧的碧綠雷光邁步前行。）' }
        ]
      },
      {
        label: '「先回培育室整裝，再探深海沉城。」',
        reply: [
          { side: 'right', speaker: '你', portrait: P.playerCh3, text: '（你低頭端詳手中仍在共鳴的左輪——這把槍的來歷，該去海底問個清楚了。）' }
        ]
      }
    ]
  }
};
