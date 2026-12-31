import { hasSpriteSheet } from '../ui/spriteSheetEngine.js?v=24.4';
// 怪獸四拍戰鬥演出：支援集火目標、6 招古神禁術、6 種古神異變器官（反傷/全隊盾/雙擊/斬殺追擊/怨魂爆破/賭徒血契）與魂幣結算

import { state, isSnipeUnlocked, isCh4AwakeningActive, unlockChapter, unlockNextStage, getMaxUnlockedStage, clearRunProgress, spawnUltimateFx, spawnBurst, spawnShock, spawnSlash, spawnProjectile, spawnBeam, spawnAfterimage, spawnShieldBurst, spawnGroundCrack, spawnFloat, triggerSummonerAnim, saveBestStage, setFirstBlankPity, grantRunSouls, hasSeenStory, markStorySeen, ensureCareer, saveMeta, unlockTitle, recordCareerEvent } from './state.js?v=24.4';
import { hasEquippedTitle } from '../data/titles.js?v=24.4';
import { getLoopConfig } from '../data/reincarnation.js?v=24.4';
import { MONSTERS, getMonsterSkill, starMult } from '../data/monsters.js?v=24.4';
import { getChapter, getNextChapter } from '../data/chapters/index.js?v=24.4';
import { SFX } from './audio.js?v=24.4';
import { viewport, layoutUnits } from '../ui/canvas.js?v=24.4';
import { getMonsterPartImages } from '../ui/skeleton.js?v=24.4';
import { setLog, updateUI, showStatusBanner, showStoryCard, showChapterClearScreen, showNarrativeEvent, showRosterUpgrade, showGameOver, showEnemyBubble } from '../ui/hud.js?v=24.4';
import { getBossBanter } from '../data/bossDialogue.js?v=24.4';
import { shouldTriggerEvent, drawNarrativeEvent } from '../data/events.js?v=24.4';
import { startRouletteRound, spawnMonster, upgradeUnitStar } from './roulette.js?v=24.4';
import { markTutStepDone } from './tutorial.js?v=24.4';

const RANGED_STYLES = {
  archer: 'arrow',
  bomber: 'bomb',
  dragon: 'beam',
  vampire: 'bat',
  ice_inquisitor: 'arrow',
  permafrost_mech: 'frost_wave',
  crimson_nun: 'siphon',
  fallen_seraph: 'beam',
  abyss_jelly: 'siphon',
  leviathan: 'frost_wave'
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
  permafrost_mech: 'frost_wave',
  abyss_anchor: 'slam',
  abyss_jelly: 'siphon',
  leviathan: 'frost_wave'
};

const SKILL_LABELS = {
  golem: '深淵重盾猛擊',
  slime: '腐蝕黏液轟擊',
  wolf: '裂隙利爪突襲',
  archer: '古神穿透骨箭',
  bomber: '熔岩法球爆破',
  vampire: '血觸手吸魂槍',
  dragon: '【全體】星海龍息橫掃',
  titan: '【全體】星穹震地裁決',
  reaper: '【全體】血月滿月斬',
  frost_guard: '極寒塔盾猛砸',
  ice_inquisitor: '霜晶三連貫穿',
  permafrost_mech: '【全體】永凍極寒風暴',
  clockwork_knight: '齒輪重槌破盾',
  crimson_nun: '猩紅血鏈聖詠',
  fallen_seraph: '【全體】六翼血月天罰',
  abyss_anchor: '巨錨鎮海重砸',
  abyss_jelly: '深淵磷光電網',
  leviathan: '【全體】滅世海嘯・歸墟',
  blood: '血祭狂刃斬擊'
};

let onNextStageCb = null;
let onRestartCb = null;
let onOpenSanctumCb = null;
let onEnterChapterCb = null;

export function setBattleCallbacks(onNextStage, onRestart, onOpenSanctum = null, onEnterChapter = null) {
  onNextStageCb = onNextStage;
  onRestartCb = onRestart;
  onOpenSanctumCb = onOpenSanctum;
  onEnterChapterCb = onEnterChapter;
}

/** 統一敵方召喚師扣血（第 6 戰最終頭目於 50% 半血時強制鎖血並觸發各章專屬二階段覺醒反制） */
function applyEnemyBossDamage(rawDmg) {
  const dmg = Math.max(0, Math.round(rawDmg || 0));
  if (dmg <= 0) return;
  const halfHp = Math.ceil((state.enemyMaxHp || 100) * 0.5);
  if (state.stage === 6 && !state.bossPhase2Triggered && state.enemyHp > halfHp && (state.enemyHp - dmg) <= halfHp) {
    state.enemyHp = halfHp;
    state.bossPhase2Triggered = true;
    const { W, H } = viewport;
    const ch = state.chapter || 1;
    const shieldAdd = ch >= 5 ? 45 : (ch === 4 ? 38 : (ch === 3 ? 32 : (ch === 2 ? 28 : 22)));
    const ragePct = ch >= 5 ? 35 : (ch === 4 ? 30 : (ch === 3 ? 25 : (ch === 2 ? 20 : 15)));

    SFX.bangLoud();
    state.shake = Math.max(state.shake, 1.25);
    state.bloodVignette = Math.max(state.bloodVignette, 0.42);
    spawnShock(W / 2, H * 0.22, ch >= 4 ? '#2dd4bf' : '#fbbf24', 220);
    spawnBurst(W / 2, H * 0.22, '#f43f5e', 42);

    // 防揮空：若敵方場上不足 2 隻怪，強制急召 1 隻該章 2★ 護衛進場！
    const livingEnemyCount = state.enemyUnits.filter(eu => eu.hp > 0).length;
    if (livingEnemyCount < 2 && state.stageSpec?.roster?.length) {
      const guardId = state.stageSpec.roster[Math.min(2, state.stageSpec.roster.length - 1)];
      spawnMonster('enemy', guardId, 2, state.stageSpec.scale || 1, 0);
    }

    state.enemyUnits.forEach(eu => {
      if (eu.hp > 0) {
        eu.shield = (eu.shield || 0) + shieldAdd;
        eu.powerFlash = 1.0;
        spawnBurst(eu.homeX, eu.homeY, ch >= 4 ? '#2dd4bf' : '#fbbf24', 14);
      }
    });

    const livingMine = state.myUnits.filter(u => u.hp > 0);
    let twistDesc = '';
    if (ch === 2) {
      // 第二章：永凍冰封我方最前排 1 回合
      const front = livingMine[0];
      if (front) {
        front.frozen = true;
        front.hitFlash = 1.0;
        spawnShock(front.homeX, front.homeY, '#38bdf8', 92);
        spawnFloat(front.homeX, front.homeY - 46, '❄️ 永凍冰封！', '#bae6fd', 16);
      }
      twistDesc = `急召 2★ 護衛 · 敵軍 +${shieldAdd} 盾 · 冰封我方前排 · 敵攻 +${ragePct}%`;
    } else if (ch === 3) {
      // 第三章：抽乾 1 顆灰燼＋血月震盪全體 -14 HP（保留 1 HP）
      if ((state.embers || 0) > 0) state.embers = Math.max(0, state.embers - 1);
      livingMine.forEach(u => {
        u.hp = Math.max(1, u.hp - 14);
        u.hitFlash = 1.0;
        spawnBurst(u.homeX, u.homeY, '#f43f5e', 12);
      });
      twistDesc = `急召 2★ 護衛 · 敵軍 +${shieldAdd} 盾 · 抽 1 灰燼＋全隊 -14 · 敵攻 +${ragePct}%`;
    } else if (ch >= 5) {
      // 第五章最終 Boss：抽乾 1 灰燼＋震碎我方全體護盾＋守衡者共鳴給玩家 +2 神性印記！
      if ((state.embers || 0) > 0) state.embers = Math.max(0, state.embers - 1);
      livingMine.forEach(u => {
        if ((u.shield || 0) > 0) {
          u.shield = 0;
          u.hitFlash = 1.0;
          spawnShieldBurst(u.homeX, u.homeY, true);
        }
      });
      if (!state.oldGod?.active) {
        state.oldGodCharge = Math.min(4, (state.oldGodCharge || 0) + 2);
        spawnFloat(W / 2, H * 0.74, '🌟 守衡者共鳴！神性印記 +2', '#fef08a', 15);
      }
      twistDesc = `急召 2★ 護衛 · 抽 1 灰燼＋震碎我方全盾 · 敵軍 +${shieldAdd} 盾 · 敵攻 +${ragePct}%`;
    } else if (ch === 4) {
      // 第四章：震碎我方全體 50% 護盾＋主力脆弱
      livingMine.forEach(u => {
        if ((u.shield || 0) > 0) {
          u.shield = Math.floor(u.shield * 0.5);
          u.hitFlash = 1.0;
          spawnShieldBurst(u.homeX, u.homeY, true);
        }
      });
      if (livingMine.length > 0) {
        const sorted = [...livingMine].sort((a, b) => (b.star || 1) - (a.star || 1) || b.atk - a.atk);
        sorted[0].vuln = true;
        spawnShock(sorted[0].homeX, sorted[0].homeY, '#2dd4bf', 92);
      }
      twistDesc = `急召 2★ 深海護衛 · 碎我方半數護盾 · 敵軍 +${shieldAdd} 盾 · 敵攻 +${ragePct}%`;
    } else {
      // 第一章：我方主力脆弱
      if (livingMine.length > 0) {
        const sorted = [...livingMine].sort((a, b) => (b.star || 1) - (a.star || 1) || b.atk - a.atk);
        sorted[0].vuln = true;
        sorted[0].hitFlash = 1.0;
        spawnShock(sorted[0].homeX, sorted[0].homeY, '#f43f5e', 88);
      }
      twistDesc = `急召 2★ 護衛 · 敵軍 +${shieldAdd} 盾 · 我方主力脆弱 · 敵攻 +${ragePct}%`;
    }

    const cleanBoss = (state.stageSpec?.name || '最終頭目').replace(/^【[^】]+】/, '');
    showStatusBanner(
      `👑 ${cleanBoss} · 二階段狂暴覺醒！`,
      twistDesc,
      'crimson',
      3400
    );
    return;
  }
  state.enemyHp = Math.max(0, state.enemyHp - dmg);
  triggerSummonerAnim('enemy', 'hit', 1.0);
}

export function triggerBattleBlock() {
  const a = state.activeAnim;
  if (state.phase !== 'BATTLE' || !a || !a.blockQte || !a.blockQte.active) return false;
  if (a.stage !== 'windup' && a.stage !== 'lunge' && a.stage !== 'cast') return false;
  const { W, H } = viewport;
  const isCounter = !!a.blockQte.isWeakpointCounter;
  a.blockQte.active = false;
  a.blockQte.blocked = true;
  // 按下格擋立刻縮短剩餘蓄力，讓敵怪馬上衝上來撞盾反傷，消除「按完格擋卡住 1~2 秒」的停頓感
  if (a.stage === 'windup' && a.timer > 0.06) {
    a.timer = 0.06;
  }
  state.triggerGuardUntil = Math.max(state.triggerGuardUntil || 0, performance.now() + 550);

  const bx = a.isAoe ? W * 0.275 : (a.targetUnit ? a.targetUnit.homeX : W * 0.145);
  const by = a.isAoe ? H * 0.46 : (a.targetUnit ? a.targetUnit.homeY : H - 52);

  if (isCounter) {
    // 🔥 破綻彈反：減傷 75%，減免的傷害在命中瞬間 100% 直接反傷給破綻敵怪 ＋ 友軍 +15 護盾 ＋ 灰燼 +1
    state.embers = Math.min(3, (state.embers || 0) + 1);
    state.stageParries = (state.stageParries || 0) + 1;
    const cPar = ensureCareer();
    if (state.stageParries > (cPar.maxStageParries || 0)) { cPar.maxStageParries = state.stageParries; saveMeta(); }
    if (state.stageParries >= 3) unlockTitle('iron_parry');
    if (hasEquippedTitle(state.meta, 'iron_parry')) {
      state.playerHp = Math.min(state.playerMaxHp, state.playerHp + 10);
      spawnFloat(bx, by - 92, '🏅 鋼鐵彈反者 +10 HP', '#fde68a', 15);
    }
    if (a.isAoe) {
      state.myUnits.forEach(ally => { if (ally.hp > 0) ally.shield = (ally.shield || 0) + 15; });
    } else if (a.targetUnit && a.targetUnit.hp > 0) {
      a.targetUnit.shield = (a.targetUnit.shield || 0) + 15;
    }
    SFX.upgrade();
    SFX.crit();
    state.hitstop = Math.max(state.hitstop || 0, 0.045);
    state.shake = Math.max(state.shake, 0.48);
    spawnShieldBurst(bx, by, true);
    spawnShock(bx, by, '#fbbf24', 132);
    spawnBurst(bx, by, '#f97316', 32);
    spawnFloat(bx, by - 60, `⚡ 破綻彈反！減傷75%反傷 · 灰燼+1`, '#fde047', 17);
  } else {
    // 🛡️ 一般完美格擋：減傷 60% ＋ 受擊友軍 +12 護盾
    if (a.isAoe) {
      state.myUnits.forEach(ally => { if (ally.hp > 0) ally.shield = (ally.shield || 0) + 12; });
    } else if (a.targetUnit && a.targetUnit.hp > 0) {
      a.targetUnit.shield = (a.targetUnit.shield || 0) + 12;
    }
    SFX.upgrade();
    state.shake = Math.max(state.shake, 0.34);
    spawnShieldBurst(bx, by, true);
    spawnShock(bx, by, '#38bdf8', 112);
    spawnBurst(bx, by, '#bae6fd', 24);
    spawnFloat(bx, by - 58, `🛡️ 精準格擋！減傷60% · +12盾`, '#7dd3fc', 16);
  }

  markTutStepDone('ch1_battle_qte');
  cleanupDead();
  updateUI();
  checkStageEnd();
  return true;
}

