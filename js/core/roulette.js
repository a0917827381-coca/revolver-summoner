// 正統左輪生死博弈引擎（v13.5 射敵指槍決鬥・方案D實彈率直召・重傷停動・50% 命運反殺）
// - 中實彈重罰：-35 HP，血量歸零直接致死；己方全隊失魂 -40% 攻、灰燼 -2、末位怪重傷減半血且本回合無法行動、鮮血反噬幫對手招血靈
// - 射敵（指槍決鬥）：實彈重創敵方 -32 HP、全敵破盾、灰燼 +1 並保留回合；空彈失手強制交槍且敵方免費召怪
// - 同輪連開 3 / 4 / 5 槍空彈：階梯式大翻盤獎勵，觸發時才跳極簡狀態橫幅
// - 剩 2 膛（1 空 1 實，50% 生死局）撐過空彈：雙方公平直接把最後 1 發實彈射向對手！

import { state, spawnBurst, spawnShock, spawnBeam, spawnShieldBurst, spawnFloat, spawnGroundCrack, spawnSummonRitual, triggerSummonerAnim, isSoulLinkUnlocked, isBlindEjectUnlocked, isCh4AwakeningActive, isOldGodUnlocked, setFirstBlankPity, ensureCareer, saveMeta, unlockTitle } from './state.js?v=24.4';
import { hasEquippedTitle } from '../data/titles.js?v=24.4';
import { getLoopConfig } from '../data/reincarnation.js?v=24.4';
import { MONSTERS, starMult } from '../data/monsters.js?v=24.4';
import { getChapter } from '../data/chapters/index.js?v=24.4';
import { EVOLVED_TITLES, getMonsterLevelMult } from '../data/evolution.js?v=24.4';
import { SFX } from './audio.js?v=24.4';
import { viewport, layoutUnits } from '../ui/canvas.js?v=24.4';
import { setLog, showStatusBanner, showEnemyBubble, hideEnemyBubble, updateUI } from '../ui/hud.js?v=24.4';
import { getBossBanter } from '../data/bossDialogue.js?v=24.4';

let onBeginBattleCb = null;
let onCheckStageEndCb = null;

export function setBattleStarter(fn) {
  onBeginBattleCb = fn;
}

export function setStageEndChecker(fn) {
  onCheckStageEndCb = fn;
}

function getUnitDisplayName(monId, star) {
  if (star >= 3 && EVOLVED_TITLES[monId]) return EVOLVED_TITLES[monId];
  return (MONSTERS[monId] || MONSTERS.blood).name;
}

export function upgradeUnitStar(u, addStars = 1) {
  if (!u) return;
  const def = MONSTERS[u.monId] || MONSTERS.blood;
  const prevStar = u.star || 1;
  u.star = prevStar + addStars;
  u.name = getUnitDisplayName(u.monId, u.star);
  const addHp = Math.max(8, Math.round(def.hp * 0.42 * addStars));
  const addAtk = Math.max(4, Math.round(def.atk * 0.42 * addStars));
  u.maxHp += addHp;
  u.hp += addHp;
  u.atk += addAtk;
  u.powerFlash = 1.0;
  spawnBurst(u.homeX, u.homeY, u.star >= 3 ? '#fbbf24' : '#fde047', 22);
  spawnShock(u.homeX, u.homeY, u.star >= 3 ? '#f59e0b' : '#6ee7b7', 74);
  if (prevStar < 3 && u.star >= 3) {
    spawnFloat(u.homeX, u.homeY - 48, `👑 古神覺醒【${u.name}】`, '#fde047', 15);
    spawnSummonRitual(u, { tier: 2, isUpgrade: true, isCrown: true, tag: '👑 古神化覺醒' });
    SFX.summonRitual(2);
    state.shake = Math.max(state.shake, 0.72);
  } else {
    spawnSummonRitual(u, { tier: Math.max(0, (MONSTERS[u.monId]?.tier || 1) - 1), isUpgrade: true });
    spawnFloat(u.homeX, u.homeY - 46, `★${u.star} +${addAtk}攻`, '#fde047', 14);
  }
}

function applyShakenDebuff(units) {
  units.forEach(u => {
    u.shield = 0;
    const pen = Math.max(3, Math.round(u.atk * 0.4));
    u.atk = Math.max(1, u.atk - pen);
    u.tempAtkPenalty = (u.tempAtkPenalty || 0) + pen;
    u.shaken = true;
    u.hitFlash = 1;
    spawnBurst(u.homeX, u.homeY, '#94a3b8', 12);
  });
}

export function getRemainingAmmo() {
  const remTotal = Math.max(0, 6 - state.chamberIdx);
  const slice = state.chambers ? state.chambers.slice(state.chamberIdx) : [];
  const remLive = slice.filter(c => c === 'live').length;
  const remTide = slice.filter(c => c === 'tide').length;
  const remBlanks = Math.max(0, remTotal - remLive - remTide);
  return { remTotal, remLive, remBlanks, remTide };
}

/** 方案 D：依「當下實彈率」與「本輪連開次數」取較高者決定空彈召喚階級（0=先鋒, 1=菁英, 2=王牌） */
export function getNextBlankSummonTierIdx(liveProbOverride = null, shotsOverride = null) {
  let liveProb = liveProbOverride;
  if (liveProb === null) {
    const { remTotal, remLive } = getRemainingAmmo();
    liveProb = remTotal > 0 ? remLive / remTotal : 0;
  }
  const probTierIdx = liveProb >= 0.5 ? 2 : (liveProb >= 0.35 ? 1 : 0);
  const streakTierIdx = Math.min(2, shotsOverride !== null ? shotsOverride : (state.myShotsThisTurn || 0));
  return Math.max(probTierIdx, streakTierIdx);
}

/** 射敵（對敵開槍／指槍決鬥）：玩家輪盤回合尚有子彈即可調轉槍口射向 Boss */
export function canShootEnemy() {
  if (state.phase !== 'ROULETTE' || state.turn !== 'mine') return false;
  if (state.busy || state.shotSeq || state.isTripleBurst || state.tripleBurstLeft > 0 || state.pendingCounterShot) return false;
  const { remTotal } = getRemainingAmmo();
  return remTotal > 0;
}


/** 第四章「深淵改膛（萬能潮汐神彈）」：消耗 2 顆灰燼，將當前槍膛覆蓋為萬能潮彈並揭示原彈種（不換回合） */

/** 第五章第四神位「🌟 舊神降臨（守衡者協戰）」充能輔助 */
export function addOldGodCharge(n = 1) {
  if (!isOldGodUnlocked()) return;
  if (state.oldGod?.active) return;
  const prev = state.oldGodCharge || 0;
  state.oldGodCharge = Math.min(4, prev + n);
  if (prev < 4 && state.oldGodCharge >= 4) {
    const { W, H } = viewport;
    spawnShock(W / 2, H * 0.78, '#fef08a', 110);
    spawnFloat(W / 2, H * 0.76, '🌟 神性印記全滿！可召喚守衡者！', '#fef08a', 15, { life: 1.8, vy: -18 });
  }
}

export function canSummonOldGod() {
  if (state.phase !== 'ROULETTE' || state.turn !== 'mine') return false;
  if (!isOldGodUnlocked()) return false;
  if (state.oldGod?.active) return false;
  if (state.busy || state.shotSeq || state.isTripleBurst || state.tripleBurstLeft > 0 || state.pendingCounterShot) return false;
  return (state.oldGodCharge || 0) >= 4;
}

export function summonOldGodTrigger() {
  if (!canSummonOldGod()) return false;
  if (performance.now() < (state.triggerGuardUntil || 0)) return false;
  if (typeof document !== 'undefined' && document.activeElement?.blur) document.activeElement.blur();
  hideEnemyBubble();
  const { W, H } = viewport;

  state.oldGodCharge = 0;
  state.oldGod = {
    active: true,
    turnsLeft: 3,
    shieldUsedThisRound: false,
    attackFlash: 0.65,
    enterAnim: 1.0
  };

  SFX.cast();
  SFX.hammerCock();
  triggerSummonerAnim('mine', 'cast', 1.15);
  state.flashColor = '#fef08a';
  state.flashAlpha = 0.28;
  state.shake = Math.max(state.shake, 0.7);
  spawnShock(W / 2, H * 0.80, '#fef08a', 180);
  spawnShock(W / 2, H * 0.80, '#5eead4', 120);
  spawnBurst(W / 2, H * 0.76, '#fef08a', 36);
  spawnBurst(W / 2, H * 0.76, '#5eead4', 28);

  // 進場神威 1：震碎敵方全體護盾
  let brokenCount = 0;
  state.enemyUnits.forEach(eu => {
    if (eu.hp > 0 && (eu.shield || 0) > 0) {
      eu.shield = 0;
      eu.hitFlash = 0.9;
      brokenCount++;
      spawnBurst(eu.homeX, eu.homeY, '#fef08a', 16);
    }
  });

  // 進場神威 2：我方全體 +18 神盾
  state.myUnits.forEach(u => {
    if (u.hp > 0) {
      u.shield = (u.shield || 0) + 18;
      u.powerFlash = 1.0;
      spawnShock(u.homeX, u.homeY, '#fef08a', 58);
    }
  });

  // 進場神威 3：神眼洞察當前槍膛彈種
  const curSlot = state.chambers?.[state.chamberIdx];
  const peekLabel = curSlot === 'tide' ? '萬能潮汐神彈' : (curSlot === 'live' ? '實彈' : (curSlot === 'blank' ? '空彈' : '待裝填'));
  showStatusBanner(
    `🌟 守衡者降臨 · 下發${peekLabel}`,
    `洞察下發：【${peekLabel}】 ｜ ${brokenCount > 0 ? '震碎敵方全盾・' : ''}全隊 +18 盾・每戰天罰轟炸・代受半數反噬`,
    'gold',
    4200
  );
  updateUI();
  return true;
}

export function canBlindEject() {
  if (state.phase !== 'ROULETTE' || state.turn !== 'mine') return false;
  if (!isBlindEjectUnlocked()) return false;
  if (state.busy || state.shotSeq || state.isTripleBurst || state.tripleBurstLeft > 0 || state.pendingCounterShot) return false;
  if ((state.embers || 0) < 2) return false;
  const { remTotal } = getRemainingAmmo();
  if (remTotal <= 0) return false;
  if (state.chambers && state.chambers[state.chamberIdx] === 'tide') return false;
  return true;
}

