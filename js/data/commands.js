// 6 招「瀕死餘燼」古神禁術池（集滿 3 格餘燼時隨機抽 3 招供玩家 3 選 1，完全不碰子彈、純戰術翻盤！）

import { state, spawnBurst, spawnShock, spawnFloat } from '../core/state.js?v=18.10';
import { MONSTERS } from './monsters.js?v=18.10';
import { SFX } from '../core/audio.js?v=18.10';
import { viewport, layoutUnits } from '../ui/canvas.js?v=18.10';

export const ELDRITCH_COMMANDS = [
  {
    id: 'madness',
    icon: '👁️',
    name: '瘋狂低語',
    tag: 'SAN值歸零・內鬨反噬',
    desc: '讓敵方攻擊力最高的怪陷入瘋狂：本回合出招改為狠狠劈向自家隊友（若孤身一人則劈向敵方召喚師！）',
    canUse: () => state.enemyUnits.length > 0,
    execute: () => {
      let top = state.enemyUnits[0];
      state.enemyUnits.forEach(u => { if (u.atk > top.atk) top = u; });
      top.madness = true;
      top.powerFlash = 1.0;
      SFX.cast();
      spawnShock(top.homeX, top.homeY, '#c084fc', 90);
      spawnBurst(top.homeX, top.homeY, '#c084fc', 28);
      spawnFloat(top.homeX, top.homeY - 46, '👁️ 陷入瘋狂！', '#e879f9', 18);
      return `👁️ 瘋狂低語！敵方【${top.name}】SAN 值歸零，本回合將反噬自家陣營！`;
    }
  },
  {
    id: 'assimilate',
    icon: '🩸',
    name: '血肉同化',
    tag: '獻祭合體・溢出貫穿',
    desc: '吞噬我方最弱 1 隻怪，將其 150% 攻血灌入最強怪獸並賦予「溢出貫穿」（擊殺溢傷直轟敵方召喚師！）',
    canUse: () => state.myUnits.length > 0,
    execute: () => {
      if (state.myUnits.length === 1) {
        const solo = state.myUnits[0];
        const addAtk = Math.round(solo.atk * 0.55);
        const addHp = Math.round(solo.hp * 0.55);
        solo.atk += addAtk;
        solo.maxHp += addHp;
        solo.hp += addHp;
        solo.overkill = true;
        solo.powerFlash = 1.0;
        SFX.upgrade();
        spawnShock(solo.homeX, solo.homeY, '#ef4444', 95);
        spawnFloat(solo.homeX, solo.homeY - 48, `🩸 血肉覺醒 +${addAtk}攻 貫穿!`, '#fca5a5', 16);
        return `🩸 血肉同化！【${solo.name}】吞噬餘燼覺醒，獲得 +${addAtk} 攻與溢出貫穿！`;
      }
      let weakIdx = 0;
      let strongIdx = 0;
      state.myUnits.forEach((u, i) => {
        if (u.hp + u.atk < state.myUnits[weakIdx].hp + state.myUnits[weakIdx].atk) weakIdx = i;
        if (u.hp + u.atk * 2 > state.myUnits[strongIdx].hp + state.myUnits[strongIdx].atk * 2) strongIdx = i;
      });
      if (weakIdx === strongIdx) weakIdx = strongIdx === 0 ? 1 : 0;
      const food = state.myUnits[weakIdx];
      const host = state.myUnits[strongIdx];
      const addAtk = Math.round(food.atk * 1.5);
      const addHp = Math.round(food.hp * 1.5);
      host.atk += addAtk;
      host.maxHp += addHp;
      host.hp += addHp;
      host.star = (host.star || 1) + 1;
      host.overkill = true;
      host.powerFlash = 1.0;
      spawnBurst(food.homeX, food.homeY, '#ef4444', 28);
      state.myUnits.splice(weakIdx, 1);
      layoutUnits();
      SFX.upgrade();
      spawnShock(host.homeX, host.homeY, '#ef4444', 100);
      spawnFloat(host.homeX, host.homeY - 50, `🩸 吞噬合體 +${addAtk}攻 貫穿!`, '#fca5a5', 17);
      return `🩸 血肉同化！【${host.name}】吞噬了【${food.name}】，爆增 +${addAtk} 攻並獲得溢出貫穿！`;
    }
  },
  {
    id: 'tentacle_drag',
    icon: '🐙',
    name: '裂縫拖曳',
    tag: '粉碎護盾・強制處決',
    desc: '把敵方最脆弱的後排怪拖到 1 號坦位、粉碎敵方全體護盾，並讓該目標本回合受到 1.5 倍傷害！',
    canUse: () => state.enemyUnits.length > 0,
    execute: () => {
      let weakIdx = 0;
      state.enemyUnits.forEach((u, i) => {
        u.shield = 0;
        if (u.hp < state.enemyUnits[weakIdx].hp) weakIdx = i;
      });
      const [victim] = state.enemyUnits.splice(weakIdx, 1);
      victim.vuln = true;
      victim.hitFlash = 1;
      state.enemyUnits.unshift(victim);
      state.focusEnemyUid = victim.uid;
      layoutUnits();
      SFX.shatter();
      spawnShock(victim.homeX, victim.homeY, '#34d399', 95);
      spawnBurst(victim.homeX, victim.homeY, '#10b981', 30);
      spawnFloat(victim.homeX, victim.homeY - 48, '🐙 碎盾＋脆弱 1.5x!', '#6ee7b7', 17);
      return `🐙 裂縫拖曳！敵方全體破盾，【${victim.name}】被拖上 1 號位且受創 1.5 倍！`;
    }
  },
  {
    id: 'death_pact',
    icon: '⏳',
    name: '亡靈契約',
    tag: '同歸於盡・死後復仇',
    desc: '本回合我方每陣亡 1 隻怪，解體瞬間立刻朝敵方召喚師射出等於自身攻擊力的「餘燼怨魂」（遺言雙倍）！',
    canUse: () => state.myUnits.length > 0,
    execute: () => {
      state.myUnits.forEach(u => {
        u.deathVengeance = true;
        u.powerFlash = 1.0;
        spawnBurst(u.homeX, u.homeY, '#fbbf24', 14);
      });
      SFX.cast();
      const { W, H } = viewport;
      spawnShock(W / 2, H * 0.78, '#fbbf24', 110);
      spawnFloat(W / 2, H * 0.68, '⏳ 全員簽訂亡靈復仇契約！', '#fde047', 17);
      return '⏳ 亡靈契約生效！本回合我方任何怪獸陣亡都將以怨魂直擊敵方召喚師！';
    }
  },
  {
    id: 'abyss_mirror',
    icon: '🪞',
    name: '深淵鏡像',
    tag: '獻祭 12 HP・複製全場王牌',
    desc: '獻祭自身 12 HP，立刻複製全場目前最強的怪獸（連敵方王牌也能複製！）搶佔先手，回合結束消散。',
    canUse: () => (state.myUnits.length > 0 || state.enemyUnits.length > 0) && state.playerHp > 12,
    execute: () => {
      const all = [...state.myUnits, ...state.enemyUnits];
      let best = all[0];
      all.forEach(u => {
        if (u.atk * 2 + u.hp > best.atk * 2 + best.hp) best = u;
      });
      state.playerHp = Math.max(1, state.playerHp - 12);
      const def = MONSTERS[best.monId] || MONSTERS.blood;
      const clone = {
        uid: Math.random().toString(36).slice(2),
        side: 'mine',
        monId: best.monId,
        star: best.star || 1,
        name: `幻影・${def.name}`,
        icon: def.icon,
        color: '#a855f7',
        maxHp: best.maxHp,
        hp: best.maxHp,
        atk: best.atk,
        shield: best.shield || 0,
        special: best.special || null,
        phantom: true,
        hitFlash: 0,
        powerFlash: 1.0,
        recoilY: 0,
        wobble: Math.random() * 6,
        homeX: viewport.W / 2,
        homeY: viewport.H * 0.78,
        x: viewport.W / 2,
        y: viewport.H * 0.78
      };
      state.myUnits.unshift(clone);
      layoutUnits();
      SFX.cast();
      spawnShock(clone.homeX, clone.homeY, '#c084fc', 100);
      spawnBurst(clone.homeX, clone.homeY, '#a855f7', 32);
      spawnFloat(clone.homeX, clone.homeY - 48, `🪞 複製【${def.name}】!`, '#e879f9', 17);
      return `🪞 深淵鏡像！獻祭 12 HP 複製出【${clone.name}】（攻${clone.atk}）搶佔先手！`;
    }
  },
  {
    id: 'old_eclipse',
    icon: '🌑',
    name: '舊日蝕刻',
    tag: '竊取全場力量・一刀定勝負',
    desc: '從敵方全體怪獸各竊取 30% 攻擊力，將奪來的總攻擊力全部疊加到我方 1 號位怪獸身上（持續本回合）！',
    canUse: () => state.myUnits.length > 0 && state.enemyUnits.length > 0,
    execute: () => {
      let stolen = 0;
      state.enemyUnits.forEach(u => {
        const take = Math.max(2, Math.round(u.atk * 0.3));
        u.atk = Math.max(1, u.atk - take);
        u.tempAtkPenalty = (u.tempAtkPenalty || 0) + take;
        u.hitFlash = 0.8;
        stolen += take;
        spawnBurst(u.homeX, u.homeY, '#6366f1', 12);
      });
      const front = state.myUnits[0];
      front.atk += stolen;
      front.tempAtkBonus = (front.tempAtkBonus || 0) + stolen;
      front.powerFlash = 1.0;
      SFX.upgrade();
      spawnShock(front.homeX, front.homeY, '#fde047', 96);
      spawnFloat(front.homeX, front.homeY - 50, `🌑 竊取 +${stolen} 攻!`, '#fde047', 18);
      return `🌑 舊日蝕刻！吸走敵方全體共 ${stolen} 點攻擊力，全數灌入我方 1 號位【${front.name}】！`;
    }
  }
,
  {
    id: 'absolute_zero',
    chapterOnly: 2,
    icon: '❄️',
    name: '絕對零度',
    tag: '冰封王牌・跳過行動',
    desc: '召喚極寒霜柱徹底冰封敵方攻擊最高的怪獸，使其本回合無法行動並額外破除所有護盾！',
    canUse: () => state.enemyUnits.length > 0,
    execute: () => {
      let top = state.enemyUnits[0];
      state.enemyUnits.forEach(u => { if (u.atk > top.atk) top = u; });
      top.frozen = true;
      top.shield = 0;
      top.hitFlash = 1;
      SFX.shatter();
      spawnShock(top.homeX, top.homeY, '#38bdf8', 96);
      spawnBurst(top.homeX, top.homeY, '#bae6fd', 32);
      spawnFloat(top.homeX, top.homeY - 46, '❄️ 絕對零度冰封！', '#7dd3fc', 18);
      return `❄️ 絕對零度！敵方【${top.name}】慘遭冰封破盾，本回合無法行動！`;
    }
  },
  {
    id: 'boiler_blast',
    chapterOnly: 2,
    icon: '🔥',
    name: '鍋爐引爆',
    tag: '護盾轉真傷・直轟本體',
    desc: '引爆我方場上全體怪獸護盾（至少 15 點），將總護盾值轉成真實傷害轟擊敵方召喚師（單次上限 95 傷）！',
    canUse: () => state.myUnits.reduce((s, u) => s + (u.shield || 0), 0) >= 15,
    execute: () => {
      let totalShield = 0;
      state.myUnits.forEach(u => {
        if (u.shield > 0) {
          totalShield += u.shield;
          spawnBurst(u.homeX, u.homeY, '#fb923c', 18);
          u.shield = 0;
        }
      });
      const rawDmg = Math.max(15, Math.round(totalShield));
      const dmg = Math.min(95, rawDmg);
      const halfHp = Math.ceil((state.enemyMaxHp || 100) * 0.5);
      const minFloor = (state.stage === 6 && !state.bossPhase2Triggered && state.enemyHp > halfHp) ? halfHp : 1;
      state.enemyHp = Math.max(minFloor, state.enemyHp - dmg);
      SFX.bangLoud();
      const { W } = viewport;
      spawnShock(W / 2, 28, '#f97316', 115);
      spawnBurst(W / 2, 28, '#fde047', 34);
      spawnFloat(W / 2, 54, `🔥 鍋爐引爆 -${dmg} 真傷!`, '#fdba74', 21);
      const capNote = rawDmg > 95 ? '（觸及單次上限 95）' : '';
      return `🔥 鍋爐引爆！獻祭全體 ${totalShield} 點護盾，對敵方召喚師轟出 ${dmg} 點真傷${capNote}！`;
    }
  }
];

export function drawRandomCommands(count = 3) {
  const shuffle = arr => {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };
  const pool = ELDRITCH_COMMANDS.filter(c => !c.chapterOnly || c.chapterOnly === state.chapter);
  const usable = pool.filter(c => !c.canUse || c.canUse());
  const locked = pool.filter(c => c.canUse && !c.canUse());
  return [...shuffle(usable), ...shuffle(locked)].slice(0, count);
}
