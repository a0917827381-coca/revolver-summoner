// 戰間「選單對話式・2 選 1 詭異賭局事件」（v8.4）
// 與主線共用同一套 AVG 半身立繪對話舞台，讓 NPC 對戲與風險抉擇無縫融合

import { state, saveMeta } from '../core/state.js?v=18.10';
import { MONSTERS } from './monsters.js?v=18.10';
import { getMutationsForChapter, getMaxMutationSlots } from './evolution.js?v=18.10';
import { getChapter } from './chapters/index.js?v=18.10';

const P = {
  player: 'assets/portraits/player.png',
  dealer: 'assets/portraits/npc_dealer.png',
  gambler: 'assets/portraits/npc_gambler.png',
  rift: 'assets/portraits/npc_rift.png',
  frozen: 'assets/portraits/npc_frozen.png',
  stoker: 'assets/portraits/npc_stoker.png',
  ch4_e1: 'assets/portraits/ch4_enemy_1.png',
  ch4_e2: 'assets/portraits/ch4_enemy_2.png',
  ch4_e4: 'assets/portraits/ch4_enemy_4.png',
  ch4_e6: 'assets/portraits/ch4_enemy_6.png'
};

function grantRandomMutationOrStar(rosterIdx, preferCh2 = false) {
  const cur = state.roster[rosterIdx];
  if (!cur) return '什麼事都沒發生。';
  cur.mutations = cur.mutations || [];
  const def = MONSTERS[cur.id];
  const maxSlots = getMaxMutationSlots(cur.star);
  const pool = getMutationsForChapter(state.chapter).filter(m => !cur.mutations.includes(m.id));
  const preferred = preferCh2 ? pool.filter(m => m.chapterOnly === 2) : [];
  const finalPool = preferred.length > 0 ? preferred : pool;

  if (cur.mutations.length < maxSlots && finalPool.length > 0) {
    const pick = finalPool[Math.floor(Math.random() * finalPool.length)];
    cur.mutations.push(pick.id);
    return `【${def.name}】獲得古神異變「${pick.icon} ${pick.name}」！`;
  }
  cur.star += 1;
  return `【${def.name}】槽位已滿，改為直接升階至 ${cur.star}★！`;
}

