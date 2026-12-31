import { hasEquippedTitle } from './data/titles.js?v=24.2';
import { getLoopConfig, getLoopPrologueScene, getLoopBossIntroLine } from './data/reincarnation.js?v=24.2';
// 主程式入口：克蘇魯儀式圖檔預載、鎮魂培育室、祭壇異變、點擊布陣／集火、開戰前古神禁術與主迴圈

import { state, isSnipeUnlocked, isSoulLinkUnlocked, isSoulLinkReady, isBlindEjectUnlocked, isChapterUnlocked, getHighestUnlockedChapter, spawnFloat, loadBestStage, saveMeta, getMaxUnlockedStage, saveRunProgress, loadRunProgress, clearRunProgress, hasSeenStory, markStorySeen } from './core/state.js?v=24.2';
import { getChapter } from './data/chapters/index.js?v=24.2';
import { drawRandomCommands } from './data/commands.js?v=24.2';
import { getBossBanter } from './data/bossDialogue.js?v=24.2';
import { SFX, toggleSound, unlockAudio } from './core/audio.js?v=24.2';
import { initCanvas, drawCanvas, handleCanvasTap, setCanvasQteHandlers, viewport } from './ui/canvas.js?v=24.2';
import { preloadAllMonsterAssets } from './ui/skeleton.js?v=24.2';
import { openSanctum, closeSanctum } from './ui/sanctum.js?v=24.2';
import { ICONS } from './ui/icons.js?v=24.2';
import {
  el,
  setLog,
  showStatusBanner,
  hideOverlay,
  showStoryCard,
  showEnemyBubble,
  showCommandPicker,
  closeCommandPicker,
  updateUI
} from './ui/hud.js?v=24.2';
import {
  setBattleStarter,
  setStageEndChecker,
  startRouletteRound,
  spawnMonster,
  pullSelfTrigger,
  shootEnemyTrigger,
  triggerHeartbeatQte,
  fastForwardEnemyShot,
  stepShotSequence,
  passGun,
  runAiRoulette,
  canBlindEject,
  blindEjectTrigger,
  summonOldGodTrigger
} from './core/roulette.js?v=24.2';
import { setBattleCallbacks, beginBattle, stepBattle, checkStageEnd, finalizeStageEnd, triggerFinisherShatter, resolveSnipeTarget, executeSnipeShot, triggerBattleBlock } from './core/battle.js?v=24.2';
import { skipChapterTutorial, resetAllTutorials, markTutStepDone } from './core/tutorial.js?v=24.2';

let animId = null;
let lastTs = 0;

function enterPreBattleOrFight() {
  if (state.embers >= 3) {
    state.phase = 'PRE_BATTLE';
    state.triggerGuardUntil = Math.max(state.triggerGuardUntil || 0, performance.now() + 450);
    state.busy = false;
    state.allIn = false;
    state.selectedUnitUid = null;
    SFX.cast();
    showStatusBanner('👁️ 瀕死灰燼已滿！', '可先選 1 項古神禁術，或按右鈕直接開戰', 'gold', 2400);
    updateUI();
    return;
  }
  beginBattle();
}

function startStage() {
  hideOverlay();
  closeCommandPicker();
  closeSanctum();
  const chCfg = getChapter(state.chapter);
  const stageList = chCfg.stages;
  const affixList = chCfg.affixes;
  const loopCfg = getLoopConfig(state.meta.loop || 0);
  const isEndless = state.stage > stageList.length;
  const idx = isEndless ? ((state.stage - 1) % stageList.length) : (state.stage - 1);
  const baseScale = isEndless ? Math.pow(1.25, state.stage - stageList.length) : 1;
  const scale = Number((baseScale * (loopCfg.enemyScale || 1)).toFixed(3));
  const base = stageList[idx];

  state.stageSpec = {
    ...base,
    scale,
    name: isEndless ? `深淵・${base.name} +${state.stage - stageList.length}` : base.name,
    hp: Math.round(base.hp * scale)
  };
  state.altarAffix = affixList[Math.floor(Math.random() * affixList.length)];
  state.enemyMaxHp = state.stageSpec.hp;
  state.enemyHp = state.stageSpec.hp;
  state.myUnits = [];
  state.enemyUnits = [];
  state.slashes = [];
  state.projectiles = [];
  state.beams = [];
  state.afterimages = [];
  state.shieldBursts = [];
  state.debris = [];
  state.groundCracks = [];
  state.ultimateFx = [];
  state.summonRituals = [];
  state.aceCutIn = null;
  state.allIn = false;
  state.selectedUnitUid = null;
  state.focusEnemyUid = null;
  state.snipe = null;
  state.stageEndPending = null;
  state.stageParries = 0;
  state.stageShieldBreaks = 0;
  state.stageSnipeHits = 0;
  state.stageFirstBlankTriggered = false;
  state.stageFirstEjectHealDone = false;
  state.stageUndyingUsed = false;
  state.enemyEmbers = 0;
  state.enemyBlockCharges = 0;
  state.stageMonsterDeaths = 0;
  const dualBonus = hasEquippedTitle(state.meta, 'dual_ending') ? 1 : 0;
  state.embers = Math.min(3, Math.max(state.embers, (state.meta.talents.ember_soul || 0) + dualBonus));
  state.bossPanicTriggered = false;
  state.bossPhase2Triggered = false;
  state.ch4JellyRefillCount = 0;
  state.ch4SeraphSaved = false;
  state.ch4ReaperCleaveRound = 0;
  state.oldGod = null;
  if (state.altarAffix?.id === 'divine_echo') {
    state.oldGodCharge = Math.min(4, (state.oldGodCharge || 0) + 2);
  }
  if (state.altarAffix?.id === 'ember_ascension') {
    state.embers = Math.min(3, (state.embers || 0) + 1);
  }
  state.stageStartSnapshot = {
    chapter: state.chapter,
    stage: state.stage,
    embers: state.embers,
    playerMaxHp: state.playerMaxHp,
    playerHp: state.playerHp,
    roster: state.roster.map(r => ({ id: r.id, star: r.star, mutations: [...(r.mutations || [])] }))
  };
  state.selectedStartStage = Math.min(getMaxUnlockedStage(state.chapter), Math.max(1, state.stage || 1));
  state.roundNum = 1;
  state.nextFirstTurn = 'mine';
  saveRunProgress();
  startRouletteRound();
  if (state.chapter === 1 && state.stage === 1 && !state.meta.seenQuickHelp && el.helpModal) {
    state.meta.seenQuickHelp = true;
    saveMeta();
    setTimeout(() => {
      if (state.phase === 'ROULETTE' && el.helpModal) {
        el.helpModal.classList.add('open');
      }
    }, 180);
  }
  if (state.chapter >= 5 && state.stageSpec?.roster?.length) {
    const vanguardId = state.stageSpec.roster[0];
    const vanguardStar = (state.stage || 1) >= 4 ? 2 : 1;
    spawnMonster('enemy', vanguardId, vanguardStar, state.stageSpec.scale || 1, 12);
    setLog(`⚔️ 最高席威壓：敵方先鋒 ${vanguardStar}★ 護衛已列陣迎戰！`);
    updateUI();
  } else if (loopCfg.enemyOpeningGuard && (state.stage === 3 || state.stage === 6) && state.stageSpec?.roster?.length) {
    const vanguardId = state.stageSpec.roster[0];
    const vanguardStar = state.stage === 6 ? 2 : 1;
    spawnMonster('enemy', vanguardId, vanguardStar, state.stageSpec.scale || 1, 10);
    setLog(`↻ ${loopCfg.roundNumLabel}威壓：敵方先鋒 ${vanguardStar}★ 護衛已開場列陣！`);
    updateUI();
  }
  if (loopCfg.loop >= 1 && state.stage === 6) {
    const bossLine = getLoopBossIntroLine(state.chapter, loopCfg.loop);
    if (bossLine) {
      setTimeout(() => {
        if (state.phase === 'ROULETTE') showEnemyBubble(bossLine, 3600);
      }, 420);
    }
  }
  if (state.nextStagePenalty === 'enemy_ghost') {
    state.nextStagePenalty = null;
    spawnMonster('enemy', 'blood', 1, (state.stageSpec.scale || 1) * 0.7);
    setLog('🩸 上戰收下的血籌碼招來怨念！敵方開局多出 1 隻殘影血靈！');
    updateUI();
  }
}