export function blindEjectTrigger() {
  if (!canBlindEject()) return false;
  if (performance.now() < (state.triggerGuardUntil || 0)) return false;
  if (typeof document !== 'undefined' && document.activeElement?.blur) document.activeElement.blur();
  hideEnemyBubble();
  const { W, H } = viewport;
  const origBullet = state.chambers[state.chamberIdx];
  const wasLive = origBullet === 'live';
  const origLabel = wasLive ? '實彈' : '空彈';

  state.embers = Math.max(0, (state.embers || 0) - 2);
  addOldGodCharge(1);
  state.chambers[state.chamberIdx] = 'tide';
  if (wasLive) {
    const c = ensureCareer();
    c.totalEjectLives = (c.totalEjectLives || 0) + 1;
    saveMeta();
    if (c.totalEjectLives >= 10) unlockTitle('chamber_trickster');
    if (hasEquippedTitle(state.meta, 'chamber_trickster') && !state.stageFirstEjectHealDone) {
      state.stageFirstEjectHealDone = true;
      state.playerHp = Math.min(state.playerMaxHp, state.playerHp + 25);
      spawnFloat(W / 2, H * 0.66, '🏅 改膛詭術師 +25 HP', '#fde68a', 16);
    }
  }
  SFX.hammerCock();
  SFX.cast();
  triggerSummonerAnim('mine', 'cast', 0.9);

  state.flashColor = '#2dd4bf';
  state.flashAlpha = 0.22;
  spawnBurst(W / 2, H * 0.52, '#2dd4bf', 34);
  spawnBurst(W / 2, H * 0.52, '#fde047', 16);
  spawnShock(W / 2, H * 0.52, '#5eead4', 135);
  spawnShock(W / 2, H * 0.52, '#fde047', 82);
  spawnFloat(
    W / 2,
    H * 0.56,
    `🔱 ${origLabel} → 萬能潮彈`,
    wasLive ? '#fde047' : '#5eead4',
    16,
    { life: 1.8, vy: -18 }
  );

  // 第四章 2★ 覺醒：烈焰銃手【雙膛共振】— 發動「深淵改膛」時偷射 Boss 12 傷
  if (isCh4AwakeningActive()) {
    const awakenedArcher = state.myUnits.find(u => u.hp > 0 && u.monId === 'archer' && (u.star || 1) >= 2);
    if (awakenedArcher) {
      state.enemyHp = Math.max(0, state.enemyHp - 12);
      triggerSummonerAnim('enemy', 'hit', 0.8);
      spawnBurst(W / 2, H * 0.22, '#f97316', 22);
      spawnFloat(W / 2, H * 0.25, '🔫 雙膛共振！偷射 -12 HP', '#fde047', 16);
    }
  }

  const { remLive, remBlanks } = getRemainingAmmo();
  const isBoardFull = (state.myUnits || []).filter(u => u.hp > 0 && !u.phantom).length >= 4;
  const selfDesc = isBoardFull ? '射己：滿場升星＋回血＋全盾' : '射己：必召 2★＋全隊 +15 盾';
  showStatusBanner(
    `🔱 深淵改膛：原【${origLabel}】化為萬能潮汐神彈！`,
    `${selfDesc} ｜ 射敵：必中 -42 破盾（剩餘 ${remBlanks}空 ${remLive}實）`,
    'cyan',
    4200
  );
  updateUI();
  if (state.enemyHp <= 0 && onCheckStageEndCb) onCheckStageEndCb();
  return true;
}

export function shootEnemyTrigger() {
  if (!canShootEnemy()) return;
  if (performance.now() < (state.triggerGuardUntil || 0)) return;
  if (typeof document !== 'undefined' && document.activeElement?.blur) document.activeElement.blur();
  hideEnemyBubble();
  state.selectedUnitUid = null;
  state.busy = true;
  state.usedAllInThisRound = true;
  state.stats.allIns = (state.stats.allIns || 0) + 1;

  const bullet = state.chambers[state.chamberIdx];
  const { remTotal: remBefore, remLive: remLiveBefore } = getRemainingAmmo();

  state.shotSeq = {
    shooter: 'mine',
    target: 'enemy',
    bullet,
    isBurstShot: false,
    remBefore,
    remLiveBefore,
    liveProbBefore: remBefore > 0 ? remLiveBefore / remBefore : 1,
    t: 0,
    resolveT: 0.92,
    resolved: false,
    ticksDone: 0,
    hb2Played: false,
    cockPlayed: false,
    qte: null
  };
  SFX.hammerCock();
  setLog('🎯 你調轉黑鐵槍口，冷冷對準了對手……');
  updateUI();
}

function resolveShootEnemy(bullet) {
  const { W, H } = viewport;
  state.chamberIdx += 1;
  state.cylTargetAngle += Math.PI / 3;

  if (bullet === 'tide') {
    SFX.bangLoud();
    SFX.cast();
    state.shake = 1.35;
    state.flashColor = '#2dd4bf';
    state.flashAlpha = 0.32;
    const sniperBoost = hasEquippedTitle(state.meta, 'cold_sniper') ? 1.25 : 1;
    const dmg = Math.round(42 * sniperBoost);
    state.stageSnipeHits = (state.stageSnipeHits || 0) + 1;
    const cSnp = ensureCareer();
    if (state.stageSnipeHits > (cSnp.maxStageSnipeHits || 0)) { cSnp.maxStageSnipeHits = state.stageSnipeHits; saveMeta(); }
    if (state.stageSnipeHits >= 3) unlockTitle('cold_sniper');
    if (sniperBoost > 1) spawnFloat(W / 2, H * 0.34, '🏅 冷血神槍手 +25%', '#fde68a', 14);
    state.enemyHp = Math.max(0, state.enemyHp - dmg);
    triggerSummonerAnim('mine', 'shoot', 1.15);
    triggerSummonerAnim('enemy', 'hit', 1.25);
    let brokenShield = 0;
    state.enemyUnits.forEach(u => {
      if (u.shield > 0) {
        brokenShield += u.shield;
        u.shield = 0;
        u.hitFlash = 1;
        spawnBurst(u.homeX, u.homeY, '#2dd4bf', 16);
      }
    });
    // 第四章 2★ 覺醒：影狼刺客【暗影追獵】
    if (isCh4AwakeningActive()) {
      const awWolf = state.myUnits.find(u => u.hp > 0 && u.monId === 'wolf' && (u.star || 1) >= 2);
      if (awWolf) {
        const foes = state.enemyUnits.filter(e => e.hp > 0);
        const bonusDmg = Math.max(10, Math.round(awWolf.atk * 0.85));
        if (foes.length > 0) {
          const low = foes.reduce((b, c) => (c.hp < b.hp ? c : b), foes[0]);
          low.hp = Math.max(0, low.hp - bonusDmg);
          low.hitFlash = 1;
          spawnBurst(low.homeX, low.homeY, '#60a5fa', 18);
          spawnFloat(low.homeX, low.homeY - 42, `🐺 暗影追獵 -${bonusDmg}`, '#93c5fd', 15);
        } else {
          state.enemyHp = Math.max(0, state.enemyHp - bonusDmg);
          spawnFloat(W / 2, H * 0.22, `🐺 暗影追獵 -${bonusDmg}`, '#93c5fd', 15);
        }
      }
    }
    let boilerHeal = 0;
    if (state.altarAffix?.id === 'boiler_overdrive') {
      const prevHp = state.playerHp;
      state.playerHp = Math.min(state.playerMaxHp, state.playerHp + 15);
      boilerHeal = state.playerHp - prevHp;
    }
    spawnBurst(W / 2, H * 0.24, '#2dd4bf', 56);
    spawnBurst(W / 2, H * 0.24, '#fde047', 26);
    spawnShock(W / 2, H * 0.24, '#2dd4bf', 195);
    spawnShock(W / 2, H * 0.24, '#ccfbf1', 120);
    spawnFloat(W / 2, H * 0.26, `🔱 潮彈貫穿！敵方 -${dmg} HP`, '#5eead4', 20);
    spawnFloat(
      W / 2,
      H * 0.68,
      boilerHeal > 0 ? `🔱 保留回合！鍋爐回血 +${boilerHeal}` : '🔱 潮彈必中破盾 · 保留回合！',
      '#5eead4',
      16
    );
    showStatusBanner(
      '🔱 潮汐神彈貫穿敵陣！',
      `敵方本體 -${dmg} HP${brokenShield > 0 ? ` · 擊碎 ${brokenShield} 護盾` : ' · 全敵破盾'}${boilerHeal > 0 ? ` · 鍋爐 +${boilerHeal} HP` : ''} · 保留回合`,
      'cyan',
      2800
    );
  } else if (bullet === 'live') {
    SFX.bangLoud();
    state.shake = 1.25;
    state.bloodVignette = 0.42;
    const sniperBoost = hasEquippedTitle(state.meta, 'cold_sniper') ? 1.25 : 1;
    const dmg = Math.round(32 * sniperBoost);
    state.stageSnipeHits = (state.stageSnipeHits || 0) + 1;
    const cSnp = ensureCareer();
    if (state.stageSnipeHits > (cSnp.maxStageSnipeHits || 0)) { cSnp.maxStageSnipeHits = state.stageSnipeHits; saveMeta(); }
    if (state.stageSnipeHits >= 3) unlockTitle('cold_sniper');
    if (sniperBoost > 1) spawnFloat(W / 2, H * 0.34, '🏅 冷血神槍手 +25%', '#fde68a', 14);
    state.enemyHp = Math.max(0, state.enemyHp - dmg);
    triggerSummonerAnim('mine', 'shoot', 1.1);
    triggerSummonerAnim('enemy', 'hit', 1.2);
    let brokenShield = 0;
    state.enemyUnits.forEach(u => {
      if (u.shield > 0) {
        brokenShield += u.shield;
        u.shield = 0;
        u.hitFlash = 1;
        spawnBurst(u.homeX, u.homeY, '#fde047', 14);
      }
    });
    state.embers = Math.min(3, state.embers + 1);
    // 第四章 2★ 覺醒：影狼刺客【暗影追獵】— 射敵命中實彈時免費追擊殘血敵怪
    if (isCh4AwakeningActive()) {
      const awWolf = state.myUnits.find(u => u.hp > 0 && u.monId === 'wolf' && (u.star || 1) >= 2);
      if (awWolf) {
        const foes = state.enemyUnits.filter(e => e.hp > 0);
        const bonusDmg = Math.max(10, Math.round(awWolf.atk * 0.85));
        if (foes.length > 0) {
          const low = foes.reduce((b, c) => (c.hp < b.hp ? c : b), foes[0]);
          low.hp = Math.max(0, low.hp - bonusDmg);
          low.hitFlash = 1;
          spawnBurst(low.homeX, low.homeY, '#60a5fa', 18);
          spawnFloat(low.homeX, low.homeY - 42, `🐺 暗影追獵 -${bonusDmg}`, '#93c5fd', 15);
        } else {
          state.enemyHp = Math.max(0, state.enemyHp - bonusDmg);
          spawnFloat(W / 2, H * 0.22, `🐺 暗影追獵 -${bonusDmg}`, '#93c5fd', 15);
        }
      }
    }

    let boilerHeal = 0;
    if (state.altarAffix?.id === 'boiler_overdrive') {
      const prevHp = state.playerHp;
      state.playerHp = Math.min(state.playerMaxHp, state.playerHp + 15);
      boilerHeal = state.playerHp - prevHp;
    }
    spawnBurst(W / 2, H * 0.24, '#ef4444', 52);
    spawnBurst(W / 2, H * 0.24, '#fef08a', 24);
    spawnShock(W / 2, H * 0.24, '#ef4444', 180);
    spawnFloat(W / 2, H * 0.26, `🎯 實彈貫穿！敵方 -${dmg} HP`, '#fde047', 19);
    spawnFloat(
      W / 2,
      H * 0.68,
      boilerHeal > 0 ? `🔥 保留回合！灰燼 +1 · 鍋爐回血 +${boilerHeal}` : `🔥 保留回合！灰燼 +1 (${state.embers}/3)`,
      '#6ee7b7',
      16
    );
    showStatusBanner(
      '🎯 射敵命中實彈！',
      `敵方本體 -${dmg} HP${brokenShield > 0 ? ` · 擊碎 ${brokenShield} 護盾` : ''}${boilerHeal > 0 ? ` · 鍋爐 +${boilerHeal} HP` : ''} · 灰燼 +1 · 保留回合`,
      'gold',
      2400
    );
    setLog(`🎯 砰！！正中紅心！敵方本體 -${dmg} HP${brokenShield > 0 ? '、全敵破盾' : ''}，灰燼 +1，繼續由你行動！`);
  } else {
    SFX.dryClick();
    spawnShock(W / 2, H * 0.34, '#94a3b8', 95);
    const eTier = Math.min(2, state.enemyShotsThisTurn || 0);
    const monId = state.stageSpec.roster[eTier];
    const res = spawnMonster('enemy', monId, 1, state.stageSpec.scale || 1, 0);
    spawnFloat(W / 2, H * 0.34, '💨 空彈失手！強制交槍', '#f87171', 18);
    showStatusBanner(
      '💨 射敵空彈失手！',
      `強制讓出回合 · 對手免費召喚【${res.unit.name}】`,
      'crimson',
      2500
    );
    setLog(`💨 咔噠……竟然是空彈！你失手讓出回合，對手趁機免費召出【${res.unit.name}】！`);
  }
  updateUI();
}


