// 怪獸四拍戰鬥演出：支援集火目標、站位前排坦、以及全部 6 招古神禁術（瘋狂反噬、溢出貫穿、脆弱、亡靈復仇、幻影消散、竊取復原）

import { state, spawnBurst, spawnShock, spawnSlash, spawnProjectile, spawnFloat, saveBestStage } from './state.js';
import { MONSTERS, starMult } from '../data/monsters.js';
import { STORY_SCENES } from '../data/story.js';
import { SFX } from './audio.js';
import { viewport, layoutUnits } from '../ui/canvas.js';
import { getMonsterPartImages } from '../ui/skeleton.js';
import { setLog, updateUI, showStoryCard, showRosterUpgrade, showGameOver } from '../ui/hud.js';
import { startRouletteRound } from './roulette.js';

const RANGED_STYLES = {
  archer: 'arrow',
  bomber: 'orb',
  slime: 'orb',
  dragon: 'beam',
  vampire: 'lance'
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
  blood: '血祭狂刃斬擊'
};

let onNextStageCb = null;
let onRestartCb = null;

export function setBattleCallbacks(onNextStage, onRestart) {
  onNextStageCb = onNextStage;
  onRestartCb = onRestart;
}

export function beginBattle() {
  state.phase = 'BATTLE';
  state.selectedUnitUid = null;
  const q = [];
  const maxLen = Math.max(state.myUnits.length, state.enemyUnits.length);
  for (let i = 0; i < maxLen; i++) {
    if (state.myUnits[i]) q.push(state.myUnits[i]);
    if (state.enemyUnits[i]) q.push(state.enemyUnits[i]);
  }
  state.battleQueue = q;
  state.activeAnim = null;
  setLog('⚔️ 深淵怪獸正面對決！輪流蓄力出招！');
  updateUI();
}

function endOfRoundCleanup() {
  // 清除深淵鏡像幻影、還原臨時攻防與單回合狀態
  state.myUnits = state.myUnits.filter(u => !u.phantom);
  [...state.myUnits, ...state.enemyUnits].forEach(u => {
    if (u.tempAtkBonus) { u.atk = Math.max(1, u.atk - u.tempAtkBonus); u.tempAtkBonus = 0; }
    if (u.tempAtkPenalty) { u.atk += u.tempAtkPenalty; u.tempAtkPenalty = 0; }
    u.madness = false;
    u.overkill = false;
    u.vuln = false;
    u.deathVengeance = false;
  });
  layoutUnits();
}