function resumeSavedRun() {
  const saved = loadRunProgress();
  if (!saved) { initGame(false); return; }
  closeSanctum();
  state.chapter = saved.chapter;
  state.stage = saved.stage;
  state.clearedMain = !!saved.clearedMain;
  state.playerMaxHp = saved.playerMaxHp;
  state.playerHp = Math.min(saved.playerMaxHp, saved.playerHp);
  state.embers = saved.embers || 0;
  state.roster = saved.roster.map(r => ({ id: r.id, star: r.star, mutations: [...(r.mutations || [])] }));
  state.stats = { ...saved.stats };
  state.seenEvents = [...(saved.seenEvents || [])];
  state.nextStagePenalty = saved.nextStagePenalty || null;
  state.nextStageBuff = saved.nextStageBuff || null;
  state.allIn = false;
  state.bossPanicTriggered = false;
  startStage();
  setLog(`▶ 已接續：${getChapter(state.chapter).label} 第 ${state.stage} 戰`);
}

function initGame(skipPrologue = false, startStageNum = 1) {
  closeSanctum();
  clearRunProgress();
  const maxAllowed = getMaxUnlockedStage(state.chapter);
  const clampedStage = Math.min(maxAllowed, Math.max(1, Math.floor(Number(startStageNum) || 1)));
  state.stage = clampedStage;
  state.selectedStartStage = clampedStage;
  state.clearedMain = false;
  state.battleWeakpoint = null;
  state.weakpointCooldown = 0;
  state.snipe = null;
  state.stageEndPending = null;
  const bonusHp = (state.meta.talents.vitality || 0) * 15;
  const savedProEmber = (() => {
    try { return Number(localStorage.getItem(`rs_pro_ember_ch${state.chapter}`) || 0) || 0; } catch { return 0; }
  })();
  state.prologueEmberBonus = savedProEmber;
  state.playerMaxHp = 120 + bonusHp;
  state.playerHp = state.playerMaxHp;
  const chCfg = getChapter(state.chapter);
  const proKey = chCfg.story.prologueKey;
  state.runForbiddenOffered = false;
  state.runForbiddenEquipped = false;
  state.runSelfBangs = 0;
  const dualRunBonus = hasEquippedTitle(state.meta, 'dual_ending') ? 1 : 0;
  state.embers = Math.min(3, (state.meta.talents.ember_soul || 0) + dualRunBonus + (hasSeenStory(proKey) ? savedProEmber : 0));
  state.allIn = false;
  state.roster = state.meta.loadout.map(id => ({ id, star: 1, mutations: [] }));
  state.stats = { wins: 0, blanks: 0, bangs: 0, allIns: 0 };
  state.seenEvents = [];
  state.bossPanicTriggered = false;
  state.nextStagePenalty = null;
  state.nextStageBuff = null;

  // 跳關起點保底補給：避免從中後段直接開打缺少祭壇血量與異變器官
  if (clampedStage > 1) {
    const jumpHp = clampedStage >= 4 ? 30 : 15;
    state.playerMaxHp += jumpHp;
    state.playerHp = state.playerMaxHp;
    const supplyMuts = chCfg.jumpStartSupplyMuts;
    if (state.roster[0] && !state.roster[0].mutations.includes(supplyMuts[0])) {
      state.roster[0].mutations.push(supplyMuts[0]);
    }
    if (clampedStage >= 4) {
      if (state.roster[0]) state.roster[0].star = Math.max(state.roster[0].star || 1, 2);
      if (state.roster[1] && !state.roster[1].mutations.includes(supplyMuts[1])) {
        state.roster[1].mutations.push(supplyMuts[1]);
      }
    }
  }

  const curLoop = state.meta.loop || 0;
  if (!skipPrologue && curLoop >= 1 && state.chapter === 1 && clampedStage === 1 && (state.meta.seenLoopPrologueFor || 0) < curLoop) {
    state.meta.seenLoopPrologueFor = curLoop;
    saveMeta();
    const loopScene = getLoopPrologueScene(curLoop, state.meta.unlockedEndings || []);
    state.stageSpec = chCfg.stages[0];
    state.enemyMaxHp = Math.round(state.stageSpec.hp * (getLoopConfig(curLoop).enemyScale || 1));
    state.enemyHp = state.enemyMaxHp;
    state.phase = 'PROLOGUE';
    updateUI();
    showStoryCard(loopScene, () => {
      startStage();
    });
    return;
  }

  const proScene = chCfg.story.scenes[proKey];
  if (skipPrologue || clampedStage > 1 || !proScene || hasSeenStory(proKey)) {
    startStage();
    if (clampedStage > 1) {
      setLog(`⚡ 跳關補給生效：最大血量 +${clampedStage >= 4 ? 30 : 15}，已自動配發異變器官${clampedStage >= 4 ? '與 2★ 先鋒' : ''}！`, 3400);
    }
  } else {
    markStorySeen(proKey);
    state.stageSpec = chCfg.stages[0];
    state.enemyMaxHp = state.stageSpec.hp;
    state.enemyHp = state.enemyMaxHp;
    state.phase = 'PROLOGUE';
    updateUI();
    showStoryCard(proScene, () => {
      const gained = Math.max(0, state.embers - (state.meta.talents.ember_soul || 0));
      state.prologueEmberBonus = gained;
      try { localStorage.setItem(`rs_pro_ember_ch${state.chapter}`, String(gained)); } catch {}
      startStage();
    });
  }
}

