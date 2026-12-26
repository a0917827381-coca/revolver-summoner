// 正統 5 空 1 實彈左輪邏輯（v5.1 高壓生死博弈版）：
// - 場上最多 4 隻不同怪；重複自動升星（3★ 古神化加冕）；滿 4 隻自動獻祭強化最弱怪
// - 高壓空彈（實彈率 ≥ 50%）直接 +2 格餘燼；一般空彈 +1 格；中實彈震散 -1 格餘燼！
// - 中實彈重罰：-25 HP（孤注一擲 -40 HP）＋ 己方全隊破盾且失魂 -30% 攻 ＋ 鮮血反噬幫「對手」凝結狂暴血靈 ＋ 倖存者下輪先手！

import { state, spawnBurst, spawnShock, spawnFloat } from './state.js';
import { MONSTERS, starMult } from '../data/monsters.js';
import { EVOLVED_TITLES, getMonsterLevelMult } from '../data/evolution.js';
import { SFX } from './audio.js';
import { viewport, layoutUnits } from '../ui/canvas.js';
import { setLog, showEnemyBubble, hideEnemyBubble, updateUI } from '../ui/hud.js';
import { getBossBanter } from '../data/bossDialogue.js';

let onBeginBattleCb = null;
export function setBattleStarter(fn) {
  onBeginBattleCb = fn;
}

function getUnitDisplayName(monId, star) {
  if (star >= 3 && EVOLVED_TITLES[monId]) return EVOLVED_TITLES[monId];
  return (MONSTERS[monId] || MONSTERS.blood).name;
}

function applyShakenDebuff(units) {
  units.forEach(u => {
    u.shield = 0;
    const pen = Math.max(2, Math.round(u.atk * 0.3));
    u.atk = Math.max(1, u.atk - pen);
    u.tempAtkPenalty = (u.tempAtkPenalty || 0) + pen;
    u.shaken = true;
    u.hitFlash = 1;
    spawnBurst(u.homeX, u.homeY, '#94a3b8', 10);
  });
}

