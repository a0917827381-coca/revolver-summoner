// 怪獸四拍戰鬥演出：支援集火目標、6 招古神禁術、6 種古神異變器官（反傷/全隊盾/雙擊/斬殺追擊/怨魂爆破/賭徒血契）與魂幣結算

import { state, saveMeta, spawnBurst, spawnShock, spawnSlash, spawnProjectile, spawnBeam, spawnAfterimage, spawnShieldBurst, spawnGroundCrack, spawnFloat, saveBestStage, grantRunSouls, hasSeenStory, markStorySeen } from './state.js';
import { MONSTERS, starMult } from '../data/monsters.js';
import { STORY_SCENES, STORY_SCENES_CH2 } from '../data/story.js';
import { SFX } from './audio.js';
import { viewport, layoutUnits } from '../ui/canvas.js';
import { getMonsterPartImages } from '../ui/skeleton.js';
import { setLog, updateUI, showStoryCard, showNarrativeEvent, showRosterUpgrade, showGameOver, showEnemyBubble } from '../ui/hud.js';
import { getBossBanter } from '../data/bossDialogue.js';
import { shouldTriggerEvent, drawNarrativeEvent } from '../data/events.js';
import { startRouletteRound } from './roulette.js';

const RANGED_STYLES = {
  archer: 'arrow',
  bomber: 'bomb',
  dragon: 'beam',
  vampire: 'bat',
  ice_inquisitor: 'arrow'
};

const ATTACK_STYLES = {
  golem: 'slam',
  titan: 'slam',
  wolf: 'dash',
  reaper: 'dash',
  blood: 'dash',
  archer: 'volley',
  bomber: 'lob',
  dragon: 'beam',
  vampire: 'siphon',
  slime: 'jelly',
  frost_guard: 'slam',
  ice_inquisitor: 'volley',
  permafrost_mech: 'slam'
};

const SKILL_LABELS = {
  golem: '深淵重盾猛擊',
  slime: '腐蝕黏液轟擊',
  wolf: '裂隙利爪突襲',
  archer: '古神穿透骨箭',
  bomber: '熔岩法球爆破',
  vampire: '血觸手吸魂槍',
  dragon: '星海古龍吐息',
  titan: '星穹古戟裁決',
  reaper: '血月巨鐮處決',
  frost_guard: '極寒塔盾猛砸',
  ice_inquisitor: '霜晶三連貫穿',
  permafrost_mech: '永凍鐵錨裁決',
  blood: '血祭狂刃斬擊'
};

let onNextStageCb = null;
let onRestartCb = null;
let onOpenSanctumCb = null;
let onEnterCh2Cb = null;

export function setBattleCallbacks(onNextStage, onRestart, onOpenSanctum = null, onEnterCh2 = null) {
  onNextStageCb = onNextStage;
  onRestartCb = onRestart;
  onOpenSanctumCb = onOpenSanctum;
  onEnterCh2Cb = onEnterCh2;
}

export function beginBattle() {
  state.phase = 'BATTLE';
  state.selectedUnitUid = null;

  // 🧬 開戰前異變觸發：🛡️ 噬魂護盾（全體我方 +12 護盾）
  const aegisCount = state.myUnits.filter(u => u.mutations?.includes('aegis')).length;
  if (aegisCount > 0 && state.myUnits.length > 0) {
    const shieldAmt = aegisCount * 12;
    state.myUnits.forEach(u => {
      u.shield += shieldAmt;
      u.powerFlash = 0.9;
      spawnShock(u.homeX, u.homeY, '#34d399', 64);
    });
    SFX.cast();
    spawnFloat(viewport.W / 2, viewport.H * 0.68, `🛡️ 噬魂護盾 全員 +${shieldAmt} 盾！`, '#6ee7b7', 16);
  }

  // 🔥 戰間事件「高熱黑炭」：下戰開局全員額外 +18 護盾
  if (state.nextStageBuff === 'start_shield' && state.myUnits.length > 0) {
    state.nextStageBuff = null;
    state.myUnits.forEach(u => {
      u.shield = (u.shield || 0) + 18;
      u.powerFlash = 0.9;
      spawnShock(u.homeX, u.homeY, '#f97316', 64);
    });
    spawnFloat(viewport.W / 2, viewport.H * 0.62, '🔥 黑市黑炭 全員 +18 盾！', '#fdba74', 16);
  }

  // ⚙️ 第 2 章異變「鍋爐核心」：開戰獲得 +18 護盾
  state.myUnits.forEach(u => {
    if (u.mutations?.includes('boiler_core')) {
      u.shield = (u.shield || 0) + 18;
      u.powerFlash = 0.9;
      spawnShock(u.homeX, u.homeY, '#fb923c', 60);
      spawnFloat(u.homeX, u.homeY - 54, '⚙️ 鍋爐核心 +18 盾', '#fdba74', 15);
    }
  });

  // 重置本回合連殺計數並建立出招佇列（支援 ⚡ 雙重殘影）
  const q = [];
  const maxLen = Math.max(state.myUnits.length, state.enemyUnits.length);
  for (let i = 0; i < maxLen; i++) {
    if (state.myUnits[i]) {
      const mu = state.myUnits[i];
      mu.frenzyCount = 0;
      q.push({ unit: mu, isEcho: false });
      if (mu.mutations?.includes('double_strike')) {
        q.push({ unit: mu, isEcho: true });
      }
    }
    if (state.enemyUnits[i]) {
      q.push({ unit: state.enemyUnits[i], isEcho: false });
    }
  }
  state.battleQueue = q;
  state.activeAnim = null;
  setLog('⚔️ 深淵怪獸正面對決！輪流蓄力出招！');
  updateUI();
}