/** 子彈時間狙擊目標鎖定：依點擊／準星位置判定右上角敵方召喚師 / 蓄力敵怪打斷 / 一般敵怪 / 我方冰凍解凍 */
export function resolveSnipeTarget(cx, cy) {
  const eDrawH = Math.max(70, Math.min(96, viewport.H * 0.185));
  const eFootY = Math.max(eDrawH + 10, viewport.H * 0.222);
  const bossCx = viewport.W * 0.855;
  const bossCy = eFootY - eDrawH * 0.5;
  if (Math.hypot(cx - bossCx, cy - bossCy) <= 68 || (cx >= viewport.W * 0.68 && cy <= eFootY + 12)) {
    return { targetType: 'boss', targetUnit: null, lockKey: 'boss' };
  }
  let bestEnemy = null;
  let bestEnemyDist = 74;
  for (const u of state.enemyUnits) {
    if (u.hp <= 0) continue;
    const d = Math.hypot(cx - u.x, cy - u.y);
    if (d < bestEnemyDist) {
      bestEnemyDist = d;
      bestEnemy = u;
    }
  }
  if (bestEnemy) {
    const a = state.activeAnim;
    const isCasting = Boolean(
      a && a.unit === bestEnemy && (a.stage === 'windup' || a.stage === 'lunge' || a.stage === 'cast')
    );
    return {
      targetType: isCasting ? 'counter' : 'enemy',
      targetUnit: bestEnemy,
      lockKey: `${isCasting ? 'counter' : 'enemy'}:${bestEnemy.uid}`
    };
  }
  let bestFrozen = null;
  let bestFrozenDist = 74;
  for (const u of state.myUnits) {
    if (u.hp <= 0 || !u.frozen) continue;
    const d = Math.hypot(cx - u.x, cy - u.y);
    if (d < bestFrozenDist) {
      bestFrozenDist = d;
      bestFrozen = u;
    }
  }
  if (bestFrozen) {
    return {
      targetType: 'thaw',
      targetUnit: bestFrozen,
      lockKey: `thaw:${bestFrozen.uid}`
    };
  }
  return { targetType: 'none', targetUnit: null, lockKey: null };
}

/** 執行「子彈時間・拖曳狙擊」（純消耗 1 顆灰燼；無視護盾／打斷敵方出招／融冰我方／直擊 Boss） */
export function executeSnipeShot(snipe) {
  if (state.phase !== 'BATTLE' || state.stageEndPending || !isSnipeUnlocked() || state.embers < 1) {
    state.snipe = null;
    return false;
  }
  if (!snipe || !snipe.targetType || snipe.targetType === 'none') {
    state.snipe = null;
    return false;
  }
  const { W, H } = viewport;
  const targetType = snipe.targetType;
  const targetUnit = snipe.targetUnit;
  state.snipe = null;

  if ((targetType === 'enemy' || targetType === 'counter' || targetType === 'thaw') && (!targetUnit || targetUnit.hp <= 0)) {
    return false;
  }

  state.embers = Math.max(0, state.embers - 1);
  const maxStar = Math.max(1, ...(state.roster || []).map(r => r.star || 1));
  const baseDmg = 28 + maxStar * 6 + (state.stage || 1) * 2;

  SFX.snipeFire();
  state.hitstop = 0.065;
  state.shake = Math.max(state.shake, 0.54);

  if (targetType === 'counter') {
    const dmg = Math.round(baseDmg * 1.5);
    targetUnit.hp = Math.max(0, targetUnit.hp - dmg);
    targetUnit.hitFlash = 1;
    targetUnit.recoilY = -30;
    if (state.activeAnim && state.activeAnim.unit === targetUnit) {
      targetUnit.x = targetUnit.homeX;
      targetUnit.y = targetUnit.homeY;
      state.activeAnim = null;
    }
    SFX.crit();
    spawnBeam(W / 2, H - 12, targetUnit.x, targetUnit.y, '#fde047', '#ffffff', 16, 0.34, 'laser');
    spawnShock(targetUnit.x, targetUnit.y, '#fde047', 120);
    spawnBurst(targetUnit.x, targetUnit.y, '#fbbf24', 32);
    spawnFloat(targetUnit.homeX, targetUnit.homeY - 70, `⚡ 狙擊打斷 -${dmg}!`, '#fde047', 27);
  } else if (targetType === 'enemy') {
    const dmg = baseDmg;
    targetUnit.hp = Math.max(0, targetUnit.hp - dmg);
    targetUnit.hitFlash = 1;
    targetUnit.recoilY = -22;
    spawnBeam(W * 0.145, H - 36, targetUnit.x, targetUnit.y, '#ef4444', '#fef08a', 14, 0.3, 'laser');
    spawnShock(targetUnit.x, targetUnit.y, '#ef4444', 96);
    spawnBurst(targetUnit.x, targetUnit.y, '#fca5a5', 24);
    spawnFloat(targetUnit.homeX, targetUnit.homeY - 64, `🎯 貫穿 -${dmg}!`, '#fbbf24', 25);
  } else if (targetType === 'thaw') {
    targetUnit.frozen = false;
    targetUnit.frostbite = false;
    targetUnit.fervor = true;
    targetUnit.powerFlash = 1.0;
    SFX.shatter();
    SFX.upgrade();
    spawnBeam(W * 0.145, H - 36, targetUnit.x, targetUnit.y, '#f97316', '#fef08a', 14, 0.3, 'laser');
    spawnShock(targetUnit.x, targetUnit.y, '#fb923c', 105);
    spawnBurst(targetUnit.x, targetUnit.y, '#bae6fd', 26);
    spawnBurst(targetUnit.x, targetUnit.y, '#fdba74', 18);
    spawnFloat(targetUnit.homeX, targetUnit.homeY - 66, '🔥 融冰狂熱 +25%', '#4ade80', 19);
  } else if (targetType === 'boss') {
    const dmg = Math.round(baseDmg * 0.85);
    const eDrawH = Math.max(70, Math.min(96, H * 0.185));
    const eFootY = Math.max(eDrawH + 10, H * 0.222);
    const bossX = W * 0.855;
    const bossY = eFootY - eDrawH * 0.5;
    applyEnemyBossDamage(dmg);
    spawnBeam(W * 0.145, H - 36, bossX, bossY, '#c084fc', '#fef08a', 16, 0.32, 'laser');
    spawnShock(bossX, bossY, '#c084fc', 112);
    spawnBurst(bossX, bossY, '#fde047', 28);
    spawnGroundCrack(bossX, eFootY, '#c084fc', 56);
    spawnFloat(bossX - 10, bossY - 26, `💀 狙殺 -${dmg}!`, '#fde047', 26);
  }
  markTutStepDone('ch2_snipe');

  cleanupDead();
  updateUI();
  checkStageEnd();
  return true;
}