function onPlayerBlankTitleHooks() {
  const { W, H } = viewport;
  const c = ensureCareer();
  if ((state.runSelfBangs || 0) === 0 && (state.stats.blanks || 0) > (c.bestZeroBangBlanks || 0)) {
    c.bestZeroBangBlanks = state.stats.blanks;
    saveMeta();
    if (c.bestZeroBangBlanks >= 8) unlockTitle('blank_god');
  }
  if (hasEquippedTitle(state.meta, 'blank_god') && !state.stageFirstBlankTriggered) {
    state.stageFirstBlankTriggered = true;
    state.embers = Math.min(3, (state.embers || 0) + 1);
    spawnFloat(W / 2, H * 0.64, '🏅 空彈之神 +1 灰燼', '#fde68a', 15);
  }
  if (state.myRoundBlanks === 3) {
    c.totalTripleBlanks = (c.totalTripleBlanks || 0) + 1;
    saveMeta();
    if (c.totalTripleBlanks >= 10) unlockTitle('fate_gambler');
  }
}

export function spawnMonster(side, monId, star = 1, extraScale = 1, bonusShield = 0, mutations = [], opts = {}) {
  const { W, H } = viewport;
  const def = MONSTERS[monId];
  const metaLvMult = side === 'mine' ? getMonsterLevelMult(state.meta.monLevels[monId] || 1) : 1;
  const bloodContractMult = side === 'mine' ? (1 + (state.meta.talents.blood_lord || 0) * 0.08) : 1;
  const gamblerBonus = (side === 'mine' && mutations.includes('gambler_pact') && state.usedAllInThisRound) ? 1.35 : 1;
  const chNum = state.chapter || 1;
  const enemyChTable = { 1: 1.0, 2: 1.15, 3: 1.30, 4: 1.48, 5: 1.70 + Math.max(0, (state.stage || 1) - 1) * 0.05 };
  const loopCfg = getLoopConfig(state.meta.loop || 0);
  const enemyChMult = side === 'enemy' ? ((enemyChTable[chNum] || 1.75) * (loopCfg.enemyScale || 1)) : 1;
  if (side === 'enemy' && loopCfg.enemyRandomMut && star >= 2 && (!mutations || mutations.length === 0)) {
    const pool = ['thorns', 'aegis', 'blood_chalice'];
    mutations = [pool[Math.floor(Math.random() * pool.length)]];
  }
  const m = starMult(star) * extraScale * metaLvMult * bloodContractMult * gamblerBonus * enemyChMult;
  const list = side === 'mine' ? state.myUnits : state.enemyUnits;
  let hp = Math.round(def.hp * m);
  let atk = Math.round(def.atk * m);
  let shield = Math.round((def.shield || 0) * m) + bonusShield;
  if (side === 'mine') {
    if (hasEquippedTitle(state.meta, 'throne_sovereign')) atk = Math.round(atk * 1.12);
    if (hasEquippedTitle(state.meta, 'fate_gambler') && (state.myRoundBlanks || 0) >= 2) atk = Math.round(atk * 1.15);
    if (hasEquippedTitle(state.meta, 'abyss_collector') && star >= 2) hp = Math.round(hp * 1.10);
    if (Array.isArray(mutations) && mutations.includes('seventh_chamber') && ((state.stats?.bangs || 0) > 0 || state.usedAllInThisRound)) {
      atk = Math.round(atk * 1.60);
    }
    if (Array.isArray(mutations) && mutations.includes('ember_overdrive')) {
      shield = 0;
    }
  }
  if (side === 'enemy' && state.altarAffix?.id === 'divine_echo') {
    atk = Math.round(atk * 1.15);
  }
  if (side === 'enemy' && state.altarAffix?.id === 'pale_aurora') {
    shield += 20;
  }

  // 規則 1：同類型怪獸已存在 → 直接原地升星強化（滿 3★ 觸發古神化加冕）
  const existing = list.find(u => u.monId === monId && !u.phantom);
  if (existing) {
    const prevStar = existing.star || 1;
    const isCh1Stage1Enemy = side === 'enemy' && state.chapter === 1 && state.stage === 1;
    const cappedAtTwo = isCh1Stage1Enemy && prevStar >= 2;
    const addHp = Math.round(hp * (cappedAtTwo ? 0.22 : 0.48));
    const addAtk = Math.round(atk * (cappedAtTwo ? 0.22 : 0.48));
    existing.star = cappedAtTwo ? 2 : prevStar + 1;
    existing.name = getUnitDisplayName(monId, existing.star);
    existing.maxHp += addHp;
    existing.hp += addHp;
    existing.atk += addAtk;
    existing.shield += shield;
    if (mutations.length > 0) {
      existing.mutations = Array.from(new Set([...(existing.mutations || []), ...mutations]));
    }
    existing.powerFlash = 1.0;
    existing.namePop = 1.0;
    SFX.upgrade();
    spawnBurst(existing.homeX, existing.homeY, existing.star >= 3 ? '#fbbf24' : '#fde047', 28);
    spawnShock(existing.homeX, existing.homeY, existing.star >= 3 ? '#f59e0b' : '#6ee7b7', 86);
    const crownMsg = (prevStar < 3 && existing.star >= 3)
      ? `👑 古神化覺醒！【${existing.name}】`
      : `★${existing.star} 共鳴升階！+${addAtk}攻`;
    spawnFloat(existing.homeX, existing.homeY - 48, crownMsg, '#fde047', 16);
    const crownedNow = prevStar < 3 && existing.star >= 3;
    const uTier = Math.max(0, (def.tier || 1) - 1);
    spawnSummonRitual(existing, {
      tier: crownedNow ? 2 : uTier,
      isUpgrade: true,
      isCrown: crownedNow,
      forceCutIn: crownedNow || Boolean(opts.forceCutIn),
      tag: crownedNow ? '👑 古神化覺醒' : opts.ritualTag
    });
    if (crownedNow || uTier >= 2) {
      SFX.summonRitual(2);
      state.shake = Math.max(state.shake, crownedNow ? 0.8 : 0.55);
    }
    return { action: 'upgrade', unit: existing };
  }

  // 規則 2：場上已滿 4 隻不同怪 → 自動獻祭強化最弱的那隻
  if (list.length >= 4) {
    let weakest = list[0];
    let minScore = weakest.hp + weakest.atk * 2;
    for (let i = 1; i < list.length; i++) {
      const sc = list[i].hp + list[i].atk * 2;
      if (sc < minScore) { minScore = sc; weakest = list[i]; }
    }
    const isCh1Stage1Enemy = side === 'enemy' && state.chapter === 1 && state.stage === 1;
    const cappedAtTwo = isCh1Stage1Enemy && (weakest.star || 1) >= 2;
    const addHp = Math.round(hp * (cappedAtTwo ? 0.25 : 0.6));
    const addAtk = Math.round(atk * (cappedAtTwo ? 0.25 : 0.6));
    weakest.star = cappedAtTwo ? 2 : (weakest.star || 1) + 1;
    weakest.name = getUnitDisplayName(weakest.monId, weakest.star);
    weakest.maxHp += addHp;
    weakest.hp += addHp;
    weakest.atk += addAtk;
    weakest.shield += shield;
    weakest.powerFlash = 1.0;
    SFX.upgrade();
    spawnBurst(weakest.homeX, weakest.homeY, '#f97316', 28);
    spawnShock(weakest.homeX, weakest.homeY, '#f59e0b', 82);
    spawnFloat(weakest.homeX, weakest.homeY - 48, `🔥 獻祭強化 ★${weakest.star} +${addAtk}攻`, '#fb923c', 16);
    return { action: 'sacrifice', unit: weakest };
  }

  // 規則 3：新類型怪獸登場
  const u = {
    uid: Math.random().toString(36).slice(2),
    side,
    monId,
    star,
    name: getUnitDisplayName(monId, star),
    icon: def.icon,
    color: def.color,
    maxHp: hp, hp, atk, shield,
    special: def.special || null,
    mutations: [...mutations],
    hitFlash: 0,
    powerFlash: star >= 3 ? 1.0 : 0.8,
    spawnAnim: 0,
    walkFromMuzzle: 1.0,
    namePopDelay: 0.36,
    namePop: 0,
    injuredStun: false,
    recoilY: 0,
    wobble: Math.random() * 6,
    homeX: W / 2, homeY: side === 'mine' ? H * 0.77 : H * 0.25,
    x: W / 2, y: side === 'mine' ? H * 0.77 : H * 0.25
  };
  list.push(u);
  layoutUnits();
  const sTier = Math.max(0, (def.tier || 1) - 1);
  spawnBurst(u.homeX, u.homeY, star >= 3 ? '#fbbf24' : def.color, sTier >= 2 ? 42 : (sTier === 1 ? 30 : 22));
  spawnShock(u.homeX, u.homeY, star >= 3 ? '#f59e0b' : def.color, sTier >= 2 ? 128 : (sTier === 1 ? 92 : 68));
  if (sTier >= 1) {
    spawnGroundCrack(u.homeX, u.homeY + 18, sTier >= 2 ? '#f43f5e' : '#c084fc', sTier >= 2 ? 78 : 52);
  }
  if (side === 'mine') {
    SFX.summonRitual(star >= 3 ? 2 : sTier);
    state.shake = Math.max(state.shake, sTier >= 2 ? 0.78 : (sTier === 1 ? 0.36 : 0.16));
  }
  spawnSummonRitual(u, {
    tier: star >= 3 ? 2 : sTier,
    isCrown: star >= 3,
    forceCutIn: Boolean(opts.forceCutIn),
    tag: opts.ritualTag || (sTier >= 2 ? '🔥 賭命直召・王牌降臨' : '')
  });
  triggerSummonerAnim(side, 'cast', (star >= 3 || sTier >= 2) ? 1.25 : 0.9);
  if (gamblerBonus > 1) {
    spawnFloat(u.homeX, u.homeY - 52, '🔥 賭徒血契 +35%!', '#fb923c', 15);
  }
  if (monId === 'permafrost_mech') {
    const foes = side === 'mine' ? state.enemyUnits : state.myUnits;
    let stolen = 0;
    foes.forEach(f => {
      if (f.shield > 0) {
        stolen += f.shield;
        f.shield = 0;
      }
    });
    if (stolen > 0) {
      u.shield += stolen;
      spawnShock(u.homeX, u.homeY, '#38bdf8', 92);
      spawnFloat(u.homeX, u.homeY - 54, `🚂 奪取全場護盾 +${stolen}!`, '#7dd3fc', 16);
    }
  }
  return { action: 'summon', unit: u };
}

