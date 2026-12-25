// 正統 5 空 1 實彈左輪邏輯：
// - 場上最多 4 隻不同類型怪獸；重複抽到自動升星強化；滿 4 隻抽到第 5 種自動獻祭強化最弱那隻
// - 1.85 秒第一人稱「黑洞洞槍口抵近眼前」窒息開槍演出

import { state, spawnBurst, spawnShock, spawnFloat } from './state.js';
import { MONSTERS, starMult } from '../data/monsters.js';
import { SFX } from './audio.js';
import { viewport, layoutUnits } from '../ui/canvas.js';
import { setLog, showEnemyBubble, hideEnemyBubble, updateUI } from '../ui/hud.js';

let onBeginBattleCb = null;
export function setBattleStarter(fn) {
  onBeginBattleCb = fn;
}

export function spawnMonster(side, monId, star = 1, extraScale = 1) {
  const { W, H } = viewport;
  const def = MONSTERS[monId];
  const m = starMult(star) * extraScale;
  const list = side === 'mine' ? state.myUnits : state.enemyUnits;
  const hp = Math.round(def.hp * m);
  const atk = Math.round(def.atk * m);
  const shield = Math.round((def.shield || 0) * m);

  // 規則 1：同類型怪獸已存在 → 直接原地升星強化
  const existing = list.find(u => u.monId === monId);
  if (existing) {
    const addHp = Math.round(hp * 0.48);
    const addAtk = Math.round(atk * 0.48);
    existing.star = (existing.star || 1) + 1;
    existing.maxHp += addHp;
    existing.hp += addHp;
    existing.atk += addAtk;
    existing.shield += shield;
    existing.powerFlash = 1.0;
    SFX.upgrade();
    spawnBurst(existing.homeX, existing.homeY, '#fde047', 26);
    spawnShock(existing.homeX, existing.homeY, '#6ee7b7', 76);
    spawnFloat(existing.homeX, existing.homeY - 48, `★${existing.star} 共鳴升階！+${addAtk}攻`, '#fde047', 16);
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
    const addHp = Math.round(hp * 0.6);
    const addAtk = Math.round(atk * 0.6);
    weakest.star = (weakest.star || 1) + 1;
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
    name: def.name,
    icon: def.icon,
    color: def.color,
    maxHp: hp, hp, atk, shield,
    special: def.special || null,
    hitFlash: 0,
    powerFlash: 0.8,
    recoilY: 0,
    wobble: Math.random() * 6,
    homeX: W / 2, homeY: side === 'mine' ? H * 0.78 : H * 0.22,
    x: W / 2, y: side === 'mine' ? H * 0.78 : H * 0.22
  };
  list.push(u);
  layoutUnits();
  spawnBurst(u.homeX, u.homeY, def.color, 24);
  spawnShock(u.homeX, u.homeY, def.color, 64);
  return { action: 'summon', unit: u };
}

export function startRouletteRound() {
  const { W, H } = viewport;
  state.phase = 'ROULETTE';
  state.busy = false;
  state.shotSeq = null;
  state.turn = state.nextFirstTurn;
  state.myShotsThisTurn = 0;
  state.enemyShotsThisTurn = 0;
  state.myPassed = false;
  state.enemyPassed = false;

  const arr = ['live', 'blank', 'blank', 'blank', 'blank', 'blank'];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  state.chambers = arr;
  state.chamberIdx = 0;
  state.cylTargetAngle += Math.PI * 2;
  SFX.reload();

  const firstLbl = state.turn === 'mine' ? '你先手' : `${state.stageSpec.name}先手`;
  setLog(`🔄 第 ${state.roundNum} 回合裝彈（5 空 1 實）！本輪由【${firstLbl}】對自己開槍！`);
  spawnFloat(W / 2, H / 2, `🔄 5 空 1 實 · ${firstLbl}`, '#fde047', 16);
  if (state.roundNum === 1 && state.stageSpec.quotes && state.stageSpec.quotes.intro) {
    showEnemyBubble(state.stageSpec.quotes.intro, 3200);
  }
  if (state.turn === 'enemy') state.aiTimer = 1.0;
  updateUI();
}

export function pullSelfTrigger(shooter = 'mine') {
  if (state.phase !== 'ROULETTE' || state.busy || state.shotSeq) return;
  if (shooter === 'mine' && state.turn !== 'mine') return;
  if (state.chamberIdx >= 6) return;

  hideEnemyBubble();
  state.busy = true;
  const bullet = state.chambers[state.chamberIdx];

  // 第一人稱窒息特寫序列（總長 ~1.9s，完整呈現「槍口逼近 → 急轉上膛 → 擊錘拉滿死寂 → 扣板機生死瞬間」）
  state.shotSeq = {
    shooter,
    bullet,
    t: 0,
    resolved: false,
    ticksDone: 0,
    hb2Played: false,
    cockPlayed: false
  };
  SFX.heartbeat();
  setLog(shooter === 'mine'
    ? '🔫 你舉起左輪，冰冷的槍口緩緩抵向自己……'
    : `🔫 ${state.stageSpec.name}把黑鐵槍口抵住了自己的太陽穴……`);
  updateUI();
}