function retryCurrentStage() {
  const snap = state.stageStartSnapshot;
  if (snap && snap.chapter === state.chapter && snap.stage === state.stage) {
    closeSanctum();
    hideOverlay();
    state.clearedMain = false;
    state.battleWeakpoint = null;
    state.weakpointCooldown = 0;
    state.snipe = null;
    state.stageEndPending = null;
    state.playerMaxHp = Math.max(snap.playerMaxHp, 120 + (state.meta.talents.vitality || 0) * 15);
    state.playerHp = state.playerMaxHp;
    const proBonus = state.prologueEmberBonus || (() => {
      try { return Number(localStorage.getItem(`rs_pro_ember_ch${state.chapter}`) || 0) || 0; } catch { return 0; }
    })();
    state.embers = Math.min(3, Math.max(snap.embers || 0, (state.meta.talents.ember_soul || 0) + proBonus));
    state.roster = snap.roster.map(r => ({ id: r.id, star: r.star, mutations: [...(r.mutations || [])] }));
    state.allIn = false;
    state.bossPanicTriggered = false;
    state.bossPhase2Triggered = false;
    state.nextStagePenalty = null;
    state.nextStageBuff = null;
    startStage();
    return;
  }
  initGame(true, state.stage);
}

function openSanctumScreen(allowResume = false) {
  const prevPhase = state.phase;
  hideOverlay();
  closeCommandPicker();
  if (allowResume && (prevPhase === 'ROULETTE' || prevPhase === 'PRE_BATTLE')) {
    openSanctum(
      (st = 1) => initGame(false, st),
      () => {
        state.phase = prevPhase;
        updateUI();
      },
      { tab: 'campaign', isLiveResume: true }
    );
  } else {
    openSanctum(
      (st = 1) => initGame(false, st),
      loadRunProgress() ? () => resumeSavedRun() : null,
      { tab: 'campaign', isLiveResume: false }
    );
  }
}