export const CH1_EVENTS = [
  {
    id: 'ch1_gambler_chip',
    tag: '暗巷遭遇 · 賭徒遺物',
    title: '斷臂賭徒的血籌碼',
    bg: 'assets/bg/story_prologue.jpg',
    speaker: '斷臂賭徒',
    portrait: P.gambler,
    beats: [
      {
        side: 'left',
        speaker: '斷臂賭徒',
        portrait: P.gambler,
        text: '「求你……我撐不到頂層了。幫我把這些沾血的鎮魂幣帶給大莊家，就當我還清了……」'
      }
    ],
    choices: [
      {
        label: '收下沾血遺物',
        gain: '+30 🕯️',
        cost: '下戰敵方多 1 血靈',
        execute: () => {
          state.meta.souls += 30;
          saveMeta();
          state.nextStagePenalty = 'enemy_ghost';
          return '你收下溫熱的 +30 🕯️ 鎮魂幣，但一道怨念悄悄跟在你身後……';
        }
      },
      {
        label: '冷血跨過離開',
        gain: '+20 HP · +1 餘燼',
        cost: '無代價',
        execute: () => {
          state.playerHp = Math.min(state.playerMaxHp, state.playerHp + 20);
          state.embers = Math.min(3, state.embers + 1);
          return '你甩開他的手穩住呼吸：回復 +20 HP，瀕死餘燼 +1！';
        }
      }
    ]
  },
  {
    id: 'ch1_faceless_dealer',
    tag: '黑簾交易 · 暗市器官',
    title: '無臉荷官的黑市',
    bg: 'assets/bg/altar_evolve_bg.jpg',
    speaker: '無臉荷官',
    portrait: P.dealer,
    beats: [
      {
        side: 'left',
        speaker: '無臉荷官',
        portrait: P.dealer,
        text: '「這顆剛摘下來的古神器官還在跳呢。付出一點靈魂代價，我就幫你嵌進先鋒體內。」'
      }
    ],
    choices: [
      {
        label: '獻祭生命換器官',
        gain: '第 1 槍獲 1 異變',
        cost: '-18 HP',
        canPick: () => state.playerHp > 18,
        execute: () => {
          state.playerHp = Math.max(1, state.playerHp - 18);
          const msg = grantRandomMutationOrStar(0, false);
          return `你忍痛劃開掌心簽下血契（-18 HP），黑霧瞬間包覆先鋒——${msg}`;
        }
      },
      {
        label: '拒絕並順走桌上籌碼',
        gain: '+15 🕯️',
        cost: '無代價',
        execute: () => {
          state.meta.souls += 15;
          saveMeta();
          return '荷官低笑一聲退回陰影，你順手帶走 +15 🕯️ 鎮魂幣。';
        }
      }
    ]
  },
  {
    id: 'ch1_wall_whisper',
    tag: '詭異祭壇 · 牆縫低語',
    title: '滲霧的石牆裂縫',
    bg: 'assets/bg/story_midAct.jpg',
    speaker: '裂縫低語',
    portrait: P.rift,
    beats: [
      {
        side: 'left',
        speaker: '裂縫低語',
        portrait: P.rift,
        text: '「把左輪伸進紫霧裡吧……只要一滴壽命，我就讓你的瀕死餘燼瞬間燃滿。」'
      }
    ],
    choices: [
      {
        label: '伸入槍管沾染邪力',
        gain: '餘燼全滿 3/3',
        cost: '最大血量 -10',
        canPick: () => state.playerMaxHp > 40,
        execute: () => {
          state.playerMaxHp = Math.max(30, state.playerMaxHp - 10);
          state.playerHp = Math.min(state.playerHp, state.playerMaxHp);
          state.embers = 3;
          return '左輪槍管浮現詭異紫紋！最大血量 -10，瀕死餘燼已直接滿載 3/3！';
        }
      },
      {
        label: '用火把封住裂縫',
        gain: '最大血量 +12 並回血',
        cost: '無代價',
        execute: () => {
          state.playerMaxHp += 12;
          state.playerHp = Math.min(state.playerMaxHp, state.playerHp + 12);
          return '低語在火焰中消散，你的心智更加穩固（最大血量 +12、回血 +12）！';
        }
      }
    ]
  },
  {
    id: 'ch1_bone_box',
    tag: '戰場殘骸 · 舊日骨匣',
    title: '抓撓作響的符文骨匣',
    bg: 'assets/bg/story_midAct.jpg',
    speaker: '符文骨匣',
    portrait: P.rift,
    beats: [
      {
        side: 'left',
        speaker: '符文骨匣',
        portrait: P.rift,
        text: '（敗者屍堆旁的符文骨匣傳來急促抓撓聲——裡面可能是古神遺力，也可能是噬血怨靈。）'
      }
    ],
    choices: [
      {
        label: '強行撬開骨匣',
        gain: '60% 最弱怪 +1★',
        cost: '40% -15 HP（附 +25 🕯️）',
        execute: () => {
          if (Math.random() < 0.6) {
            let weakIdx = 0;
            state.roster.forEach((r, i) => { if (r.star < state.roster[weakIdx].star) weakIdx = i; });
            state.roster[weakIdx].star += 1;
            const def = MONSTERS[state.roster[weakIdx].id];
            return `骨匣迸出金紅古神光柱！【${def.name}】直接升階至 ${state.roster[weakIdx].star}★！`;
          }
          state.playerHp = Math.max(1, state.playerHp - 15);
          state.meta.souls += 25;
          saveMeta();
          return '怨靈撲面咬傷了你（-15 HP），但匣底掉落了 +25 🕯️ 鎮魂幣！';
        }
      },
      {
        label: '默默掩埋骨匣',
        gain: '回復 +25 HP',
        cost: '無代價',
        execute: () => {
          state.playerHp = Math.min(state.playerMaxHp, state.playerHp + 25);
          return '抓撓聲漸漸平息，你趁機包紮傷口回復了 +25 HP。';
        }
      }
    ]
  }
];