export function startRouletteRound() {
  const { W, H } = viewport;
  state.phase = 'ROULETTE';
  state.busy = false;
  state.shotSeq = null;
  state.triggerGuardUntil = state.roundNum > 1 ? Math.max(state.triggerGuardUntil || 0, performance.now() + 600) : 0;
  if (state.triggerGuardUntil > 0) setTimeout(() => updateUI(), 620);
  state.allIn = false;
  state.tripleBurstLeft = 0;
  state.isTripleBurst = false;
  state.pendingCounterShot = null;
  state.usedAllInThisRound = false;
  state.aiShotPlayerThisRound = false;
  state.selectedUnitUid = null;
  state.turn = state.nextFirstTurn;
  state.myShotsThisTurn = 0;
  state.enemyShotsThisTurn = 0;
  state.myPassed = false;
  state.enemyPassed = false;
  state.thermalState = 'normal';
  state.enemyThermalState = 'normal';

  state.soulLink = null;
  state.soulLinkDrag = null;
  state.myRoundBlanks = 0;
  if (state.oldGod?.active) {
    state.oldGod.shieldUsedThisRound = false;
    if ((state.roundNum || 1) > 1) {
      state.oldGod.turnsLeft -= 1;
      if (state.oldGod.turnsLeft <= 0) {
        state.oldGod = null;
        spawnFloat(viewport.W / 2, viewport.H * 0.76, '🌟 守衡者回歸左輪', '#99f6e4', 14);
      }
    }
  }
  const chCfg = getChapter(state.chapter);
  const totalSlots = chCfg.chambers.total || 6;
  const liveCount = Math.max(1, Math.min(totalSlots - 1, chCfg.chambers.live || 1));
  const arr = [
    ...Array(liveCount).fill('live'),
    ...Array(totalSlots - liveCount).fill('blank')
  ];
  state.roundSelfLiveTriggered = false;
  if (chCfg.mechanics.newbieFirstRoundGuard && state.stage === 1 && state.roundNum === 1) {
    // 第一關首回合前兩發保底空彈，確保新手先完整體驗「空彈召喚」，實彈隨機落在第 3～6 發
    const livePos = 2 + Math.floor(Math.random() * 4);
    arr.fill('blank');
    arr[livePos] = 'live';
    if (state.nextMatchFirstBlankPity) setFirstBlankPity(false);
  } else {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    // 隱藏防連敗保底：上一場輸過 → 下一場第 1 回合第 1 槍必為空彈（維持章節原本實彈總數）
    if (state.roundNum === 1 && state.nextMatchFirstBlankPity) {
      if (arr[0] !== 'blank') {
        const blankIdxs = [];
        for (let k = 1; k < arr.length; k++) {
          if (arr[k] === 'blank') blankIdxs.push(k);
        }
        if (blankIdxs.length > 0) {
          const swapIdx = blankIdxs[Math.floor(Math.random() * blankIdxs.length)];
          [arr[0], arr[swapIdx]] = [arr[swapIdx], arr[0]];
        }
      }
      setFirstBlankPity(false);
    }
  }
  state.chambers = arr;
  state.chamberIdx = 0;
  state.cylTargetAngle += Math.PI * 2;
  SFX.reload();

  // ❄️ 暴風雪車廂詞綴：每輪開局雙方前排沾上凍傷
  if (state.altarAffix?.id === 'blizzard_car') {
    [state.myUnits[0], state.enemyUnits[0]].forEach(u => {
      if (u && !u.frostbite) {
        u.frostbite = true;
        u.atk = Math.max(2, Math.round(u.atk * 0.75));
        spawnFloat(u.homeX, u.homeY - 46, '❄️ 暴風雪凍傷 -25%攻', '#7dd3fc', 13);
      }
    });
  }

  const ammoLbl = chCfg.chambers.label;
  const shortAmmo = chCfg.chambers.shortLabel;
  const cleanBoss = (state.stageSpec?.name || '對手').replace(/^【[^】]+】/, '');
  const firstWho = state.turn === 'mine' ? '你' : cleanBoss;
  setLog(`🔄 第 ${state.roundNum} 回合裝彈（${ammoLbl}）！本輪由【${firstWho}】先手試膛！`);
  spawnFloat(W / 2, H * 0.44, `🔄 ${shortAmmo} · ${firstWho}先手`, chCfg.chambers.floatColor || '#fde047', 15);
  if (state.roundNum === 1 && state.stageSpec.quotes && state.stageSpec.quotes.intro) {
    showEnemyBubble(state.stageSpec.quotes.intro, 3200);
  }
  if (state.turn === 'enemy') state.aiTimer = 0.58;
  updateUI();
}

export function pullSelfTrigger(shooter = 'mine', fromBurst = false) {
  if (state.phase !== 'ROULETTE' || state.busy || state.shotSeq || state.pendingCounterShot) return;
  if (shooter === 'mine' && !fromBurst && performance.now() < (state.triggerGuardUntil || 0)) return;
  if (shooter === 'mine' && state.turn !== 'mine') return;
  if (state.chamberIdx >= 6) return;

  hideEnemyBubble();
  state.selectedUnitUid = null;
  state.busy = true;
  const bullet = state.chambers[state.chamberIdx];
  const { remTotal: remBefore, remLive: remLiveBefore } = getRemainingAmmo();
  const isBurstShot = shooter === 'mine' && (fromBurst || state.isTripleBurst);

  const isEnemyShot = shooter === 'enemy';
  const isFollowupPlayerShot = !isEnemyShot && ((state.myShotsThisTurn || 0) >= 1 || isBurstShot);
  const resolveT = isEnemyShot
    ? (state.enemyShotsThisTurn === 0 ? 0.44 : 0.34)
    : (isFollowupPlayerShot ? 0.86 : 1.18);
  state.shotSeq = {
    shooter,
    bullet,
    isBurstShot: isBurstShot || isFollowupPlayerShot,
    remBefore,
    remLiveBefore,
    liveProbBefore: remBefore > 0 ? remLiveBefore / remBefore : 1,
    t: 0,
    resolveT,
    resolved: false,
    ticksDone: 0,
    hb2Played: false,
    cockPlayed: false,
    qte: shooter === 'mine' ? {
      active: true,
      hit: false,
      missed: false,
      sweetMin: isFollowupPlayerShot ? 0.36 : 0.54,
      sweetMax: isFollowupPlayerShot ? 0.72 : 0.98,
      resolvedT: 0
    } : null
  };
  SFX.heartbeat();
  if (shooter === 'mine') {
    setLog('🔫 你舉起左輪，冰冷的槍口緩緩抵向自己……');
  } else {
    setLog(`🔫 ${state.stageSpec.name}把黑鐵槍口抵住了自己的太陽穴……`);
  }
  updateUI();
}

/** 心跳壓槍 QTE（絕不改變實彈機率，純粹獎勵空彈召喚怪 🔥 狂熱 +30% 攻） */
export function triggerHeartbeatQte() {
  const seq = state.shotSeq;
  if (!seq || seq.shooter !== 'mine' || seq.resolved || !seq.qte || !seq.qte.active) return false;
  const { W, H } = viewport;
  const qte = seq.qte;
  qte.active = false;
  qte.resolvedT = seq.t;
  state.triggerGuardUntil = performance.now() + 600;
  setTimeout(() => updateUI(), 620);
  if (seq.t >= qte.sweetMin && seq.t <= qte.sweetMax) {
    qte.hit = true;
    SFX.upgrade();
    spawnShock(W / 2, H / 2, '#fbbf24', 155);
    spawnBurst(W / 2, H / 2, '#fde047', 24);
    spawnFloat(W / 2, H / 2 - 96, '⚡ 完美壓槍！空彈 +30% 狂熱', '#fde047', 19);
    return true;
  }
  qte.missed = true;
  SFX.click();
  return true;
}