export function spawnMonster(side, monId, star = 1, extraScale = 1, bonusShield = 0, mutations = []) {
  const { W, H } = viewport;
  const def = MONSTERS[monId];
  const metaLvMult = side === 'mine' ? getMonsterLevelMult(state.meta.monLevels[monId] || 1) : 1;
  const gamblerBonus = (side === 'mine' && mutations.includes('gambler_pact') && state.usedAllInThisRound) ? 1.35 : 1;
  const m = starMult(star) * extraScale * metaLvMult * gamblerBonus;
  const list = side === 'mine' ? state.myUnits : state.enemyUnits;
  const hp = Math.round(def.hp * m);
  const atk = Math.round(def.atk * m);
  const shield = Math.round((def.shield || 0) * m) + bonusShield;

  // 規則 1：同類型怪獸已存在 → 直接原地升星強化（滿 3★ 觸發古神化加冕！）
  const existing = list.find(u => u.monId === monId && !u.phantom);
  if (existing) {
    const prevStar = existing.star || 1;
    const addHp = Math.round(hp * 0.48);
    const addAtk = Math.round(atk * 0.48);
    existing.star = prevStar + 1;
    existing.name = getUnitDisplayName(monId, existing.star);
    existing.maxHp += addHp;
    existing.hp += addHp;
    existing.atk += addAtk;
    existing.shield += shield;
    if (mutations.length > 0) {
      existing.mutations = Array.from(new Set([...(existing.mutations || []), ...mutations]));
    }
    existing.powerFlash = 1.0;
    SFX.upgrade();
    spawnBurst(existing.homeX, existing.homeY, existing.star >= 3 ? '#fbbf24' : '#fde047', 28);
    spawnShock(existing.homeX, existing.homeY, existing.star >= 3 ? '#f59e0b' : '#6ee7b7', 86);
    const crownMsg = (prevStar < 3 && existing.star >= 3)
      ? `👑 古神化覺醒！【${existing.name}】`
      : `★${existing.star} 共鳴升階！+${addAtk}攻`;
    spawnFloat(existing.homeX, existing.homeY - 48, crownMsg, '#fde047', 16);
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
    recoilY: 0,
    wobble: Math.random() * 6,
    homeX: W / 2, homeY: side === 'mine' ? H * 0.77 : H * 0.25,
    x: W / 2, y: side === 'mine' ? H * 0.77 : H * 0.25
  };
  list.push(u);
  layoutUnits();
  spawnBurst(u.homeX, u.homeY, star >= 3 ? '#fbbf24' : def.color, 26);
  spawnShock(u.homeX, u.homeY, star >= 3 ? '#f59e0b' : def.color, star >= 3 ? 84 : 64);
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
  state.allIn = false;
  state.usedAllInThisRound = false;
  state.selectedUnitUid = null;
  state.turn = state.nextFirstTurn;
  state.myShotsThisTurn = 0;
  state.enemyShotsThisTurn = 0;
  state.myPassed = false;
  state.enemyPassed = false;
  state.thermalState = 'normal';
  state.enemyThermalState = 'normal';

  const isCh2 = state.chapter === 2;
  const arr = isCh2
    ? ['live', 'live', 'blank', 'blank', 'blank', 'blank']
    : ['live', 'blank', 'blank', 'blank', 'blank', 'blank'];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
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

  const ammoLbl = isCh2 ? '4 空 2 實（雙彈清算）' : '5 空 1 實';
  const firstLbl = state.turn === 'mine' ? '你先手' : `${state.stageSpec.name}先手`;
  setLog(`🔄 第 ${state.roundNum} 回合裝彈（${ammoLbl}）！本輪由【${firstLbl}】對自己開槍！`);
  spawnFloat(W / 2, H / 2, `🔄 ${isCh2 ? '4 空 2 實' : '5 空 1 實'} · ${firstLbl}`, isCh2 ? '#7dd3fc' : '#fde047', 16);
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
  state.selectedUnitUid = null;
  state.busy = true;
  const bullet = state.chambers[state.chamberIdx];
  const remBefore = 6 - state.chamberIdx;
  const remLiveBefore = state.chambers.slice(state.chamberIdx).filter(c => c === 'live').length;
  const wasAllIn = shooter === 'mine' && state.allIn;
  if (wasAllIn) {
    state.usedAllInThisRound = true;
    state.stats.allIns = (state.stats.allIns || 0) + 1;
  }

  state.shotSeq = {
    shooter,
    bullet,
    wasAllIn,
    liveProbBefore: remBefore > 0 ? remLiveBefore / remBefore : 1,
    t: 0,
    resolved: false,
    ticksDone: 0,
    hb2Played: false,
    cockPlayed: false
  };
  SFX.heartbeat();
  setLog(shooter === 'mine'
    ? (wasAllIn ? '🔥【孤注一擲 -40血風險】你將槍口死死抵住太陽穴……' : '🔫 你舉起左輪，冰冷的槍口緩緩抵向自己……')
    : `🔫 ${state.stageSpec.name}把黑鐵槍口抵住了自己的太陽穴……`);
  updateUI();
}

