// 正統 5 空 1 實彈左輪邏輯（只能對自己開槍、零作弊、血祭召喚與 AI 決策）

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

  if (list.length >= 4) {
    const ally = list[0];
    ally.maxHp += Math.round(hp * 0.55);
    ally.hp += Math.round(hp * 0.55);
    ally.atk += Math.round(atk * 0.55);
    ally.shield += shield;
    spawnBurst(ally.homeX, ally.homeY, def.color, 16);
    spawnFloat(ally.homeX, ally.homeY - 26, `⬆️ 滿編強化 +${Math.round(atk * 0.55)}攻`, '#fde047', 13);
    return;
  }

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
    recoilY: 0,
    wobble: Math.random() * 6,
    homeX: W / 2, homeY: side === 'mine' ? H * 0.76 : H * 0.24,
    x: W / 2, y: side === 'mine' ? H * 0.76 : H * 0.24
  };
  list.push(u);
  layoutUnits();
  spawnBurst(u.homeX, u.homeY, def.color, 18);
  spawnShock(u.homeX, u.homeY, def.color, 50);
}

export function startRouletteRound() {
  const { W, H } = viewport;
  state.phase = 'ROULETTE';
  state.busy = false;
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
  spawnFloat(W / 2, H / 2, `🔄 5 空 1 實 · ${firstLbl}`, '#fde047', 15);
  if (state.roundNum === 1 && state.stageSpec.quotes && state.stageSpec.quotes.intro) {
    showEnemyBubble(state.stageSpec.quotes.intro, 3200);
  }
  if (state.turn === 'enemy') state.aiTimer = 1.0;
  updateUI();
}

export function pullSelfTrigger(shooter = 'mine') {
  if (state.phase !== 'ROULETTE' || state.busy) return;
  if (shooter === 'mine' && state.turn !== 'mine') return;
  if (state.chamberIdx >= 6) return;

  const { W, H } = viewport;
  hideEnemyBubble();
  state.busy = true;
  const bullet = state.chambers[state.chamberIdx];
  state.chamberIdx += 1;
  state.cylTargetAngle += Math.PI / 3;

  if (bullet === 'blank') {
    SFX.blank();
    spawnShock(W / 2, H / 2, '#94a3b8', 60);

    if (shooter === 'mine') {
      state.stats.blanks += 1;
      const tierIdx = Math.min(2, state.myShotsThisTurn);
      state.myShotsThisTurn += 1;
      const entry = state.roster[tierIdx];
      const def = MONSTERS[entry.id];
      spawnMonster('mine', entry.id, entry.star, 1);
      spawnFloat(W / 2, H * 0.62, `⚪ 咔噠！召喚 ${def.icon}${def.name}`, '#86efac', 16);
      setLog(`⚪ 咔噠！勇氣過關！召喚【${def.icon} ${def.name}】！要再賭下一槍還是交槍？`);
      if (tierIdx === 2 && state.stageSpec.quotes && state.stageSpec.quotes.onPlayerTier3) {
        showEnemyBubble(state.stageSpec.quotes.onPlayerTier3, 2500);
      }
    } else {
      const tierIdx = Math.min(2, state.enemyShotsThisTurn);
      state.enemyShotsThisTurn += 1;
      const monId = state.stageSpec.roster[tierIdx];
      const def = MONSTERS[monId];
      const enemyScale = (0.85 + state.stage * 0.08) * (state.stageSpec.scale || 1);
      spawnMonster('enemy', monId, 1, enemyScale);
      spawnFloat(W / 2, H * 0.36, `⚪ 咔噠！敵召喚 ${def.icon}${def.name}`, '#fca5a5', 16);
      setLog(`⚪ 咔噠！${state.stageSpec.name}膽子真大，叫出了【${def.icon} ${def.name}】！`);
    }

    updateUI();
    setTimeout(() => {
      state.busy = false;
      const remLive = state.chambers.slice(state.chamberIdx).filter(x => x === 'live').length;
      const remTotal = 6 - state.chamberIdx;
      if (remTotal === 0 || (remTotal === 1 && remLive === 1)) {
        setLog('🔥 只剩最後 1 顆必中實彈！雙方怪獸立刻正面開打！');
        state.nextFirstTurn = shooter === 'mine' ? 'enemy' : 'mine';
        if (onBeginBattleCb) onBeginBattleCb();
        return;
      }
      if (shooter === 'enemy') state.aiTimer = 0.95;
      updateUI();
    }, 560);
  } else {
    state.stats.bangs += 1;
    SFX.bang();
    state.shake = 0.65;
    state.flashColor = '#ef4444';
    state.flashAlpha = 0.55;
    spawnShock(W / 2, shooter === 'mine' ? H * 0.78 : H * 0.22, '#ef4444', 110);
    spawnBurst(W / 2, shooter === 'mine' ? H * 0.78 : H * 0.22, '#f43f5e', 36);

    state.nextFirstTurn = shooter;

    if (shooter === 'mine') {
      state.playerHp = Math.max(1, state.playerHp - 15);
      spawnMonster('mine', 'blood', 1, 1);
      if (state.enemyUnits.length === 0) {
        const eScale = (0.85 + state.stage * 0.08) * (state.stageSpec.scale || 1);
        spawnMonster('enemy', state.stageSpec.roster[0], 1, eScale);
      }
      spawnFloat(W / 2, H * 0.72, '💥 砰！-15血 · 🩸血祭狂靈！', '#fca5a5', 17);
      setLog('💥 砰！你中了實彈（-15 HP）並血祭出 🩸狂暴血靈！怪獸立刻正面開打！');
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
      spawnFloat(W / 2, H * 0.28, '💥 砰！敵中彈 -15血 · 🩸血祭！', '#fde047', 17);
      setLog(`💥 砰！！${state.stageSpec.name}自己中了實彈（-15 HP）！雙方怪獸立刻開打！`);
      if (state.stageSpec.quotes && state.stageSpec.quotes.onSelfBang) {
        showEnemyBubble(state.stageSpec.quotes.onSelfBang, 2400);
      }
    }

    updateUI();
    setTimeout(() => {
      state.busy = false;
      if (onBeginBattleCb) onBeginBattleCb();
    }, 820);
  }
}

export function passGun(passer = 'mine') {
  if (state.phase !== 'ROULETTE' || state.busy) return;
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
  if (state.phase !== 'ROULETTE' || state.turn !== 'enemy' || state.busy) return;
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