/** 每幀推進第一人稱「對自己開槍」特寫演出 */
export function stepShotSequence(dt) {
  const seq = state.shotSeq;
  if (!seq) return;
  seq.t += dt;

  // 0.35s ~ 0.68s：轉輪棘輪急轉音效
  if (seq.t >= 0.32 && seq.t < 0.72) {
    const targetTicks = Math.floor((seq.t - 0.32) / 0.08) + 1;
    if (targetTicks > seq.ticksDone && seq.ticksDone < 5) {
      seq.ticksDone += 1;
      SFX.spinTick();
      state.cylTargetAngle += Math.PI / 10;
    }
  }

  // 0.62s：第二次加劇心跳
  if (!seq.hb2Played && seq.t >= 0.62) {
    seq.hb2Played = true;
    SFX.heartbeat();
  }

  // 0.85s：擊錘拉滿「喀啦…」，接著刻意靜音死寂 0.45 秒直到 1.30s！
  if (!seq.cockPlayed && seq.t >= 0.85) {
    seq.cockPlayed = true;
    SFX.hammerCock();
  }

  // 1.30s：扳機落下！生死揭曉！
  if (!seq.resolved && seq.t >= 1.30) {
    seq.resolved = true;
    resolveTriggerPull(seq.shooter, seq.bullet);
  }

  // 結尾停留讓玩家看清「存活鬆一口氣」或「中彈裂屏血霧」
  const endT = seq.bullet === 'live' ? 2.25 : 1.85;
  if (seq.t >= endT) {
    const shooter = seq.shooter;
    const bullet = seq.bullet;
    state.shotSeq = null;
    state.busy = false;

    if (bullet === 'live') {
      if (onBeginBattleCb) onBeginBattleCb();
      return;
    }

    const remLive = state.chambers.slice(state.chamberIdx).filter(x => x === 'live').length;
    const remTotal = 6 - state.chamberIdx;
    if (remTotal === 0 || (remTotal === 1 && remLive === 1)) {
      setLog('🔥 只剩最後 1 顆必中實彈！雙方怪獸立刻正面開打！');
      state.nextFirstTurn = shooter === 'mine' ? 'enemy' : 'mine';
      if (onBeginBattleCb) onBeginBattleCb();
      return;
    }
    if (shooter === 'enemy') state.aiTimer = 0.9;
    updateUI();
  }
}