function loop(ts) {
  const rawDt = Math.min(0.05, (ts - lastTs) / 1000 || 0.016);
  lastTs = ts;

  let dt = rawDt;
  if (state.phase === 'FINISHING' && state.stageEndPending) {
    const pend = state.stageEndPending;
    pend.elapsed = (pend.elapsed || 0) + rawDt;

    // 階段一a：命中頓點 0.42s 短慢動作 (0.28x)；之後立即恢復 1.0x 原速完整演完大絕與收招！
    if (pend.elapsed < pend.slowDur) {
      dt = rawDt * 0.28;
    } else {
      dt = rawDt;
      if (!pend.shattered) {
        triggerFinisherShatter();
      }
    }

    // 推進最後一擊的怪獸收招動畫並平順歸位
    const fa = state.activeAnim;
    if (fa && fa.stage === 'finisher_strike') {
      fa.timer -= dt;
      if (fa.timer <= 0 && fa.unit) {
        fa.stage = 'finisher_return';
        fa.dur = 0.26;
        fa.timer = 0.26;
      }
    } else if (fa && fa.stage === 'finisher_return' && fa.unit) {
      fa.timer -= rawDt;
      const rp = Math.max(0, Math.min(1, 1 - fa.timer / Math.max(0.01, fa.dur)));
      fa.unit.x += (fa.unit.homeX - fa.unit.x) * Math.min(1, rp * 0.45 + 0.12);
      fa.unit.y += (fa.unit.homeY - fa.unit.y) * Math.min(1, rp * 0.45 + 0.12);
      if (fa.timer <= 0) {
        fa.unit.x = fa.unit.homeX;
        fa.unit.y = fa.unit.homeY;
        state.activeAnim = null;
      }
    }

    // 等最後一招動畫＋場上大絕特效全部演完（或滿 1.85s 上限），才開始 0.85s 乾淨餘韻緩衝
    const vfxDone = !state.activeAnim && (!state.ultimateFx || state.ultimateFx.length === 0);
    if (!pend.inBuffer && ((pend.elapsed >= pend.slowDur + 0.35 && vfxDone) || pend.elapsed >= 1.85)) {
      pend.inBuffer = true;
      pend.bufferLeft = pend.bufferDur || 0.85;
      if (state.activeAnim && state.activeAnim.unit) {
        state.activeAnim.unit.x = state.activeAnim.unit.homeX;
        state.activeAnim.unit.y = state.activeAnim.unit.homeY;
        state.activeAnim = null;
      }
    }
    if (pend.inBuffer) {
      pend.bufferLeft -= rawDt;
      pend.timer = Math.max(0, pend.bufferLeft);
      if (pend.bufferLeft <= 0) {
        const outcome = pend.outcome;
        finalizeStageEnd(outcome);
      }
    } else {
      pend.timer = Math.max(0.1, pend.maxTimer - pend.elapsed);
    }
  } else if (state.phase === 'BATTLE' && state.snipe?.active) {
    dt = rawDt * 0.04;
    if (!state.snipe.inCancelZone) {
      state.snipe.timer -= rawDt;
      if (state.snipe.timer <= 0) {
        state.snipe = null;
        SFX.dryClick();
        updateUI();
      }
    }
  } else if (
    state.phase === 'BATTLE' &&
    state.activeAnim?.blockQte?.active &&
    (state.activeAnim.stage === 'windup' || state.activeAnim.stage === 'lunge' || state.activeAnim.stage === 'cast')
  ) {
    // 僅在等待玩家格擋期間套用滑順的 0.72x 慢動作（按下格擋立刻恢復原速撞盾，絕不卡頓）
    dt = rawDt * 0.72;
  }

  if (state.shake > 0) state.shake = Math.max(0, state.shake - rawDt * 1.4);
  if (state.flashAlpha > 0) state.flashAlpha = Math.max(0, state.flashAlpha - rawDt * 2.2);
  if (state.bloodVignette > 0) state.bloodVignette = Math.max(0, state.bloodVignette - rawDt * 0.75);
  [state.playerSummonerAnim, state.enemySummonerAnim].forEach(sa => {
    if (!sa) return;
    if (sa.hitFlash > 0) sa.hitFlash = Math.max(0, sa.hitFlash - rawDt * 2.8);
    if (sa.recoil > 0) sa.recoil = Math.max(0, sa.recoil - rawDt * 3.0);
    if (sa.castGlow > 0) sa.castGlow = Math.max(0, sa.castGlow - rawDt * 2.2);
    if (sa.lunge > 0) sa.lunge = Math.max(0, sa.lunge - rawDt * 3.2);
    if (sa.shake > 0) sa.shake = Math.max(0, sa.shake - rawDt * 3.6);
  });
  state.cylAngle += (state.cylTargetAngle - state.cylAngle) * Math.min(1, rawDt * 11);

  const overlayPaused = Boolean(
    (el.overlay && el.overlay.classList.contains('show')) ||
    document.getElementById('sanctumOverlay')?.classList.contains('show') ||
    (el.helpModal && el.helpModal.classList.contains('open'))
  );
  if (overlayPaused) {
    // 祭壇／劇情／事件／主大廳開啟時完全暫停戰局推進
  } else if (state.shotSeq || state.pendingCounterShot) {
    stepShotSequence(dt);
  } else if (state.phase === 'ROULETTE' && state.turn === 'enemy' && !state.busy && state.aiTimer > 0) {
    state.aiTimer -= dt;
    if (state.aiTimer <= 0) runAiRoulette();
  } else if (state.phase === 'BATTLE') {
    try {
      stepBattle(dt);
    } catch (err) {
      console.error('[RevolverSummoner] stepBattle error:', err);
      state.activeAnim = null;
      updateUI();
    }
  } else {
    [...state.myUnits, ...state.enemyUnits].forEach(u => {
      u.wobble += dt * 1.15;
      u.hitFlash = Math.max(0, (u.hitFlash || 0) - dt * 3);
      u.spawnPop = Math.max(0, (u.spawnPop || 0) - dt * 2.4);
      u.powerFlash = Math.max(0, (u.powerFlash || 0) - dt * 2.2);
    });
  }

  state.shockwaves = state.shockwaves.filter(s => { s.life -= dt; return s.life > 0; });
  state.groundCracks = (state.groundCracks || []).filter(c => { c.life -= dt; return c.life > 0; });
  state.ultimateFx = (state.ultimateFx || []).filter(fx => { fx.t += dt; return fx.t < fx.dur; });
  state.summonRituals = (state.summonRituals || []).filter(r => { r.t += dt; return r.t < r.dur; });
  if (state.aceCutIn) {
    state.aceCutIn.t += dt;
    if (state.aceCutIn.t >= state.aceCutIn.dur) state.aceCutIn = null;
  }
  const tickUnitArrival = (u) => {
    if (u.spawnAnim > 0) u.spawnAnim = Math.max(0, u.spawnAnim - dt * 3.8);
    if (u.walkFromMuzzle > 0) u.walkFromMuzzle = Math.max(0, u.walkFromMuzzle - dt / 0.38);
    if (u.namePopDelay > 0) {
      u.namePopDelay -= dt;
      if (u.namePopDelay <= 0) {
        u.namePopDelay = 0;
        u.namePop = 1.0;
      }
    } else if (u.namePop > 0) {
      u.namePop = Math.max(0, u.namePop - dt / 0.55);
    }
  };
  state.myUnits.forEach(tickUnitArrival);
  state.enemyUnits.forEach(tickUnitArrival);
  state.slashes = state.slashes.filter(s => { s.life -= dt; return s.life > 0; });
  state.beams = state.beams.filter(b => { b.life -= dt; return b.life > 0; });
  state.afterimages = state.afterimages.filter(g => { g.life -= dt; return g.life > 0; });
  state.shieldBursts = state.shieldBursts.filter(sb => { sb.life -= dt; return sb.life > 0; });
  state.projectiles = state.projectiles.filter(pr => {
    pr.t += dt;
    if (pr.t >= 0) {
      const p = Math.min(1, pr.t / pr.dur);
      const curve = Math.sin(p * Math.PI);
      pr.x = pr.x0 + (pr.x1 - pr.x0) * p + (pr.curveX || 0) * curve;
      pr.y = pr.y0 + (pr.y1 - pr.y0) * p - (pr.arcH || 0) * curve;
      if (pr.trail) {
        pr.trail.push({ x: pr.x, y: pr.y });
        if (pr.trail.length > 7) pr.trail.shift();
      }
    }
    return pr.t < pr.dur;
  });
  state.debris = state.debris.filter(d => {
    d.x += d.vx * dt;
    d.y += d.vy * dt;
    d.vy += 320 * dt;
    d.rot += d.vrot * dt;
    d.life -= dt;
    return d.life > 0;
  });
  state.particles = state.particles.filter(p => { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 190 * dt; p.life -= dt; return p.life > 0; });
  state.floats = state.floats.filter(f => { f.y += f.vy * dt; f.life -= dt * 0.95; return f.life > 0; });

  try {
    drawCanvas();
  } catch (err) {
    console.error('[RevolverSummoner] render error:', err);
  }
  animId = requestAnimationFrame(loop);
}