function pickTargetFor(attacker) {
  const isMine = attacker.side === 'mine';

  // 👁️ 瘋狂低語：敵方怪獸改劈自家隊友（若孤身則劈敵方召喚師！）
  if (!isMine && attacker.madness) {
    const allies = state.enemyUnits.filter(u => u !== attacker && u.hp > 0);
    return { targetUnit: allies.length > 0 ? allies[0] : null, hitEnemySummoner: true, isBetrayal: true };
  }

  if (isMine) {
    // 優先打玩家標記的「🎯 集火目標」，否則打敵方 1 號位
    const marked = state.focusEnemyUid ? state.enemyUnits.find(u => u.uid === state.focusEnemyUid && u.hp > 0) : null;
    const t = marked || (state.enemyUnits.length > 0 ? state.enemyUnits[0] : null);
    return { targetUnit: t, hitEnemySummoner: true, isBetrayal: false };
  }

  // 敵方固定先敲我方 1 號前排坦位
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
    let next = null;
    while (state.battleQueue.length > 0 && !next) {
      const cand = state.battleQueue.shift();
      if (cand.hp > 0) next = cand;
    }
    if (!next) {
      endOfRoundCleanup();
      state.roundNum += 1;
      startRouletteRound();
      return;
    }

    const pick = pickTargetFor(next);
    const isMine = next.side === 'mine';
    const isRanged = !!RANGED_STYLES[next.monId];
    const targetUnit = pick.targetUnit;
    const targetX = targetUnit ? targetUnit.homeX : W / 2;
    const targetY = targetUnit ? targetUnit.homeY : (pick.hitEnemySummoner ? 28 : H - 28);
    const dirY = targetY < next.homeY ? -1 : 1;
    const meleeStopY = targetUnit ? targetUnit.homeY - dirY * 46 : (pick.hitEnemySummoner ? 40 : H - 40);
    const skillName = pick.isBetrayal ? '👁️ 瘋狂反噬！' : (SKILL_LABELS[next.monId] || '古神襲擊');

    setLog(pick.isBetrayal
      ? `👁️【${next.name}】陷入瘋狂，調轉武器狠劈自家陣營！`
      : `${next.icon}【${next.name}】蓄力施放「${skillName}」！`);

    state.activeAnim = {
      unit: next,
      targetUnit,
      hitEnemySummoner: pick.hitEnemySummoner,
      isBetrayal: pick.isBetrayal,
      skillName,
      isRanged,
      stage: 'windup',
      timer: 0.34,
      dur: 0.34,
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
    u.y = u.homeY - dir * (14 * p);
    if (a.timer <= 0) {
      const def = MONSTERS[u.monId] || MONSTERS.blood;
      if (a.isRanged) {
        SFX.cast();
        spawnProjectile(u.homeX, u.homeY + dir * 20, a.hitX, a.hitY, a.isBetrayal ? '#e879f9' : (def.accent || def.color), RANGED_STYLES[u.monId], 0.38);
        spawnShock(u.homeX, u.homeY, def.accent || def.color, 54);
        a.stage = 'cast';
        a.timer = 0.38;
        a.dur = 0.38;
      } else {
        SFX.slash();
        a.stage = 'lunge';
        a.timer = 0.26;
        a.dur = 0.26;
      }
    }
  } else if (a.stage === 'lunge') {
    const p = Math.max(0, Math.min(1, 1 - a.timer / a.dur));
    const ease = 1 - Math.pow(1 - p, 2.6);
    u.x = u.homeX + (a.tx - u.homeX) * ease;
    u.y = u.homeY + (a.ty - u.homeY) * ease;
    if (a.timer <= 0) {
      u.x = a.tx;
      u.y = a.ty;
      const def = MONSTERS[u.monId] || MONSTERS.blood;
      spawnSlash(a.hitX, a.hitY, a.isBetrayal ? '#e879f9' : (def.accent || def.color), dir, 1.25 + Math.min(0.4, ((u.star || 1) - 1) * 0.12));
      resolveMonsterStrike(u, a);
      cleanupDead();
      if (checkStageEnd()) return;
      a.stage = 'return';
      a.timer = 0.26;
      a.dur = 0.26;
    }
  } else if (a.stage === 'cast') {
    const p = Math.max(0, Math.min(1, 1 - a.timer / a.dur));
    u.x = u.homeX;
    u.y = u.homeY + dir * (12 * (1 - p));
    if (a.timer <= 0) {
      const def = MONSTERS[u.monId] || MONSTERS.blood;
      spawnShock(a.hitX, a.hitY, a.isBetrayal ? '#e879f9' : (def.accent || def.color), 76);
      resolveMonsterStrike(u, a);
      cleanupDead();
      if (checkStageEnd()) return;
      a.stage = 'return';
      a.timer = 0.22;
      a.dur = 0.22;
    }
  } else if (a.stage === 'return') {
    const p = Math.max(0, Math.min(1, 1 - a.timer / a.dur));
    const sx = a.isRanged ? u.homeX : a.tx;
    const sy = a.isRanged ? u.homeY : a.ty;
    u.x = sx + (u.homeX - sx) * p;
    u.y = sy + (u.homeY - sy) * p;
    if (a.timer <= 0) {
      u.x = u.homeX;
      u.y = u.homeY;
      a.stage = 'pause';
      a.timer = 0.22;
      a.dur = 0.22;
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
  const dmg = u.atk;
  const target = anim.targetUnit && anim.targetUnit.hp > 0 ? anim.targetUnit : null;

  SFX.hit();
  state.hitstop = 0.14;
  state.shake = Math.max(state.shake, 0.36);

  if (target) {
    const effectiveDmg = target.vuln ? Math.round(dmg * 1.5) : dmg;
    const totalPool = target.hp + (target.shield || 0);
    damageUnit(target, effectiveDmg);
    target.recoilY = target.side === 'enemy' ? -28 : 28;

    // 🩸 血肉同化「溢出貫穿」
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
    state.flashColor = hitEnemy ? '#f59e0b' : '#ef4444';
    state.flashAlpha = 0.28;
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
    const heal = Math.max(3, Math.round(dmg * 0.5));
    if (isMine) state.playerHp = Math.min(state.playerMaxHp, state.playerHp + heal);
    else state.enemyHp = Math.min(state.enemyMaxHp, state.enemyHp + heal);
    spawnBurst(u.homeX, u.homeY, '#c084fc', 16);
    spawnFloat(u.homeX, u.homeY - 46, `🦇 吸血 +${heal}`, '#4ade80', 16);
  }
  updateUI();
}

function damageUnit(u, amount) {
  let dmg = amount;
  if (u.shield > 0) {
    const ab = Math.min(u.shield, dmg);
    u.shield -= ab;
    dmg -= ab;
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

      // ⏳ 亡靈契約：死後怨魂直擊敵方召喚師＋雙倍遺言！
      if (isMineSide && u.deathVengeance) {
        const vDmg = Math.max(5, u.atk);
        state.enemyHp = Math.max(0, state.enemyHp - vDmg);
        spawnProjectile(u.homeX, u.homeY, W / 2, 26, '#fde047', 'orb', 0.25);
        spawnFloat(W / 2, 34, `⏳ 怨魂復仇 -${vDmg}!`, '#fde047', 19);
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

function checkStageEnd() {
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

    if (state.stage === 6 && !state.clearedMain) {
      state.clearedMain = true;
      showStoryCard(
        { ...STORY_SCENES.ending, btn: '🔥 強化梯隊並挑戰無盡深淵（第 7 戰+）' },
        () => showRosterUpgrade(onNextStageCb),
        '🔄 見好就收 · 重新開局',
        onRestartCb
      );
      return true;
    }

    if (state.stage === 3) {
      showStoryCard(STORY_SCENES.midAct, () => showRosterUpgrade(onNextStageCb));
      return true;
    }

    showRosterUpgrade(onNextStageCb);
    return true;
  }

  if (state.playerHp <= 0) {
    endOfRoundCleanup();
    state.activeAnim = null;
    state.battleQueue = [];
    state.phase = 'GAMEOVER';
    SFX.lose();
    saveBestStage();
    updateUI();
    showGameOver(onRestartCb);
    return true;
  }
  return false;
}