function endOfRoundCleanup() {
  state.myUnits = state.myUnits.filter(u => !u.phantom);
  [...state.myUnits, ...state.enemyUnits].forEach(u => {
    if (u.tempAtkBonus) { u.atk = Math.max(1, u.atk - u.tempAtkBonus); u.tempAtkBonus = 0; }
    if (u.tempAtkPenalty) { u.atk += u.tempAtkPenalty; u.tempAtkPenalty = 0; }
    u.madness = false;
    u.overkill = false;
    u.vuln = false;
    u.deathVengeance = false;
    u.frenzyCount = 0;
    u.shaken = false;
    u.frozen = false;
    u.frostbite = false;
    u.overheated = false;
  });
  layoutUnits();
}

function pickTargetFor(attacker) {
  const isMine = attacker.side === 'mine';

  if (!isMine && attacker.madness) {
    const allies = state.enemyUnits.filter(u => u !== attacker && u.hp > 0);
    return { targetUnit: allies.length > 0 ? allies[0] : null, hitEnemySummoner: true, isBetrayal: true };
  }

  if (isMine) {
    const marked = state.focusEnemyUid ? state.enemyUnits.find(u => u.uid === state.focusEnemyUid && u.hp > 0) : null;
    const t = marked || (state.enemyUnits.length > 0 ? state.enemyUnits[0] : null);
    return { targetUnit: t, hitEnemySummoner: true, isBetrayal: false };
  }

  const t = state.myUnits.length > 0 ? state.myUnits[0] : null;
  return { targetUnit: t, hitEnemySummoner: false, isBetrayal: false };
}