/** 統一實彈重罰（可致命）：支援「自己中彈」與「被對手 50% 命運反殺轟中」 */
function applyLiveBulletPenalty(victimSide, dmg, opts = {}) {
  const { W, H } = viewport;
  const { isCounter = false, isBurstFail = false } = opts;
  if (!isCounter) {
    if (state.roundSelfLiveTriggered) return;
    state.roundSelfLiveTriggered = true;
  }
  const affix = state.altarAffix ? state.altarAffix.id : null;
  const bloodMult = affix === 'blood_moon' ? 1.8 : 1.0;
  const bloodTalentMult = 1; // v14.0: 血靈契約已升級為全隊召喚獸攻血 +8%/級（於 spawnMonster 統一套用）

  SFX.bangLoud();
  state.flashColor = '#ef4444';
  state.flashAlpha = 0;
  state.bloodVignette = 1.0;
  state.shake = 1.45;
  spawnBurst(W / 2, victimSide === 'mine' ? H * 0.72 : H * 0.28, '#ef4444', 60);
  spawnBurst(W / 2, victimSide === 'mine' ? H * 0.72 : H * 0.28, '#fef08a', 26);
  spawnShock(W / 2, victimSide === 'mine' ? H * 0.72 : H * 0.28, '#ef4444', 200);

  if (victimSide === 'mine') {
    if (!isCounter) {
      state.stats.bangs += 1;
      state.runSelfBangs = (state.runSelfBangs || 0) + 1;
    }
    const lostEmber = Math.min(2, state.embers);
    state.embers = Math.max(0, state.embers - 2);
    // 第四章 2★ 覺醒：暗黑騎士【鐵壁先鋒】— 分攤 40% 實彈反噬傷害
    let finalDmg = dmg;
    if (isCh4AwakeningActive()) {
      const awGolem = state.myUnits.find(u => u.hp > 0 && u.monId === 'golem' && (u.star || 1) >= 2);
      if (awGolem) {
        const saved = Math.round(dmg * 0.4);
        finalDmg = Math.max(1, dmg - saved);
        spawnFloat(awGolem.homeX, awGolem.homeY - 48, `⚔️ 鐵壁先鋒 -${saved} 傷`, '#fde047', 15);
      }
    }
    if (state.oldGod?.active && !state.oldGod.shieldUsedThisRound) {
      state.oldGod.shieldUsedThisRound = true;
      state.oldGod.attackFlash = 0.8;
      const savedOg = Math.round(finalDmg * 0.5);
      finalDmg = Math.max(1, finalDmg - savedOg);
      spawnShock(W / 2, H * 0.80, '#fef08a', 130);
      spawnFloat(W / 2, H * 0.73, `🌟 守衡者代受 -${savedOg} 反噬！`, '#fef08a', 15);
    }
    if (affix === 'celestial_scales') {
      finalDmg += 8;
      spawnFloat(W / 2, H * 0.66, '⚖️ 最高席天秤威壓 +8 傷！', '#fca5a5', 14);
    }
    if (hasEquippedTitle(state.meta, 'scarred_walker')) {
      finalDmg = Math.max(1, Math.round(finalDmg * 0.75));
      state.embers = Math.min(3, (state.embers || 0) + 1);
      spawnFloat(W / 2, H * 0.62, '🏅 帶傷前行者 -25%傷 +1灰燼', '#fde68a', 14);
    }
    state.playerHp = Math.max(0, state.playerHp - finalDmg);
    if (state.playerHp > 0) addOldGodCharge(1);
    triggerSummonerAnim('mine', 'hit', 1.3);
    state.nextFirstTurn = 'enemy';

    applyShakenDebuff(state.myUnits);
    let injuredName = '';
    if (state.myUnits.length > 0) {
      const injured = state.myUnits[state.myUnits.length - 1];
      injuredName = injured.name;
      injured.hp = Math.max(1, Math.round(injured.hp * 0.5));
      injured.shield = 0;
      injured.injuredStun = true;
      injured.hitFlash = 1;
      spawnBurst(injured.homeX, injured.homeY, '#ef4444', 24);
      spawnFloat(injured.homeX, injured.homeY - 40, `🩸 ${injured.name} 重傷・本回合無法行動`, '#f87171', 15);
    }

    const res = spawnMonster('enemy', 'blood', 1, (state.stageSpec.scale || 1) * bloodMult);
    const dmgTitle = isCounter
      ? `🔫 遭對手反殺！-${dmg} HP`
      : (isBurstFail ? `💥 三連失手重創！-${dmg} HP` : `💥 實彈爆頭！-${dmg} HP`);
    spawnFloat(W / 2, H * 0.68, `${dmgTitle}${lostEmber ? ` · 灰燼 -${lostEmber}` : ''}`, '#fca5a5', 18);
    spawnFloat(W / 2, H * 0.22, '🩸 鮮血反噬！敵方獲得血靈！', '#f87171', 16);

    const extraInjured = injuredName ? `、【${injuredName}】重傷停動一回合` : '';
    showStatusBanner(
      isCounter ? '🔫 遭對手反殺中彈！' : '🩸 魂膛反噬！你觸發了實彈',
      `自己 -${dmg} HP · 敵方獲得【${res.unit.name}】${injuredName ? ` · 【${injuredName}】重傷停動` : ''}`,
      'crimson',
      2100
    );
    setLog(`💥 砰！！你重創 -${dmg} HP、我軍失魂 -40% 攻${extraInjured}，鮮血反噬幫對手招出【${res.unit.name}】！`);
    if (!isCounter) {
      const pBangLine = getBossBanter(state.chapter, state.stage, 'playerBang') || state.stageSpec.quotes?.onPlayerBang;
      if (pBangLine) showEnemyBubble(pBangLine, 3000);
    }
  } else {
    state.enemyHp = Math.max(0, state.enemyHp - dmg);
    triggerSummonerAnim('enemy', 'hit', 1.3);
    state.nextFirstTurn = 'mine';

    applyShakenDebuff(state.enemyUnits);
    let injuredName = '';
    if (state.enemyUnits.length > 0) {
      const injured = state.enemyUnits[state.enemyUnits.length - 1];
      injuredName = injured.name;
      injured.hp = Math.max(1, Math.round(injured.hp * 0.5));
      injured.shield = 0;
      injured.injuredStun = true;
      injured.hitFlash = 1;
      spawnBurst(injured.homeX, injured.homeY, '#ef4444', 24);
      spawnFloat(injured.homeX, injured.homeY - 40, `🩸 ${injured.name} 重傷・本回合無法行動`, '#fde047', 15);
    }

    const res = spawnMonster('mine', 'blood', 1, bloodMult * bloodTalentMult);
    const dmgTitle = isCounter
      ? `🔫 命運反殺命中！敵方 -${dmg} HP`
      : `💥 對手中實彈！-${dmg} HP`;
    spawnFloat(W / 2, H * 0.40, `${dmgTitle} · 敵軍失魂！`, '#fde047', 18);
    spawnFloat(W / 2, H * 0.72, '🩸 鮮血反噬！你獲得狂暴血靈！', '#6ee7b7', 16);

    const extraInjured = injuredName ? `、敵軍【${injuredName}】重傷停動一回合` : '';
    showStatusBanner(
      isCounter ? '🔫 命運反殺大成功！' : '💥 本輪大賺！對手觸發實彈反噬',
      `頭目 -${dmg} HP · 你獲得【${res.unit.name}】${injuredName ? ` · 敵【${injuredName}】重傷停動` : ''}`,
      'gold',
      2100
    );
    setLog(`💥 砰！！對手中彈重創 -${dmg} HP、敵軍失魂 -40% 攻${extraInjured}，鮮血反噬為你凝出【${res.unit.name}】！`);
    if (!isCounter) {
      const eBangLine = getBossBanter(state.chapter, state.stage, 'enemyBang') || state.stageSpec.quotes?.onSelfBang;
      if (eBangLine) showEnemyBubble(eBangLine, 3000);
    }
  }
  updateUI();
}

/** 同輪連續空彈 3 / 4 / 5 槍階梯獎勵（一定要同一輪連開，交槍即斷，觸發才跳狀態橫幅） */
function applyConsecutiveBlankReward(shooter, streak) {
  if (streak < 3 || streak > 5) return;
  const { W, H } = viewport;
  const isMine = shooter === 'mine';
  const allies = isMine ? state.myUnits : state.enemyUnits;
  const foes = isMine ? state.enemyUnits : state.myUnits;
  const whoPrefix = isMine ? '' : `${state.stageSpec.name} `;

  if (streak === 3) {
    allies.forEach(u => {
      u.atk = Math.round(u.atk * 1.25);
      u.shield = (u.shield || 0) + 20;
      u.powerFlash = 1.0;
      spawnShock(u.homeX, u.homeY, '#fbbf24', 72);
    });
    SFX.upgrade();
    showStatusBanner(
      `⚡ ${whoPrefix}三連狂膽！`,
      `${isMine ? '我方' : '敵方'}全隊 +25% 攻擊 · +20 護盾`,
      isMine ? 'gold' : 'crimson',
      2800
    );
    return;
  }

  if (streak === 4) {
    if (allies.length > 0) {
      const pick = allies[Math.floor(Math.random() * allies.length)];
      upgradeUnitStar(pick, 1);
    }
    if (isMine) {
      state.playerHp = Math.min(state.playerMaxHp, state.playerHp + 20);
      spawnFloat(W * 0.25, H * 0.85, '🔥 死神擦肩 +20 HP', '#86efac', 16);
    } else {
      state.enemyHp = Math.min(state.enemyMaxHp, state.enemyHp + 20);
      spawnFloat(W * 0.75, H * 0.16, '🔥 敵方回血 +20 HP', '#fca5a5', 16);
    }
    SFX.upgrade();
    showStatusBanner(
      `🔥 ${whoPrefix}四連・死神擦肩！`,
      `隨機 1 隻怪直接 +1★ · ${isMine ? '回復 +20 HP' : '敵方回復 +20 HP'}`,
      isMine ? 'gold' : 'crimson',
      3000
    );
    return;
  }

  if (streak === 5) {
    allies.forEach(u => upgradeUnitStar(u, 1));
    if (isMine) state.embers = 3;
    foes.forEach(f => {
      const dmg = Math.max(8, Math.round(f.hp * 0.35));
      f.hp = Math.max(1, f.hp - dmg);
      f.hitFlash = 1;
      spawnBurst(f.homeX, f.homeY, '#fde047', 24);
      spawnFloat(f.homeX, f.homeY - 40, `⚡ 天雷 -${dmg}`, '#fde047', 16);
    });
    SFX.cast();
    spawnShock(W / 2, H / 2, '#fbbf24', 180);
    showStatusBanner(
      `👑 ${whoPrefix}五連・天命逆轉！`,
      `${isMine ? '我方全隊 +1★ · 灰燼全滿 · 敵軍天雷 -35% HP' : '敵方全隊 +1★ · 我軍遭天雷重擊 -35% HP'}`,
      isMine ? 'purple' : 'crimson',
      3400
    );
  }
}

// （舊版賭命三連已於 v12.0 改版為「射敵（指槍決鬥）」，鍋爐超載詞綴已改接至射敵命中實彈）

/** 處理 50% 剩兩膛撐過空彈後的「命運反殺」：把最後 1 發必中實彈直接轟向對手！ */
export function stepCounterShot(dt) {
  const cs = state.pendingCounterShot;
  if (!cs) return;
  cs.t += dt;

  if (!cs.fired && cs.t >= 0.48) {
    cs.fired = true;
    state.chamberIdx = 6;
    state.cylTargetAngle += Math.PI / 3;
    const victim = cs.shooter === 'mine' ? 'enemy' : 'mine';
    showStatusBanner(
      cs.shooter === 'mine' ? '🔫 50% 命運反殺！' : '💀 對手 50% 命運反殺！',
      cs.shooter === 'mine'
        ? '撐過最後兩膛！調轉槍口把最後一發實彈轟向對手（-35 HP · 全隊失魂）'
        : `${state.stageSpec.name} 撐過 50%！最後一發實彈直射你（-35 HP · 全隊失魂）`,
      'crimson',
      3200
    );
    applyLiveBulletPenalty(victim, 35, { isCounter: true });
  }

  if (cs.t >= 1.75) {
    state.pendingCounterShot = null;
    state.busy = false;
    updateUI();
    if ((state.playerHp <= 0 || state.enemyHp <= 0) && onCheckStageEndCb) {
      if (onCheckStageEndCb()) return;
    }
    if (onBeginBattleCb) onBeginBattleCb();
  }
}

/** 玩家在對手開槍演出時點擊畫面／按鈕可立即加速跳過，減少罰站等待 */
export function fastForwardEnemyShot() {
  const seq = state.shotSeq;
  if (!seq || seq.shooter !== 'enemy') return false;
  const resolveT = seq.resolveT || 0.44;
  if (!seq.resolved) {
    seq.t = Math.max(seq.t, resolveT);
    return true;
  }
  seq.t = Math.max(seq.t, resolveT + 2.0);
  return true;
}