// ===== Wire Events (v7.0 Circular Revolver Dock) =====
function openEldritchCommandPicker() {
  if (state.phase !== 'PRE_BATTLE' || state.embers < 3) return;
  SFX.click();
  const offered = drawRandomCommands(3);
  showCommandPicker(offered, cmd => {
    state.embers = 0;
    const msg = cmd.execute();
    closeCommandPicker();
    if (msg) setLog(`${msg} 點「⚔️ 開戰」！`);
    const cmdLine = getBossBanter(state.chapter, state.stage, 'playerCommand');
    if (cmdLine) showEnemyBubble(cmdLine, 3000);
    updateUI();
  });
}

function updateSnipePointer(clientX, clientY) {
  const sn = state.snipe;
  if (!sn || !sn.active || !el.canvas) return;
  const r = el.canvas.getBoundingClientRect();
  const cx = clientX - r.left;
  const cy = clientY - r.top;
  if (cy > viewport.H - 14) {
    sn.inCancelZone = true;
    sn.x = Math.max(12, Math.min(viewport.W - 12, cx));
    sn.y = viewport.H - 10;
    sn.targetType = null;
    sn.targetUnit = null;
    sn.lastLockKey = null;
    return;
  }
  sn.inCancelZone = false;
  sn.x = Math.max(12, Math.min(viewport.W - 12, cx));
  sn.y = Math.max(14, Math.min(viewport.H - 14, cy));
  const hit = resolveSnipeTarget(sn.x, sn.y);
  sn.targetType = hit.targetType;
  sn.targetUnit = hit.targetUnit;
  if (hit.lockKey && hit.lockKey !== sn.lastLockKey) {
    SFX.spinTick();
  }
  sn.lastLockKey = hit.lockKey;
}

el.btnCenterTrigger.addEventListener('pointerdown', e => {
  if (state.phase !== 'BATTLE' || state.stageEndPending || !isSnipeUnlocked() || state.embers < 1) return;
  e.preventDefault();
  unlockAudio();
  state.snipe = {
    active: true,
    pointerId: e.pointerId,
    x: viewport.W / 2,
    y: viewport.H - 10,
    inCancelZone: true,
    targetType: null,
    targetUnit: null,
    lastLockKey: null,
    timer: 11.0,
    maxTimer: 11.0
  };
  SFX.snipeEnter();
  updateSnipePointer(e.clientX, e.clientY);
});

window.addEventListener('pointermove', e => {
  if (!state.snipe?.active) return;
  if (state.snipe.pointerId != null && e.pointerId !== state.snipe.pointerId) return;
  e.preventDefault();
  updateSnipePointer(e.clientX, e.clientY);
}, { passive: false });

function finishSnipePointer(e, isCancel = false) {
  const sn = state.snipe;
  if (!sn || !sn.active) return;
  if (sn.pointerId != null && e.pointerId !== sn.pointerId) return;
  if (!isCancel) updateSnipePointer(e.clientX, e.clientY);
  if (isCancel || sn.inCancelZone || !sn.targetType || sn.targetType === 'none') {
    state.snipe = null;
    SFX.click();
    return;
  }
  executeSnipeShot(sn);
}

window.addEventListener('pointerup', e => finishSnipePointer(e, false));
window.addEventListener('pointercancel', e => finishSnipePointer(e, true));

el.btnCenterTrigger.addEventListener('click', () => {
  if (state.phase === 'BATTLE' || state.phase === 'FINISHING') return;
  if (state.shotSeq && state.shotSeq.shooter === 'enemy') {
    if (fastForwardEnemyShot()) {
      state.triggerGuardUntil = Math.max(state.triggerGuardUntil || 0, performance.now() + 750);
      SFX.click();
      updateUI();
    }
    return;
  }
  if (state.shotSeq && state.shotSeq.shooter === 'mine' && !state.shotSeq.resolved) {
    triggerHeartbeatQte();
    state.triggerGuardUntil = Math.max(state.triggerGuardUntil || 0, performance.now() + 750);
    return;
  }
  if (performance.now() < (state.triggerGuardUntil || 0)) return;
  if (state.phase === 'PRE_BATTLE') {
    if (state.embers >= 3) {
      markTutStepDone('ch1_embers');
      openEldritchCommandPicker();
    } else {
      SFX.click();
      closeCommandPicker();
      beginBattle();
    }
    return;
  }
  pullSelfTrigger('mine');
});