export function stepBattle(dt) {
  const { W, H } = viewport;

  if (state.hitstop > 0) {
    state.hitstop = Math.max(0, state.hitstop - dt);
    return;
  }

  [...state.myUnits, ...state.enemyUnits].forEach(u => {
    u.hitFlash = Math.max(0, (u.hitFlash || 0) - dt * 3.0);
    u.powerFlash = Math.max(0, (u.powerFlash || 0) - dt * 2.0);
    u.recoilY = (u.recoilY || 0) * Math.pow(0.002, dt);
    u.wobble += dt * 4.2;
    if (!state.activeAnim || state.activeAnim.unit !== u) {
      u.x = u.homeX;
      u.y = u.homeY + (u.recoilY || 0);
    }
  });

  if (!state.activeAnim) {
    let nextItem = null;
    while (state.battleQueue.length > 0 && !nextItem) {
      const cand = state.battleQueue.shift();
      if (cand && cand.unit && cand.unit.hp > 0) nextItem = cand;
    }
    if (!nextItem) {
      endOfRoundCleanup();
      state.roundNum += 1;
      startRouletteRound();
      return;
    }

    const next = nextItem.unit;
    if (next.frozen) {
      next.frozen = false;
      spawnShock(next.homeX, next.homeY, '#7dd3fc', 64);
      spawnFloat(next.homeX, next.homeY - 46, '❄️ 冰封無法行動！', '#bae6fd', 16);
      setLog(`❄️【${next.name}】仍處於絕對零度冰封狀態，跳過本回合行動！`);
      return;
    }
    const isEcho = !!nextItem.isEcho;
    const isFrenzy = !!nextItem.isFrenzy;
    const pick = pickTargetFor(next);
    const isRanged = !!RANGED_STYLES[next.monId];
    const targetUnit = pick.targetUnit;
    const targetX = targetUnit ? targetUnit.homeX : W / 2;
    const targetY = targetUnit ? targetUnit.homeY : (pick.hitEnemySummoner ? 28 : H - 28);
    const dirY = targetY < next.homeY ? -1 : 1;
    const meleeStopY = targetUnit ? targetUnit.homeY - dirY * 46 : (pick.hitEnemySummoner ? 40 : H - 40);

    let skillName = pick.isBetrayal ? '👁️ 瘋狂反噬！' : (SKILL_LABELS[next.monId] || '古神襲擊');
    if (isEcho) skillName = '⚡ 雙重殘影連擊！';
    else if (isFrenzy) skillName = '🩸 斬殺狂潮追擊！';
    else if ((next.star || 1) >= 3) skillName = `👑 ${skillName}`;

    setLog(pick.isBetrayal
      ? `👁️【${next.name}】陷入瘋狂，調轉武器狠劈自家陣營！`
      : `${next.icon}【${next.name}】蓄力施放「${skillName}」！`);

    const attackStyle = ATTACK_STYLES[next.monId] || (isRanged ? 'volley' : 'dash');
    state.activeAnim = {
      unit: next,
      isEcho,
      isFrenzy,
      targetUnit,
      hitEnemySummoner: pick.hitEnemySummoner,
      isBetrayal: pick.isBetrayal,
      skillName,
      isRanged,
      attackStyle,
      ghostTimer: 0,
      stage: 'windup',
      timer: isEcho || isFrenzy ? 0.24 : (attackStyle === 'slam' || attackStyle === 'beam' ? 0.38 : 0.32),
      dur: isEcho || isFrenzy ? 0.24 : (attackStyle === 'slam' || attackStyle === 'beam' ? 0.38 : 0.32),
      tx: targetX,
      ty: isRanged ? targetY : meleeStopY,
      hitX: targetX,
      hitY: targetY
    };
  }

  const a = state.activeAnim;
  const u = a.unit;
  const dir = u.side === 'mine' ? -1 : 1;
  a.timer -= dt;

  if (a.stage === 'windup') {
    const p = Math.max(0, Math.min(1, 1 - a.timer / a.dur));
    u.x = u.homeX;
    u.y = u.homeY - dir * ((a.attackStyle === 'slam' ? 10 : 15) * p);
    if (a.timer <= 0) {
      const def = MONSTERS[u.monId] || MONSTERS.blood;
      const fxColor = a.isBetrayal ? '#e879f9' : ((u.star || 1) >= 3 ? '#fbbf24' : (def.accent || def.color));
      if (a.isRanged) {
        SFX.cast();
        spawnShock(u.homeX, u.homeY, fxColor, (u.star || 1) >= 3 ? 78 : 56);
        if (a.attackStyle === 'volley') {
          [-16, 0, 16].forEach((cx, i) => {
            spawnProjectile(u.homeX, u.homeY + dir * 18, a.hitX, a.hitY, fxColor, 'arrow', 0.28, { delay: i * 0.06, curveX: cx });
          });
          a.stage = 'cast';
          a.timer = 0.40;
          a.dur = 0.40;
        } else if (a.attackStyle === 'lob') {
          spawnProjectile(u.homeX, u.homeY + dir * 10, a.hitX, a.hitY, '#fb923c', 'bomb', 0.40, { arcH: 68 });
          a.stage = 'cast';
          a.timer = 0.40;
          a.dur = 0.40;
        } else if (a.attackStyle === 'beam') {
          const beamEndY = a.hitEnemySummoner ? 24 : (a.targetUnit ? (u.side === 'mine' ? 24 : H - 24) : a.hitY);
          spawnBeam(u.homeX, u.homeY + dir * 14, a.hitX, beamEndY, fxColor, '#fef9c3', (u.star || 1) >= 3 ? 28 : 20, 0.44, 'laser');
          spawnBurst(u.homeX, u.homeY + dir * 14, '#fde047', 16);
          state.shake = Math.max(state.shake, 0.42);
          a.stage = 'cast';
          a.timer = 0.34;
          a.dur = 0.34;
        } else if (a.attackStyle === 'siphon') {
          [-34, -12, 12, 34].forEach((cx, i) => {
            spawnProjectile(u.homeX, u.homeY + dir * 12, a.hitX, a.hitY, '#c084fc', 'bat', 0.34, { delay: i * 0.045, curveX: cx });
          });
          a.stage = 'cast';
          a.timer = 0.42;
          a.dur = 0.42;
        } else {
          spawnProjectile(u.homeX, u.homeY + dir * 20, a.hitX, a.hitY, fxColor, RANGED_STYLES[u.monId], 0.36);
          a.stage = 'cast';
          a.timer = 0.36;
          a.dur = 0.36;
        }
      } else {
        SFX.slash();
        a.stage = 'lunge';
        a.timer = a.attackStyle === 'slam' ? 0.32 : (a.attackStyle === 'jelly' ? 0.29 : 0.24);
        a.dur = a.timer;
      }
    }
  } else if (a.stage === 'lunge') {
    const p = Math.max(0, Math.min(1, 1 - a.timer / a.dur));
    const ease = a.attackStyle === 'slam'
      ? p * p
      : 1 - Math.pow(1 - p, 2.6);
    let arcOffset = 0;
    if (a.attackStyle === 'slam') arcOffset = -Math.sin(p * Math.PI) * 56;
    else if (a.attackStyle === 'jelly') arcOffset = -Math.sin(p * Math.PI) * 34;

    const flankCurve = a.attackStyle === 'dash' ? Math.sin(p * Math.PI) * 34 * (u.homeX <= W / 2 ? 1 : -1) : 0;
    u.x = u.homeX + (a.tx - u.homeX) * ease + flankCurve;
    u.y = u.homeY + (a.ty - u.homeY) * ease + arcOffset;

    if (a.attackStyle === 'dash') {
      a.ghostTimer = (a.ghostTimer || 0) - dt;
      if (a.ghostTimer <= 0) {
        const def = MONSTERS[u.monId] || MONSTERS.blood;
        spawnAfterimage(u.x, u.y, a.isBetrayal ? '#e879f9' : (def.accent || def.color), 28);
        a.ghostTimer = 0.045;
      }
    }

    if (a.timer <= 0) {
      u.x = a.tx;
      u.y = a.ty;
      const def = MONSTERS[u.monId] || MONSTERS.blood;
      const fxColor = a.isBetrayal ? '#e879f9' : ((u.star || 1) >= 3 ? '#fbbf24' : (def.accent || def.color));
      const slashScale = 1.25 + Math.min(0.6, ((u.star || 1) - 1) * 0.18);
      if (a.attackStyle === 'slam') {
        spawnSlash(a.hitX, a.hitY, fxColor, dir, slashScale * 1.15, 'heavy');
        spawnShock(a.hitX, a.hitY, fxColor, 108);
        spawnShock(a.hitX, a.hitY, '#fde047', 66);
        spawnGroundCrack(a.hitX, a.hitY + 14, fxColor, 62);
        spawnBurst(a.hitX, a.hitY, '#94a3b8', 14);
        state.shake = Math.max(state.shake, 0.58);
      } else if (a.attackStyle === 'dash') {
        spawnSlash(a.hitX, a.hitY, fxColor, dir, slashScale, 'cross');
        spawnBurst(a.hitX, a.hitY, '#f87171', 12);
      } else if (a.attackStyle === 'jelly') {
        spawnShock(a.hitX, a.hitY, '#22d3ee', 74);
        spawnBurst(a.hitX, a.hitY, '#67e8f9', 22);
      } else {
        spawnSlash(a.hitX, a.hitY, fxColor, dir, slashScale, 'arc');
      }
      resolveMonsterStrike(u, a);
      cleanupDead();
      if (checkStageEnd()) return;
      a.stage = 'return';
      a.timer = 0.24;
      a.dur = 0.24;
    }
  } else if (a.stage === 'cast') {
    const p = Math.max(0, Math.min(1, 1 - a.timer / a.dur));
    u.x = u.homeX;
    u.y = u.homeY + dir * (12 * (1 - p));
    if (a.timer <= 0) {
      const def = MONSTERS[u.monId] || MONSTERS.blood;
      const fxColor = a.isBetrayal ? '#e879f9' : ((u.star || 1) >= 3 ? '#fbbf24' : (def.accent || def.color));
      if (a.attackStyle === 'lob') {
        spawnShock(a.hitX, a.hitY, '#f97316', 104);
        spawnShock(a.hitX, a.hitY, '#fde047', 64);
        spawnGroundCrack(a.hitX, a.hitY + 14, '#fb923c', 58);
        spawnBurst(a.hitX, a.hitY, '#fb923c', 26);
      } else if (a.attackStyle === 'siphon') {
        spawnShock(a.hitX, a.hitY, '#c084fc', 82);
        spawnBeam(a.hitX, a.hitY, W / 2, u.side === 'mine' ? H - 16 : 16, '#4ade80', '#bbf7d0', 9, 0.45, 'siphon');
      } else {
        spawnShock(a.hitX, a.hitY, fxColor, (u.star || 1) >= 3 ? 96 : 76);
      }
      resolveMonsterStrike(u, a);
      cleanupDead();
      if (checkStageEnd()) return;
      a.stage = 'return';
      a.timer = 0.22;
      a.dur = 0.22;
    }
  } else if (a.stage === 'return') {
    const rawP = Math.max(0, Math.min(1, 1 - a.timer / a.dur));
    const p = 1 - Math.pow(1 - rawP, 3);
    const sx = a.isRanged ? u.homeX : a.tx;
    const sy = a.isRanged ? u.homeY : a.ty;
    u.x = sx + (u.homeX - sx) * p;
    u.y = sy + (u.homeY - sy) * p;
    if (a.timer <= 0) {
      u.x = u.homeX;
      u.y = u.homeY;
      a.stage = 'pause';
      a.timer = 0.20;
      a.dur = 0.20;
    }
  } else if (a.stage === 'pause') {
    if (a.timer <= 0) {
      state.activeAnim = null;
    }
  }
}