export function stepShotSequence(dt) {
  const seq = state.shotSeq;
  if (!seq) return;
  seq.t += dt;

  if (seq.t >= 0.32 && seq.t < 0.72) {
    const targetTicks = Math.floor((seq.t - 0.32) / 0.08) + 1;
    if (targetTicks > seq.ticksDone && seq.ticksDone < 5) {
      seq.ticksDone += 1;
      SFX.spinTick();
      state.cylTargetAngle += Math.PI / 10;
    }
  }

  if (!seq.hb2Played && seq.t >= 0.62) {
    seq.hb2Played = true;
    SFX.heartbeat();
  }

  if (!seq.cockPlayed && seq.t >= 0.85) {
    seq.cockPlayed = true;
    SFX.hammerCock();
  }

  if (!seq.resolved && seq.t >= 1.30) {
    seq.resolved = true;
    resolveTriggerPull(seq.shooter, seq.bullet, seq.wasAllIn, seq.liveProbBefore);
  }

  const endT = seq.bullet === 'live' ? 2.25 : 1.85;
  if (seq.t >= endT) {
    const shooter = seq.shooter;
    const bullet = seq.bullet;
    state.shotSeq = null;
    state.busy = false;
    if (shooter === 'mine') state.allIn = false;

    const remLive = state.chambers.slice(state.chamberIdx).filter(x => x === 'live').length;
    const remTotal = 6 - state.chamberIdx;

    if (bullet === 'live') {
      // 第二章〈真・雙彈清算〉：先手方中第 1 顆實彈時強制交槍給對手，直到第 2 顆引爆、雙方結束或剩餘全實彈才開打！
      if (state.chapter === 2) {
        if (shooter === 'mine') state.myPassed = true;
        else state.enemyPassed = true;

        const bothDone = state.myPassed && state.enemyPassed;
        const onlyLiveLeft = remTotal === 0 || remTotal === remLive;
        if (!bothDone && remLive > 0 && !onlyLiveLeft) {
          if (shooter === 'mine') {
            state.turn = 'enemy';
            state.aiTimer = 1.05;
            setLog(`💥 第 1 顆實彈引爆！雙彈清算未結束——強制交槍給對手（剩餘 ${remTotal} 膛含 ${remLive} 實彈）！`);
          } else {
            state.turn = 'mine';
            setLog(`💥 對手踩中第 1 顆實彈！槍交到你手上（剩餘 ${remTotal} 膛還藏著第 2 顆實彈，敢開幾槍？）`);
          }
          updateUI();
          return;
        }
      }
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
    if (shooter === 'enemy') state.aiTimer = 0.9;
    updateUI();
  }
}

function resolveTriggerPull(shooter, bullet, wasAllIn, liveProbBefore) {
  const { W, H } = viewport;
  const affix = state.altarAffix ? state.altarAffix.id : null;
  state.chamberIdx += 1;
  state.cylTargetAngle += Math.PI / 3;

  if (bullet === 'blank') {
    SFX.dryClick();
    SFX.blank();
    state.flashColor = '#6ee7b7';
    state.flashAlpha = 0.3;
    spawnShock(W / 2, H / 2, '#6ee7b7', 120);

    let bonusStar = 0;
    if (wasAllIn) bonusStar += 1;
    if (affix === 'brink_grace' && liveProbBefore >= 0.5) bonusStar += 1;

    if (shooter === 'mine') {
      state.stats.blanks += 1;
      // 瀕死勇氣獎勵：實彈率 ≥ 50% 硬開空槍直接 +2 格餘燼！一般空槍 +1 格
      const isBrink = liveProbBefore >= 0.5;
      let emberGain = isBrink ? 2 : 1;
      if (affix === 'boiler_overdrive' && wasAllIn) emberGain += 1;
      state.embers = Math.min(3, state.embers + emberGain);
      if (isBrink) {
        spawnFloat(W / 2, H * 0.62, `🔥 瀕死勇氣！餘燼 +${emberGain}！`, '#fde047', 18);
      }

      const tierIdx = Math.min(2, state.myShotsThisTurn);
      const isFirstBlank = state.myShotsThisTurn === 0;
      state.myShotsThisTurn += 1;

      if (affix === 'abyss_echo' && isFirstBlank) {
        state.playerHp = Math.min(state.playerMaxHp, state.playerHp + 8);
        spawnFloat(W * 0.25, H * 0.85, '🕯️ 深淵回響 +8 HP', '#86efac', 14);
      }

      let bonusShield = (affix === 'iron_oath' && tierIdx === 1) ? 14 : 0;
      if (affix === 'ice_mirror_car' && isFirstBlank) bonusShield += 16;
      if (state.chapter === 2 && tierIdx >= 1) bonusShield += 15; // 雙彈高風險空彈獎勵
      const entry = state.roster[tierIdx];
      const def = MONSTERS[entry.id];
      const res = spawnMonster('mine', entry.id, entry.star + bonusStar, 1, bonusShield, entry.mutations || []);

      // 🔥 第二章極寒列車：連開 2 槍以上空彈觸發「灼熱過載 +25% 攻」！
      if (state.chapter === 2 && state.myShotsThisTurn >= 2 && state.thermalState !== 'overheat') {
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

      const extraTag = bonusStar > 0 ? `（🔥賭命加成 +${bonusStar}★！）` : '';
      const emberTag = isBrink ? `餘燼 +2 (${state.embers}/3)` : `餘燼 ${state.embers}/3`;
      if (res.action === 'upgrade') {
        setLog(`⚪ 咔噠！存活！【${res.unit.name}】升階至 ★${res.unit.star}${extraTag}（${emberTag}）`);
      } else if (res.action === 'sacrifice') {
        setLog(`⚪ 咔噠！存活！滿 4 隻獻祭強化【${res.unit.name} ★${res.unit.star}】！（${emberTag}）`);
      } else {
        setLog(`⚪ 咔噠！呼……活下來了！召喚【${def.icon} ${res.unit.name}】${extraTag}（${emberTag}）`);
      }
      if ((res.unit?.star || 1) >= 3) {
        const crownLine = getBossBanter(state.chapter, state.stage, 'playerCrown');
        if (crownLine) showEnemyBubble(crownLine, 3000);
      } else if (isBrink || wasAllIn) {
        const brinkLine = getBossBanter(state.chapter, state.stage, 'brinkBlank');
        if (brinkLine) showEnemyBubble(brinkLine, 2900);
      } else if (tierIdx === 2 && state.stageSpec.quotes?.onPlayerTier3) {
        showEnemyBubble(state.stageSpec.quotes.onPlayerTier3, 2800);
      }
    } else {
      const tierIdx = Math.min(2, state.enemyShotsThisTurn);
      const isFirstBlank = state.enemyShotsThisTurn === 0;
      state.enemyShotsThisTurn += 1;

      if (affix === 'abyss_echo' && isFirstBlank) {
        state.enemyHp = Math.min(state.enemyMaxHp, state.enemyHp + 8);
        spawnFloat(W * 0.75, H * 0.16, '🕯️ 深淵回響 +8 HP', '#fca5a5', 14);
      }

      let bonusShield = (affix === 'iron_oath' && tierIdx === 1) ? 14 : 0;
      if (affix === 'ice_mirror_car' && isFirstBlank) bonusShield += 16;
      if (state.chapter === 2 && tierIdx >= 1) bonusShield += 15;
      const monId = state.stageSpec.roster[tierIdx];
      const def = MONSTERS[monId];
      const res = spawnMonster('enemy', monId, 1 + bonusStar, state.stageSpec.scale || 1, bonusShield);
      if (state.chapter === 2 && state.enemyShotsThisTurn >= 2 && state.enemyThermalState !== 'overheat') {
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
      setLog(res.action === 'upgrade'
        ? `⚪ 對手空彈存活！【${res.unit.name}】升階至 ★${res.unit.star}！`
        : res.action === 'sacrifice'
          ? `⚪ 對手滿 4 隻怪，獻祭強化【${res.unit.name} ★${res.unit.star}】！`
          : `⚪ 對手開出空彈！召喚了【${def.icon} ${res.unit.name}】！`);
    }
  } else {
    // 💥 實彈重懲（方案 B：克蘇魯血祭反噬！）
    SFX.bangLoud();
    state.flashColor = '#ef4444';
    state.flashAlpha = 0.82;
    state.bloodVignette = 1.0;
    state.shake = 1.25;
    spawnBurst(W / 2, H / 2, '#ef4444', 56);
    spawnBurst(W / 2, H / 2, '#fef08a', 26);
    spawnShock(W / 2, H / 2, '#ef4444', 190);

    const bloodMult = affix === 'blood_moon' ? 1.8 : 1.0;
    const bloodTalentMult = 1 + (state.meta.talents.blood_lord || 0) * 0.25;

    if (shooter === 'mine') {
      state.stats.bangs += 1;
      const lostEmber = state.embers > 0 ? 1 : 0;
      state.embers = Math.max(0, state.embers - 1);
      const selfDmg = wasAllIn ? 40 : 25;
      state.playerHp = Math.max(1, state.playerHp - selfDmg);
      // 倖存者下輪先手！
      state.nextFirstTurn = 'enemy';
      // 我方場上怪全體破盾＋失魂 -30% 攻！
      applyShakenDebuff(state.myUnits);
      // 鮮血被祭壇吸收 → 反噬幫「對手」凝結狂暴血靈！
      const res = spawnMonster('enemy', 'blood', 1, (state.stageSpec.scale || 1) * bloodMult);
      spawnFloat(W / 2, H * 0.68, `💥 爆頭重傷 -${selfDmg} HP${lostEmber ? ' · 餘燼 -1' : ''}！`, '#fca5a5', 18);
      spawnFloat(W / 2, H * 0.22, '🩸 鮮血反噬！敵方獲得血靈！', '#f87171', 16);
      setLog(res.action === 'summon'
        ? `💥 砰！！你重傷 -${selfDmg} HP、我軍失魂 -30% 攻，鮮血竟反噬幫對手招出【🩸 狂暴血靈】！`
        : `💥 砰！！你重傷 -${selfDmg} HP、我軍失魂 -30% 攻，鮮血反噬強化了敵方【${res.unit.name} ★${res.unit.star}】！`);
      const pBangLine = getBossBanter(state.chapter, state.stage, 'playerBang') || state.stageSpec.quotes?.onPlayerBang;
      if (pBangLine) showEnemyBubble(pBangLine, 3000);
    } else {
      state.enemyHp = Math.max(1, state.enemyHp - 25);
      // 你是倖存者 → 下輪你先手！
      state.nextFirstTurn = 'mine';
      // 敵方場上怪全體破盾＋失魂 -30% 攻！
      applyShakenDebuff(state.enemyUnits);
      // 對手鮮血被祭壇吸收 → 反噬為「你」凝結狂暴血靈（吃血靈契約天賦加成！）
      const res = spawnMonster('mine', 'blood', 1, bloodMult * bloodTalentMult);
      spawnFloat(W / 2, H * 0.28, '💥 對手中實彈 -25 HP · 敵軍失魂！', '#fde047', 18);
      spawnFloat(W / 2, H * 0.72, '🩸 鮮血反噬！你獲得狂暴血靈！', '#6ee7b7', 16);
      setLog(res.action === 'summon'
        ? '💥 砰！！對手中實彈重傷 -25 HP、敵軍失魂 -30% 攻，鮮血反噬為你凝出【🩸 狂暴血靈】！'
        : `💥 砰！！對手中實彈重傷 -25 HP、敵軍失魂 -30% 攻，鮮血反噬強化了你的【${res.unit.name} ★${res.unit.star}】！`);
      const eBangLine = getBossBanter(state.chapter, state.stage, 'enemyBang') || state.stageSpec.quotes?.onSelfBang;
      if (eBangLine) showEnemyBubble(eBangLine, 3000);
    }
  }
  updateUI();
}

export function passGun(who = 'mine') {
  if (state.phase !== 'ROULETTE' || state.busy || state.shotSeq) return;
  const { W, H } = viewport;
  if (who === 'mine') {
    if (state.turn !== 'mine' || state.myShotsThisTurn === 0) return;
    if (state.chapter === 2 && state.myShotsThisTurn === 1 && state.thermalState === 'normal') {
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
    state.aiTimer = 0.85;
    setLog(`✋ 你把左輪遞給了【${state.stageSpec.name}】，看對手敢不敢繼續賭！`);
  } else {
    if (state.chapter === 2 && state.enemyShotsThisTurn === 1 && state.enemyThermalState === 'normal') {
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
    setLog(`✋ ${state.stageSpec.name} 見好就收把槍遞給你！輪到你決定開幾槍！`);
    const passLine = getBossBanter(state.chapter, state.stage, 'enemyPass');
    if (passLine) showEnemyBubble(passLine, 2600);
  }
  updateUI();
}

export function runAiRoulette() {
  if (state.phase !== 'ROULETTE' || state.turn !== 'enemy' || state.busy || state.shotSeq) return;
  if (state.enemyShotsThisTurn === 0) {
    pullSelfTrigger('enemy');
    return;
  }
  const remTotal = 6 - state.chamberIdx;
  const liveProb = remTotal > 0 ? 1 / remTotal : 1;
  const greed = state.stageSpec.aiGreed || 0.45;
  const wantMore = state.enemyShotsThisTurn < 3 && (liveProb < 0.25 || (liveProb < 0.4 && Math.random() < greed));
  if (wantMore) pullSelfTrigger('enemy');
  else passGun('enemy');
}