el.btnRightAction.addEventListener('click', () => {
  if (state.phase === 'BATTLE') {
    triggerBattleBlock();
    return;
  }
  if (performance.now() < (state.triggerGuardUntil || 0)) return;
  if (state.phase === 'PRE_BATTLE') {
    SFX.click();
    closeCommandPicker();
    beginBattle();
    return;
  }
  passGun('mine');
});

el.btnAllIn.addEventListener('click', () => {
  if (state.phase === 'PRE_BATTLE') {
    if (state.embers >= 3) {
      SFX.click();
      openEldritchCommandPicker();
    } else {
      SFX.click();
      setLog(`🔥 灰燼集氣 ${state.embers}/3：滿 3 格可發動古神禁術，戰鬥中破綻彈反可快速充能！`);
    }
    return;
  }
  if (state.phase === 'BATTLE') {
    SFX.click();
    if (state.embers >= 3) {
      setLog('🔥 灰燼球已滿載 3/3！下回合備戰期可發動古神禁術，或往上拖中鈕發動狙擊！');
    } else {
      setLog(`🔥 灰燼集氣 ${state.embers}/3：抓準破綻敵怪攻擊時按右鈕彈反可 +1 灰燼並直接反傷！`);
    }
    return;
  }
  if (performance.now() < (state.triggerGuardUntil || 0)) return;
  shootEnemyTrigger();
});

if (el.btnPeekRoster && el.rosterModal) {
  el.btnPeekRoster.addEventListener('click', () => {
    SFX.click();
    updateUI();
    el.rosterModal.classList.add('open');
  });
}
if (el.btnCloseRoster && el.rosterModal) {
  el.btnCloseRoster.addEventListener('click', () => el.rosterModal.classList.remove('open'));
  el.rosterModal.addEventListener('click', e => {
    if (e.target === el.rosterModal) el.rosterModal.classList.remove('open');
  });
}

el.btnCloseCmd.addEventListener('click', () => closeCommandPicker());
el.cmdModal.addEventListener('click', e => { if (e.target === el.cmdModal) closeCommandPicker(); });

let suppressNextCanvasClick = false;

function findAllyAtClient(clientX, clientY, excludeUid = null) {
  const r = el.canvas.getBoundingClientRect();
  const cx = clientX - r.left;
  const cy = clientY - r.top;
  let best = null;
  let bestD = 74;
  for (const u of state.myUnits) {
    if (u.hp <= 0 || u.uid === excludeUid) continue;
    const d = Math.hypot(cx - u.x, cy - (u.y - 22));
    if (d < bestD) { bestD = d; best = u; }
  }
  return { unit: best, cx, cy };
}

function bindSoulLinkPair(unitA, unitB) {
  if (!unitA || !unitB || unitA.uid === unitB.uid) return false;
  if (!isSoulLinkReady()) {
    SFX.click();
    spawnFloat((unitA.x + unitB.x) / 2, Math.min(unitA.y, unitB.y) - 38, '🔒 需先開 1 發空槍充能！', '#fca5a5', 14);
    setLog('🔒 雙魔合擊需本回合先開過 1 發空槍充能才能結契！', 2400);
    updateUI();
    return false;
  }
  state.soulLink = { aUid: unitA.uid, bUid: unitB.uid, triggered: false };
  markTutStepDone('ch3_soullink');
  SFX.upgrade();
  spawnFloat((unitA.x + unitB.x) / 2, Math.min(unitA.y, unitB.y) - 42, '⚡ 雙魔合擊已結契！', '#fde047', 16);
  setLog(`⚡ 締結雙魔合擊：【${unitA.name} × ${unitB.name}】！開戰時同步發動合體技！`, 2800);
  updateUI();
  return true;
}

if (el.btnBlindEject) {
  el.btnBlindEject.addEventListener('pointerdown', e => e.stopPropagation());
  el.btnBlindEject.addEventListener('click', e => {
    e.stopPropagation();
    if (!isBlindEjectUnlocked() || state.phase !== 'ROULETTE' || state.turn !== 'mine' || state.shotSeq || state.busy) return;
    if (state.chambers && state.chambers[state.chamberIdx] === 'tide') {
      SFX.click();
      spawnFloat(viewport.W / 2, viewport.H * 0.56, '🔱 潮彈已上膛！射己必召2★／射敵-42破盾', '#5eead4', 14);
      setLog('🔱 萬能潮汐神彈已上膛！點下方「🔱 潮彈召靈」必召2★＋全隊+15盾，或點左側「必中-42」貫穿破盾（皆保留回合）！', 3400);
      return;
    }
    if (!canBlindEject()) {
      SFX.click();
      spawnFloat(viewport.W / 2, viewport.H * 0.56, '🔒 需消耗 2 顆灰燼才能發動深淵改膛！', '#fca5a5', 14);
      setLog('🔒 灰燼不足！需要至少 2 顆灰燼才能發動「深淵改膛（萬能潮汐神彈）」。', 2400);
      return;
    }
    blindEjectTrigger();
  });
}

if (el.btnOldGod) {
  el.btnOldGod.addEventListener('pointerdown', e => e.stopPropagation());
  el.btnOldGod.addEventListener('click', e => {
    e.stopPropagation();
    if (state.oldGod?.active) {
      setLog(`🌟 第四神位【守衡者】協戰中（剩餘 ${state.oldGod.turnsLeft} 回合）：每戰開局轟炸全敵＋每回代受半數實彈反噬！`);
      return;
    }
    if (!summonOldGodTrigger()) {
      setLog(`🌟 舊神印記 ${state.oldGodCharge || 0}/4：開空彈、發動深淵改膛或承受反噬皆可累積，集滿 4 點即可於我方輪盤回合召喚守衡者！`);
    }
  });
}