export function stepShotSequence(dt) {
  if (!state.shotSeq && state.pendingCounterShot) {
    stepCounterShot(dt);
    return;
  }
  const seq = state.shotSeq;
  if (!seq) return;
  seq.t += dt;

  const fast = seq.isBurstShot;
  const isEnemyShot = seq.shooter === 'enemy';
  const isAimEnemy = seq.target === 'enemy';
  const isAimPlayer = seq.target === 'mine' && isEnemyShot;
  const resolveT = seq.resolveT || (isEnemyShot ? 0.44 : (fast ? 0.86 : 1.18));
  const endT = (isAimEnemy || isAimPlayer)
    ? (isEnemyShot
      ? ((seq.bullet === 'live' || seq.bullet === 'tide') ? 1.25 : 1.05)
      : ((seq.bullet === 'live' || seq.bullet === 'tide') ? 1.55 : 1.30))
    : (seq.bullet === 'live'
      ? (resolveT + (isEnemyShot ? 0.88 : 1.18))
      : (resolveT + (seq.bullet === 'tide' ? 0.72 : (isEnemyShot ? 0.24 : (fast ? 0.44 : 0.56)))));

  if (seq.t >= (isEnemyShot ? 0.12 : 0.25) && seq.t < resolveT - (isEnemyShot ? 0.16 : 0.35)) {
    const targetTicks = Math.floor((seq.t - (isEnemyShot ? 0.12 : 0.25)) / 0.07) + 1;
    if (targetTicks > seq.ticksDone && seq.ticksDone < 5) {
      seq.ticksDone += 1;
      SFX.spinTick();
      state.cylTargetAngle += Math.PI / 10;
    }
  }

  if (!seq.hb2Played && seq.t >= (isEnemyShot ? 0.24 : (fast ? 0.42 : 0.62))) {
    seq.hb2Played = true;
    SFX.heartbeat();
  }

  if (!seq.cockPlayed && seq.t >= (isEnemyShot ? 0.38 : (fast ? 0.58 : 0.85))) {
    seq.cockPlayed = true;
    SFX.hammerCock();
  }

  if (!seq.resolved && seq.t >= resolveT) {
    seq.resolved = true;
    if (isAimEnemy) {
      resolveShootEnemy(seq.bullet);
    } else if (isAimPlayer) {
      resolveAiShootPlayer(seq.bullet);
    } else {
      resolveTriggerPull(seq.shooter, seq.bullet, seq.isBurstShot, seq.liveProbBefore, seq.remBefore, seq.remLiveBefore);
    }
  }

  if (seq.t >= endT) {
    const shooter = seq.shooter;
    const bullet = seq.bullet;
    const wasBurst = seq.isBurstShot;
    const wasAimEnemy = seq.target === 'enemy';
    const wasAimPlayer = seq.target === 'mine' && shooter === 'enemy';
    state.shotSeq = null;
    state.busy = false;
    if (shooter === 'mine') {
      state.allIn = false;
      state.triggerGuardUntil = Math.max(state.triggerGuardUntil || 0, performance.now() + 750);
      setTimeout(() => updateUI(), 780);
    }

    if (wasAimPlayer) {
      if ((state.playerHp <= 0 || state.enemyHp <= 0) && onCheckStageEndCb) {
        if (onCheckStageEndCb()) return;
      }
      const { remTotal, remLive } = getRemainingAmmo();
      if (remTotal === 0 || (remTotal > 0 && remTotal === remLive)) {
        state.nextFirstTurn = (bullet === 'live' || bullet === 'tide') ? 'enemy' : 'mine';
        if (onBeginBattleCb) onBeginBattleCb();
        return;
      }
      if (bullet === 'live' || bullet === 'tide') {
        state.turn = 'enemy';
        state.aiTimer = 0.34;
        updateUI();
        return;
      }
      state.enemyPassed = true;
      if (state.myPassed) {
        if (onBeginBattleCb) onBeginBattleCb();
      } else {
        state.turn = 'mine';
        state.triggerGuardUntil = Math.max(state.triggerGuardUntil || 0, performance.now() + 750);
        setTimeout(() => updateUI(), 780);
        updateUI();
      }
      return;
    }

    if (wasAimEnemy) {
      if ((state.playerHp <= 0 || state.enemyHp <= 0) && onCheckStageEndCb) {
        if (onCheckStageEndCb()) return;
      }
      const { remTotal, remLive } = getRemainingAmmo();
      if (remTotal === 0 || (remTotal > 0 && remTotal === remLive)) {
        setLog(remLive > 1
          ? `🔥 剩餘 ${remLive} 膛全是必中實彈！雙方陣容定案，準備開戰！`
          : '🔥 彈巢清空！雙方陣容定案，準備開戰！');
        state.nextFirstTurn = (bullet === 'live' || bullet === 'tide') ? 'mine' : 'enemy';
        if (onBeginBattleCb) onBeginBattleCb();
        return;
      }
      if (bullet === 'live' || bullet === 'tide') {
        // 射敵命中實彈或潮汐神彈 → 保留玩家回合！
        state.turn = 'mine';
        updateUI();
        return;
      }
      // 射敵空彈失手 → 強制交槍給對手（若對手已交槍則直接開打）
      state.myPassed = true;
      if (state.enemyPassed) {
        if (onBeginBattleCb) onBeginBattleCb();
      } else {
        state.turn = 'enemy';
        state.aiTimer = 0.32;
        updateUI();
      }
      return;
    }

    // 1. 先檢查中實彈是否直接致死（取消鎖 1 血，直接分勝負！）
    if ((state.playerHp <= 0 || state.enemyHp <= 0) && onCheckStageEndCb) {
      state.tripleBurstLeft = 0;
      state.isTripleBurst = false;
      state.pendingCounterShot = null;
      if (onCheckStageEndCb()) return;
    }

    // 舊版賭命三連已移除，保留狀態重置以相容舊存檔
    state.tripleBurstLeft = 0;
    state.isTripleBurst = false;

    // 3. 若本發剛好撐過「剩 2 膛（1 空 1 實，50% 生死局）」→ 立即銜接「🔫 命運反殺」（含 4 顆開三連存活！）
    if (state.pendingCounterShot) {
      state.busy = true;
      updateUI();
      return;
    }

    const { remTotal, remLive } = getRemainingAmmo();

    if (bullet === 'live') {
      // 單回合任一方對自己開出實彈即刻結束輪盤階段進入戰鬥，絕不出現同回合雙方各結算一次中彈
      if (onBeginBattleCb) onBeginBattleCb();
      return;
    }

    if (remTotal === 0 || (remTotal > 0 && remTotal === remLive)) {
      setLog(remLive > 1
        ? `🔥 剩餘 ${remLive} 膛全是必中實彈！雙方陣容定案，準備開戰！`
        : '🔥 只剩最後 1 顆必中實彈！雙方陣容定案，準備開戰！');
      state.nextFirstTurn = shooter === 'mine' ? 'enemy' : 'mine';
      if (onBeginBattleCb) onBeginBattleCb();
      return;
    }
    if (shooter === 'enemy') state.aiTimer = 0.26;
    updateUI();
  }
}