function resolveMonsterStrike(u, anim) {
  const { W, H } = viewport;
  const isMine = u.side === 'mine';
  let dmg = anim.isEcho ? Math.max(1, Math.round(u.atk * 0.75)) : u.atk;
  if (u.mutations?.includes('boiler_core') && (u.shield || 0) > 0) {
    const boilerBonus = Math.max(2, Math.round(u.shield * 0.5));
    dmg += boilerBonus;
    spawnFloat(u.homeX, u.homeY - 66, `⚙️ 鍋爐灼熱 +${boilerBonus}`, '#fb923c', 15);
  }
  const target = anim.targetUnit && anim.targetUnit.hp > 0 ? anim.targetUnit : null;

  SFX.hit();
  state.hitstop = 0.13;
  state.shake = Math.max(state.shake, (u.star || 1) >= 3 ? 0.52 : 0.36);

  if (target) {
    let effectiveDmg = target.vuln ? Math.round(dmg * 1.5) : dmg;
    const hadShieldBefore = (target.shield || 0) > 0;
    if (u.special === 'shatter' && hadShieldBefore) {
      effectiveDmg = Math.round(effectiveDmg * 2);
      spawnFloat(target.homeX, target.homeY - 64, '❄️ 破盾雙倍冰傷！', '#7dd3fc', 16);
    }
    // 💎 第 2 章異變「碎冰共振」：攻擊護盾或凍傷目標傷害 +45%
    if (u.mutations?.includes('ice_shatter') && (hadShieldBefore || target.chilled || target.frostbite)) {
      effectiveDmg = Math.round(effectiveDmg * 1.45);
      spawnFloat(target.homeX, target.homeY - 76, '💎 碎冰共振 +45%！', '#67e8f9', 15);
    }
    // ❄️ 第 2 章異變「永霜血脈」：對護盾目標額外 +25% 冰傷
    if (u.mutations?.includes('frost_vein') && hadShieldBefore) {
      effectiveDmg = Math.round(effectiveDmg * 1.25);
    }
    const totalPool = target.hp + (target.shield || 0);
    damageUnit(target, effectiveDmg);

    // 💎 碎冰共振：擊碎護盾瞬間直擊敵方召喚師 10 傷
    if (hadShieldBefore && target.shield <= 0 && isMine && u.mutations?.includes('ice_shatter')) {
      state.enemyHp = Math.max(0, state.enemyHp - 10);
      spawnBurst(W / 2, 26, '#22d3ee', 22);
      spawnFloat(W / 2, 34, '💎 碎冰貫穿 -10！', '#67e8f9', 18);
    }
    // ❄️ 永霜血脈：命中敵怪使其凍傷（永久 -20% 攻）
    if (u.mutations?.includes('frost_vein') && target.hp > 0) {
      const fDrop = Math.max(2, Math.round(target.atk * 0.2));
      target.atk = Math.max(2, target.atk - fDrop);
      target.chilled = true;
      spawnBurst(target.homeX, target.homeY, '#7dd3fc', 14);
      spawnFloat(target.homeX, target.homeY - 58, `❄️ 永霜凍傷 -${fDrop}攻`, '#7dd3fc', 14);
    }
    if (target.special === 'chill' && u.hp > 0) {
      const drop = Math.max(2, Math.round(u.atk * 0.2));
      u.atk = Math.max(2, u.atk - drop);
      spawnFloat(u.homeX, u.homeY - 58, `🧊 霜骸反凍 -${drop}攻`, '#7dd3fc', 14);
    }
    target.recoilY = target.side === 'enemy' ? -28 : 28;

    // 🌵 異變「荊棘外殼」：挨打反彈 40% 傷害給攻擊者！
    if (target.mutations?.includes('thorns') && u.hp > 0) {
      const refl = Math.max(2, Math.round(effectiveDmg * 0.4));
      damageUnit(u, refl);
      spawnShock(target.homeX, target.homeY, '#84cc16', 62);
      spawnFloat(u.homeX, u.homeY - 62, `🌵 荊棘反傷 -${refl}`, '#a3e635', 16);
    }

    // 🩸 異變「斬殺狂潮」：擊殺敵怪後立刻追加 1 次追擊！
    if (isMine && target.hp <= 0 && u.mutations?.includes('frenzy') && (u.frenzyCount || 0) < 2 && u.hp > 0) {
      u.frenzyCount = (u.frenzyCount || 0) + 1;
      state.battleQueue.unshift({ unit: u, isFrenzy: true });
      spawnFloat(u.homeX, u.homeY - 62, '🩸 斬殺狂潮！再攻一次！', '#f87171', 16);
    }

    // 🩸 古神禁術「溢出貫穿」
    if (u.overkill && effectiveDmg > totalPool) {
      const overflow = Math.round(effectiveDmg - totalPool);
      if (overflow > 0) {
        state.enemyHp = Math.max(0, state.enemyHp - overflow);
        spawnBurst(W / 2, 26, '#ef4444', 24);
        spawnFloat(W / 2, 36, `🩸 溢出貫穿 -${overflow}!`, '#fca5a5', 20);
      }
    }

    if (!anim.isBetrayal) {
      if (u.special === 'pierce') {
        const pDmg = Math.round(8 * starMult(u.star || 1));
        if (isMine) state.enemyHp = Math.max(0, state.enemyHp - pDmg);
        else state.playerHp = Math.max(0, state.playerHp - pDmg);
        spawnFloat(W / 2, isMine ? 30 : H - 26, `🏹 穿透直傷 -${pDmg}`, '#fde047', 17);
      }
      if (u.special === 'cleave') {
        const cDmg = Math.round(dmg * 0.55);
        if (isMine) state.enemyHp = Math.max(0, state.enemyHp - cDmg);
        else state.playerHp = Math.max(0, state.playerHp - cDmg);
        spawnBurst(W / 2, isMine ? 28 : H - 28, '#fbbf24', 22);
        spawnFloat(W / 2, isMine ? 34 : H - 30, `🐉 古龍焚燒 -${cDmg}`, '#fbbf24', 18);
      }
    }
  } else {
    SFX.crit();
    state.shake = Math.max(state.shake, 0.48);
    const hitEnemy = anim.hitEnemySummoner;
    spawnGroundCrack(W / 2, hitEnemy ? 34 : H - 34, hitEnemy ? '#f59e0b' : '#ef4444', 52);
    if (hitEnemy) {
      state.enemyHp = Math.max(0, state.enemyHp - dmg);
      spawnBurst(W / 2, 26, anim.isBetrayal ? '#e879f9' : '#f59e0b', 32);
      spawnShock(W / 2, 26, anim.isBetrayal ? '#e879f9' : '#fde047', 96);
      spawnFloat(W / 2, 42, anim.isBetrayal ? `👁️ 瘋狂自噬 -${dmg}!` : `⚔️ 直擊敵方 -${dmg}!`, '#fde047', 23);
    } else {
      state.playerHp = Math.max(0, state.playerHp - dmg);
      state.bloodVignette = Math.max(state.bloodVignette, 0.65);
      spawnBurst(W / 2, H - 26, '#ef4444', 32);
      spawnShock(W / 2, H - 26, '#ef4444', 96);
      spawnFloat(W / 2, H - 42, `🩸 遭受直擊 -${dmg}!`, '#fca5a5', 23);
    }
  }

  if (u.special === 'vamp' && !anim.isBetrayal) {
    const heal = Math.max(3, Math.round(dmg * ((u.star || 1) >= 2 ? 0.65 : 0.5)));
    if (isMine) state.playerHp = Math.min(state.playerMaxHp, state.playerHp + heal);
    else state.enemyHp = Math.min(state.enemyMaxHp, state.enemyHp + heal);
    spawnBurst(u.homeX, u.homeY, '#c084fc', 16);
    spawnFloat(u.homeX, u.homeY - 46, `🦇 吸血 +${heal}`, '#4ade80', 16);
  }
  if (!state.bossPanicTriggered && state.enemyHp > 0 && state.enemyHp / Math.max(1, state.enemyMaxHp) <= 0.35) {
    state.bossPanicTriggered = true;
    const panicLine = getBossBanter(state.chapter, state.stage, 'lowHp');
    if (panicLine) showEnemyBubble(panicLine, 3400);
  }
  updateUI();
}