export function beginBattle() {
  // v22.0 輪迴敵方法則：偶數回合護盾、敵方灰燼格擋架勢、NG+3 敵方精準狙擊
  const bLoopCfg = getLoopConfig(state.meta.loop || 0);
  state.enemyBlockCharges = 0;
  if (bLoopCfg.evenRoundShield && (state.roundNum || 1) % 2 === 0) {
    state.enemyUnits.forEach(eu => { if (eu.hp > 0) eu.shield = (eu.shield || 0) + 16; });
    spawnFloat(viewport.W / 2, viewport.H * 0.28, '↻ 輪迴律令 · 敵方全體 +16 盾', '#f59e0b', 15);
  }
  // v24.3 第二章第 1 關「做球給狙擊」：首回合敵方先鋒架起厚冰盾（並確保玩家至少有 1 顆灰燼可實戰體驗無視護盾狙擊）
  if (state.chapter === 2 && state.stage === 1 && (state.roundNum || 1) === 1) {
    state.embers = Math.max(state.embers || 0, 1);
    const frontFoe = state.enemyUnits.find(eu => eu.hp > 0);
    if (frontFoe) {
      frontFoe.shield = (frontFoe.shield || 0) + 24;
      spawnShock(frontFoe.homeX, frontFoe.homeY, '#38bdf8', 86);
      spawnFloat(frontFoe.homeX, frontFoe.homeY - 54, '🛡️ 檢票冰盾 +24', '#7dd3fc', 16);
    }
  }
  if (bLoopCfg.enemyBlock && (state.enemyEmbers || 0) >= 1) {
    state.enemyEmbers = Math.max(0, state.enemyEmbers - 1);
    state.enemyBlockCharges = 1;
    spawnShock(viewport.W / 2, viewport.H * 0.24, '#38bdf8', 110);
    spawnFloat(viewport.W / 2, viewport.H * 0.30, '🛡️ 對手消耗灰燼・開啟格擋架勢（全場技不可格擋）', '#7dd3fc', 14);
  }
  if (bLoopCfg.enemySnipe && (state.enemyEmbers || 0) >= 2) {
    state.enemyEmbers = Math.max(0, state.enemyEmbers - 2);
    state.playerHp = Math.max(1, state.playerHp - 20);
    SFX.snipeFire();
    triggerSummonerAnim('mine', 'hit', 1.1);
    spawnFloat(viewport.W / 2, viewport.H * 0.72, '🎯 敵方終焉狙擊 -20 HP！', '#f43f5e', 17);
  }
  // v21.0 開戰稱號與禁忌異變觸發
  if (hasEquippedTitle(state.meta, 'beast_lord')) {
    let anyShielded = false;
    state.myUnits.forEach(u => {
      if (u.hp > 0 && !u.mutations?.includes('ember_overdrive')) {
        u.shield = (u.shield || 0) + 8;
        anyShielded = true;
      }
    });
    if (anyShielded) spawnFloat(viewport.W / 2, viewport.H * 0.62, '🏅 百獸之主 全隊 +8 盾', '#fde68a', 14);
  }
  const hasPaleArbiter = state.myUnits.some(u => u.hp > 0 && u.monId === 'pale_arbiter');
  if (hasPaleArbiter) {
    state.myUnits.forEach(u => {
      if (u.hp > 0 && !u.mutations?.includes('ember_overdrive')) u.shield = (u.shield || 0) + 18;
    });
    spawnFloat(viewport.W / 2, viewport.H * 0.58, '🌌 守衡者星塵壁壘 全隊 +18 盾', '#5eead4', 15);
  }
  const phantomsToAdd = [];
  state.myUnits.forEach(u => {
    if (u.hp <= 0 || u.phantom) return;
    if (u.mutations?.includes('eclipse_fang')) {
      state.playerHp = Math.max(1, state.playerHp - 10);
      spawnFloat(viewport.W / 2, viewport.H * 0.74, '🩸 日蝕之牙獻祭 -10 HP', '#fb7185', 14);
    }
    if (u.mutations?.includes('mirror_echo') && !u.mirrorSpawnedThisRound) {
      u.mirrorSpawnedThisRound = true;
      phantomsToAdd.push({
        ...u,
        uid: `${u.uid}_echo_${Date.now()}_${Math.random()}`,
        name: `${u.name}·幻影`,
        maxHp: Math.max(10, Math.round(u.maxHp * 0.55)),
        hp: Math.max(10, Math.round(u.maxHp * 0.55)),
        atk: Math.max(4, Math.round(u.atk * 0.55)),
        shield: 0,
        phantom: true,
        mutations: ['mirror_echo']
      });
    }
  });
  if (phantomsToAdd.length > 0) {
    phantomsToAdd.forEach(p => state.myUnits.push(p));
    layoutUnits();
    spawnFloat(viewport.W / 2, viewport.H * 0.54, '🪞 鏡界殘響・幻影降臨！', '#38bdf8', 15);
  }
  // v21.0 禁忌異變「第七膛・命運悖論」：登場額外塞入 1 次免費先手攻擊
  state.myUnits.forEach(u => {
    if (u.hp > 0 && !u.phantom && u.mutations?.includes('seventh_chamber') && !u.injuredStun) {
      state.battleQueue.unshift(u);
    }
  });
  state.phase = 'BATTLE';
  state.selectedUnitUid = null;
  state.battleWeakpoint = null;
  state.weakpointCooldown = 0.55;
  state.snipe = null;
  state.stageEndPending = null;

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
  // ⚙️ 第 3 章異變「鐘樓發條心」：開戰獲得 +20 護盾
  state.myUnits.forEach(u => {
    if (u.mutations?.includes('clockwork_gear')) {
      u.shield = (u.shield || 0) + 20;
      u.thornsAura = true;
      u.powerFlash = 0.9;
      spawnShock(u.homeX, u.homeY, '#f59e0b', 64);
      spawnFloat(u.homeX, u.homeY - 58, '⚙️ 鐘樓發條心 +20 盾', '#fde68a', 15);
    }
  });
  state.soulLinkDrag = null;
  if (state.soulLink) state.soulLink.triggered = false;

  // 🌟 第五章第四神位【守衡者・衡平天罰】：開戰瞬間從主角身後轟出金青極光審判！
  if (state.oldGod?.active) {
    const { W, H } = viewport;
    state.oldGod.attackFlash = 1.0;
    state.hitstop = Math.max(state.hitstop || 0, 0.14);
    SFX.cast();
    spawnShock(W / 2, H * 0.78, '#fef08a', 140);
    if (state.altarAffix?.id === 'ember_ascension') {
      state.myUnits.forEach(u => { if (u.hp > 0) u.atk = Math.round(u.atk * 1.15); });
    }
    const livingEnemies = state.enemyUnits.filter(eu => eu.hp > 0);
    if (livingEnemies.length > 0) {
      livingEnemies.forEach(eu => {
        spawnBeam(W * 0.50, H * 0.84, eu.homeX, eu.homeY, '#fef08a', '#5eead4', 16, 0.56, 'laser');
        spawnBurst(eu.homeX, eu.homeY, '#fef08a', 18);
        let remDmg = 26;
        if ((eu.shield || 0) > 0) {
          const absorbed = Math.min(eu.shield, remDmg);
          eu.shield -= absorbed;
          remDmg -= absorbed;
        }
        eu.hp = Math.max(0, eu.hp - remDmg);
        eu.hitFlash = 1.0;
        spawnFloat(eu.homeX, eu.homeY - 40, `🌟 -26`, '#fef08a', 16);
      });
      state.enemyUnits = state.enemyUnits.filter(eu => eu.hp > 0);
      setLog('🌟 守衡者 · 衡平天罰', 1200);
    } else {
      spawnBeam(W * 0.50, H * 0.84, W * 0.855, H * 0.14, '#fef08a', '#5eead4', 18, 0.58, 'laser');
      spawnBurst(W * 0.855, H * 0.14, '#fef08a', 26);
      applyEnemyBossDamage(38);
      triggerSummonerAnim('enemy', 'hit', 1.0);
      spawnFloat(W / 2, H * 0.26, '🌟 守衡者直擊 -38 HP！', '#fef08a', 17);
    }
  }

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

  // 第四章限定：2★ 召喚獸開戰覺醒被動（僅於第四章生效，前三章不生效）
  if (isCh4AwakeningActive()) {
    const { W: bW, H: bH } = viewport;
    const myAw = state.myUnits.filter(u => u.hp > 0 && (u.star || 1) >= 2);
    const foesAlive = state.enemyUnits.filter(e => e.hp > 0);
    myAw.forEach(u => {
      if (u.monId === 'frost_guard' && foesAlive.length > 0) {
        const topFoe = foesAlive.reduce((b, c) => (c.atk > b.atk ? c : b), foesAlive[0]);
        const cut = Math.max(2, Math.round(topFoe.atk * 0.4));
        topFoe.atk = Math.max(1, topFoe.atk - cut);
        topFoe.tempAtkPenalty = (topFoe.tempAtkPenalty || 0) + cut;
        spawnFloat(topFoe.homeX, topFoe.homeY - 44, `❄️ 極寒凝結 -${cut}攻`, '#7dd3fc', 14);
      } else if (u.monId === 'crimson_nun' && state.playerHp < state.playerMaxHp * 0.5) {
        state.playerHp = Math.min(state.playerMaxHp, state.playerHp + 12);
        state.myUnits.forEach(a => { a.frozen = false; a.bleed = 0; a.frostbite = false; });
        spawnFloat(u.homeX, u.homeY - 48, '🩸 贖罪聖詠 +12 HP · 淨化', '#fda4af', 15);
      } else if (u.monId === 'abyss_jelly' && (state.embers || 0) === 0 && (state.ch4JellyRefillCount || 0) < 2) {
        state.embers = Math.min(3, (state.embers || 0) + 1);
        state.ch4JellyRefillCount = (state.ch4JellyRefillCount || 0) + 1;
        spawnFloat(u.homeX, u.homeY - 48, '🪼 潮汐回充 +1 灰燼', '#5eead4', 15);
      } else if (u.monId === 'dragon' && foesAlive.length > 0) {
        foesAlive.forEach(f => { f.bleed = (f.bleed || 0) + 6; });
        spawnFloat(bW / 2, bH * 0.30, '🐉 龍威焚城！敵全場灼燒', '#fb923c', 15);
      } else if (u.monId === 'permafrost_mech' && foesAlive.length > 0) {
        let stolen = 0;
        foesAlive.forEach(f => {
          if ((f.shield || 0) > 0) {
            const take = Math.ceil(f.shield * 0.5);
            f.shield -= take;
            stolen += take;
          }
        });
        if (stolen > 0) {
          u.shield = (u.shield || 0) + stolen;
          spawnFloat(u.homeX, u.homeY - 48, `❄️ 掠奪冰甲 +${stolen}盾`, '#7dd3fc', 15);
        }
      } else if (u.monId === 'abyss_anchor') {
        u.frozen = false;
        u.bleed = 0;
      }
    });
  }

  state.battleQueue = q;
  state.activeAnim = null;
  // 👑 第五章「最高席律令」：每逢偶數回合開戰時，Boss 降下威壓律令逼迫玩家拆招
  if (state.chapter >= 5 && (state.roundNum || 1) >= 2 && (state.roundNum % 2 === 0)) {
    const decreeIdx = (Math.floor(state.roundNum / 2) - 1) % 3;
    const { W, H } = viewport;
    SFX.cast();
    state.shake = Math.max(state.shake, 0.52);
    if (decreeIdx === 0) {
      if ((state.embers || 0) > 0) state.embers = Math.max(0, state.embers - 1);
      state.enemyUnits.forEach(eu => {
        if (eu.hp > 0) {
          eu.shield = (eu.shield || 0) + 18;
          eu.powerFlash = 0.9;
          spawnShock(eu.homeX, eu.homeY, '#fbbf24', 64);
        }
      });
      showStatusBanner('👑 最高席律令・灰燼徵收', '沒收我方 1 格灰燼 · 敵軍全體 +18 護盾！', 'crimson', 2400);
    } else if (decreeIdx === 1) {
      state.enemyUnits.forEach(eu => {
        if (eu.hp > 0) {
          const addAtk = Math.max(3, Math.round(eu.atk * 0.20));
          eu.atk += addAtk;
          eu.hp = Math.min(eu.maxHp, eu.hp + 20);
          eu.powerFlash = 0.9;
          spawnBurst(eu.homeX, eu.homeY, '#ef4444', 14);
        }
      });
      showStatusBanner('👑 最高席律令・蒼白狂熱', '敵軍全體攻擊力 +20% 並回復 +20 HP！', 'crimson', 2400);
    } else {
      const frontMine = state.myUnits.find(u => u.hp > 0 && (u.shield || 0) > 0);
      if (frontMine) {
        frontMine.shield = Math.floor(frontMine.shield * 0.5);
        spawnShieldBurst(frontMine.homeX, frontMine.homeY, true);
      }
      state.enemyHp = Math.min(state.enemyMaxHp, state.enemyHp + 35);
      spawnShock(W / 2, H * 0.22, '#f59e0b', 110);
      showStatusBanner('👑 最高席律令・天秤重壓', '震碎我方前排半盾 · 敵方 Boss 回復 +35 HP！', 'crimson', 2400);
    }
    updateUI();
  }
  state.battleTurnGap = state.oldGod?.active ? 0.34 : 0.26;
  setLog('⚔️ 深淵怪獸正面對決！輪流蓄力出招！');
  updateUI();
}

function endOfRoundCleanup() {
  state.battleWeakpoint = null;
  state.weakpointCooldown = 0;
  state.snipe = null;
  state.myUnits = state.myUnits.filter(u => !u.phantom);
  [...state.myUnits, ...state.enemyUnits].forEach(u => {
    if (u.bleed && u.bleed > 0 && u.hp > 0) {
      const bAmt = u.bleed;
      u.hp = Math.max(1, u.hp - bAmt);
      spawnBurst(u.homeX, u.homeY, '#ef4444', 10);
      spawnFloat(u.homeX, u.homeY - 46, `🩸 流血灼傷 -${bAmt}`, '#f87171', 14);
      u.bleed = 0;
    }
    if (u.tempAtkBonus) { u.atk = Math.max(1, u.atk - u.tempAtkBonus); u.tempAtkBonus = 0; }
    if (u.tempAtkPenalty) { u.atk += u.tempAtkPenalty; u.tempAtkPenalty = 0; }
    u.madness = false;
    u.overkill = false;
    u.vuln = false;
    u.deathVengeance = false;
    u.frenzyCount = 0;
    u.shaken = false;
    u.frozen = false;
    u.injuredStun = false;
    if (u.side === 'enemy' && u.hp > 0 && state.altarAffix?.id === 'ember_ascension') {
      const addA = Math.max(2, Math.round(u.atk * 0.10));
      u.atk += addA;
      spawnFloat(u.homeX, u.homeY - 42, `🔥 灰燼威壓 +${addA} 攻`, '#fb923c', 13);
    }
    u.frostbite = false;
    u.overheated = false;
    u.fervor = false;
    u.mirrorSpawnedThisRound = false;
  });
  layoutUnits();
}

function pickTargetFor(attacker) {
  const isMine = attacker.side === 'mine';

  if (!isMine && attacker.madness) {
    const allies = state.enemyUnits.filter(u => u !== attacker && u.hp > 0);
    return { targetUnit: allies.length > 0 ? allies[0] : null, hitEnemySummoner: true, isBetrayal: true };
  }

  const foes = (isMine ? state.enemyUnits : state.myUnits).filter(u => u.hp > 0);
  if (attacker.monId === 'wolf' && foes.length > 0) {
    if ((attacker.star || 1) >= 3) {
      const topAtk = foes.reduce((best, c) => (c.atk > best.atk ? c : best), foes[0]);
      return { targetUnit: topAtk, hitEnemySummoner: isMine, isBetrayal: false };
    }
    if ((attacker.star || 1) === 2) {
      const lowHp = foes.reduce((best, c) => (c.hp < best.hp ? c : best), foes[0]);
      return { targetUnit: lowHp, hitEnemySummoner: isMine, isBetrayal: false };
    }
  }
  if (isMine) {
    const marked = state.focusEnemyUid ? state.enemyUnits.find(u => u.uid === state.focusEnemyUid && u.hp > 0) : null;
    const t = marked || (foes.length > 0 ? foes[0] : null);
    return { targetUnit: t, hitEnemySummoner: true, isBetrayal: false };
  }
  const t = foes.length > 0 ? foes[0] : null;
  return { targetUnit: t, hitEnemySummoner: false, isBetrayal: false };
}