export const CH2_EVENTS = [
  {
    id: 'ch2_frozen_ticket',
    tag: '結霜臥鋪 · 亡者車票',
    title: '凍僵乘客的頭等票',
    bg: 'assets/bg/story_ch2_intro.jpg',
    speaker: '凍僵乘客',
    portrait: P.frozen,
    beats: [
      {
        side: 'left',
        speaker: '凍僵乘客',
        portrait: P.frozen,
        text: '（僵硬的手指死攥著一張鑲金頭等票，票背用指甲刻著一行字：「別相信列車長的規則」。）'
      }
    ],
    choices: [
      {
        label: '硬掰開手取走金票',
        gain: '+35 🕯️',
        cost: '寒氣侵體 -12 HP',
        canPick: () => state.playerHp > 12,
        execute: () => {
          state.playerHp = Math.max(1, state.playerHp - 12);
          state.meta.souls += 35;
          saveMeta();
          return '指尖被凍傷（-12 HP），但鑲金頭等票換來了 +35 🕯️ 鎮魂幣！';
        }
      },
      {
        label: '替他蓋上大衣離開',
        gain: '+15 HP · +1 餘燼',
        cost: '無代價',
        execute: () => {
          state.playerHp = Math.min(state.playerMaxHp, state.playerHp + 15);
          state.embers = Math.min(3, state.embers + 1);
          return '車廂寒風似乎稍稍緩和：回復 +15 HP，瀕死餘燼 +1！';
        }
      }
    ]
  },
  {
    id: 'ch2_boiler_valve',
    tag: '車廂連接處 · 高壓危機',
    title: '發紅嘶鳴的蒸汽鍋爐閥',
    bg: 'assets/bg/story_ch2_vip.jpg',
    speaker: '高壓鍋爐',
    portrait: P.stoker,
    beats: [
      {
        side: 'left',
        speaker: '私賣火夫',
        portrait: P.stoker,
        text: '「嘿，這顆鍋爐快炸了！敢徒手抓一把高壓餘熱的話，能直接把你第二隻怪燒進下一階！」'
      }
    ],
    choices: [
      {
        label: '徒手汲取鍋爐熱能',
        gain: '第 2 槍 +1★（或極寒異變）',
        cost: '灼傷 -15 HP',
        canPick: () => state.playerHp > 15,
        execute: () => {
          state.playerHp = Math.max(1, state.playerHp - 15);
          const cur = state.roster[1];
          if (cur && cur.star < 3) {
            cur.star += 1;
            const def = MONSTERS[cur.id];
            return `掌心焦黑（-15 HP），但熾熱蒸汽讓【${def.name}】直接升階至 ${cur.star}★！`;
          }
          const msg = grantRandomMutationOrStar(1, true);
          return `掌心焦黑（-15 HP），熾熱蒸汽注入體內——${msg}`;
        }
      },
      {
        label: '拉開洩壓閥取暖',
        gain: '回復 +22 HP',
        cost: '無代價',
        execute: () => {
          state.playerHp = Math.min(state.playerMaxHp, state.playerHp + 22);
          return '溫熱白霧驅散了失溫，你穩穩回復了 +22 HP！';
        }
      }
    ]
  },
  {
    id: 'ch2_ice_mirror',
    tag: '冰鏡走廊 · 詭異倒影',
    title: '對你微笑的鏡中自己',
    bg: 'assets/bg/story_ch2_mid.jpg',
    speaker: '冰鏡倒影',
    portrait: P.player,
    beats: [
      {
        side: 'left',
        speaker: '冰鏡裡的你',
        portrait: P.player,
        text: '「別緊張，我只是這節車廂的倒影。給我一點鎮魂幣，我把極寒異變塞進你的梯隊。」'
      }
    ],
    choices: [
      {
        label: '與倒影擊掌交易',
        gain: '隨機梯隊獲極寒異變',
        cost: '花費 15 🕯️',
        canPick: () => state.meta.souls >= 15,
        execute: () => {
          state.meta.souls -= 15;
          saveMeta();
          const openIdx = state.roster.findIndex(r => (r.mutations || []).length < getMaxMutationSlots(r.star));
          const targetIdx = openIdx >= 0 ? openIdx : 2;
          const msg = grantRandomMutationOrStar(targetIdx, true);
          return `你付了 15 🕯️ 鎮魂幣，鏡面寒氣湧出——${msg}`;
        }
      },
      {
        label: '一槍托砸碎冰鏡',
        gain: '最大血量 +15 並回血',
        cost: '無代價',
        execute: () => {
          state.playerMaxHp += 15;
          state.playerHp = Math.min(state.playerMaxHp, state.playerHp + 15);
          return '冰鏡應聲粉碎，幻覺消散！本局最大血量 +15 並回復 15 HP！';
        }
      }
    ]
  },
  {
    id: 'ch2_coal_stoker',
    tag: '煤渣暗角 · 黑市火夫',
    title: '滿臉煤灰的私賣火夫',
    bg: 'assets/bg/story_ch2_vip.jpg',
    speaker: '私賣火夫',
    portrait: P.stoker,
    beats: [
      {
        side: 'left',
        speaker: '私賣火夫',
        portrait: P.stoker,
        text: '「噓……給點鎮魂幣，我把你下一戰的爐火燒旺，讓你開場全隊自帶厚盾！」'
      }
    ],
    choices: [
      {
        label: '付 15 🕯️ 買高熱黑炭',
        gain: '+15 HP · 下戰全隊 +18 盾',
        cost: '花費 15 🕯️',
        canPick: () => state.meta.souls >= 15,
        execute: () => {
          state.meta.souls -= 15;
          saveMeta();
          state.playerHp = Math.min(state.playerMaxHp, state.playerHp + 15);
          state.nextStageBuff = 'start_shield';
          return '爐火轟鳴！回復 +15 HP，下一戰我方登場怪獸開戰將自帶 +18 護盾！';
        }
      },
      {
        label: '拒絕並撿走散落餘燼幣',
        gain: '+15 🕯️',
        cost: '無代價',
        execute: () => {
          state.meta.souls += 15;
          saveMeta();
          return '你揮手拒絕，順手從煤堆撿起 +15 🕯️ 鎮魂幣。';
        }
      }
    ]
  }
];