function resolveTriggerPull(shooter, bullet) {
  const { W, H } = viewport;
  state.chamberIdx += 1;
  state.cylTargetAngle += Math.PI / 3;

  if (bullet === 'blank') {
    SFX.dryClick();
    SFX.blank();
    state.flashColor = '#6ee7b7';
    state.flashAlpha = 0.3;
    spawnShock(W / 2, H / 2, '#6ee7b7', 120);

    if (shooter === 'mine') {
      state.stats.blanks += 1;
      const tierIdx = Math.min(2, state.myShotsThisTurn);
      state.myShotsThisTurn += 1;
      const entry = state.roster[tierIdx];
      const def = MONSTERS[entry.id];
      const res = spawnMonster('mine', entry.id, entry.star, 1);

      if (res.action === 'upgrade') {
        setLog(`⚪ 咔噠！活下來了！【${def.icon}${def.name}】共鳴升階至 ★${res.unit.star}！`);
      } else if (res.action === 'sacrifice') {
        setLog(`⚪ 咔噠！活下來了！滿 4 隻自動獻祭，強化最弱的【${res.unit.icon}${res.unit.name} ★${res.unit.star}】！`);
      } else {
        setLog(`⚪ 咔噠！呼……活下來了！深淵召喚【${def.icon} ${def.name}】！要再賭嗎？`);
      }
      spawnFloat(W / 2, H * 0.56, '⚪ 咔噠！活下來了！', '#86efac', 22);
      if (tierIdx === 2 && state.stageSpec.quotes && state.stageSpec.quotes.onPlayerTier3) {
        showEnemyBubble(state.stageSpec.quotes.onPlayerTier3, 2500);
      }
    } else {
      const tierIdx = Math.min(2, state.enemyShotsThisTurn);
      state.enemyShotsThisTurn += 1;
      const monId = state.stageSpec.roster[tierIdx];
      const def = MONSTERS[monId];
      const enemyScale = (0.85 + state.stage * 0.08) * (state.stageSpec.scale || 1);
      const res = spawnMonster('enemy', monId, 1, enemyScale);
      spawnFloat(W / 2, H * 0.42, `⚪ 咔噠！敵叫出 ${def.name}`, '#fca5a5', 18);
      if (res.action === 'upgrade' || res.action === 'sacrifice') {
        setLog(`⚪ 咔噠！${state.stageSpec.name}存活並強化了【${res.unit.icon}${res.unit.name} ★${res.unit.star}】！`);
      } else {
        setLog(`⚪ 咔噠！${state.stageSpec.name}膽子真大，叫出了【${def.icon} ${def.name}】！`);
      }
    }
  } else {
    state.stats.bangs += 1;
    SFX.bangLoud();
    state.shake = 1.25;
    state.flashColor = '#ffffff';
    state.flashAlpha = 0.95;
    state.bloodVignette = 1.0;
    spawnShock(W / 2, shooter === 'mine' ? H * 0.72 : H * 0.28, '#ef4444', 165);
    spawnBurst(W / 2, shooter === 'mine' ? H * 0.72 : H * 0.28, '#f43f5e', 56);

    state.nextFirstTurn = shooter;

    if (shooter === 'mine') {
      state.playerHp = Math.max(1, state.playerHp - 15);
      spawnMonster('mine', 'blood', 1, 1);
      if (state.enemyUnits.length === 0) {
        const eScale = (0.85 + state.stage * 0.08) * (state.stageSpec.scale || 1);
        spawnMonster('enemy', state.stageSpec.roster[0], 1, eScale);
      }
      spawnFloat(W / 2, H * 0.58, '💥 砰！！中彈 -15 HP！', '#fca5a5', 24);
      setLog('💥 砰！！實彈擊發（-15 HP）！鮮血凝結成 🩸狂暴血靈，怪獸開戰！');
      if (state.stageSpec.quotes && state.stageSpec.quotes.onPlayerBang) {
        showEnemyBubble(state.stageSpec.quotes.onPlayerBang, 2400);
      }
    } else {
      state.enemyHp = Math.max(1, state.enemyHp - 15);
      const eScale = (0.85 + state.stage * 0.08) * (state.stageSpec.scale || 1);
      spawnMonster('enemy', 'blood', 1, eScale);
      if (state.myUnits.length === 0) {
        spawnMonster('mine', state.roster[0].id, state.roster[0].star, 1);
      }
      spawnFloat(W / 2, H * 0.36, '💥 砰！！敵中彈 -15 HP！', '#fde047', 24);
      setLog(`💥 砰！！${state.stageSpec.name}自己中了實彈（-15 HP）！雙方怪獸立刻開打！`);
      if (state.stageSpec.quotes && state.stageSpec.quotes.onSelfBang) {
        showEnemyBubble(state.stageSpec.quotes.onSelfBang, 2400);
      }
    }
  }
  updateUI();
}

export function passGun(passer = 'mine') {
  if (state.phase !== 'ROULETTE' || state.busy || state.shotSeq) return;
  if (passer === 'mine' && (state.turn !== 'mine' || state.myShotsThisTurn === 0)) return;

  if (passer === 'mine') {
    state.myPassed = true;
    if (state.enemyPassed) {
      state.nextFirstTurn = 'enemy';
      setLog('⚔️ 雙方都選擇收手！召喚陣容就緒，正面開打！');
      if (onBeginBattleCb) onBeginBattleCb();
      return;
    }
    state.turn = 'enemy';
    state.aiTimer = 0.95;
    setLog(`✋ 你見好就收，把左輪遞給了【${state.stageSpec.name}】！`);
  } else {
    state.enemyPassed = true;
    if (state.myPassed) {
      state.nextFirstTurn = 'mine';
      setLog('⚔️ 雙方都選擇收手！召喚陣容就緒，正面開打！');
      if (onBeginBattleCb) onBeginBattleCb();
      return;
    }
    state.turn = 'mine';
    setLog(`✋ ${state.stageSpec.name}收手並把左輪遞回給你！換你對自己開槍！`);
  }
  updateUI();
}

export function runAiRoulette() {
  if (state.phase !== 'ROULETTE' || state.turn !== 'enemy' || state.busy || state.shotSeq) return;
  const remTotal = 6 - state.chamberIdx;
  const liveProb = remTotal > 0 ? 1 / remTotal : 1;

  if (state.enemyShotsThisTurn === 0) {
    pullSelfTrigger('enemy');
    return;
  }
  const greed = state.stageSpec.aiGreed || 0.45;
  const wantMore = state.enemyShotsThisTurn < 3 && liveProb < greed && Math.random() < 0.72;
  if (wantMore) pullSelfTrigger('enemy');
  else passGun('enemy');
}