export function stepBattle(dt) {
  const { W, H } = viewport;

  if (state.hitstop > 0) {
    state.hitstop = Math.max(0, state.hitstop - Math.max(dt, 0.016));
    return;
  }

  // ⚡ 破綻印記：自動鎖定下一隻即將出手的敵方怪獸，待其攻擊我方時觸發「破綻彈反」
  if (state.battleWeakpoint) {
    if (!state.battleWeakpoint.unit || state.battleWeakpoint.unit.hp <= 0) {
      state.battleWeakpoint = null;
      updateUI();
    }
  } else if (!state.activeAnim) {
    const upcomingEnemy = (state.battleQueue || []).find(
      item => item && item.unit && item.unit.side === 'enemy' && item.unit.hp > 0 && !item.unit.frozen && !item.unit.injuredStun
    );
    if (upcomingEnemy) {
      state.battleWeakpoint = { unit: upcomingEnemy.unit, markedAt: performance.now() };
      updateUI();
    }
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
    if ((state.battleTurnGap || 0) > 0) {
      state.battleTurnGap = Math.max(0, state.battleTurnGap - dt);
      return;
    }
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
      SFX.shatter();
      spawnBurst(next.homeX, next.homeY, '#bae6fd', 26);
      spawnBurst(next.homeX, next.homeY, '#38bdf8', 16);
      spawnShock(next.homeX, next.homeY, '#7dd3fc', 96);
      spawnFloat(next.homeX, next.homeY - 56, '❄️ 破冰解凍（本輪跳過）', '#bae6fd', 16);
      setLog(`❄️【${next.name}】仍處於絕對零度冰封狀態，跳過本回合行動！`);
      return;
    }
    if (next.injuredStun) {
      next.injuredStun = false;
      SFX.hit();
      spawnBurst(next.homeX, next.homeY, '#ef4444', 14);
      spawnFloat(next.homeX, next.homeY - 56, '🩸 重傷・本回合無法行動', '#fca5a5', 16);
      setLog(`🩸【${next.name}】身負重傷，本回合無法行動（下回合恢復）！`);
      return;
    }
    const isEcho = !!nextItem.isEcho;
    const isFrenzy = !!nextItem.isFrenzy;
    const pick = pickTargetFor(next);
    const isRanged = !!RANGED_STYLES[next.monId];
    const targetUnit = pick.targetUnit;
    const targetX = targetUnit ? targetUnit.homeX : (pick.hitEnemySummoner ? W * 0.855 : W * 0.145);
    const targetY = targetUnit ? targetUnit.homeY : (pick.hitEnemySummoner ? H * 0.14 : H - 46);
    const dirX = next.side === 'mine' ? 1 : -1;
    const meleeStopX = targetUnit ? targetUnit.homeX - dirX * 56 : (pick.hitEnemySummoner ? W * 0.72 : W * 0.28);
    const meleeStopY = targetY;

    const evolvedSkill = getMonsterSkill(next.monId, next.star || 1);
    let skillName = pick.isBetrayal ? '👁️ 瘋狂反噬！' : evolvedSkill.name;
    if (isEcho) skillName = '⚡ 雙重殘影連擊！';
    else if (isFrenzy) skillName = '🩸 斬殺狂潮追擊！';
    else if ((next.star || 1) >= 3) skillName = `👑 ${skillName}`;

    setLog(pick.isBetrayal
      ? `👁️【${next.name}】陷入瘋狂，調轉武器狠劈自家陣營！`
      : `${next.icon} ${skillName}`);

    const attackStyle = ATTACK_STYLES[next.monId] || (isRanged ? 'volley' : 'dash');
    // ⚡ 第三章解鎖「一筆劃雙魔合擊（靈魂血契）」：輪到連線中的任一我方怪獸時，雙魔同步合體發動！
    let linkPartner = null;
    if (next.side === 'mine' && !pick.isBetrayal && state.soulLink && !state.soulLink.triggered) {
      const { aUid, bUid } = state.soulLink;
      if (next.uid === aUid || next.uid === bUid) {
        const otherUid = next.uid === aUid ? bUid : aUid;
        const cand = state.myUnits.find(x => x.uid === otherUid && x.hp > 0 && !x.frozen);
        if (cand) {
          linkPartner = cand;
          state.soulLink.triggered = true;
          const cSl = ensureCareer();
          cSl.totalSoulLinks = (cSl.totalSoulLinks || 0) + 1;
          saveMeta();
          if (cSl.totalSoulLinks >= 15) unlockTitle('soul_resonator');
          skillName = `⚡ 雙魔合擊・${next.name}×${cand.name}`;
        }
      }
    }
    const partnerDef = linkPartner ? (MONSTERS[linkPartner.monId] || MONSTERS.blood) : null;
    const star3AoeIds = new Set(['frost_guard', 'vampire', 'archer', 'bomber', 'ice_inquisitor', 'crimson_nun', 'abyss_jelly']);
    const isAoe = !pick.isBetrayal && (
      !!MONSTERS[next.monId]?.isAoe ||
      !!(partnerDef && partnerDef.isAoe) ||
      ((next.star || 1) >= 3 && star3AoeIds.has(next.monId))
    );
    const isEnemyStrike = next.side === 'enemy' && !pick.isBetrayal;
    const oppLaneX = next.side === 'mine' ? W * 0.725 : W * 0.275;
    const oppLaneY = H * 0.45;
    const windupDur = isAoe
      ? (isEnemyStrike ? 0.96 : 0.46)
      : (isEnemyStrike ? 0.82 : (hasSpriteSheet(next.monId) ? (isEcho || isFrenzy ? 0.34 : 0.44) : (isEcho || isFrenzy ? 0.24 : (attackStyle === 'slam' || attackStyle === 'beam' ? 0.36 : 0.30))));
    state.activeAnim = {
      unit: next,
      isEcho,
      isFrenzy,
      isAoe,
      isSoulLink: Boolean(linkPartner),
      partnerUnit: linkPartner,
      targetUnit,
      hitEnemySummoner: pick.hitEnemySummoner,
      isBetrayal: pick.isBetrayal,
      skillName,
      isRanged,
      attackStyle,
      ghostTimer: 0,
      stage: 'windup',
      timer: windupDur,
      dur: windupDur,
      tx: isAoe && !isRanged ? (oppLaneX - dirX * 52) : (isRanged ? targetX : meleeStopX),
      ty: isAoe && !isRanged ? oppLaneY : (isRanged ? targetY : meleeStopY),
      hitX: isAoe ? oppLaneX : targetX,
      hitY: isAoe ? oppLaneY : targetY,
      blockQte: isEnemyStrike
        ? {
            active: true,
            blocked: false,
            missed: false,
            isWeakpointCounter: Boolean(state.battleWeakpoint && state.battleWeakpoint.unit === next)
          }
        : null
    };
    if (isEnemyStrike) updateUI();
    if (isAoe) {
      SFX.cast();
      spawnShock(next.homeX, next.homeY, MONSTERS[next.monId]?.accent || '#fbbf24', 110);
    }
  }

  const a = state.activeAnim;
  const u = a.unit;
  const dir = u.side === 'mine' ? -1 : 1;
  const dirX = u.side === 'mine' ? 1 : -1;
  a.timer -= dt;

  if (a.stage === 'windup') {
    const p = Math.max(0, Math.min(1, 1 - a.timer / a.dur));
    u.x = u.homeX - dirX * ((a.attackStyle === 'slam' ? 10 : 14) * p);
    u.y = u.homeY;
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
          const beamEndX = u.side === 'mine' ? W - 18 : 18;
          if (a.isAoe) {
            [H * 0.26, H * 0.45, H * 0.64].forEach((by) => {
              spawnBeam(u.homeX + dirX * 18, u.homeY - 6, beamEndX, by, '#f97316', '#fef08a', (u.star || 1) >= 3 ? 28 : 20, 0.52, 'laser');
            });
            spawnShock(a.hitX, a.hitY, '#f59e0b', 155);
            spawnBurst(u.homeX + dirX * 18, u.homeY - 6, '#fde047', 26);
            state.shake = Math.max(state.shake, 0.65);
          } else {
            spawnBeam(u.homeX + dirX * 18, u.homeY - 6, beamEndX, a.hitY, fxColor, '#fef9c3', (u.star || 1) >= 3 ? 26 : 18, 0.46, 'laser');
            spawnBurst(u.homeX + dirX * 18, u.homeY - 6, '#fde047', 16);
            state.shake = Math.max(state.shake, 0.42);
          }
          a.stage = 'cast';
          a.timer = a.isAoe ? 0.38 : 0.34;
          a.dur = a.timer;
        } else if (a.attackStyle === 'frost_wave') {
          const beamEndX = u.side === 'mine' ? W - 18 : 18;
          [H * 0.26, H * 0.45, H * 0.64].forEach((by) => {
            spawnBeam(u.homeX + dirX * 18, u.homeY - 6, beamEndX, by, '#0ea5e9', '#e0f2fe', (u.star || 1) >= 3 ? 26 : 18, 0.52, 'laser');
          });
          spawnShock(a.hitX, a.hitY, '#38bdf8', 165);
          spawnBurst(a.hitX, a.hitY, '#bae6fd', 32);
          spawnGroundCrack(a.hitX, a.hitY + 12, '#38bdf8', 84);
          state.shake = Math.max(state.shake, 0.62);
          a.stage = 'cast';
          a.timer = 0.38;
          a.dur = 0.38;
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
      // v24.2 精靈圖角色放慢出招節奏，讓每格斬擊／射擊／吐息動作都清晰可辨
      if (hasSpriteSheet(u.monId)) {
        const ssDur = (u.star || 1) >= 3 ? 1.32 : 0.88;
        if (a.timer < ssDur) {
          a.timer = ssDur;
          a.dur = ssDur;
        }
      }
    }
  } else if (a.stage === 'lunge') {
    const p = Math.max(0, Math.min(1, 1 - a.timer / a.dur));
    const moveP = hasSpriteSheet(u.monId) ? Math.min(1, p / 0.42) : p;
    const ease = a.attackStyle === 'slam'
      ? moveP * moveP
      : 1 - Math.pow(1 - moveP, 2.6);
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
        spawnSlash(a.hitX, a.hitY, fxColor, dir, slashScale * (a.isAoe ? 1.55 : 1.15), 'heavy');
        spawnShock(a.hitX, a.hitY, fxColor, a.isAoe ? 175 : 108);
        spawnShock(a.hitX, a.hitY, '#fde047', a.isAoe ? 115 : 66);
        spawnGroundCrack(a.hitX, a.hitY + 14, fxColor, a.isAoe ? 110 : 62);
        if (a.isAoe) {
          spawnGroundCrack(W * 0.22, a.hitY + 14, '#38bdf8', 68);
          spawnGroundCrack(W * 0.78, a.hitY + 14, '#38bdf8', 68);
          spawnBurst(W / 2, a.hitY, '#fde047', 34);
        } else {
          spawnBurst(a.hitX, a.hitY, '#94a3b8', 14);
        }
        state.shake = Math.max(state.shake, a.isAoe ? 0.78 : 0.58);
      } else if (a.attackStyle === 'dash') {
        if (a.isAoe) {
          const foes = u.side === 'mine' ? state.enemyUnits : state.myUnits;
          foes.filter(f => f.hp > 0).forEach(f => {
            spawnSlash(f.homeX, f.homeY, '#ef4444', dir, slashScale * 1.25, 'cross');
            spawnBurst(f.homeX, f.homeY, '#f87171', 16);
          });
          spawnSlash(W / 2, a.hitY, '#ef4444', dir, slashScale * 1.6, 'heavy');
          spawnShock(W / 2, a.hitY, '#ef4444', 170);
          state.shake = Math.max(state.shake, 0.72);
        } else {
          spawnSlash(a.hitX, a.hitY, fxColor, dir, slashScale, 'cross');
          spawnBurst(a.hitX, a.hitY, '#f87171', 12);
        }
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
    const castAdvance = hasSpriteSheet(u.monId) ? Math.sin(p * Math.PI) * 52 : (-10 * (1 - p));
    u.x = u.homeX + dirX * castAdvance;
    u.y = u.homeY;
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
    if (a.partnerUnit && a.partnerUnit.hp > 0) {
      a.partnerUnit.x = a.partnerUnit.homeX + (u.x - u.homeX) * 0.55;
      a.partnerUnit.y = a.partnerUnit.homeY + (u.y - u.homeY) * 0.55;
    }
    if (a.timer <= 0) {
      u.x = u.homeX;
      u.y = u.homeY;
      if (a.partnerUnit) {
        a.partnerUnit.x = a.partnerUnit.homeX;
        a.partnerUnit.y = a.partnerUnit.homeY;
      }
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
  const star = u.star || 1;
  const oppLaneX = isMine ? W * 0.725 : W * 0.275;
  const oppLaneY = H * 0.42;
  if (anim.blockQte && anim.blockQte.active) { anim.blockQte.active = false; updateUI(); }

  let dmg = anim.isEcho ? Math.max(1, Math.round(u.atk * 0.75)) : u.atk;
  if (!isMine && state.stage === 6 && state.bossPhase2Triggered && !anim.isBetrayal) {
    const ch = state.chapter || 1;
    const rageMult = ch >= 4 ? 1.30 : (ch === 3 ? 1.25 : (ch === 2 ? 1.20 : 1.15));
    dmg = Math.round(dmg * rageMult);
  }
  if (anim.isSoulLink && anim.partnerUnit && anim.partnerUnit.hp > 0) {
    const pU = anim.partnerUnit;
    dmg = Math.round((u.atk + pU.atk) * 1.35);
    spawnBeam(u.homeX, u.homeY, pU.homeX, pU.homeY, '#fde047', '#ffffff', 12, 0.55, 'laser');
    spawnShock(W / 2, H * 0.52, '#fde047', 145);
    setLog('⚡ 雙魔合擊！', 1100);
    if (anim.isAoe) spawnUltimateFx('seraph_judgment', oppLaneY, { targetX: oppLaneX, dur: 0.92 });
    const ids = [u.monId, pU.monId];
    const hasTank = ids.some(id => ['golem', 'slime', 'frost_guard', 'clockwork_knight', 'abyss_anchor'].includes(id));
    const hasHealer = ids.some(id => ['vampire', 'crimson_nun', 'reaper', 'abyss_jelly'].includes(id));
    if (hasTank) {
      state.myUnits.forEach(ally => { if (ally.hp > 0) ally.shield = (ally.shield || 0) + 16; });
      state.myUnits.forEach(ally => { if (ally.hp > 0) spawnFloat(ally.homeX, ally.homeY - 36, '+16 🛡️', '#fde68a', 13); });
    }
    if (hasHealer) {
      state.playerHp = Math.min(state.playerMaxHp, state.playerHp + 18);
      spawnFloat(W * 0.145, H - 72, '+18 💚', '#86efac', 14);
    }
    if (!hasTank && !hasHealer) {
      applyEnemyBossDamage(22);
      spawnShock(W / 2, 30, '#fde047', 95);
      spawnFloat(W * 0.855, H * 0.16, '-22 ⚡', '#fde047', 16);
    }

    // 方案 F：雙魔合擊「血契降神」＆「王牌共鳴升星」
    const aceUltMap = {
      dragon: 'meteor_rain',
      titan: 'thunder_storm',
      reaper: 'dark_cross',
      permafrost_mech: 'ice_lances',
      fallen_seraph: 'seraph_judgment',
      leviathan: 'ice_lances'
    };
    const isUAce = (MONSTERS[u.monId]?.tier || 1) === 3;
    const isPAce = (MONSTERS[pU.monId]?.tier || 1) === 3;
    let resonanceAce = null;
    if (isUAce || isPAce) {
      // 場上合擊已有王牌 → 王牌共鳴升星！
      resonanceAce = isUAce ? u : pU;
      if ((resonanceAce.star || 1) < 3) {
        upgradeUnitStar(resonanceAce, 1);
      } else {
        resonanceAce.atk = Math.round(resonanceAce.atk * 1.25);
        resonanceAce.shield = (resonanceAce.shield || 0) + 25;
        resonanceAce.powerFlash = 1.0;
      }
      showStatusBanner(
        '👑 王牌共鳴升星！',
        `【${resonanceAce.name} ★${resonanceAce.star}】覺醒共振，轟出全場終極奧義！`,
        'gold',
        2600
      );
    } else if (state.roster && state.roster[2]) {
      // 雙魔皆非王牌 → 血契降神：裂隙直召我方第 3 槽王牌並轟出全場奧義！
      const aceEntry = state.roster[2];
      const aceRes = spawnMonster('mine', aceEntry.id, aceEntry.star || 1, 1, 18, aceEntry.mutations || [], { forceCutIn: true, ritualTag: '⚡ 血契降神・王牌降臨' });
      resonanceAce = aceRes.unit;
      if (resonanceAce) {
        showStatusBanner(
          '⚡ 血契降神・王牌降臨！',
          `【${resonanceAce.name} ★${resonanceAce.star}】破界降臨並施放全場奧義！`,
          'purple',
          2600
        );
      }
    }
    if (resonanceAce) {
      const ultKind = aceUltMap[resonanceAce.monId] || 'seraph_judgment';
      spawnUltimateFx(ultKind, oppLaneY, { targetX: oppLaneX, count: 5, dur: 1.0 });
      SFX.cast();
      state.shake = Math.max(state.shake, 0.9);
      const waveDmg = Math.max(14, Math.round(resonanceAce.atk * 0.68));
      const aliveFoes = state.enemyUnits.filter(f => f.hp > 0);
      if (aliveFoes.length > 0) {
        aliveFoes.forEach(f => {
          let rem = waveDmg;
          if (f.shield > 0) {
            const abs = Math.min(f.shield, rem);
            f.shield -= abs;
            rem -= abs;
          }
          if (rem > 0) f.hp = Math.max(0, f.hp - rem);
          f.hitFlash = 1;
          spawnBurst(f.homeX, f.homeY, '#fde047', 16);
          spawnFloat(f.homeX, f.homeY - 34, `-${waveDmg}`, '#fde047', 16);
        });
      } else {
        applyEnemyBossDamage(waveDmg);
        spawnShock(W / 2, 34, '#fde047', 110);
        spawnFloat(W / 2, 46, `👑 王牌奧義 -${waveDmg}！`, '#fde047', 19);
      }
    }
  }
  if (u.mutations?.includes('blood_chalice')) {
    dmg = Math.round(dmg * 1.25);
    const heal = Math.max(4, Math.round(dmg * 0.35));
    if (isMine) state.playerHp = Math.min(state.playerMaxHp, state.playerHp + heal);
    spawnFloat(u.homeX, u.homeY - 64, `🍷 +${heal} HP`, '#4ade80', 17);
  }
  if (u.mutations?.includes('eclipse_halo') && isMine) {
    applyEnemyBossDamage(12);
    spawnFloat(W / 2, 34, '🌘 血月審判環 -12！', '#e9d5ff', 16);
  }
  if (u.monId === 'clockwork_knight' && !anim.isBetrayal) {
    if (star === 1) {
      u.shield = (u.shield || 0) + 10;
    } else if (star === 2) {
      u.shield = (u.shield || 0) + 14;
      u.thornsAura = true;
    } else {
      const allies = isMine ? state.myUnits : state.enemyUnits;
      allies.forEach(ally => { if (ally.hp > 0) { ally.shield = (ally.shield || 0) + 18; ally.thornsAura = true; } });
      spawnFloat(W / 2, isMine ? H * 0.66 : H * 0.32, '⚙️ 鐘擺神聖壁壘 全隊 +18 盾', '#fde68a', 16);
    }
  }
  if (u.monId === 'crimson_nun' && !anim.isBetrayal) {
    if (star === 1) {
      if (isMine) state.playerHp = Math.min(state.playerMaxHp, state.playerHp + 10);
      else state.enemyHp = Math.min(state.enemyMaxHp, state.enemyHp + 10);
      spawnFloat(u.homeX, u.homeY - 58, '🩸 +10 HP', '#4ade80', 17);
    } else if (star === 2) {
      const allies = (isMine ? state.myUnits : state.enemyUnits).filter(x => x.hp > 0);
      if (allies.length > 0) {
        const hurt = allies.reduce((best, c) => (c.hp < best.hp ? c : best), allies[0]);
        hurt.hp = Math.min(hurt.maxHp, hurt.hp + 18);
        spawnFloat(hurt.homeX, hurt.homeY - 52, '🩸 +18 HP', '#4ade80', 17);
      }
    } else {
      if (isMine) state.playerHp = Math.min(state.playerMaxHp, state.playerHp + 18);
      else state.enemyHp = Math.min(state.enemyMaxHp, state.enemyHp + 18);
      const allies = isMine ? state.myUnits : state.enemyUnits;
      allies.forEach(ally => { ally.frozen = false; ally.bleed = 0; ally.frostbite = false; });
      spawnFloat(W / 2, isMine ? H * 0.66 : H * 0.32, '🩸 血月淨化聖詠 +18 HP · 全隊淨化！', '#fecaca', 16);
    }
  }
  if (u.monId === 'fallen_seraph' && !anim.isBetrayal) {
    if (star >= 2) spawnUltimateFx('seraph_judgment', oppLaneY, { targetX: oppLaneX, dur: 0.95 });
    const pDmg = star >= 3 ? 24 : (star === 2 ? 16 : 10);
    if (isMine) applyEnemyBossDamage(pDmg);
    else state.playerHp = Math.max(0, state.playerHp - pDmg);
    spawnFloat(W / 2, isMine ? 34 : H - 34, `🌟 六翼天罰穿透 -${pDmg}！`, '#fde047', 18);
    if (star >= 3) {
      const allies = isMine ? state.myUnits : state.enemyUnits;
      allies.forEach(ally => { if (ally.hp > 0) ally.shield = (ally.shield || 0) + 12; });
    }
  }
  if (u.monId === 'abyss_anchor' && !anim.isBetrayal) {
    const tUnit = anim.targetUnit;
    if (star === 1) {
      u.shield = (u.shield || 0) + 12;
    } else if (star === 2) {
      u.shield = (u.shield || 0) + 16;
      if (tUnit && tUnit.hp > 0) {
        const cut = Math.max(2, Math.round(tUnit.atk * 0.2));
        tUnit.atk = Math.max(1, tUnit.atk - cut);
        tUnit.tempAtkPenalty = (tUnit.tempAtkPenalty || 0) + cut;
      }
    } else {
      const allies = isMine ? state.myUnits : state.enemyUnits;
      allies.forEach(ally => { if (ally.hp > 0) ally.shield = (ally.shield || 0) + 20; });
      u.frozen = false; u.bleed = 0;
      spawnFloat(W / 2, isMine ? H * 0.66 : H * 0.32, '⚓ 巨錨鎮海壁壘 全隊 +20 盾', '#5eead4', 16);
    }
  }
  if (u.monId === 'abyss_jelly' && !anim.isBetrayal) {
    const tUnit = anim.targetUnit;
    if (star === 1) {
      if (tUnit && tUnit.hp > 0) tUnit.bleed = (tUnit.bleed || 0) + 6;
    } else if (star === 2) {
      if (isMine) state.playerHp = Math.min(state.playerMaxHp, state.playerHp + 10);
      else state.enemyHp = Math.min(state.enemyMaxHp, state.enemyHp + 10);
      spawnFloat(u.homeX, u.homeY - 56, '🪼 靈能吸吮 +10 HP', '#5eead4', 15);
    } else {
      if (isMine) applyEnemyBossDamage(14);
      else state.playerHp = Math.max(0, state.playerHp - 14);
      const foes = isMine ? state.enemyUnits : state.myUnits;
      foes.forEach(f => { if (f.hp > 0) f.bleed = (f.bleed || 0) + 8; });
      spawnFloat(W / 2, isMine ? 34 : H - 34, '🪼 深淵磷光電網 -14！', '#2dd4bf', 17);
    }
  }
  if (u.monId === 'leviathan' && !anim.isBetrayal) {
    if (star >= 2) spawnUltimateFx('ice_lances', oppLaneY, { targetX: oppLaneX, dur: 0.95 });
    const foes = isMine ? state.enemyUnits : state.myUnits;
    if (star >= 3) {
      foes.forEach(f => { if (f.hp > 0) f.shield = 0; });
      const allies = isMine ? state.myUnits : state.enemyUnits;
      allies.forEach(a => { if (a.hp > 0) a.shield = (a.shield || 0) + 14; });
      if (isMine) applyEnemyBossDamage(26);
      else state.playerHp = Math.max(0, state.playerHp - 26);
      spawnFloat(W / 2, isMine ? 34 : H - 34, '🌊 滅世海嘯！清盾穿透 -26', '#5eead4', 18);
    } else if (star === 2) {
      if (isMine) applyEnemyBossDamage(16);
      else state.playerHp = Math.max(0, state.playerHp - 16);
      spawnFloat(W / 2, isMine ? 34 : H - 34, '🌊 深淵漩渦穿透 -16', '#5eead4', 16);
    } else {
      foes.forEach(f => { if (f.hp > 0 && f.shield > 0) f.shield = Math.max(0, f.shield - 10); });
    }
  }
  // 第四章限定：2★ 攻擊階段覺醒被動（leviathan 深海高壓 / titan 天雷充能 / vampire 血契汲取 / blood 血債血償）
  if (isMine && !anim.isBetrayal && isCh4AwakeningActive() && star >= 2) {
    if (u.monId === 'leviathan') {
      const spent = Math.max(0, state.chamberIdx || 0);
      if (spent > 0) {
        const bonus = Math.round(dmg * 0.12 * spent);
        dmg += bonus;
        spawnFloat(u.homeX, u.homeY - 68, `🐋 深海高壓 +${bonus}`, '#5eead4', 15);
      }
    } else if (u.monId === 'titan') {
      if ((state.embers || 0) < 3) {
        state.embers = Math.min(3, (state.embers || 0) + 1);
        spawnFloat(u.homeX, u.homeY - 64, '⚡ 天雷充能 +1 灰燼', '#fde047', 15);
      }
    } else if (u.monId === 'vampire') {
      const vampHeal = Math.max(4, Math.round(dmg * 0.15));
      state.playerHp = Math.min(state.playerMaxHp, state.playerHp + vampHeal);
      spawnFloat(u.homeX, u.homeY - 64, `🦇 +${vampHeal} HP`, '#4ade80', 17);
    } else if (u.monId === 'blood') {
      dmg = Math.round(dmg * 1.35);
    }
  }
  if (u.mutations?.includes('boiler_core') && (u.shield || 0) > 0) {
    const boilerBonus = Math.max(2, Math.round(u.shield * 0.5));
    dmg += boilerBonus;
    spawnFloat(u.homeX, u.homeY - 66, `⚙️ 鍋爐灼熱 +${boilerBonus}`, '#fb923c', 15);
  }
  // ❄️ 冰霜龍騎將 ★2/★3「冰川碎裂」：自身 50% 護盾轉化為額外全體傷害
  if (u.monId === 'permafrost_mech' && star >= 2 && (u.shield || 0) > 0 && !anim.isBetrayal) {
    const sBonus = Math.max(3, Math.round(u.shield * 0.5));
    dmg += sBonus;
    spawnFloat(u.homeX, u.homeY - 68, `❄️ 冰川碎裂 +${sBonus}`, '#7dd3fc', 16);
  }
  // 🐉 暗黑火龍 ★3 / ⚡ 雷霆瓦爾基里 ★3：終極大招額外 +15% 威力
  if ((u.monId === 'dragon' || u.monId === 'titan') && star >= 3 && !anim.isBetrayal) {
    dmg = Math.round(dmg * 1.15);
  }
  // 🐺 影狼刺客：★1 雙刃(+15%)、★3 三連影分身(+35%)
  if (u.monId === 'wolf' && !anim.isBetrayal) {
    if (star >= 3) dmg = Math.round(dmg * 1.35);
    else if (star === 1) dmg = Math.round(dmg * 1.15);
  }
  if (anim.blockQte) {
    const isCounter = !!anim.blockQte.isWeakpointCounter;
    if (anim.blockQte.blocked) {
      const rawDmg = dmg;
      const ironBonus = hasEquippedTitle(state.meta, 'iron_parry') ? 0.10 : 0;
      const takeRatio = isCounter ? Math.max(0.10, 0.25 - ironBonus) : Math.max(0.20, 0.40 - ironBonus);
      dmg = Math.max(1, Math.round(rawDmg * takeRatio));
      const reducedDmg = Math.max(1, rawDmg - dmg);
      if (isCounter && u && u.hp > 0) {
        // 🔥 破綻彈反：將減免掉的傷害直接 100% 反傷給攻擊的破綻敵怪！
        u.hp = Math.max(0, u.hp - reducedDmg);
        u.hitFlash = 1;
        u.recoilY = -26;
        SFX.bangLoud();
        spawnBeam(anim.hitX, anim.hitY, u.x, u.y, '#f97316', '#fef08a', 18, 0.34, 'laser');
        spawnShock(u.x, u.y, '#fbbf24', 118);
        spawnBurst(u.x, u.y, '#ef4444', 32);
        spawnFloat(u.homeX, u.homeY - 58, `🔥 破綻反傷 -${reducedDmg}`, '#fde047', 19);
      }
    }
    if (isCounter && state.battleWeakpoint && state.battleWeakpoint.unit === u) {
      state.battleWeakpoint = null;
    }
  }

  // ===== 觸發專屬帥氣終極全場特效（隕石雨／審判天雷／血月十字斬／天隕冰槍／永夜血雨／賢者核彈／星環／十字裁決） =====
  if (!anim.isBetrayal) {
    if (u.monId === 'dragon' && star >= 3) {
      SFX.bangLoud();
      spawnUltimateFx('meteor_rain', oppLaneY, { targetX: oppLaneX, count: 5, dur: 0.95 });
      state.shake = Math.max(state.shake, 0.92);
    } else if (u.monId === 'titan' && star >= 2) {
      SFX.bang();
      spawnUltimateFx('thunder_storm', oppLaneY, { targetX: oppLaneX, count: star >= 3 ? 6 : 3, dur: star >= 3 ? 0.95 : 0.78 });
      state.shake = Math.max(state.shake, star >= 3 ? 0.9 : 0.65);
    } else if (u.monId === 'reaper' && star >= 3) {
      SFX.slash();
      spawnUltimateFx('blood_moon', oppLaneY, { targetX: oppLaneX, dur: 0.95 });
      state.shake = Math.max(state.shake, 0.88);
    } else if (u.monId === 'permafrost_mech' && star >= 3) {
      SFX.cast();
      spawnUltimateFx('ice_lances', oppLaneY, { targetX: oppLaneX, count: 5, dur: 0.90 });
      state.shake = Math.max(state.shake, 0.82);
    } else if (u.monId === 'vampire' && star >= 3) {
      SFX.cast();
      spawnUltimateFx('blood_rain', oppLaneY, { targetX: oppLaneX, dur: 0.90 });
    } else if (u.monId === 'bomber' && star >= 3) {
      SFX.bangLoud();
      spawnUltimateFx('alch_nuke', oppLaneY, { targetX: oppLaneX, dur: 0.88 });
      state.shake = Math.max(state.shake, 0.85);
    } else if (u.monId === 'ice_inquisitor' && star >= 3) {
      SFX.cast();
      spawnUltimateFx('frost_ring', oppLaneY, { targetX: oppLaneX, dur: 0.85 });
    } else if (u.monId === 'golem' && star >= 3) {
      SFX.slash();
      spawnUltimateFx('dark_cross', oppLaneY, { targetX: oppLaneX, dur: 0.82 });
      state.shake = Math.max(state.shake, 0.72);
    }
  }

  const oppList = isMine ? state.enemyUnits : state.myUnits;
  const allyList = isMine ? state.myUnits : state.enemyUnits;
  const oppAlive = oppList.filter(t => t.hp > 0);
  const singleTarget = anim.targetUnit && anim.targetUnit.hp > 0 ? anim.targetUnit : null;

  // 依怪獸與星級決定命中目標群（單體／前排 2 體／全場 AOE）
  let hitTargets = [];
  if (anim.isAoe && !anim.isBetrayal) {
    hitTargets = oppAlive;
  } else if (!anim.isBetrayal && star === 2 && (u.monId === 'frost_guard' || u.monId === 'vampire') && oppAlive.length > 0) {
    hitTargets = oppAlive.slice(0, 2);
  } else if (singleTarget) {
    hitTargets = [singleTarget];
  }

  SFX.hit();
  state.hitstop = anim.isAoe ? 0.08 : 0.055;
  state.shake = Math.max(state.shake, anim.isAoe ? 0.68 : (star >= 3 ? 0.52 : 0.36));

  // ===== 戰前自身／全隊護盾與光環類星級技能 =====
  if (!anim.isBetrayal) {
    if (u.monId === 'golem') {
      if (star === 1) {
        u.shield = (u.shield || 0) + 8;
        spawnFloat(u.homeX, u.homeY - 58, '⚔️ 暗影護盾 +8', '#fde047', 14);
      } else if (star === 2) {
        allyList.filter(a => a.hp > 0).forEach(a => { a.shield = (a.shield || 0) + 10; });
        spawnFloat(W / 2, isMine ? H * 0.66 : H * 0.32, '🛡️ 黑鋼全隊 +10 盾', '#fde047', 15);
      } else {
        u.shield = (u.shield || 0) + 24;
        spawnFloat(u.homeX, u.homeY - 62, '👑 十字壁壘 +24 盾', '#fde047', 15);
      }
    } else if (u.monId === 'slime') {
      if (star === 1) {
        u.shield = (u.shield || 0) + 12;
        spawnFloat(u.homeX, u.homeY - 58, '💀 碎骨護盾 +12', '#67e8f9', 14);
      } else if (star === 2) {
        u.thornsAura = true;
        spawnFloat(u.homeX, u.homeY - 60, '💀 亡靈反震 45%！', '#a5f3fc', 15);
      } else {
        u.canRevive = true;
        allyList.filter(a => a.hp > 0).forEach(a => { a.shield = (a.shield || 0) + 16; });
        spawnFloat(W / 2, isMine ? H * 0.66 : H * 0.32, '👑 不滅骸骨壁壘 全隊 +16 盾', '#67e8f9', 16);
      }
    } else if (u.monId === 'titan') {
      if (star === 1) {
        u.shield = (u.shield || 0) + 14;
        spawnFloat(u.homeX, u.homeY - 58, '⚡ 雷盾 +14', '#7dd3fc', 14);
      } else if (star >= 3 && isMine) {
        state.embers = Math.min(3, (state.embers || 0) + 1);
        spawnFloat(W / 2, H * 0.62, '⚡ 審判天雷 灰燼 +1！', '#fde047', 16);
      }
    }
  }

  if (hitTargets.length > 0) {
    let triggeredFrenzy = false;
    let killsThisStrike = 0;

    hitTargets.forEach((target) => {
      let effectiveDmg = target.vuln ? Math.round(dmg * 1.5) : dmg;
      if (isMine) {
        if (hasEquippedTitle(state.meta, 'clutch_miracle') && (state.playerHp / Math.max(1, state.playerMaxHp)) < 0.35) {
          effectiveDmg = Math.round(effectiveDmg * 1.25);
        }
        if (hasEquippedTitle(state.meta, 'shield_breaker') && (target.shield || 0) > 0) {
          effectiveDmg = Math.round(effectiveDmg * 1.30);
        }
        if (u.monId === 'ash_hound') {
          const blankBonus = 1 + Math.min(0.6, (state.myRoundBlanks || 0) * 0.12);
          effectiveDmg = Math.round(effectiveDmg * ((target.shield || 0) > 0 ? 1.60 : 1.0) * blankBonus);
        }
      }
      if (target.mutations?.includes('mirror_echo')) {
        effectiveDmg = Math.round(effectiveDmg * 1.20);
      }
      if (isMine && (state.enemyBlockCharges || 0) > 0) {
        const isAoeStrike = Boolean(anim.isAoe || u.isAoe);
        if (!isAoeStrike) {
          state.enemyBlockCharges = Math.max(0, state.enemyBlockCharges - 1);
          effectiveDmg = Math.max(1, Math.round(effectiveDmg * 0.50));
          spawnShieldBurst(target.homeX, target.homeY, false);
          spawnFloat(target.homeX, target.homeY - 76, '🛡️ 對手格擋！減傷 50%', '#7dd3fc', 15);
        } else {
          spawnFloat(target.homeX, target.homeY - 76, '💥 全場攻勢穿透敵方格擋！', '#fde047', 14);
        }
      }
      const hadShieldBefore = (target.shield || 0) > 0;
      if (!isMine && state.chapter >= 5 && star >= 2 && hadShieldBefore) {
        const shaved = Math.ceil(target.shield * 0.5);
        target.shield = Math.max(0, target.shield - shaved);
        spawnShieldBurst(target.homeX, target.homeY, true);
        spawnFloat(target.homeX, target.homeY - 70, `💥 高階碎盾 -${shaved}`, '#fb923c', 14);
      }
      if ((u.special === 'shatter' || (u.monId === 'golem' && star >= 3)) && hadShieldBefore) {
        effectiveDmg = Math.round(effectiveDmg * 2);
        spawnFloat(target.homeX, target.homeY - 64, '💥 破盾雙倍傷！', '#7dd3fc', 16);
      }
      if (u.monId === 'blood' && star >= 2 && target.hp < target.maxHp) {
        effectiveDmg = Math.round(effectiveDmg * (star >= 3 ? 1.35 : 1.30));
        spawnFloat(target.homeX, target.homeY - 62, '👹 嗜血狂斬！', '#fb7185', 15);
      }
      if (u.mutations?.includes('ice_shatter') && (hadShieldBefore || target.chilled || target.frostbite)) {
        effectiveDmg = Math.round(effectiveDmg * 1.45);
        spawnFloat(target.homeX, target.homeY - 76, '💎 碎冰共振 +45%！', '#67e8f9', 15);
      }
      if (u.mutations?.includes('frost_vein') && hadShieldBefore) {
        effectiveDmg = Math.round(effectiveDmg * 1.25);
      }

      const totalPool = target.hp + (target.shield || 0);
      if (isMine && u.mutations?.includes('eclipse_fang')) {
        target.hp = Math.max(0, target.hp - effectiveDmg);
        target.hitFlash = 1;
        spawnBurst(target.homeX, target.homeY, '#f43f5e', 20);
        spawnFloat(target.homeX, target.homeY - 48, `💥 -${effectiveDmg}!`, '#fbbf24', 27);
        const vamp = Math.max(1, Math.round(effectiveDmg * 0.50));
        state.playerHp = Math.min(state.playerMaxHp, state.playerHp + vamp);
        spawnFloat(W * 0.145, H - 72, `+${vamp} 💚`, '#4ade80', 17);
      } else {
        const isBigHit = Boolean(target.vuln || u.fervor || u.soulLinkBoost || (star >= 3) || effectiveDmg >= 34);
        damageUnit(target, effectiveDmg, { crit: isBigHit });
      }
      if (isMine && hadShieldBefore && (target.shield || 0) <= 0) {
        state.stageShieldBreaks = (state.stageShieldBreaks || 0) + 1;
        const cSb = ensureCareer();
        if (state.stageShieldBreaks > (cSb.maxStageShieldBreaks || 0)) { cSb.maxStageShieldBreaks = state.stageShieldBreaks; saveMeta(); }
        if (state.stageShieldBreaks >= 4) unlockTitle('shield_breaker');
      }
      if (isMine && target.hp <= 0 && u.mutations?.includes('eclipse_fang')) {
        const gain = Math.max(3, Math.round(u.atk * 0.15));
        u.atk += gain;
        spawnFloat(u.homeX, u.homeY - 58, `🩸 日蝕噬魂 +${gain}攻`, '#f43f5e', 14);
      }

      // 🌙 冥界死神王 ★2/★3「死兆處決」：低血線直接秒殺！
      if (u.monId === 'reaper' && star >= 2 && !anim.isBetrayal && target.hp > 0) {
        const execRatio = star >= 3 ? 0.40 : 0.35;
        if (target.hp / Math.max(1, target.maxHp) <= execRatio) {
          target.hp = 0;
          spawnBurst(target.homeX, target.homeY, '#ef4444', 28);
          spawnFloat(target.homeX, target.homeY - 68, '🌙 死兆處決！', '#fca5a5', 18);
        }
      }

      if (target.hp <= 0) killsThisStrike += 1;

      // 🧊 極寒法師 ★2「碎冰爆裂」：擊碎護盾時觸發全場冰爆＋直傷 Boss
      if (u.monId === 'ice_inquisitor' && star === 2 && !anim.isBetrayal && hadShieldBefore && target.shield <= 0) {
        oppAlive.filter(o => o !== target && o.hp > 0).forEach(o => damageUnit(o, 14));
        if (isMine) applyEnemyBossDamage(12);
        else state.playerHp = Math.max(0, state.playerHp - 12);
        spawnShock(target.homeX, target.homeY, '#38bdf8', 110);
        spawnFloat(W / 2, isMine ? 34 : H - 34, '🧊 碎冰爆裂 -12！', '#7dd3fc', 17);
      }

      if (hadShieldBefore && target.shield <= 0 && isMine && u.mutations?.includes('ice_shatter')) {
        applyEnemyBossDamage(10);
        spawnBurst(W / 2, 26, '#22d3ee', 22);
        spawnFloat(W / 2, 34, '💎 碎冰貫穿 -10！', '#67e8f9', 18);
      }

      // 🐺 影狼 ★2 流血 / 🐉 暗黑火龍 ★2 烈焰灼燒
      if (!anim.isBetrayal && target.hp > 0) {
        if (u.monId === 'wolf' && star === 2) {
          target.bleed = (target.bleed || 0) + 10;
          spawnFloat(target.homeX, target.homeY - 62, '🩸 背刺流血！', '#f87171', 14);
        } else if (u.monId === 'dragon' && star === 2) {
          target.bleed = (target.bleed || 0) + 8;
        } else if (u.monId === 'bomber' && star >= 3) {
          target.vuln = true;
          spawnFloat(target.homeX, target.homeY - 62, '🧪 賢者易傷！', '#d8b4fe', 14);
        } else if (u.monId === 'frost_guard') {
          const drop = Math.max(2, Math.round(target.atk * 0.2));
          target.atk = Math.max(2, target.atk - drop);
          target.chilled = true;
          spawnFloat(target.homeX, target.homeY - 58, `❄️ 霜槍降攻 -${drop}`, '#7dd3fc', 13);
        } else if (u.monId === 'titan' && star === 2) {
          const drop = Math.max(2, Math.round(target.atk * 0.15));
          target.atk = Math.max(2, target.atk - drop);
        }
      }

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
        spawnFloat(u.homeX, u.homeY - 58, `❄️ 反凍 -${drop}攻`, '#7dd3fc', 14);
      }
      target.recoilY = target.side === 'enemy' ? -28 : 28;

      // 反傷（荊棘外殼 40% 或 骨甲盾兵 ★2 亡靈反震 45%）
      if ((target.mutations?.includes('thorns') || target.thornsAura) && u.hp > 0) {
        const rate = target.thornsAura ? 0.45 : 0.40;
        const refl = Math.max(2, Math.round(effectiveDmg * rate));
        damageUnit(u, refl);
        spawnShock(target.homeX, target.homeY, target.thornsAura ? '#22d3ee' : '#84cc16', 62);
        spawnFloat(u.homeX, u.homeY - 62, `${target.thornsAura ? '💀 亡靈反震' : '🌵 荊棘反傷'} -${refl}`, '#a3e635', 15);
      }

      if (!triggeredFrenzy && isMine && target.hp <= 0 && u.mutations?.includes('frenzy') && (u.frenzyCount || 0) < 2 && u.hp > 0) {
        triggeredFrenzy = true;
        u.frenzyCount = (u.frenzyCount || 0) + 1;
        state.battleQueue.unshift({ unit: u, isFrenzy: true });
        spawnFloat(u.homeX, u.homeY - 62, '🩸 斬殺狂潮！再攻一次！', '#f87171', 16);
      }

      if (u.overkill && effectiveDmg > totalPool) {
        const overflow = Math.round(effectiveDmg - totalPool);
        if (overflow > 0) {
          applyEnemyBossDamage(overflow);
          spawnBurst(W / 2, 26, '#ef4444', 24);
          spawnFloat(W / 2, 36, `🩸 溢出貫穿 -${overflow}!`, '#fca5a5', 20);
        }
      }
    });

    // ===== 濺射、凍結與星級連帶特效 =====
    if (!anim.isBetrayal) {
      // ⚔️ 暗黑騎士 ★2/★3 濺射敵全體
      if (u.monId === 'golem' && star >= 2) {
        const spDmg = Math.max(3, Math.round(dmg * (star >= 3 ? 0.50 : 0.35)));
        oppAlive.filter(o => !hitTargets.includes(o) && o.hp > 0).forEach(o => {
          damageUnit(o, spDmg);
          o.recoilY = o.side === 'enemy' ? -18 : 18;
        });
      }
      // 🔫 烈焰銃手 ★2 燃燒彈幕濺射相鄰敵怪
      if (u.monId === 'archer' && star === 2) {
        const adj = oppAlive.find(o => !hitTargets.includes(o) && o.hp > 0);
        if (adj) {
          damageUnit(adj, Math.max(4, Math.round(dmg * 0.45)));
          spawnBurst(adj.homeX, adj.homeY, '#f97316', 18);
        }
      }
      // 🧪 煉金爆彈師 ★2 連鎖毒爆（濺射 40%＋擊殺再炸全場！）
      if (u.monId === 'bomber' && star === 2) {
        const spDmg = Math.max(4, Math.round(dmg * 0.40));
        oppAlive.filter(o => !hitTargets.includes(o) && o.hp > 0).forEach(o => damageUnit(o, spDmg));
        if (killsThisStrike > 0) {
          oppAlive.filter(o => o.hp > 0).forEach(o => damageUnit(o, 14));
          spawnShock(W / 2, oppLaneY, '#a855f7', 120);
          spawnFloat(W / 2, oppLaneY - 52, '🧪 連鎖毒爆！全體 -14', '#d8b4fe', 16);
        }
      }
      // ❄️ 冰凍控制：霜狼槍兵 ★3（凍 1 號位）、極寒法師 ★3（凍隨機 1 體）、冰霜龍騎將 ★3（凍最高攻）
      const livingAfter = oppAlive.filter(o => o.hp > 0);
      if (livingAfter.length > 0 && star >= 3) {
        let freezeTarget = null;
        if (u.monId === 'frost_guard') freezeTarget = livingAfter[0];
        else if (u.monId === 'ice_inquisitor') freezeTarget = livingAfter[Math.floor(Math.random() * livingAfter.length)];
        else if (u.monId === 'permafrost_mech') freezeTarget = livingAfter.reduce((b, c) => (c.atk > b.atk ? c : b), livingAfter[0]);
        if (freezeTarget) {
          freezeTarget.frozen = true;
          spawnShock(freezeTarget.homeX, freezeTarget.homeY, '#38bdf8', 70);
          spawnFloat(freezeTarget.homeX, freezeTarget.homeY - 64, '❄️ 絕對冰封！', '#bae6fd', 16);
        }
      }
      // 🌙 冥界死神王 ★3：每斬殺 1 隻再劈 Boss 18 傷
      if (u.monId === 'reaper' && star >= 3 && killsThisStrike > 0) {
        const bonusBoss = killsThisStrike * 18;
        if (isMine) applyEnemyBossDamage(bonusBoss);
        else state.playerHp = Math.max(0, state.playerHp - bonusBoss);
        spawnFloat(W / 2, isMine ? 34 : H - 34, `🌙 血月追魂 -${bonusBoss}！`, '#fca5a5', 19);
      }
      // 🦇 吸血鬼女王 ★2 猩紅血宴：額外幫我方最傷友軍回血；★3 永夜血雨直傷 Boss 15
      if (u.monId === 'vampire' && star === 2) {
        const hurtAlly = allyList.filter(a => a.hp > 0).sort((a, b) => (a.hp / a.maxHp) - (b.hp / b.maxHp))[0];
        if (hurtAlly) {
          hurtAlly.hp = Math.min(hurtAlly.maxHp, hurtAlly.hp + 12);
          spawnFloat(hurtAlly.homeX, hurtAlly.homeY - 46, '🦇 血宴治療 +12', '#86efac', 14);
        }
      } else if (u.monId === 'vampire' && star >= 3) {
        if (isMine) applyEnemyBossDamage(15);
        else state.playerHp = Math.max(0, state.playerHp - 15);
        spawnFloat(W / 2, isMine ? 34 : H - 34, '🦇 永夜血雨穿透 -15！', '#fda4af', 17);
      }

      if (anim.isAoe && hitTargets.length > 1) {
        spawnFloat(W / 2, isMine ? H * 0.19 : H * 0.80, `💥 全體大招命中 ${hitTargets.length} 體！`, '#fde047', 17);
      }

      if (u.special === 'pierce') {
        const pDmg = star >= 3 ? 18 : (star === 2 ? 12 : 8);
        if (isMine) applyEnemyBossDamage(pDmg);
        else state.playerHp = Math.max(0, state.playerHp - pDmg);
        spawnFloat(W / 2, isMine ? 30 : H - 26, `🔫 烈焰穿透 -${pDmg}`, '#fde047', 17);
      }
      if (u.special === 'cleave') {
        const mult = star >= 3 ? 0.65 : (star === 2 ? 0.55 : 0.35);
        const cDmg = Math.round(dmg * mult);
        if (isMine) applyEnemyBossDamage(cDmg);
        else state.playerHp = Math.max(0, state.playerHp - cDmg);
        spawnBurst(W / 2, isMine ? 28 : H - 28, '#fbbf24', 22);
        spawnFloat(W / 2, isMine ? 34 : H - 30, star >= 3 ? `☄️ 隕石爆燒 -${cDmg}` : `🐉 龍息灼燒 -${cDmg}`, '#fbbf24', 18);
      }
    }
  } else {
    SFX.crit();
    state.shake = Math.max(state.shake, 0.48);
    const hitEnemy = anim.hitEnemySummoner;
    spawnGroundCrack(W / 2, hitEnemy ? 34 : H - 34, hitEnemy ? '#f59e0b' : '#ef4444', 52);
    if (hitEnemy) {
      applyEnemyBossDamage(dmg);
      spawnBurst(W / 2, 26, anim.isBetrayal ? '#e879f9' : '#f59e0b', 32);
      spawnShock(W / 2, 26, anim.isBetrayal ? '#e879f9' : '#fde047', 96);
      spawnFloat(W / 2, 42, anim.isBetrayal ? `👁️ 瘋狂自噬 -${dmg}!` : `⚔️ 直擊敵方 -${dmg}!`, '#fde047', 23);
    } else {
      state.playerHp = Math.max(0, state.playerHp - dmg);
      triggerSummonerAnim('mine', 'hit', 1.1);
      state.bloodVignette = Math.max(state.bloodVignette, 0.65);
      spawnBurst(W / 2, H - 26, '#ef4444', 32);
      spawnShock(W / 2, H - 26, '#ef4444', 96);
      spawnFloat(W / 2, H - 42, anim.blockQte?.blocked ? `🛡️ 格擋直擊 -${dmg}` : `🩸 遭受直擊 -${dmg}!`, anim.blockQte?.blocked ? '#7dd3fc' : '#fca5a5', 22);
    }
  }

  if (u.special === 'vamp' && !anim.isBetrayal) {
    const heal = Math.max(3, Math.round(dmg * (star >= 2 ? 0.60 : 0.45)));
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

function damageUnit(u, amount, opts = {}) {
  let dmg = amount;
  let shieldBroken = false;
  if (u.shield > 0) {
    const shattered = dmg >= u.shield;
    shieldBroken = shattered;
    const ab = Math.min(u.shield, dmg);
    u.shield -= ab;
    dmg -= ab;
    spawnShieldBurst(u.homeX, u.homeY, shattered);
  }
  if (u.side === 'mine' && !u.phantom && u.hp - dmg <= 0 && hasEquippedTitle(state.meta, 'flawless_summoner') && !state.stageUndyingUsed) {
    state.stageUndyingUsed = true;
    u.hp = 1;
    if (!u.mutations?.includes('ember_overdrive')) u.shield = (u.shield || 0) + 15;
    spawnShieldBurst(u.homeX, u.homeY, true);
    spawnFloat(u.homeX, u.homeY - 68, '🏅 無瑕鎮魂師 鎖血+15盾！', '#fde68a', 15);
  } else {
    u.hp = Math.max(0, u.hp - dmg);
  }
  u.hitFlash = 1;
  spawnBurst(u.homeX, u.homeY, u.color, 18);
  spawnBurst(u.homeX, u.homeY, '#1e1b4b', 10);
  const isCrit = Boolean(u.vuln || opts.crit);
  if (shieldBroken) {
    spawnFloat(u.homeX, u.homeY - 50, `🛡️破盾 -${amount}`, '#38bdf8', 23);
  } else if (isCrit) {
    spawnFloat(u.homeX, u.homeY - 50, `💥 -${amount}!`, '#fbbf24', 27);
  } else {
    spawnFloat(u.homeX, u.homeY - 46, `-${amount}`, '#ffffff', 20);
  }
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
  const { W, H } = viewport;
  const handleDeaths = (list, oppList, isMineSide) => {
    const dead = list.filter(u => u.hp <= 0);
    const alive = list.filter(u => u.hp > 0);
    if (isMineSide && dead.length > 0) state.stageMonsterDeaths = (state.stageMonsterDeaths || 0) + dead.filter(x => !x.phantom).length;
    dead.forEach(u => {
      if (state.focusEnemyUid === u.uid) state.focusEnemyUid = null;
      spawnSkeletalDebris(u);

      // ⏳ 亡靈契約 或 💀 異變「怨魂自爆」
      const hasVengeance = isMineSide && u.deathVengeance;
      const hasSoulBomb = isMineSide && u.mutations?.includes('soul_bomb');
      if (hasVengeance || hasSoulBomb) {
        const mult = (hasVengeance ? 1 : 0) + (hasSoulBomb ? 1 : 0);
        const vDmg = Math.max(5, u.atk * mult);
        applyEnemyBossDamage(vDmg);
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
        if (isMineSide) applyEnemyBossDamage(bDmg);
        else state.playerHp = Math.max(0, state.playerHp - bDmg);
        spawnFloat(u.homeX, u.homeY - 12, `💣 深淵爆破 -${bDmg}!`, '#fb923c', 20);
      } else if (u.monId === 'slime' && (u.canRevive || (u.star || 1) >= 3) && !u.revivedOnce) {
        u.revivedOnce = true;
        u.hp = Math.max(12, Math.round(u.maxHp * 0.45));
        u.shield = 12;
        u.powerFlash = 1.0;
        alive.push(u);
        spawnShock(u.homeX, u.homeY, '#22d3ee', 95);
        spawnFloat(u.homeX, u.homeY - 48, '💀 不滅骸骨復活！', '#a5f3fc', 18);
      } else if (u.monId === 'blood' && (u.star || 1) >= 3) {
        const bDmg = Math.max(12, u.atk);
        if (isMineSide) applyEnemyBossDamage(bDmg);
        else state.playerHp = Math.max(0, state.playerHp - bDmg);
        spawnShock(u.homeX, u.homeY, '#ef4444', 95);
        spawnFloat(W / 2, isMineSide ? 34 : H - 34, `👹 血怒自爆 -${bDmg}！`, '#fb7185', 18);
      }
    });
    return alive;
  };
  state.myUnits = handleDeaths(state.myUnits, state.enemyUnits, true);
  state.enemyUnits = handleDeaths(state.enemyUnits, state.myUnits, false);
  layoutUnits();
}

export function checkStageEnd() {
  // 第四章限定 2★ 覺醒：墮落熾天使【六翼庇護】抵擋一次致命傷
  if (state.playerHp <= 0 && isCh4AwakeningActive() && !state.ch4SeraphSaved) {
    const seraph = state.myUnits.find(u => u.hp > 0 && u.monId === 'fallen_seraph' && (u.star || 1) >= 2);
    if (seraph) {
      state.ch4SeraphSaved = true;
      state.playerHp = 1;
      seraph.hp = 0;
      spawnBurst(seraph.homeX, seraph.homeY, '#fde047', 36);
      spawnFloat(viewport.W / 2, viewport.H * 0.72, '🌟 六翼庇護！抵擋致命傷保留 1 HP', '#fde047', 18);
      showStatusBanner('🌟 六翼庇護發動！', '墮落熾天使化羽替你擋下致命一擊！', 'gold', 2400);
      updateUI();
      return false;
    }
  }

  if (state.stageEndPending || state.phase === 'FINISHING' || state.phase === 'REWARD' || state.phase === 'GAMEOVER') return true;
  if (state.enemyHp <= 0 || state.playerHp <= 0) {
    const outcome = state.enemyHp <= 0 ? 'win' : 'lose';
    const { W, H } = viewport;
    state.snipe = null;
    state.battleWeakpoint = null;
    state.shotSeq = null;
    state.pendingCounterShot = null;
    state.busy = false;
    state.battleQueue = [];

    // v24.2 保留最後一擊的出招動畫，讓揮斬／吐息／大絕完整演完再滑順回位，不再腰斬硬切！
    if (state.activeAnim && state.activeAnim.unit) {
      state.activeAnim.stage = 'finisher_strike';
      state.activeAnim.dur = 0.72;
      state.activeAnim.timer = 0.72;
      state.activeAnim.blockQte = null;
    }

    state.phase = 'FINISHING';
    state.stageEndPending = {
      outcome,
      elapsed: 0,
      slowDur: 0.42,      // 階段一a：0.42s 命中頓點慢動作 (0.28x)
      resolveDur: 0.78,   // 階段一b：恢復 1.0x 原速讓最後一招與大絕特效完整播完
      bufferDur: 0.85,    // 階段二：0.85s 乾淨勝利餘韻緩衝（可點擊隨時略過）
      bufferLeft: 0.85,
      inBuffer: false,
      shattered: false,
      maxTimer: 2.05,
      timer: 2.05
    };
    SFX.finisher();
    state.hitstop = 0.06;
    state.shake = Math.max(state.shake, 0.85);

    const bossX = W * 0.855;
    const bossY = Math.max(58, H * 0.14);
    const playerX = W * 0.145;
    const playerY = H - 46;

    if (outcome === 'win') {
      spawnShock(bossX, bossY, '#fde047', 165);
      spawnShock(bossX, bossY, '#ef4444', 110);
      spawnBurst(bossX, bossY, '#fde047', 38);
      spawnBurst(bossX, bossY, '#f97316', 24);
      spawnGroundCrack(bossX, bossY + 26, '#fbbf24', 76);
    } else {
      state.bloodVignette = 1.0;
      spawnShock(playerX, playerY, '#ef4444', 165);
      spawnBurst(playerX, playerY, '#ef4444', 36);
    }
    updateUI();
    return true;
  }
  return false;
}


/** v24.2 命中慢動作結束瞬間引爆殘存敵陣，配合三段式終結節奏 */
export function triggerFinisherShatter() {
  if (!state.stageEndPending || state.stageEndPending.shattered) return;
  state.stageEndPending.shattered = true;
  if (state.stageEndPending.outcome === 'win') {
    state.enemyUnits.forEach(u => {
      if (u.hp > 0) {
        u.hp = 0;
        spawnSkeletalDebris(u);
        spawnBurst(u.x, u.y, '#fbbf24', 16);
      }
    });
    state.enemyUnits = [];
  }
}

export function finalizeStageEnd(outcome) {
  state.stageEndPending = null;
  if (outcome === 'win' || state.enemyHp <= 0) {
    const boardStars = {};
    (state.myUnits || []).forEach(u => {
      if (u && u.monId) boardStars[u.monId] = Math.max(boardStars[u.monId] || 1, u.star || 1);
    });
    state.lastWinBoardStars = boardStars;
    state.lastEventHeal = 0;
    endOfRoundCleanup();
    state.activeAnim = null;
    state.battleQueue = [];
    state.phase = 'REWARD';
    state.stats.wins += 1;
    SFX.win();
    const prevWinHp = state.playerHp;
    state.playerHp = Math.min(state.playerMaxHp, state.playerHp + 25);
    const healedWinHp = state.playerHp - prevWinHp;
    state.lastWinHeal = { prevHp: prevWinHp, newHp: state.playerHp, healed: healedWinHp };
    spawnFloat(
      viewport.W / 2,
      viewport.H * 0.68,
      healedWinHp > 0 ? `💚 勝利回復 +${healedWinHp} HP` : '💚 勝利結算 · 血量已滿',
      '#6ee7b7',
      17
    );
    const pBar = document.getElementById('playerHpBar');
    if (pBar) {
      pBar.classList.remove('hp-healed-pulse');
      void pBar.offsetWidth;
      pBar.classList.add('hp-healed-pulse');
    }
    const cWin = ensureCareer();
    cWin.totalWins = (cWin.totalWins || 0) + 1;
    saveMeta();
    if (hasEquippedTitle(state.meta, 'dawn_witness')) {
      state.playerHp = Math.min(state.playerMaxHp, state.playerHp + 8);
    }
    if (state.stage === 6) {
      if ((state.playerHp / Math.max(1, state.playerMaxHp)) <= 0.15) unlockTitle('clutch_miracle');
      if ((state.stageMonsterDeaths || 0) === 0) unlockTitle('flawless_summoner');
      if (state.runForbiddenEquipped) unlockTitle('forbidden_pact');
      if ((state.runSelfBangs || 0) >= 3) {
        cWin.maxSelfBangsCleared = Math.max(cWin.maxSelfBangsCleared || 0, state.runSelfBangs);
        saveMeta();
        unlockTitle('scarred_walker');
      }
      if ((state.meta.loop || 0) >= 1 && state.chapter === 5) {
        cWin.clearedLoops = Math.max(cWin.clearedLoops || 0, state.meta.loop);
        saveMeta();
        unlockTitle('loop_walker');
      }
    }
    unlockNextStage(state.chapter, state.stage);
    state.selectedStartStage = getMaxUnlockedStage(state.chapter);
    saveBestStage();
    updateUI();

    const chCfg = getChapter(state.chapter);
    const nextCh = getNextChapter(state.chapter);
    const pool = chCfg.story.scenes || {};
    const endKey = chCfg.story.endingKey;

    if (state.stage === 6) {
      state.clearedMain = true;
      clearRunProgress();
      if (nextCh) {
        unlockChapter(nextCh.id);
      }
      const payout = grantRunSouls(true);
      const endScene = pool[endKey];
      const settlement = `🕯️ 通關結算 +${payout.total} 鎮魂幣（持有 ${state.meta.souls} 枚）`;

      const primaryBtn = nextCh
        ? `踏入${nextCh.label}：${nextCh.shortName}`
        : '返回鎮魂殿堂';
      const primaryAction = nextCh
        ? (onEnterChapterCb ? () => onEnterChapterCb(nextCh.id) : onRestartCb)
        : (onOpenSanctumCb || onRestartCb);
      const secondaryBtn = nextCh
        ? '返回鎮魂殿堂強化'
        : (chCfg.clearScreen?.replayLabel || `再戰${chCfg.shortName}`);
      const secondaryAction = nextCh
        ? (onOpenSanctumCb || onRestartCb)
        : onRestartCb;

      const openCelebration = () => {
        showChapterClearScreen({
          chapter: state.chapter,
          payout,
          primaryBtn,
          primaryAction,
          secondaryBtn,
          secondaryAction
        });
      };

      if (endScene && (!hasSeenStory(endKey) || endKey === 'ch5_ending')) {
        markStorySeen(endKey);
        showStoryCard(
          { ...endScene, settlementNote: settlement, btn: '查看章節凱旋結算' },
          openCelebration
        );
      } else {
        openCelebration();
      }
      return true;
    }

    const goToEventOrAltar = () => {
      if (shouldTriggerEvent(state.stage)) {
        const ev = drawNarrativeEvent(state.chapter, state.seenEvents || []);
        state.seenEvents = state.seenEvents || [];
        if (ev && !state.seenEvents.includes(ev.id)) state.seenEvents.push(ev.id);
        if (ev) recordCareerEvent(ev.id);
        showNarrativeEvent(ev, () => showRosterUpgrade(onNextStageCb));
        return;
      }
      showRosterUpgrade(onNextStageCb);
    };

    const stageStoryMap = chCfg.story.stageClearMap || {};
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
    setFirstBlankPity(true);
    endOfRoundCleanup();
    state.activeAnim = null;
    state.battleQueue = [];
    state.phase = 'GAMEOVER';
    state.selectedStartStage = Math.min(getMaxUnlockedStage(state.chapter), Math.max(1, state.stage || 1));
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