function resolveTriggerPull(shooter, bullet, isBurstShot, liveProbBefore, remBefore, remLiveBefore) {
  const { W, H } = viewport;
  const affix = state.altarAffix ? state.altarAffix.id : null;
  state.chamberIdx += 1;
  state.cylTargetAngle += Math.PI / 3;

  if (bullet === 'tide') {
    SFX.dryClick();
    SFX.upgrade();
    state.flashColor = '#2dd4bf';
    state.flashAlpha = 0.30;
    spawnShock(W / 2, H / 2, '#2dd4bf', 150);
    spawnShock(W / 2, H / 2, '#fde047', 92);
    spawnBurst(W / 2, H / 2, '#5eead4', 32);

    if (shooter === 'mine') {
      state.stats.blanks += 1;
      state.myRoundBlanks = (state.myRoundBlanks || 0) + 1;
      onPlayerBlankTitleHooks();
      addOldGodCharge(1);
      if (isCh4AwakeningActive()) {
        state.myUnits.forEach(u => {
          if (u.hp > 0 && u.monId === 'clockwork_knight' && (u.star || 1) >= 2) {
            u.shield = (u.shield || 0) + 6;
            spawnFloat(u.homeX, u.homeY - 46, '⚙️ 發條蓄能 +6盾', '#fde68a', 14);
          }
        });
      }
      const tierIdx = getNextBlankSummonTierIdx(liveProbBefore, state.myShotsThisTurn);
      const isFirstBlank = state.myShotsThisTurn === 0;
      state.myShotsThisTurn += 1;

      if (affix === 'abyss_echo' && isFirstBlank) {
        state.playerHp = Math.min(state.playerMaxHp, state.playerHp + 8);
      }
      if (affix === 'belfry_toll' && isFirstBlank) {
        state.playerHp = Math.min(state.playerMaxHp, state.playerHp + 12);
      }

      const entry = state.roster[tierIdx];
      const def = MONSTERS[entry.id];
      const livingMy = state.myUnits.filter(u => u.hp > 0 && !u.phantom);
      const hasSame = livingMy.some(u => u.monId === entry.id);
      let bannerDetail = '';
      let summonedUnit = null;

      if (livingMy.length >= 4 && !hasSame) {
        const weakest = [...livingMy].sort((a, b) => (a.star || 1) - (b.star || 1) || a.hp - b.hp)[0];
        upgradeUnitStar(weakest, 1);
        summonedUnit = weakest;
        const prevHp = state.playerHp;
        state.playerHp = Math.min(state.playerMaxHp, state.playerHp + 22);
        const healed = state.playerHp - prevHp;
        spawnFloat(W * 0.25, H * 0.85, `🔱 潮汐湧生 +${healed} HP`, '#5eead4', 16);
        bannerDetail = `滿場升階【${weakest.name} ★${weakest.star}】· 玩家 +${healed} HP · 全隊 +15 護盾`;
      } else {
        const chShieldBonus = getChapter(state.chapter).mechanics.shieldTierBonus || 0;
        let bonusShield = (chShieldBonus > 0 && tierIdx >= 1) ? chShieldBonus : 0;
        if (affix === 'iron_oath' && tierIdx === 1) bonusShield += 14;
        if (affix === 'ice_mirror_car' && isFirstBlank) bonusShield += 16;
        if (affix === 'belfry_toll' && isFirstBlank) bonusShield += 12;
        const targetStar = Math.max(2, (entry.star || 1) + ((affix === 'brink_grace' || affix === 'blood_eclipse') && liveProbBefore >= 0.5 ? 1 : 0));
        const res = spawnMonster('mine', entry.id, targetStar, 1, bonusShield, entry.mutations || [], { ritualTag: '🔱 潮汐神彈・必召2★' });
        summonedUnit = res.unit;
        if (affix === 'clockwork_accel' && tierIdx >= 1 && res.unit) {
          res.unit.atk = Math.round(res.unit.atk * 1.2);
        }
        bannerDetail = res.action === 'upgrade'
          ? `【${res.unit.name}】直衝 ★${res.unit.star} · 全隊 +15 護盾 · 保留回合`
          : `必召 2★【${def.icon} ${res.unit.name}】· 全隊 +15 護盾 · 保留回合`;
      }

      state.myUnits.forEach(u => {
        if (u.hp > 0) {
          u.shield = (u.shield || 0) + 15;
          spawnBurst(u.homeX, u.homeY, '#2dd4bf', 12);
          spawnFloat(u.homeX, u.homeY - 56, '🔱 +15 潮盾', '#5eead4', 13);
        }
      });

      if (state.shotSeq?.qte?.hit && summonedUnit) {
        const fervorAdd = Math.max(3, Math.round(summonedUnit.atk * 0.30));
        summonedUnit.atk += fervorAdd;
        summonedUnit.fervor = true;
        summonedUnit.powerFlash = 1.0;
        spawnBurst(summonedUnit.homeX, summonedUnit.homeY, '#fbbf24', 22);
        spawnFloat(summonedUnit.homeX, summonedUnit.homeY - 72, `🔥 壓槍狂熱 +${fervorAdd}攻！`, '#fde047', 16);
      }

      if (getChapter(state.chapter).mechanics.thermalSystem && state.myShotsThisTurn >= 2 && state.thermalState !== 'overheat') {
        state.thermalState = 'overheat';
        state.myUnits.forEach(u => {
          u.frostbite = false;
          if (!u.overheated) {
            u.overheated = true;
            u.atk = Math.round(u.atk * 1.25);
          }
        });
      }
      if (state.myShotsThisTurn >= 3 && state.myShotsThisTurn <= 5) {
        applyConsecutiveBlankReward('mine', state.myShotsThisTurn);
      }

      showStatusBanner('🔱 潮汐神彈召靈！', bannerDetail, 'cyan', 2800);
    } else {
      const tierIdx = Math.min(2, state.enemyShotsThisTurn);
      state.enemyShotsThisTurn += 1;
      if (getLoopConfig(state.meta.loop || 0).enemyEmbers) {
        state.enemyEmbers = Math.min(3, (state.enemyEmbers || 0) + 1);
        spawnFloat(viewport.W / 2, viewport.H * 0.24, `🔥 敵方灰燼 ${state.enemyEmbers}/3`, '#fb923c', 13);
      }
      const monId = state.stageSpec.roster[tierIdx];
      const res = spawnMonster('enemy', monId, 1, state.stageSpec.scale || 1, 10);
      setLog(`🔱 對手擊發潮汐彈，召出【${res.unit.name}】！`);
    }
  } else if (bullet === 'blank') {
    SFX.dryClick();
    SFX.blank();
    state.flashColor = '#6ee7b7';
    state.flashAlpha = 0.25;
    spawnShock(W / 2, H / 2, '#6ee7b7', 120);

    let bonusStar = 0;
    if ((affix === 'brink_grace' || affix === 'blood_eclipse') && liveProbBefore >= 0.5) bonusStar += 1;

    // 偵測是否撐過「最後兩膛（1 空 1 實，50% 生死局）」→ 預約反殺射向對手（雙方公平適用）
    const triggeredCounter = (remBefore === 2 && remLiveBefore === 1);
    if (triggeredCounter) {
      state.pendingCounterShot = { shooter, t: 0, fired: false };
    }

    if (shooter === 'mine') {
      state.stats.blanks += 1;
      state.myRoundBlanks = (state.myRoundBlanks || 0) + 1;
      onPlayerBlankTitleHooks();
      addOldGodCharge(1);
    // 第四章 2★ 覺醒：齒輪聖騎【發條蓄能】— 我方開出空彈自身護盾 +6
    if (isCh4AwakeningActive()) {
      state.myUnits.forEach(u => {
        if (u.hp > 0 && u.monId === 'clockwork_knight' && (u.star || 1) >= 2) {
          u.shield = (u.shield || 0) + 6;
          spawnFloat(u.homeX, u.homeY - 46, '⚙️ 發條蓄能 +6盾', '#fde68a', 14);
        }
      });
    }
      const isBrink = liveProbBefore >= 0.5;
      const ch3Bonus = getChapter(state.chapter).mechanics.extraBlankEmber || 0;
      const eclipseBonus = (affix === 'blood_eclipse' && isBrink) ? 1 : 0;
      const emberGain = (isBrink ? 2 : 1) + ch3Bonus + eclipseBonus;
      state.embers = Math.min(3, state.embers + emberGain);
      if (isBrink) {
        spawnFloat(W / 2, H * 0.62, `🔥 瀕死勇氣！灰燼 +${emberGain}！`, '#fde047', 18);
      }

      const streakTierIdx = Math.min(2, state.myShotsThisTurn);
      const tierIdx = getNextBlankSummonTierIdx(liveProbBefore, state.myShotsThisTurn);
      const boostedByProb = tierIdx > streakTierIdx;
      const isFirstBlank = state.myShotsThisTurn === 0;
      state.myShotsThisTurn += 1;

      if (affix === 'abyss_echo' && isFirstBlank) {
        state.playerHp = Math.min(state.playerMaxHp, state.playerHp + 8);
        spawnFloat(W * 0.25, H * 0.85, '🕯️ 深淵回響 +8 HP', '#86efac', 14);
      }
      if (affix === 'belfry_toll' && isFirstBlank) {
        state.playerHp = Math.min(state.playerMaxHp, state.playerHp + 12);
        spawnFloat(W * 0.25, H * 0.85, '🔔 喪鐘迴響 +12 HP', '#fde68a', 14);
      }

      let bonusShield = (affix === 'iron_oath' && tierIdx === 1) ? 14 : 0;
      if (affix === 'ice_mirror_car' && isFirstBlank) bonusShield += 16;
      if (affix === 'belfry_toll' && isFirstBlank) bonusShield += 12;
      const chShieldBonus = getChapter(state.chapter).mechanics.shieldTierBonus || 0;
      if (chShieldBonus > 0 && tierIdx >= 1) bonusShield += chShieldBonus;
      const entry = state.roster[tierIdx];
      const def = MONSTERS[entry.id];
      const ritualTag = boostedByProb
        ? (tierIdx === 2 ? '🔥 高危賭命・直召王牌' : '⚡ 險境勇氣・直召菁英')
        : (tierIdx === 2 ? '🔥 連開試煉・王牌降臨' : '');
      const res = spawnMonster('mine', entry.id, entry.star + bonusStar, 1, bonusShield, entry.mutations || [], { ritualTag });
      const livingAfter = state.myUnits.filter(u => u.hp > 0).length;
      if (isSoulLinkUnlocked() && state.myRoundBlanks >= 1 && !state.soulLink && livingAfter >= 2 && (state.myRoundBlanks === 1 || livingAfter === 2)) {
        spawnFloat(viewport.W / 2, viewport.H * 0.56, '⚡ 雙魔合擊已充能！', '#fde047', 14);
      }
      if (boostedByProb && res.unit) {
        const boostLabel = tierIdx === 2 ? '🔥 高危直召王牌！' : '⚡ 險境直召菁英！';
        spawnFloat(res.unit.homeX, res.unit.homeY - 82, boostLabel, tierIdx === 2 ? '#fde047' : '#7dd3fc', 16);
      }
      if (affix === 'clockwork_accel' && tierIdx >= 1 && res.unit) {
        res.unit.atk = Math.round(res.unit.atk * 1.2);
      }

      // ⚡ 心跳壓槍「完美壓槍」獎勵：空彈召喚出的怪獸立刻獲得 🔥 狂熱 +30% 攻（絕不影響子彈機率）
      if (state.shotSeq?.qte?.hit && res.unit) {
        const fervorAdd = Math.max(3, Math.round(res.unit.atk * 0.30));
        res.unit.atk += fervorAdd;
        res.unit.fervor = true;
        res.unit.powerFlash = 1.0;
        spawnBurst(res.unit.homeX, res.unit.homeY, '#fbbf24', 22);
        spawnShock(res.unit.homeX, res.unit.homeY, '#fde047', 84);
        spawnFloat(res.unit.homeX, res.unit.homeY - 66, `🔥 壓槍狂熱 +${fervorAdd}攻！`, '#fde047', 16);
      }

      // 🔥 第二章極寒列車：連開 2 槍以上空彈觸發「灼熱過載 +25% 攻」
      if (getChapter(state.chapter).mechanics.thermalSystem && state.myShotsThisTurn >= 2 && state.thermalState !== 'overheat') {
        state.thermalState = 'overheat';
        state.myUnits.forEach(u => {
          u.frostbite = false;
          if (!u.overheated) {
            u.overheated = true;
            u.atk = Math.round(u.atk * 1.25);
          }
        });
        spawnShock(W / 2, H * 0.72, '#f97316', 110);
        spawnFloat(W / 2, H * 0.60, '🔥 槍膛灼熱過載！全隊 +25% 攻！', '#fdba74', 17);
      }

      // ⚡ 同輪連開 3 / 4 / 5 槍空彈階梯大獎勵
      if (state.myShotsThisTurn >= 3 && state.myShotsThisTurn <= 5) {
        applyConsecutiveBlankReward('mine', state.myShotsThisTurn);
      }

      const emberTag = isBrink ? `灰燼 +2 (${state.embers}/3)` : `灰燼 ${state.embers}/3`;
      if (res.action === 'upgrade') {
        setLog(`⚪ 咔噠！存活！【${res.unit.name}】升階至 ★${res.unit.star}（${emberTag}）`);
      } else if (res.action === 'sacrifice') {
        setLog(`⚪ 咔噠！存活！滿 4 隻獻祭強化【${res.unit.name} ★${res.unit.star}】！（${emberTag}）`);
      } else {
        setLog(`⚪ 咔噠！存活！召喚【${def.icon} ${res.unit.name}】（${emberTag}）`);
      }
      if ((res.unit?.star || 1) >= 3) {
        const crownLine = getBossBanter(state.chapter, state.stage, 'playerCrown');
        if (crownLine) showEnemyBubble(crownLine, 3000);
      } else if (isBrink || isBurstShot) {
        const brinkLine = getBossBanter(state.chapter, state.stage, 'brinkBlank');
        if (brinkLine) showEnemyBubble(brinkLine, 2900);
      } else if (tierIdx === 2 && state.stageSpec.quotes?.onPlayerTier3) {
        showEnemyBubble(state.stageSpec.quotes.onPlayerTier3, 2800);
      }
    } else {
      const tierIdx = Math.min(2, state.enemyShotsThisTurn);
      const isFirstBlank = state.enemyShotsThisTurn === 0;
      state.enemyShotsThisTurn += 1;
      if (getLoopConfig(state.meta.loop || 0).enemyEmbers) {
        state.enemyEmbers = Math.min(3, (state.enemyEmbers || 0) + 1);
        spawnFloat(viewport.W / 2, viewport.H * 0.24, `🔥 敵方灰燼 ${state.enemyEmbers}/3`, '#fb923c', 13);
      }

      if (affix === 'abyss_echo' && isFirstBlank) {
        state.enemyHp = Math.min(state.enemyMaxHp, state.enemyHp + 8);
        spawnFloat(W * 0.75, H * 0.16, '🕯️ 深淵回響 +8 HP', '#fca5a5', 14);
      }

      let bonusShield = (affix === 'iron_oath' && tierIdx === 1) ? 14 : 0;
      if (affix === 'ice_mirror_car' && isFirstBlank) bonusShield += 16;
      const chMech = getChapter(state.chapter).mechanics;
      if (chMech.thermalSystem && chMech.shieldTierBonus > 0 && tierIdx >= 1) bonusShield += chMech.shieldTierBonus;
      const monId = state.stageSpec.roster[tierIdx];
      const def = MONSTERS[monId];
      const res = spawnMonster('enemy', monId, 1 + bonusStar, state.stageSpec.scale || 1, bonusShield);
      if (chMech.thermalSystem && state.enemyShotsThisTurn >= 2 && state.enemyThermalState !== 'overheat') {
        state.enemyThermalState = 'overheat';
        state.enemyUnits.forEach(u => {
          u.frostbite = false;
          if (!u.overheated) {
            u.overheated = true;
            u.atk = Math.round(u.atk * 1.25);
          }
        });
        spawnFloat(W / 2, H * 0.28, '🔥 敵方灼熱過載 +25% 攻！', '#fb923c', 15);
      }

      if (state.enemyShotsThisTurn >= 3 && state.enemyShotsThisTurn <= 5) {
        applyConsecutiveBlankReward('enemy', state.enemyShotsThisTurn);
      }

      setLog(res.action === 'upgrade'
        ? `⚪ 對手空彈存活！【${res.unit.name}】升階至 ★${res.unit.star}！`
        : res.action === 'sacrifice'
          ? `⚪ 對手滿 4 隻怪，獻祭強化【${res.unit.name} ★${res.unit.star}】！`
          : `⚪ 對手開出空彈！召喚了【${def.icon} ${res.unit.name}】！`);
    }
  } else {
    // 💥 實彈重懲（可致死！）
    const selfDmg = isBurstShot ? 45 : 35;
    applyLiveBulletPenalty(shooter, selfDmg, { isCounter: false, isBurstFail: isBurstShot });
  }
  updateUI();
}

