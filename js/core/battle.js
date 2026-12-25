// 怪獸四拍打擊感對決（蓄力前搖 → 近戰斬擊/遠程彈道 → 頓幀擊退 → 骨骼解體飛散）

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

let onNextStageCb = null;
let onRestartCb = null;

export function setBattleCallbacks(onNextStage, onRestart) {
  onNextStageCb = onNextStage;
  onRestartCb = onRestart;
}

export function beginBattle() {
  state.phase = 'BATTLE';
  const q = [];
  const maxLen = Math.max(state.myUnits.length, state.enemyUnits.length);
  for (let i = 0; i < maxLen; i++) {
    if (state.myUnits[i]) q.push(state.myUnits[i]);
    if (state.enemyUnits[i]) q.push(state.enemyUnits[i]);
  }
  state.battleQueue = q;
  state.activeAnim = null;
  setLog('⚔️ 深淵怪獸正面交鋒！斬擊與古神術式爆發！');
  updateUI();
}

export function stepBattle(dt) {
  const { W, H } = viewport;

  // 打擊頓幀（Hitstop）：短暫定格 70ms 營造拳拳到肉的重量感
  if (state.hitstop > 0) {
    state.hitstop = Math.max(0, state.hitstop - dt);
    return;
  }

  [...state.myUnits, ...state.enemyUnits].forEach(u => {
    u.hitFlash = Math.max(0, (u.hitFlash || 0) - dt * 4.5);
    u.powerFlash = Math.max(0, (u.powerFlash || 0) - dt * 2.4);
    u.recoilY = (u.recoilY || 0) * Math.pow(0.001, dt);
    u.wobble += dt * 4.5;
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
      state.roundNum += 1;
      startRouletteRound();
      return;
    }

    const isMine = next.side === 'mine';
    const oppList = isMine ? state.enemyUnits : state.myUnits;
    const isRanged = !!RANGED_STYLES[next.monId];
    const targetX = oppList.length > 0 ? oppList[0].homeX : W / 2;
    const targetY = oppList.length > 0 ? oppList[0].homeY : (isMine ? 26 : H - 26);
    const meleeStopY = oppList.length > 0 ? oppList[0].homeY + (isMine ? 42 : -42) : (isMine ? 34 : H - 34);

    // 第 1 拍：蓄力前搖（Wind-up）
    state.activeAnim = {
      unit: next,
      isRanged,
      stage: 'windup',
      timer: 0.14,
      dur: 0.14,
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
    // 蓄力往後微縮
    u.x = u.homeX;
    u.y = u.homeY - dir * (11 * p);
    if (a.timer <= 0) {
      if (a.isRanged) {
        // 第 2 拍（遠程）：原地舉武施放專屬彈道！
        const def = MONSTERS[u.monId] || MONSTERS.blood;
        SFX.cast();
        spawnProjectile(u.homeX, u.homeY + dir * 18, a.hitX, a.hitY, def.accent || def.color, RANGED_STYLES[u.monId], 0.2);
        spawnShock(u.homeX, u.homeY, def.accent || def.color, 44);
        a.stage = 'cast';
        a.timer = 0.2;
        a.dur = 0.2;
      } else {
        // 第 2 拍（近戰）：高速貼臉突進
        SFX.slash();
        a.stage = 'lunge';
        a.timer = 0.14;
        a.dur = 0.14;
      }
    }
  } else if (a.stage === 'lunge') {
    const p = Math.max(0, Math.min(1, 1 - a.timer / a.dur));
    const ease = 1 - Math.pow(1 - p, 3);
    u.x = u.homeX + (a.tx - u.homeX) * ease;
    u.y = u.homeY + (a.ty - u.homeY) * ease;
    if (a.timer <= 0) {
      u.x = a.tx;
      u.y = a.ty;
      const def = MONSTERS[u.monId] || MONSTERS.blood;
      spawnSlash(a.hitX, a.hitY, def.accent || def.color, dir, 1 + Math.min(0.4, ((u.star || 1) - 1) * 0.12));
      resolveMonsterStrike(u);
      cleanupDead();
      if (checkStageEnd()) return;
      a.stage = 'return';
      a.timer = 0.16;
      a.dur = 0.16;
    }
  } else if (a.stage === 'cast') {
    // 遠程施法後座力微震
    const p = Math.max(0, Math.min(1, 1 - a.timer / a.dur));
    u.x = u.homeX;
    u.y = u.homeY + dir * (10 * (1 - p));
    if (a.timer <= 0) {
      const def = MONSTERS[u.monId] || MONSTERS.blood;
      spawnShock(a.hitX, a.hitY, def.accent || def.color, 64);
      resolveMonsterStrike(u);
      cleanupDead();
      if (checkStageEnd()) return;
      a.stage = 'return';
      a.timer = 0.12;
      a.dur = 0.12;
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
      state.activeAnim = null;
    }
  }
}

function resolveMonsterStrike(u) {
  const { W, H } = viewport;
  const isMine = u.side === 'mine';
  const oppList = isMine ? state.enemyUnits : state.myUnits;
  const dmg = u.atk;

  SFX.hit();
  state.hitstop = 0.07; // 70ms 打擊頓幀
  state.shake = Math.max(state.shake, 0.28);

  if (oppList.length > 0) {
    const def = oppList[0];
    damageUnit(def, dmg);
    def.recoilY = isMine ? -24 : 24;

    if (u.special === 'pierce') {
      const pDmg = Math.round(8 * starMult(u.star || 1));
      if (isMine) state.enemyHp = Math.max(0, state.enemyHp - pDmg);
      else state.playerHp = Math.max(0, state.playerHp - pDmg);
      spawnFloat(W / 2, isMine ? 28 : H - 24, `🏹 穿透直傷 -${pDmg}`, '#fde047', 15);
    }
    if (u.special === 'cleave') {
      const cDmg = Math.round(dmg * 0.55);
      if (isMine) state.enemyHp = Math.max(0, state.enemyHp - cDmg);
      else state.playerHp = Math.max(0, state.playerHp - cDmg);
      spawnBurst(W / 2, isMine ? 26 : H - 26, '#fbbf24', 18);
      spawnFloat(W / 2, isMine ? 32 : H - 28, `🐉 古龍焚燒 -${cDmg}`, '#fbbf24', 16);
    }
  } else {
    SFX.crit();
    state.shake = Math.max(state.shake, 0.42);
    state.flashColor = isMine ? '#f59e0b' : '#ef4444';
    state.flashAlpha = 0.24;
    if (isMine) {
      state.enemyHp = Math.max(0, state.enemyHp - dmg);
      spawnBurst(W / 2, 24, '#f59e0b', 28);
      spawnShock(W / 2, 24, '#fde047', 85);
      spawnFloat(W / 2, 36, `⚔️ 直擊敵方 -${dmg}!`, '#fde047', 20);
    } else {
      state.playerHp = Math.max(0, state.playerHp - dmg);
      state.bloodVignette = Math.max(state.bloodVignette, 0.55);
      spawnBurst(W / 2, H - 24, '#ef4444', 28);
      spawnShock(W / 2, H - 24, '#ef4444', 85);
      spawnFloat(W / 2, H - 36, `🩸 遭受直擊 -${dmg}!`, '#fca5a5', 20);
    }
  }

  if (u.special === 'vamp') {
    const heal = Math.max(3, Math.round(dmg * 0.5));
    if (isMine) state.playerHp = Math.min(state.playerMaxHp, state.playerHp + heal);
    else state.enemyHp = Math.min(state.enemyMaxHp, state.enemyHp + heal);
    spawnBurst(u.homeX, u.homeY, '#c084fc', 12);
    spawnFloat(u.homeX, u.homeY - 40, `🦇 吸血 +${heal}`, '#4ade80', 14);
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
  // 克蘇魯暗黑墨汁＋火花飛濺
  spawnBurst(u.homeX, u.homeY, u.color, 14);
  spawnBurst(u.homeX, u.homeY, '#1e1b4b', 8);
  spawnFloat(u.homeX, u.homeY - 44, `-${amount}`, '#ffffff', 18);
}

/** 怪獸陣亡時，把 5 塊透明底骨骼零件往四周震飛解體！ */
function spawnSkeletalDebris(u) {
  const imgs = getMonsterPartImages(u.monId);
  SFX.shatter();
  spawnBurst(u.homeX, u.homeY, u.color, 26);
  spawnShock(u.homeX, u.homeY, '#ef4444', 68);
  imgs.forEach((img, idx) => {
    const ang = -Math.PI * 0.85 + (idx / Math.max(1, imgs.length - 1)) * Math.PI * 0.7 + (Math.random() - 0.5) * 0.4;
    const spd = 90 + Math.random() * 140;
    state.debris.push({
      img,
      x: u.homeX + (Math.random() - 0.5) * 20,
      y: u.homeY + (Math.random() - 0.5) * 20,
      vx: Math.cos(ang) * spd,
      vy: Math.sin(ang) * spd - 65,
      rot: (Math.random() - 0.5) * 0.8,
      vrot: (Math.random() - 0.5) * 11,
      size: 38 + Math.random() * 14,
      life: 0.72,
      maxLife: 0.72
    });
  });
}

function cleanupDead() {
  const handleDeaths = (list, oppList, isMineSide) => {
    const dead = list.filter(u => u.hp <= 0);
    const alive = list.filter(u => u.hp > 0);
    dead.forEach(u => {
      spawnSkeletalDebris(u);
      if (u.special === 'boom') {
        const bDmg = Math.round(22 * starMult(u.star || 1));
        SFX.bang();
        state.shake = Math.max(state.shake, 0.55);
        spawnShock(u.homeX, u.homeY, '#f97316', 95);
        spawnBurst(u.homeX, u.homeY, '#fb923c', 32);
        if (oppList.length > 0) damageUnit(oppList[0], bDmg);
        if (isMineSide) state.enemyHp = Math.max(0, state.enemyHp - bDmg);
        else state.playerHp = Math.max(0, state.playerHp - bDmg);
        spawnFloat(u.homeX, u.homeY - 12, `💣 深淵爆破 -${bDmg}!`, '#fb923c', 18);
      } else if (u.special === 'split' && alive.length < 4 && !alive.some(x => x.monId === 'slime')) {
        alive.push({
          uid: Math.random().toString(36).slice(2),
          side: u.side, monId: 'slime', star: 1, name: '殘影黏魔', icon: '💧', color: '#22d3ee',
          maxHp: 16, hp: 16, atk: 8, shield: 0, special: null,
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
