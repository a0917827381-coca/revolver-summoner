// 戰間「2 選 1 詭異賭局事件」：把劇情直接做成帶代價與報酬的短抉擇，讓不看長文的玩家也自然代入

import { state, saveMeta } from '../core/state.js';
import { MONSTERS } from './monsters.js';
import { MUTATIONS, getMutationsForChapter, getMaxMutationSlots } from './evolution.js';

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
    tag: '🩸 暗巷遭遇 · 賭徒遺物',
    title: '斷臂賭徒的血籌碼',
    prompt: '昏暗走廊裡，一名斷臂賭徒死抓著你遞出沾血的鎮魂幣：\n「求你……把這個帶給頂層的大莊家……」',
    choices: [
      {
        label: '🩸 收下沾血遺物',
        gain: '+30 🕯️ 鎮魂幣',
        cost: '下戰敵方開局多 1 隻殘影血靈',
        execute: () => {
          state.meta.souls += 30;
          saveMeta();
          state.nextStagePenalty = 'enemy_ghost';
          return '你收下溫熱的 +30 🕯️ 鎮魂幣，但一道怨念悄悄跟在你身後……';
        }
      },
      {
        label: '👢 冷血跨過離開',
        gain: '回復 +20 HP · 下戰 +1 餘燼',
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
    tag: '🕯️ 黑簾交易 · 暗市器官',
    title: '無臉荷官的黑市',
    prompt: '黑簾縫隙伸出一隻蒼白的手，托著一顆跳動的古神器官：\n「割一點血，我就把這玩意縫進你的先鋒體內。」',
    choices: [
      {
        label: '🔪 割腕換取器官',
        gain: '第 1 槍免費獲得 1 個異變（滿槽改 +1★）',
        cost: '獻祭 -18 HP',
        canPick: () => state.playerHp > 18,
        execute: () => {
          state.playerHp = Math.max(1, state.playerHp - 18);
          const msg = grantRandomMutationOrStar(0, false);
          return `你忍痛割開掌心（-18 HP），黑霧瞬間包覆先鋒——${msg}`;
        }
      },
      {
        label: '🕯️ 拒絕並順走桌上籌碼',
        gain: '+15 🕯️ 鎮魂幣',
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
    tag: '👁️ 詭異祭壇 · 牆縫低語',
    title: '滲霧的石牆裂縫',
    prompt: '裂開的石牆滲出紫色黑霧，低語誘惑你把左輪伸進去沾染邪力：\n「只要一滴壽命，我就讓你的餘燼瞬間燃滿……」',
    choices: [
      {
        label: '👁️ 伸入槍管沾染邪力',
        gain: '瀕死餘燼直接充至全滿 3/3',
        cost: '本局最大血量 -10',
        canPick: () => state.playerMaxHp > 40,
        execute: () => {
          state.playerMaxHp = Math.max(30, state.playerMaxHp - 10);
          state.playerHp = Math.min(state.playerHp, state.playerMaxHp);
          state.embers = 3;
          return '左輪槍管浮現詭異紫紋！最大血量 -10，瀕死餘燼已直接滿載 3/3！';
        }
      },
      {
        label: '🛡️ 用火把封住裂縫',
        gain: '最大血量 +12 並回復 12 HP',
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
    tag: '💀 戰場殘骸 · 舊日骨匣',
    title: '抓撓作響的符文骨匣',
    prompt: '你在敗者屍堆旁踢到一只刻滿符文的骨匣，裡面傳來急促的抓撓聲。\n打開它，可能是古神遺力，也可能是噬血怨靈。',
    choices: [
      {
        label: '🎲 強行撬開骨匣',
        gain: '60% 最弱梯隊直接 +1★',
        cost: '40% 遭怨靈咬傷 -15 HP（附贈 +25 🕯️）',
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
        label: '🙏 默默掩埋骨匣',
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
    tag: '❄️ 結霜臥鋪 · 亡者車票',
    title: '凍僵乘客的頭等票',
    prompt: '結霜的臥鋪上，一具僵硬的屍體緊握著一張鑲金頭等票，\n票背用指甲刻著一行字：「別相信列車長的規則」。',
    choices: [
      {
        label: '🧊 硬掰開手取走金票',
        gain: '+35 🕯️ 鎮魂幣',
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
        label: '🧥 替他蓋上大衣離開',
        gain: '回復 +15 HP · 餘燼 +1',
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
    tag: '🔥 車廂連接處 · 高壓危機',
    title: '發紅嘶鳴的蒸汽鍋爐閥',
    prompt: '連接處的鍋爐紅得發燙、隨時可能炸裂，卻散發著驚人的熱能：\n伸手汲取餘熱能強化梯隊，但鐵閥會燙穿你的手套。',
    choices: [
      {
        label: '🔥 徒手汲取鍋爐熱能',
        gain: '第 2 槍免費 +1★（若已 3★ 改送第 2 章異變）',
        cost: '高溫灼傷 -15 HP',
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
        label: '💨 拉開洩壓閥取暖',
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
    tag: '🧊 冰鏡走廊 · 詭異倒影',
    title: '對你微笑的鏡中自己',
    prompt: '冰鏡裡的你舉著左輪對你微笑：\n「給我一點鎮魂幣，我把這節車廂的極寒異變送你。」',
    choices: [
      {
        label: '🪞 與倒影擊掌交易',
        gain: '隨機梯隊獲得 1 個第 2 章極寒異變',
        cost: '花費 15 🕯️ 鎮魂幣',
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
        label: '🔨 一槍托砸碎冰鏡',
        gain: '最大血量 +15 並回復 15 HP',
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
    tag: '🚂 煤渣暗角 · 黑市火夫',
    title: '滿臉煤灰的私賣火夫',
    prompt: '滿臉煤灰的火夫壓低聲音拉住你：\n「給點鎮魂幣，我把你下一戰的爐火燒旺，讓你開場自帶厚盾！」',
    choices: [
      {
        label: '🔥 付 15 🕯️ 買高熱黑炭',
        gain: '立刻 +15 HP · 下戰開場我方全體額外 +18 護盾',
        cost: '花費 15 🕯️ 鎮魂幣',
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
        label: '🕯️ 拒絕並撿走散落餘燼幣',
        gain: '+15 🕯️ 鎮魂幣',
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

/** 判斷目前通關的關卡是否觸發「戰間 2 選 1 詭異賭局事件」（第 2、4 戰，及無盡每 3 戰） */
export function shouldTriggerEvent(stageNum) {
  if (stageNum === 2 || stageNum === 4) return true;
  if (stageNum >= 7 && (stageNum - 7) % 3 === 0) return true;
  return false;
}

/** 抽取本局尚未遇過的章節專屬事件 */
export function drawNarrativeEvent(chapter = 1, seenIds = []) {
  const pool = chapter === 2 ? CH2_EVENTS : CH1_EVENTS;
  const fresh = pool.filter(e => !seenIds.includes(e.id));
  const src = fresh.length > 0 ? fresh : pool;
  return src[Math.floor(Math.random() * src.length)];
}