export function passGun(who = 'mine') {
  if (state.phase !== 'ROULETTE' || state.busy || state.shotSeq || state.isTripleBurst || state.pendingCounterShot) return;
  if (who === 'mine' && performance.now() < (state.triggerGuardUntil || 0)) return;
  const { W, H } = viewport;
  if (who === 'mine') {
    if (state.turn !== 'mine' || state.myShotsThisTurn === 0) return;
    if (getChapter(state.chapter).mechanics.thermalSystem && state.myShotsThisTurn === 1 && state.thermalState === 'normal') {
      state.thermalState = 'frostbite';
      const front = state.myUnits[0];
      if (front && !front.frostbite) {
        front.frostbite = true;
        front.atk = Math.max(2, Math.round(front.atk * 0.75));
        spawnFloat(front.homeX, front.homeY - 46, '❄️ 只開1槍失溫！-25%攻', '#7dd3fc', 15);
      }
    }
    state.allIn = false;
    state.selectedUnitUid = null;
    state.myPassed = true;
    if (state.enemyPassed) {
      setLog('⚔️ 雙方都選擇收手！準備開戰！');
      if (onBeginBattleCb) onBeginBattleCb();
      return;
    }
    state.turn = 'enemy';
    state.aiTimer = 0.30;
    const foeName = state.stageSpec.name || '對手';
    const foeDisp = foeName.startsWith('【') ? foeName : `【${foeName}】`;
    setLog(`✋ 你把左輪遞給了${foeDisp}，看對手敢不敢繼續賭！`);
  } else {
    if (getChapter(state.chapter).mechanics.thermalSystem && state.enemyShotsThisTurn === 1 && state.enemyThermalState === 'normal') {
      state.enemyThermalState = 'frostbite';
      const front = state.enemyUnits[0];
      if (front && !front.frostbite) {
        front.frostbite = true;
        front.atk = Math.max(2, Math.round(front.atk * 0.75));
        spawnFloat(front.homeX, front.homeY - 46, '❄️ 敵方失溫 -25%攻', '#7dd3fc', 14);
      }
    }
    state.enemyPassed = true;
    if (state.myPassed) {
      setLog('⚔️ 雙方都選擇收手！準備開戰！');
      if (onBeginBattleCb) onBeginBattleCb();
      return;
    }
    state.turn = 'mine';
    state.triggerGuardUntil = Math.max(state.triggerGuardUntil || 0, performance.now() + 750);
    setTimeout(() => updateUI(), 780);
    setLog(`✋ ${state.stageSpec.name} 見好就收把槍遞給你！輪到你決定開幾槍！`);
    const passLine = getBossBanter(state.chapter, state.stage, 'enemyPass');
    if (passLine) showEnemyBubble(passLine, 2600);
  }
  updateUI();
}

function aiShootPlayerTrigger() {
  if (state.phase !== 'ROULETTE' || state.turn !== 'enemy' || state.busy || state.shotSeq) return;
  const { remTotal: remBefore, remLive: remLiveBefore } = getRemainingAmmo();
  if (remBefore <= 0) return;
  state.busy = true;
  state.aiShotPlayerThisRound = true;
  const bullet = state.chambers[state.chamberIdx];
  state.shotSeq = {
    shooter: 'enemy',
    target: 'mine',
    bullet,
    isBurstShot: false,
    remBefore,
    remLiveBefore,
    liveProbBefore: remBefore > 0 ? remLiveBefore / remBefore : 1,
    t: 0,
    resolveT: 0.62,
    resolved: false,
    ticksDone: 0,
    hb2Played: false,
    cockPlayed: false,
    qte: null
  };
  SFX.hammerCock();
  showEnemyBubble('🎯 看穿實彈了——這一槍直接送你上路！', 2200);
  setLog('⚠️ 對手調轉槍口發動【指槍決鬥】，鎖定了你！');
  updateUI();
}

function resolveAiShootPlayer(bullet) {
  const { W, H } = viewport;
  state.chamberIdx += 1;
  state.cylTargetAngle += Math.PI / 3;

  if (bullet === 'live' || bullet === 'tide') {
    SFX.bangLoud();
    state.shake = 1.35;
    state.flashColor = '#ef4444';
    state.flashAlpha = 0.28;
    state.bloodVignette = Math.max(state.bloodVignette, 0.85);
    let dmg = state.chapter >= 5 ? 28 : (state.chapter === 4 ? 24 : 20);
    if (state.oldGod?.active && !state.oldGod.shieldUsedThisRound) {
      state.oldGod.shieldUsedThisRound = true;
      state.oldGod.attackFlash = 0.8;
      const savedOg = Math.round(dmg * 0.5);
      dmg = Math.max(1, dmg - savedOg);
      spawnFloat(W / 2, H * 0.78, `🌟 守衡者代受 -${savedOg}！`, '#fef08a', 15);
    }
    state.playerHp = Math.max(0, state.playerHp - dmg);
    triggerSummonerAnim('enemy', 'shoot', 1.15);
    triggerSummonerAnim('mine', 'hit', 1.25);
    // 震碎我方 50% 護盾
    state.myUnits.forEach(u => {
      if (u.hp > 0 && (u.shield || 0) > 0) {
        u.shield = Math.floor(u.shield * 0.5);
        u.hitFlash = 1;
        spawnShieldBurst(u.homeX, u.homeY, true);
      }
    });
    spawnBeam(W / 2, H * 0.22, W / 2, H * 0.80, '#ef4444', '#fde047', 16, 0.36, 'laser');
    spawnBurst(W / 2, H * 0.76, '#ef4444', 44);
    spawnShock(W / 2, H * 0.76, '#ef4444', 165);
    spawnFloat(W / 2, H * 0.70, `🎯 對手決鬥命中 -${dmg} HP！`, '#fca5a5', 22);
    setLog(`💥 對手指槍決鬥命中！重創你 -${dmg} HP 並震碎我方半盾，對手保留回合！`);
  } else {
    SFX.dryClick();
    triggerSummonerAnim('enemy', 'blank', 0.9);
    state.embers = Math.min(3, (state.embers || 0) + 1);
    state.myUnits.forEach(u => {
      if (u.hp > 0) {
        u.shield = (u.shield || 0) + 15;
        spawnShock(u.homeX, u.homeY, '#6ee7b7', 58);
      }
    });
    showStatusBanner('💨 對手決鬥空彈失手！', '強制交槍 · 我方全隊 +15 護盾 · 灰燼 +1', 'gold', 1900);
    spawnFloat(W / 2, H * 0.30, '💨 對手決鬥失手！全隊 +15 盾 · 灰燼+1', '#6ee7b7', 16);
    setLog('💨 對手指槍決鬥開出空彈失手！強制交槍，我方全隊 +15 護盾並獲得 +1 灰燼！');
  }
  updateUI();
}

export function runAiRoulette() {
  if (state.phase !== 'ROULETTE' || state.turn !== 'enemy' || state.busy || state.shotSeq || state.pendingCounterShot) return;
  const { remTotal, remLive } = getRemainingAmmo();
  const liveProb = remTotal > 0 ? remLive / remTotal : 1;

  // Ch3 後半～Ch5 高階 AI：實彈率 ≥ 60% 時會主動反手「指槍決鬥」射擊玩家！
  const canAiDuel = (state.chapter >= 4 || (state.chapter === 3 && (state.stage || 1) >= 3)) &&
    !state.aiShotPlayerThisRound && remTotal > 0 && liveProb >= 0.60;
  if (canAiDuel) {
    const duelChance = liveProb >= 0.99 ? 0.85 : (state.chapter >= 5 ? 0.65 : (state.chapter === 4 ? 0.50 : 0.35));
    if (Math.random() < duelChance) {
      aiShootPlayerTrigger();
      return;
    }
  }

  const aiLoopCfg = getLoopConfig(state.meta.loop || 0);
  if (aiLoopCfg.enemyEject && (state.enemyEmbers || 0) >= 2 && liveProb >= 0.5 && state.chambers[state.chamberIdx] === 'live') {
    state.enemyEmbers = Math.max(0, (state.enemyEmbers || 0) - 2);
    state.chambers[state.chamberIdx] = 'blank';
    SFX.hammerCock();
    SFX.cast();
    triggerSummonerAnim('enemy', 'cast', 0.9);
    spawnFloat(viewport.W / 2, viewport.H * 0.28, '⚠️ 對手發動深淵改膛！退出 1 顆實彈', '#f97316', 15);
    showStatusBanner('⚠️ 敵方深淵改膛！', '對手消耗 2 灰燼將膛內 1 顆實彈退為空彈！', 'amber', 3200);
    updateUI();
  }
  if (state.enemyShotsThisTurn === 0) {
    pullSelfTrigger('enemy');
    return;
  }
  const greed = state.stageSpec.aiGreed || 0.45;
  const isCh1Stage1Early = state.chapter === 1 && state.stage === 1 && (state.roundNum || 1) <= 2;
  const maxAiShots = isCh1Stage1Early ? 2 : 3;
  // 剩 2 顆（1 空 1 實）時，貪心度高的頭目有一定機率敢賭 50% 命運反殺（Ch1 第 1 戰前 2 回合不觸發）
  const gambleCounter = !isCh1Stage1Early && (remTotal === 2 && remLive === 1 && state.enemyHp > 45 && Math.random() < greed * 0.45);
  const wantMore = gambleCounter || (state.enemyShotsThisTurn < maxAiShots && (liveProb < 0.25 || (liveProb < 0.4 && Math.random() < greed)));
  if (wantMore) pullSelfTrigger('enemy');
  else passGun('enemy');
}
