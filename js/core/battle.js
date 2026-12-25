// 怪獸正面衝刺對決與特殊技能結算

import { state, spawnBurst, spawnShock, spawnFloat, saveBestStage } from './state.js';
import { starMult } from '../data/monsters.js';
import { STORY_SCENES } from '../data/story.js';
import { SFX } from './audio.js';
import { viewport, layoutUnits } from '../ui/canvas.js';
import { setLog, updateUI, showStoryCard, showRosterUpgrade, showGameOver } from '../ui/hud.js';
import { startRouletteRound } from './roulette.js';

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
  setLog('⚔️ 怪獸正面對決！雙方依序衝刺交鋒！');
  updateUI();
}

export function stepBattle(dt) {
  const { W, H } = viewport;
  [...state.myUnits, ...state.enemyUnits].forEach(u => {
    u.hitFlash = Math.max(0, u.hitFlash - dt * 4.5);
    u.recoilY = (u.recoilY || 0) * Math.pow(0.002, dt);
    u.wobble += dt * 5;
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
    const targetX = oppList.length > 0 ? oppList[0].homeX : W / 2;
    const targetY = oppList.length > 0 ? oppList[0].homeY + (isMine ? 36 : -36) : (isMine ? 26 : H - 26);

    state.activeAnim = { unit: next, stage: 'lunge', timer: 0.16, dur: 0.16, tx: targetX, ty: targetY };
  }

  const a = state.activeAnim;
  const u = a.unit;
  a.timer -= dt;
  if (a.stage === 'lunge') {
    const p = Math.max(0, Math.min(1, 1 - a.timer / a.dur));
    const ease = 1 - Math.pow(1 - p, 2);
    u.x = u.homeX + (a.tx - u.homeX) * ease;
    u.y = u.homeY + (a.ty - u.homeY) * ease;
    if (a.timer <= 0) {
      u.x = a.tx; u.y = a.ty;
      resolveMonsterStrike(u);
      cleanupDead();
      if (checkStageEnd()) return;
      a.stage = 'return';
      a.timer = 0.17;
      a.dur = 0.17;
    }
  } else if (a.stage === 'return') {
    const p = Math.max(0, Math.min(1, 1 - a.timer / a.dur));
    u.x = a.tx + (u.homeX - a.tx) * p;
    u.y = a.ty + (u.homeY - a.ty) * p;
    if (a.timer <= 0) {
      u.x = u.homeX; u.y = u.homeY;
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
  state.shake = Math.max(state.shake, 0.14);

  if (oppList.length > 0) {
    const def = oppList[0];
    damageUnit(def, dmg);
    def.recoilY = isMine ? -16 : 16;

    if (u.special === 'pierce') {
      const pDmg = Math.round(8 * starMult(u.star || 1));
      if (isMine) state.enemyHp = Math.max(0, state.enemyHp - pDmg);
      else state.playerHp = Math.max(0, state.playerHp - pDmg);
      spawnFloat(W / 2, isMine ? 28 : H - 24, `🏹 穿透 -${pDmg}`, '#e2e8f0', 14);
    }
    if (u.special === 'cleave') {
      const cDmg = Math.round(dmg * 0.55);
      if (isMine) state.enemyHp = Math.max(0, state.enemyHp - cDmg);
      else state.playerHp = Math.max(0, state.playerHp - cDmg);
      spawnFloat(W / 2, isMine ? 30 : H - 26, `🐉 龍息 -${cDmg}`, '#fbbf24', 15);
    }
  } else {
    SFX.crit();
    if (isMine) {
      state.enemyHp = Math.max(0, state.enemyHp - dmg);
      spawnBurst(W / 2, 24, '#f59e0b', 18);
      spawnFloat(W / 2, 34, `⚔️ 直擊敵方 -${dmg}!`, '#fde047', 19);
    } else {
      state.playerHp = Math.max(0, state.playerHp - dmg);
      spawnBurst(W / 2, H - 24, '#ef4444', 18);
      spawnFloat(W / 2, H - 34, `🩸 遭受直擊 -${dmg}!`, '#fca5a5', 19);
    }
  }

  if (u.special === 'vamp') {
    const heal = Math.max(3, Math.round(dmg * 0.5));
    if (isMine) state.playerHp = Math.min(state.playerMaxHp, state.playerHp + heal);
    else state.enemyHp = Math.min(state.enemyMaxHp, state.enemyHp + heal);
    spawnFloat(u.homeX, u.homeY - 24, `🦇 +${heal}`, '#4ade80', 13);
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
  spawnBurst(u.homeX, u.homeY, u.color, 10);
  spawnFloat(u.homeX, u.homeY - 26, `-${amount}`, '#ffffff', 15);
}

function cleanupDead() {
  const handleDeaths = (list, oppList, isMineSide) => {
    const dead = list.filter(u => u.hp <= 0);
    const alive = list.filter(u => u.hp > 0);
    dead.forEach(u => {
      if (u.special === 'boom') {
        const bDmg = Math.round(22 * starMult(u.star || 1));
        SFX.bang();
        spawnShock(u.homeX, u.homeY, '#f97316', 75);
        if (oppList.length > 0) damageUnit(oppList[0], bDmg);
        if (isMineSide) state.enemyHp = Math.max(0, state.enemyHp - bDmg);
        else state.playerHp = Math.max(0, state.playerHp - bDmg);
        spawnFloat(u.homeX, u.homeY, `💣 自爆 -${bDmg}!`, '#fb923c', 16);
      } else if (u.special === 'split' && alive.length < 4) {
        alive.push({
          uid: Math.random().toString(36).slice(2),
          side: u.side, monId: 'slime', star: 1, name: '小史萊姆', icon: '💧', color: '#22d3ee',
          maxHp: 16, hp: 16, atk: 8, shield: 0, special: null,
          hitFlash: 0, recoilY: 0, wobble: 0, homeX: u.homeX, homeY: u.homeY, x: u.homeX, y: u.homeY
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