if (el.btnSoulLink) {
  el.btnSoulLink.addEventListener('pointerdown', e => e.stopPropagation());
  el.btnSoulLink.addEventListener('click', e => {
    e.stopPropagation();
    if ((state.phase !== 'ROULETTE' && state.phase !== 'PRE_BATTLE') || state.shotSeq || state.busy) return;
    const living = (state.myUnits || []).filter(u => u.hp > 0);
    if (!isSoulLinkUnlocked() || living.length < 2) return;
    if (!isSoulLinkReady()) {
      SFX.click();
      spawnFloat(viewport.W / 2, viewport.H * 0.62, '🔒 本回合先開 1 發空槍充能！', '#fca5a5', 14);
      setLog('🔒 雙魔合擊需本回合先開過 1 發空槍充能才能結契！', 2400);
      return;
    }
    const ranked = [...living].sort((a, b) => ((b.star || 1) * 100 + b.atk) - ((a.star || 1) * 100 + a.atk));
    if (state.soulLink && !state.soulLink.triggered && ranked.length >= 3) {
      const pairs = [];
      for (let i = 0; i < ranked.length; i++) {
        for (let j = i + 1; j < ranked.length; j++) pairs.push([ranked[i], ranked[j]]);
      }
      const curIdx = pairs.findIndex(([a, b]) =>
        (a.uid === state.soulLink.aUid && b.uid === state.soulLink.bUid) ||
        (a.uid === state.soulLink.bUid && b.uid === state.soulLink.aUid)
      );
      const nextPair = pairs[(curIdx + 1) % pairs.length];
      bindSoulLinkPair(nextPair[0], nextPair[1]);
      return;
    }
    bindSoulLinkPair(ranked[0], ranked[1]);
  });
}

el.canvas.addEventListener('pointerdown', e => {
  if (state.aceCutIn) {
    state.aceCutIn = null;
    return;
  }
  if ((state.phase !== 'ROULETTE' && state.phase !== 'PRE_BATTLE') || state.shotSeq || state.busy) return;
  if (!isSoulLinkUnlocked() || state.myUnits.filter(u => u.hp > 0).length < 2) return;
  const { unit, cx, cy } = findAllyAtClient(e.clientX, e.clientY);
  if (!unit) return;
  if (e.cancelable) e.preventDefault();
  try { el.canvas.setPointerCapture(e.pointerId); } catch {}
  state.soulLinkDrag = {
    fromUnit: unit,
    startX: cx,
    startY: cy,
    x: cx,
    y: cy,
    hoverUnit: null,
    moved: false,
    pointerId: e.pointerId
  };
});

window.addEventListener('pointermove', e => {
  const d = state.soulLinkDrag;
  if (!d || (d.pointerId != null && e.pointerId !== d.pointerId)) return;
  const { unit, cx, cy } = findAllyAtClient(e.clientX, e.clientY, d.fromUnit.uid);
  d.x = cx;
  d.y = cy;
  if (!d.moved && Math.hypot(cx - d.startX, cy - d.startY) > 14) {
    d.moved = true;
    SFX.click();
  }
  if (d.moved) {
    if (unit && d.hoverUnit !== unit) SFX.spinTick();
    d.hoverUnit = unit;
  }
});

window.addEventListener('pointerup', e => {
  const d = state.soulLinkDrag;
  if (!d || (d.pointerId != null && e.pointerId !== d.pointerId)) return;
  try { el.canvas.releasePointerCapture(e.pointerId); } catch {}
  state.soulLinkDrag = null;
  if (d.moved) {
    suppressNextCanvasClick = true;
    setTimeout(() => { suppressNextCanvasClick = false; }, 80);
    const targetUnit = d.hoverUnit || findAllyAtClient(e.clientX, e.clientY, d.fromUnit.uid).unit;
    if (targetUnit && targetUnit.uid !== d.fromUnit.uid) {
      bindSoulLinkPair(d.fromUnit, targetUnit);
    }
  }
});

window.addEventListener('pointercancel', () => {
  state.soulLinkDrag = null;
});

el.canvas.addEventListener('click', e => {
  if (suppressNextCanvasClick) { suppressNextCanvasClick = false; return; }
  if (state.phase === 'ROULETTE' && state.shotSeq && state.shotSeq.shooter === 'enemy') {
    if (fastForwardEnemyShot()) {
      SFX.click();
      updateUI();
    }
    return;
  }
  const msg = handleCanvasTap(e.clientX, e.clientY);
  if (msg) setLog(msg);
  updateUI();
});

// 全站首次觸控即解鎖音效
window.addEventListener('pointerdown', () => unlockAudio(), { once: true });

if (el.btnHome) {
  el.btnHome.innerHTML = ICONS.home;
  el.btnHome.addEventListener('click', () => {
    if (state.shotSeq || state.busy || state.phase === 'BATTLE' || state.phase === 'LOADING') return;
    SFX.click();
    openSanctumScreen(state.phase === 'ROULETTE' || state.phase === 'PRE_BATTLE');
  });
}

const fsButtons = [el.btnFullscreen, el.btnHomeFullscreen].filter(Boolean);
if (fsButtons.length) {
  const isStandalone = window.matchMedia?.('(display-mode: standalone)').matches || window.navigator?.standalone === true;
  if (isStandalone) {
    fsButtons.forEach(b => b.classList.add('hidden'));
  } else {
    const syncFsIcon = () => {
      const fsEl = document.fullscreenElement || document.webkitFullscreenElement;
      fsButtons.forEach(b => { b.innerHTML = fsEl ? ICONS.fullscreenExit : ICONS.fullscreen; });
    };
    syncFsIcon();
    document.addEventListener('fullscreenchange', syncFsIcon);
    document.addEventListener('webkitfullscreenchange', syncFsIcon);
    const onFsClick = () => {
      SFX.click();
      const docEl = document.documentElement;
      const fsEl = document.fullscreenElement || document.webkitFullscreenElement;
      const req = docEl.requestFullscreen || docEl.webkitRequestFullscreen;
      const exit = document.exitFullscreen || document.webkitExitFullscreen;
      if (fsEl && exit) {
        Promise.resolve(exit.call(document)).catch(() => {});
      } else if (req) {
        Promise.resolve(req.call(docEl)).catch(() => {
          setLog('此瀏覽器限制網頁全螢幕，請用「分享 → 加入主畫面」開啟真全螢幕！', 3400);
        });
      } else {
        setLog('iPhone 請點 Safari「分享 → 加入主畫面」，從桌面開啟即為原生真全螢幕！', 3600);
      }
    };
    fsButtons.forEach(b => b.addEventListener('click', onFsClick));
  }
}