function damageUnit(u, amount) {
  let dmg = amount;
  if (u.shield > 0) {
    const shattered = dmg >= u.shield;
    const ab = Math.min(u.shield, dmg);
    u.shield -= ab;
    dmg -= ab;
    spawnShieldBurst(u.homeX, u.homeY, shattered);
  }
  u.hp = Math.max(0, u.hp - dmg);
  u.hitFlash = 1;
  spawnBurst(u.homeX, u.homeY, u.color, 18);
  spawnBurst(u.homeX, u.homeY, '#1e1b4b', 10);
  spawnFloat(u.homeX, u.homeY - 48, u.vuln ? `-${amount}!` : `-${amount}`, u.vuln ? '#fde047' : '#ffffff', 24);
}

function spawnSkeletalDebris(u) {
  const imgs = getMonsterPartImages(u.monId);
  SFX.shatter();
  spawnBurst(u.homeX, u.homeY, u.color, 30);
  spawnShock(u.homeX, u.homeY, '#ef4444', 78);
  imgs.forEach((img, idx) => {
    const ang = -Math.PI * 0.85 + (idx / Math.max(1, imgs.length - 1)) * Math.PI * 0.7 + (Math.random() - 0.5) * 0.4;
    const spd = 85 + Math.random() * 130;
    state.debris.push({
      img,
      x: u.homeX + (Math.random() - 0.5) * 20,
      y: u.homeY + (Math.random() - 0.5) * 20,
      vx: Math.cos(ang) * spd,
      vy: Math.sin(ang) * spd - 70,
      rot: (Math.random() - 0.5) * 0.8,
      vrot: (Math.random() - 0.5) * 10,
      size: 42 + Math.random() * 14,
      life: 0.9,
      maxLife: 0.9
    });
  });
}