export const CH4_EVENTS = [
  {
    id: 'ch4_sunken_beacon',
    tag: '深海棧橋 · 沉船潮匣',
    title: '溺光燈塔的走私潮匣',
    bg: 'assets/bg/story_ch4_abyss.jpg',
    speaker: '殘存燈塔守',
    portrait: P.ch4_e1,
    beats: [
      {
        side: 'left',
        speaker: '殘存燈塔守',
        portrait: P.ch4_e1,
        text: '「海溝裡的沉船保險匣被潮汐沖上來了……裡面全是深海沉城抽乾的鎮魂幣，只是鎖孔滲著黑血。」'
      }
    ],
    choices: [
      {
        label: '強撬潮蝕保險匣',
        gain: '+35 🕯️',
        cost: '下戰敵方多 1 血靈',
        execute: () => {
          state.meta.souls += 35;
          saveMeta();
          state.nextStagePenalty = 'enemy_ghost';
          return '你撬開沉船匣帶走 +35 🕯️ 鎮魂幣，但一縷深淵溺靈悄然纏上你的槍影……';
        }
      },
      {
        label: '汲取燈塔提燈餘火',
        gain: '+22 HP · +1 餘燼',
        cost: '無代價',
        execute: () => {
          state.playerHp = Math.min(state.playerMaxHp, state.playerHp + 22);
          state.embers = Math.min(3, state.embers + 1);
          return '幽青燈火融入槍膛：回復 +22 HP，並獲得 +1 顆餘燼（可供深淵改膛）！';
        }
      }
    ]
  },
  {
    id: 'ch4_coral_graft',
    tag: '沉城展廳 · 禁忌嫁接',
    title: '珊瑚收藏家的活體標本',
    bg: 'assets/bg/arena_ch4_bg.jpg',
    speaker: '珊瑚收藏家',
    portrait: P.ch4_e2,
    beats: [
      {
        side: 'left',
        speaker: '珊瑚收藏家',
        portrait: P.ch4_e2,
        text: '「這枚剛從海溝剝下的深淵器官還在發光呢。願意割出一點鮮血的話，我就替你的先鋒完成嫁接。」'
      }
    ],
    choices: [
      {
        label: '以鮮血換取深海異變',
        gain: '第 1 槍獲 1 異變',
        cost: '-18 HP',
        canPick: () => state.playerHp > 18,
        execute: () => {
          state.playerHp = Math.max(1, state.playerHp - 18);
          const msg = grantRandomMutationOrStar(0, false);
          return `碧綠海霧纏住先鋒（-18 HP）——${msg}`;
        }
      },
      {
        label: '順走展櫃裡的深海珍珠幣',
        gain: '+20 🕯️',
        cost: '無代價',
        execute: () => {
          state.meta.souls += 20;
          saveMeta();
          return '你冷笑著收走展櫃旁的 +20 🕯️ 鎮魂幣，轉身踏入下層海域。';
        }
      }
    ]
  },
  {
    id: 'ch4_siren_spring',
    tag: '深淵聖殿 · 碧綠潮泉',
    title: '共振低鳴的海底潮泉',
    bg: 'assets/bg/story_ch4_abyss.jpg',
    speaker: '深淵歌姬殘音',
    portrait: P.ch4_e4,
    beats: [
      {
        side: 'left',
        speaker: '深淵歌姬殘音',
        portrait: P.ch4_e4,
        text: '「把左輪浸入潮泉吧……獻出一絲命源，三顆餘燼將立刻燃至滿載，任你揮霍深淵改膛。」'
      }
    ],
    choices: [
      {
        label: '浸入左輪汲取滿載潮能',
        gain: '餘燼全滿 3/3',
        cost: '最大血量 -10',
        canPick: () => state.playerMaxHp > 40,
        execute: () => {
          state.playerMaxHp = Math.max(30, state.playerMaxHp - 10);
          state.playerHp = Math.min(state.playerHp, state.playerMaxHp);
          state.embers = 3;
          return '左輪槍管浮現碧綠潮紋！最大血量 -10，餘燼直接滿載 3/3！';
        }
      },
      {
        label: '傾聽潮聲穩固心智',
        gain: '最大血量 +14 並回血',
        cost: '無代價',
        execute: () => {
          state.playerMaxHp += 14;
          state.playerHp = Math.min(state.playerMaxHp, state.playerHp + 14);
          return '低吟聲化為溫潤海流，你的體魄更為堅韌（最大血量 +14、回血 +14）！';
        }
      }
    ]
  },
  {
    id: 'ch4_abyss_wager',
    tag: '海溝祭壇 · 深淵暗賭',
    title: '無臉荷官的沉淵骨骰',
    bg: 'assets/bg/arena_ch4_bg.jpg',
    speaker: '深淵荷官',
    portrait: P.ch4_e6,
    beats: [
      {
        side: 'left',
        speaker: '深淵荷官',
        portrait: P.ch4_e6,
        text: '「離王座只剩幾步了，召喚師。要不要擲一次深淵骨骰，賭一把隊伍直接升星——還是保守蓄盾？」'
      }
    ],
    choices: [
      {
        label: '擲出深淵骨骰',
        gain: '65% 最弱怪 +1★',
        cost: '35% -15 HP（附 +30 🕯️）',
        execute: () => {
          if (Math.random() < 0.65) {
            let weakIdx = 0;
            state.roster.forEach((r, i) => { if (r.star < state.roster[weakIdx].star) weakIdx = i; });
            state.roster[weakIdx].star += 1;
            const def = MONSTERS[state.roster[weakIdx].id];
            return `骨骰停在三叉戟紋！【${def.name}】沐浴潮光直接升階至 ${state.roster[weakIdx].star}★！`;
          }
          state.playerHp = Math.max(1, state.playerHp - 15);
          state.meta.souls += 30;
          saveMeta();
          return '海壓反噬震傷了你（-15 HP），但祭壇吐出了 +30 🕯️ 鎮魂幣作為賭注！';
        }
      },
      {
        label: '穩妥休整並凝聚潮盾',
        gain: '+18 HP · 下戰全隊 +18 盾',
        cost: '無代價',
        execute: () => {
          state.playerHp = Math.min(state.playerMaxHp, state.playerHp + 18);
          state.nextStageBuff = 'start_shield';
          return '你收斂殺意整理彈倉：回復 +18 HP，下一戰我方登場怪獸開局自帶 +18 護盾！';
        }
      }
    ]
  }
];

/** 判斷目前通關的關卡是否觸發「戰間 2 選 1 詭異賭局事件」（第 2、4 戰，及無盡每 3 戰） */
export function shouldTriggerEvent(stageNum) {
  if (stageNum === 2 || stageNum === 4) return true;
  if (stageNum >= 7 && (stageNum - 7) % 3 === 0) return true;
  return false;
}

/** 抽取本局尚未遇過的章節專屬事件 */
export function drawNarrativeEvent(chapter = 1, seenIds = []) {
  const chEvents = getChapter(chapter)?.events;
  const pool = (Array.isArray(chEvents) && chEvents.length > 0)
    ? chEvents
    : (chapter === 4 ? CH4_EVENTS : (chapter === 2 ? CH2_EVENTS : CH1_EVENTS));
  const fresh = pool.filter(e => !seenIds.includes(e.id));
  const src = fresh.length > 0 ? fresh : pool;
  return src[Math.floor(Math.random() * src.length)];
}