const soundBtns = [el.btnSound, el.btnHomeSound].filter(Boolean);
soundBtns.forEach(b => {
  b.innerHTML = ICONS.soundOn;
  b.addEventListener('click', () => {
    const on = toggleSound();
    soundBtns.forEach(btn => { btn.innerHTML = on ? ICONS.soundOn : ICONS.soundOff; });
  });
});
const helpBtns = [el.btnHelp, el.btnHomeHelp].filter(Boolean);
helpBtns.forEach(b => {
  b.innerHTML = ICONS.help;
  b.addEventListener('click', () => {
    SFX.click();
    el.helpModal.classList.add('open');
  });
});
if (el.btnTutSkip) {
  el.btnTutSkip.addEventListener('click', () => {
    SFX.click();
    skipChapterTutorial(state.chapter);
  });
}
if (el.btnResetTutorial) {
  el.btnResetTutorial.addEventListener('click', () => {
    SFX.click();
    resetAllTutorials();
    setLog('✨ 已重置各章第 1 關新手引導！', 2200);
    el.helpModal.classList.remove('open');
  });
}
el.btnCloseHelp.addEventListener('click', () => el.helpModal.classList.remove('open'));
el.helpModal.addEventListener('click', e => { if (e.target === el.helpModal) el.helpModal.classList.remove('open'); });

window.addEventListener('keydown', e => {
  if (el.helpModal.classList.contains('open')) {
    if (e.key === 'Escape') el.helpModal.classList.remove('open');
    return;
  }
  if (el.cmdModal.classList.contains('open')) {
    if (e.key === 'Escape') closeCommandPicker();
    return;
  }
  if (state.phase === 'PRE_BATTLE' && (e.code === 'Space' || e.key === 'Enter')) {
    e.preventDefault();
    if (state.embers < 3) beginBattle();
    return;
  }
  if (state.shotSeq && state.shotSeq.shooter === 'mine' && !state.shotSeq.resolved && e.code === 'Space') {
    e.preventDefault();
    triggerHeartbeatQte();
    return;
  }
  if (state.phase === 'ROULETTE' && state.turn === 'mine' && !state.busy && !state.shotSeq) {
    if (e.code === 'Space' || e.key === 'a' || e.key === 'A') { e.preventDefault(); pullSelfTrigger('mine'); }
    else if (e.key === 'd' || e.key === 'D') passGun('mine');
  }
});

// ===== Ritual Preloader Bootstrap =====
let __gameBooted = false;
function bootGame() {
  if (__gameBooted) return;
  __gameBooted = true;
  loadBestStage();
  if (!isChapterUnlocked(state.chapter)) state.chapter = getHighestUnlockedChapter();
  initCanvas(el.canvas, el.stageWrap);
  setCanvasQteHandlers({
    onHeartbeatQte: triggerHeartbeatQte,
    onBattleBlock: triggerBattleBlock,
  });
  setBattleStarter(enterPreBattleOrFight);
setStageEndChecker(checkStageEnd);
  setBattleCallbacks(() => {
    const justClearedFirstStageEver = (state.chapter === 1 && state.stage === 1 && !state.meta.guidedSanctum);
    state.stage += 1;
    if (justClearedFirstStageEver) {
      state.meta.guidedSanctum = true;
      saveMeta();
      saveRunProgress();
      hideOverlay();
      closeCommandPicker();
      openSanctum(
        (st = 1) => initGame(false, st),
        () => resumeSavedRun(),
        { tab: 'campaign', isLiveResume: false, showFirstVisitGuide: true }
      );
      return;
    }
    startStage();
  }, retryCurrentStage, openSanctumScreen, (nextChId) => { state.chapter = nextChId; initGame(false); });

  const preloader = document.getElementById('preloader');
  const loaderStatus = document.getElementById('loaderStatus');
  const loaderBarFill = document.getElementById('loaderBarFill');

  preloadAllMonsterAssets((loaded, total) => {
    const pct = Math.round((loaded / Math.max(1, total)) * 100);
    if (loaderBarFill) loaderBarFill.style.width = `${pct}%`;
    if (loaderStatus) loaderStatus.textContent = `正在喚醒深淵古神… ${pct}%`;
  }).then(() => {
    if (loaderBarFill) loaderBarFill.style.width = '100%';
    if (loaderStatus) loaderStatus.textContent = '古神祭壇已覺醒';
    // 首次遊玩（無存檔且未看過序幕）：直接無縫進入第一章第 1 戰，避免一進門就被系統資訊淹沒
    const isBrandNewPlayer = !hasSeenStory('prologue')
      && !loadRunProgress()
      && !state.meta.guidedSanctum
      && getMaxUnlockedStage(1) <= 1
      && (state.bestStage || 1) <= 1;
    if (isBrandNewPlayer) {
      state.chapter = 1;
      initGame(false, 1);
    } else {
      openSanctum(
        (st = 1) => { unlockAudio(); initGame(false, st); },
        loadRunProgress() ? () => { unlockAudio(); resumeSavedRun(); } : null,
        { tab: 'campaign', isLiveResume: false }
      );
    }
    setTimeout(() => {
      if (preloader) preloader.classList.add('done');
    }, 180);
  });

  if (animId) cancelAnimationFrame(animId);
  animId = requestAnimationFrame(loop);
}

window.__CONTINUE_IN_LINE__ = function () {
  window.__BLOCKED_LINE_BROWSER__ = false;
  bootGame();
};

window.onload = function () {
  if (window.__BLOCKED_LINE_BROWSER__) return;
  bootGame();
};