function cleanupDead() {
  const { W } = viewport;
  const handleDeaths = (list, oppList, isMineSide) => {
    const dead = list.filter(u => u.hp <= 0);
    const alive = list.filter(u => u.hp > 0);
    dead.forEach(u => {
      if (state.focusEnemyUid === u.uid) state.focusEnemyUid = null;
      spawnSkeletalDebris(u);

      // ⏳ 亡靈契約 或 💀 異變「怨魂自爆」
      const hasVengeance = isMineSide && u.deathVengeance;
      const hasSoulBomb = isMineSide && u.mutations?.includes('soul_bomb');
      if (hasVengeance || hasSoulBomb) {
        const mult = (hasVengeance ? 1 : 0) + (hasSoulBomb ? 1 : 0);
        const vDmg = Math.max(5, u.atk * mult);
        state.enemyHp = Math.max(0, state.enemyHp - vDmg);
        spawnProjectile(u.homeX, u.homeY, W / 2, 26, '#fde047', 'orb', 0.25);
        spawnFloat(W / 2, 34, `${hasSoulBomb ? '💀 怨魂自爆' : '⏳ 怨魂復仇'} -${vDmg}!`, '#fde047', 19);
      }

      if (u.special === 'boom') {
        const mult = (isMineSide && u.deathVengeance) ? 2 : 1;
        const bDmg = Math.round(22 * starMult(u.star || 1) * mult);
        SFX.bang();
        state.shake = Math.max(state.shake, 0.55);
        spawnShock(u.homeX, u.homeY, '#f97316', 105);
        spawnBurst(u.homeX, u.homeY, '#fb923c', 36);
        if (oppList.length > 0) damageUnit(oppList[0], bDmg);
        if (isMineSide) state.enemyHp = Math.max(0, state.enemyHp - bDmg);
        else state.playerHp = Math.max(0, state.playerHp - bDmg);
        spawnFloat(u.homeX, u.homeY - 12, `💣 深淵爆破 -${bDmg}!`, '#fb923c', 20);
      } else if (u.special === 'split' && alive.length < 4 && !alive.some(x => x.monId === 'slime')) {
        const hpSplit = (isMineSide && u.deathVengeance) ? 28 : 16;
        alive.push({
          uid: Math.random().toString(36).slice(2),
          side: u.side, monId: 'slime', star: 1, name: '殘影黏魔', icon: '💧', color: '#22d3ee',
          maxHp: hpSplit, hp: hpSplit, atk: (isMineSide && u.deathVengeance) ? 14 : 8, shield: 0, special: null,
          mutations: [],
          hitFlash: 0, powerFlash: 0.8, recoilY: 0, wobble: 0,
          homeX: u.homeX, homeY: u.homeY, x: u.homeX, y: u.homeY
        });
      }
    });
    return alive;
  };
  state.myUnits = handleDeaths(state.myUnits, state.enemyUnits, true);
  state.enemyUnits = handleDeaths(state.enemyUnits, state.myUnits, false);
  layoutUnits();
}

