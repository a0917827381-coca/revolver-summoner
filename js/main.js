// 主程式入口：串接事件、劇情序幕與主迴圈

import { state, loadBestStage } from './core/state.js';
import { STAGES } from './data/stages.js';
import { STORY_SCENES } from './data/story.js';
import { toggleSound } from './core/audio.js';
import { initCanvas, drawCanvas } from './ui/canvas.js';
import { el, hideOverlay, showStoryCard, updateUI } from './ui/hud.js';
import { setBattleStarter, startRouletteRound, pullSelfTrigger, passGun, runAiRoulette } from './core/roulette.js';
import { setBattleCallbacks, beginBattle, stepBattle } from './core/battle.js';

let animId = null;
let lastTs = 0;

function startStage() {
  hideOverlay();
  const isEndless = state.stage > STAGES.length;
  const idx = isEndless ? ((state.stage - 1) % STAGES.length) : (state.stage - 1);
  const scale = isEndless ? Math.pow(1.25, state.stage - STAGES.length) : 1;
  const base = STAGES[idx];

  state.stageSpec = {
    ...base,
    scale,
    name: isEndless ? `深淵・${base.name} +${state.stage - STAGES.length}` : base.name,
    hp: Math.round(base.hp * scale)
  };
  state.enemyMaxHp = state.stageSpec.hp;
  state.enemyHp = state.stageSpec.hp;
  state.myUnits = [];
  state.enemyUnits = [];
  state.roundNum = 1;
  state.nextFirstTurn = 'mine';
  startRouletteRound();
}

function initGame(skipPrologue = false) {
  state.stage = 1;
  state.clearedMain = false;
  state.playerMaxHp = 100;
  state.playerHp = 100;
  state.roster = [
    { id: 'golem', star: 1 },
    { id: 'archer', star: 1 },
    { id: 'dragon', star: 1 }
  ];
  state.stats = { wins: 0, blanks: 0, bangs: 0 };

  if (skipPrologue) {
    startStage();
  } else {
    state.phase = 'PROLOGUE';
    updateUI();
    showStoryCard(STORY_SCENES.prologue, () => startStage());
  }
}

function loop(ts) {
  const dt = Math.min(0.05, (ts - lastTs) / 1000 || 0.016);
  lastTs = ts;

  if (state.shake > 0) state.shake = Math.max(0, state.shake - dt);
  if (state.flashAlpha > 0) state.flashAlpha = Math.max(0, state.flashAlpha - dt * 1.8);
  state.cylAngle += (state.cylTargetAngle - state.cylAngle) * Math.min(1, dt * 11);

  if (state.phase === 'ROULETTE' && state.turn === 'enemy' && !state.busy && state.aiTimer > 0) {
    state.aiTimer -= dt;
    if (state.aiTimer <= 0) runAiRoulette();
  } else if (state.phase === 'BATTLE') {
    stepBattle(dt);
  } else {
    [...state.myUnits, ...state.enemyUnits].forEach(u => {
      u.wobble += dt * 3.5;
      u.hitFlash = Math.max(0, (u.hitFlash || 0) - dt * 3);
    });
  }

  state.shockwaves = state.shockwaves.filter(s => { s.life -= dt; return s.life > 0; });
  state.particles = state.particles.filter(p => { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 190 * dt; p.life -= dt; return p.life > 0; });
  state.floats = state.floats.filter(f => { f.y += f.vy * dt; f.life -= dt * 0.95; return f.life > 0; });

  drawCanvas();
  animId = requestAnimationFrame(loop);
}

// ===== Wire Events =====
el.btnPull.addEventListener('click', () => pullSelfTrigger('mine'));
el.btnPass.addEventListener('click', () => passGun('mine'));
el.btnSound.addEventListener('click', () => {
  const on = toggleSound();
  el.btnSound.textContent = on ? '🔊' : '🔇';
});
el.btnHelp.addEventListener('click', () => el.helpModal.classList.add('open'));
el.btnCloseHelp.addEventListener('click', () => el.helpModal.classList.remove('open'));
el.helpModal.addEventListener('click', e => { if (e.target === el.helpModal) el.helpModal.classList.remove('open'); });

window.addEventListener('keydown', e => {
  if (el.helpModal.classList.contains('open')) {
    if (e.key === 'Escape') el.helpModal.classList.remove('open');
    return;
  }
  if (state.phase === 'ROULETTE' && state.turn === 'mine' && !state.busy) {
    if (e.code === 'Space' || e.key === 'a' || e.key === 'A') { e.preventDefault(); pullSelfTrigger('mine'); }
    else if (e.key === 'd' || e.key === 'D') passGun('mine');
  }
});

window.onload = function () {
  loadBestStage();
  initCanvas(el.canvas, el.stageWrap);
  setBattleStarter(beginBattle);
  setBattleCallbacks(() => { state.stage += 1; startStage(); }, () => initGame(true));
  initGame(false);
  if (animId) cancelAnimationFrame(animId);
  animId = requestAnimationFrame(loop);
};