export function checkStageEnd() {
  if (state.enemyHp <= 0) {
    endOfRoundCleanup();
    state.activeAnim = null;
    state.battleQueue = [];
    state.phase = 'REWARD';
    state.stats.wins += 1;
    SFX.win();
    state.playerHp = Math.min(state.playerMaxHp, state.playerHp + 25);
    saveBestStage();
    updateUI();

    const isCh2 = state.chapter === 2;
    const pool = isCh2 ? STORY_SCENES_CH2 : STORY_SCENES;
    const endKey = isCh2 ? 'ch2_ending' : 'ending';

    if (state.stage === 6 && !state.clearedMain) {
      state.clearedMain = true;
      clearRunProgress();
      if (!isCh2) {
        state.meta.unlockedCh2 = true;
        saveMeta();
      }
      const payout = grantRunSouls(true);
      const endScene = pool[endKey];
      const settlement = `🕯️ 通關結算 +${payout.total} 鎮魂幣（持有 ${state.meta.souls} 枚）`;

      const primaryBtn = isCh2 ? '🕯️ 返回鎮魂培育室' : '🚂 躍上極寒列車（進入第二章）';
      const primaryAction = isCh2
        ? (onOpenSanctumCb || onRestartCb)
        : (onEnterCh2Cb || onRestartCb);
      const secondaryBtn = isCh2 ? '🚂 重新挑戰極寒列車' : '🕯️ 先回鎮魂培育室整裝';
      const secondaryAction = isCh2
        ? onRestartCb
        : (onOpenSanctumCb || onRestartCb);

      if (!hasSeenStory(endKey)) {
        markStorySeen(endKey);
        showStoryCard(
          { ...endScene, settlementNote: settlement, btn: primaryBtn },
          primaryAction,
          secondaryBtn,
          secondaryAction
        );
      } else {
        showStoryCard(
          {
            tag: isCh2 ? '再度征服極寒列車' : '再度稱霸六膛鎮魂場',
            title: isCh2 ? '擊敗冰棺列車長' : '擊敗黃金大莊家',
            bg: endScene.bg,
            beats: [
              {
                side: 'right',
                speaker: '你',
                portrait: 'assets/portraits/player.png',
                text: isCh2
                  ? '（冰棺列車長再次在你槍口下崩解，永夜風雪為你讓路。）'
                  : '（黃金大莊家再次倒下——北方冰原的汽笛聲正從門外傳來，下一站是極寒列車。）'
              }
            ],
            settlementNote: settlement,
            btn: primaryBtn
          },
          primaryAction,
          secondaryBtn,
          secondaryAction
        );
      }
      return true;
    }

    const goToEventOrAltar = () => {
      if (shouldTriggerEvent(state.stage)) {
        const ev = drawNarrativeEvent(state.chapter, state.seenEvents || []);
        state.seenEvents = state.seenEvents || [];
        if (ev && !state.seenEvents.includes(ev.id)) state.seenEvents.push(ev.id);
        showNarrativeEvent(ev, () => showRosterUpgrade(onNextStageCb));
        return;
      }
      showRosterUpgrade(onNextStageCb);
    };

    const stageStoryMap = isCh2
      ? { 1: 'ch2_stage1_clear', 2: 'ch2_stage2_clear', 3: 'ch2_midAct', 4: 'ch2_stage4_clear', 5: 'ch2_stage5_clear' }
      : { 1: 'stage1_clear', 2: 'stage2_clear', 3: 'midAct', 4: 'stage4_clear', 5: 'stage5_clear' };
    const sceneId = stageStoryMap[state.stage];
    if (sceneId && pool[sceneId] && !hasSeenStory(sceneId)) {
      markStorySeen(sceneId);
      showStoryCard(pool[sceneId], goToEventOrAltar);
      return true;
    }

    goToEventOrAltar();
    return true;
  }

  if (state.playerHp <= 0) {
    endOfRoundCleanup();
    state.activeAnim = null;
    state.battleQueue = [];
    state.phase = 'GAMEOVER';
    clearRunProgress();
    SFX.lose();
    saveBestStage();
    const payout = grantRunSouls(false);
    updateUI();
    showGameOver(onRestartCb, onOpenSanctumCb, payout);
    return true;
  }
  return false;
}
