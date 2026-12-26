// 戰場畫布：黑曜石古神祭壇、點擊換位／集火標記、第一人稱槍口逼近特寫與聚光燈戰鬥

import { state, spawnFloat, spawnShock, isSoulLinkUnlocked } from '../core/state.js?v=10.0';
import { starStr } from '../data/monsters.js?v=10.0';
import { MUTATIONS } from '../data/evolution.js?v=10.0';
import { SFX } from '../core/audio.js?v=10.0';
import { drawSkeletalMonster, hasPngSkeleton, getRigScale, getUnitSpriteHeight } from './skeleton.js?v=10.0';

let canvasEl = null;
let ctx = null;
let bgImg = null;
let bgImgCh2 = null;
let bgImgCh3 = null;

// 飄浮餘燼火星（增加祭壇氛圍）
const ambientEmbers = Array.from({ length: 18 }, () => ({
  rx: Math.random(),
  ry: Math.random(),
  vy: 0.03 + Math.random() * 0.06,
  vx: (Math.random() - 0.5) * 0.02,
  size: 1.2 + Math.random() * 1.8,
  phase: Math.random() * Math.PI * 2
}));

export const viewport = { W: 380, H: 260 };

export function initCanvas(canvas, stageWrap) {
  canvasEl = canvas;
  ctx = canvas.getContext('2d');

  const img = new Image();
  img.src = 'assets/bg/arena_bg.jpg';
  img.onload = () => { bgImg = img; };
  const img2 = new Image();
  img2.src = 'assets/bg/arena_ch2_bg.jpg';
  img2.onload = () => { bgImgCh2 = img2; };
  const img3 = new Image();
  img3.src = 'assets/bg/arena_ch3_bg.jpg';
  img3.onload = () => { bgImgCh3 = img3; };

  const resize = () => {
    const r = stageWrap.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    viewport.W = Math.max(260, Math.floor(r.width));
    viewport.H = Math.max(180, Math.floor(r.height));
    canvasEl.width = viewport.W * dpr;
    canvasEl.height = viewport.H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    layoutUnits();
  };

  window.addEventListener('resize', resize);
  window.addEventListener('orientationchange', () => setTimeout(resize, 120));
  if (window.visualViewport) {
    window.visualViewport.addEventListener('resize', resize);
  }
  if (typeof ResizeObserver !== 'undefined') {
    new ResizeObserver(resize).observe(stageWrap);
  }
  resize();
}

export function layoutUnits() {
  const { W, H } = viewport;
  const placeRow = (list, yPos) => {
    const n = list.length;
    const gap = Math.min(114, (W - 26) / Math.max(1, n));
    const startX = W / 2 - ((n - 1) * gap) / 2;
    list.forEach((u, i) => {
      u.homeX = startX + i * gap;
      u.homeY = yPos;
      if (!state.activeAnim || state.activeAnim.unit !== u) {
        u.x = u.homeX;
        u.y = u.homeY;
      }
    });
  };
  placeRow(state.enemyUnits, H * 0.28);
  placeRow(state.myUnits, H * 0.71);
}

let qteHandlers = { onHeartbeatQte: null, onBattleBlock: null, onWeakpointShot: null };

export function setCanvasQteHandlers(handlers) {
  qteHandlers = { ...qteHandlers, ...handlers };
}

/** 畫布互動點擊：開槍心跳壓槍 QTE、戰中破綻補槍／瞬間格擋、戰前換位／集火 */
export function handleCanvasTap(clientX, clientY) {
  if (!canvasEl || state.snipe?.active || state.phase === 'FINISHING') return null;
  const rect = canvasEl.getBoundingClientRect();
  const x = clientX - rect.left;
  const y = clientY - rect.top;
  const { W, H } = viewport;

  // A. 心跳壓槍 QTE：玩家開槍特寫期間點畫布任意處觸發
  if (state.shotSeq && state.shotSeq.shooter === 'mine' && !state.shotSeq.resolved) {
    if (qteHandlers.onHeartbeatQte) qteHandlers.onHeartbeatQte();
    return null;
  }

  // B. 戰中主動互動：🛡️ 瞬間格擋 ＆ 🎯 破綻補槍
  if (state.phase === 'BATTLE') {
    const a = state.activeAnim;
    if (a && a.blockQte && a.blockQte.active && (a.stage === 'windup' || a.stage === 'lunge' || a.stage === 'cast')) {
      const bx = a.isAoe ? W / 2 : (a.targetUnit ? a.targetUnit.x : W / 2);
      const by = a.isAoe ? H * 0.72 : (a.targetUnit ? a.targetUnit.y : H - 64);
      const hitBlock = a.isAoe
        ? (y >= H * 0.45)
        : (Math.hypot(x - bx, y - by) <= 84 || (!a.targetUnit && y >= H * 0.58));
      if (hitBlock && qteHandlers.onBattleBlock) {
        qteHandlers.onBattleBlock();
        return null;
      }
    }
    const wp = state.battleWeakpoint;
    if (wp && wp.unit && wp.unit.hp > 0) {
      if (Math.hypot(x - wp.unit.x, y - wp.unit.y) <= 64 && qteHandlers.onWeakpointShot) {
        qteHandlers.onWeakpointShot();
        return null;
      }
    }
    return null;
  }

  if ((state.phase !== 'ROULETTE' && state.phase !== 'PRE_BATTLE') || state.shotSeq || state.busy) return null;
  const hitR = 54;

  // 1. 檢查是否點到我方怪獸（交換站位）
  for (let i = 0; i < state.myUnits.length; i++) {
    const u = state.myUnits[i];
    if (Math.hypot(x - u.homeX, y - u.homeY) <= hitR) {
      if (!state.selectedUnitUid) {
        if (state.myUnits.length < 2) {
          spawnFloat(u.homeX, u.homeY - 46, '目前只有 1 隻怪', '#cbd5e1', 12);
          return null;
        }
        state.selectedUnitUid = u.uid;
        SFX.click();
        spawnShock(u.homeX, u.homeY, '#fde047', 52);
        return `已選取【${u.name}】，再點另一隻我方怪獸即可交換站位（1 號位為前排主坦）！`;
      }
      if (state.selectedUnitUid === u.uid) {
        state.selectedUnitUid = null;
        SFX.click();
        return '已取消選取換位。';
      }
      const otherIdx = state.myUnits.findIndex(m => m.uid === state.selectedUnitUid);
      if (otherIdx !== -1) {
        const tmp = state.myUnits[otherIdx];
        state.myUnits[otherIdx] = state.myUnits[i];
        state.myUnits[i] = tmp;
        state.selectedUnitUid = null;
        layoutUnits();
        SFX.click();
        spawnShock(state.myUnits[0].homeX, state.myUnits[0].homeY, '#34d399', 64);
        spawnFloat(state.myUnits[0].homeX, state.myUnits[0].homeY - 48, '🛡️ 站位已交換！', '#6ee7b7', 14);
        return `🛡️ 陣型調整完成！目前由【${state.myUnits[0].name}】擔任 1 號前排主坦！`;
      }
      state.selectedUnitUid = null;
      return null;
    }
  }

  // 2. 檢查是否點到敵方怪獸（標記集火目標）
  for (let i = 0; i < state.enemyUnits.length; i++) {
    const u = state.enemyUnits[i];
    if (Math.hypot(x - u.homeX, y - u.homeY) <= hitR) {
      state.selectedUnitUid = null;
      if (state.focusEnemyUid === u.uid) {
        state.focusEnemyUid = null;
        SFX.click();
        return '已取消集火標記，將依預設攻擊敵方 1 號位。';
      }
      state.focusEnemyUid = u.uid;
      SFX.click();
      spawnShock(u.homeX, u.homeY, '#ef4444', 60);
      spawnFloat(u.homeX, u.homeY - 48, '🎯 鎖定集火！', '#fca5a5', 15);
      return `🎯 已標記敵方【${u.name}】為優先集火目標！`;
    }
  }

  // 點擊空白處取消選取
  if (state.selectedUnitUid) {
    state.selectedUnitUid = null;
  }
  return null;
}

function drawStatusBadges(u, topY) {
  const badges = [];
  if (u.madness) badges.push('👁️瘋狂');
  if (u.overkill) badges.push('🩸貫穿');
  if (u.deathVengeance) badges.push('⏳怨魂');
  if (u.phantom) badges.push('🪞幻影');
  if (u.vuln) badges.push('💔脆弱');
  if (u.shaken) badges.push('💫失魂');
  if (u.frozen) badges.push('❄️凍結');
  if (u.frostbite) badges.push('🧊凍傷');
  if (u.overheated) badges.push('🔥過載');
  if (badges.length === 0) return;

  ctx.save();
  ctx.font = '800 9.5px -apple-system, BlinkMacSystemFont, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const txt = badges.join(' ');
  const tw = ctx.measureText(txt).width + 10;
  const pillY = Math.max(9, topY);
  ctx.fillStyle = 'rgba(15, 10, 26, 0.92)';
  ctx.strokeStyle = 'rgba(216, 180, 254, 0.72)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(u.x - tw / 2, pillY - 7.5, tw, 15, 6);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#f5d0fe';
  ctx.fillText(txt, u.x, pillY);
  ctx.restore();
}

function drawUnitHUD(u, idx) {
  const { H } = viewport;
  const isPng = hasPngSkeleton(u.monId);
  const rowCount = u.side === 'mine' ? state.myUnits.length : state.enemyUnits.length;
  const spriteH = getUnitSpriteHeight(u, H, rowCount);
  const rigScale = getRigScale(H, u.star);

  // 血條精準對齊放大後怪獸的雙腳正下方，絕不遮擋靴子或臉部！
  const footY = u.y + (isPng ? Math.round(spriteH * 0.42 + 4) : 28);
  const label = `⚔${u.atk} ♥${Math.ceil(u.hp)}${u.shield > 0 ? `+${u.shield}` : ''}`;

  ctx.save();
  ctx.font = '800 10px -apple-system, BlinkMacSystemFont, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const tw = Math.max(isPng ? 58 : 48, ctx.measureText(label).width + 10);
  const bh = 4.5;
  const plateTop = Math.min(H - 28, footY);
  const bx = u.x - (tw - 6) / 2;
  const bw = tw - 6;

  // 腳下深色一體化血條＋數值銘牌
  ctx.fillStyle = 'rgba(8, 12, 21, 0.9)';
  ctx.strokeStyle = u.side === 'mine' ? 'rgba(52, 211, 153, 0.35)' : 'rgba(248, 113, 113, 0.35)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(u.x - tw / 2, plateTop, tw, 21, 6);
  ctx.fill();
  ctx.stroke();

  // 血條本體（銘牌頂部）
  const barY = plateTop + 3;
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(bx, barY, bw, bh);
  ctx.fillStyle = u.side === 'mine' ? '#22c55e' : '#ef4444';
  ctx.fillRect(bx, barY, bw * Math.max(0, Math.min(1, u.hp / u.maxHp)), bh);
  if (u.shield > 0) {
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(bx, barY, bw * Math.min(1, u.shield / u.maxHp), 2.2);
  }

  // 攻血數值文字（銘牌下半）
  const textY = plateTop + 14.5;
  ctx.fillStyle = '#f8fafc';
  ctx.fillText(label, u.x, textY);

  // 頭頂上方乾淨空間：僅放星級／異變圖示／狀態標籤（絕不壓臉）
  let topCursor = u.y - (isPng ? Math.round(spriteH * 0.56 + 4) : 34);
  if (u.star && u.star > 1) {
    const crown = u.star >= 3 ? '👑' : '';
    ctx.fillStyle = u.star >= 3 ? '#fbbf24' : '#fde047';
    ctx.font = '900 10.5px sans-serif';
    ctx.fillText(`${crown}${u.star <= 3 ? starStr(u.star) : `★${u.star}`}`, u.x, Math.max(10, topCursor));
    topCursor -= 13;
  }
  if (u.fervor) {
    ctx.font = '900 10px sans-serif';
    ctx.fillStyle = '#fde047';
    ctx.fillText('🔥狂熱', u.x, Math.max(10, topCursor));
    topCursor -= 13;
  }
  if (u.mutations && u.mutations.length > 0) {
    const mIcons = u.mutations.map(id => MUTATIONS[id]?.icon || '').join('');
    if (mIcons) {
      ctx.font = '10px sans-serif';
      ctx.fillText(mIcons, u.x, Math.max(10, topCursor));
      topCursor -= 13;
    }
  }

  // 我方 1 號位標記「🛡️1號坦」
  const tagY = Math.min(H - 6, plateTop + 28);
  if (u.side === 'mine' && idx === 0 && (state.phase === 'ROULETTE' || state.phase === 'PRE_BATTLE')) {
    ctx.font = '900 9px sans-serif';
    ctx.fillStyle = 'rgba(16, 185, 129, 0.95)';
    ctx.fillText('🛡️1號坦', u.x, tagY);
  }

  // 換位選取金環
  if (state.selectedUnitUid === u.uid && (state.phase === 'ROULETTE' || state.phase === 'PRE_BATTLE')) {
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 2.5;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.ellipse(u.x, u.y + Math.round(28 * rigScale), 34, 10, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // 集火鎖定紅準星
  if (state.focusEnemyUid === u.uid && u.side === 'enemy') {
    const pulse = 1 + Math.sin(performance.now() / 160) * 0.08;
    ctx.save();
    ctx.translate(u.x, u.y - 4);
    ctx.scale(pulse, pulse);
    ctx.strokeStyle = 'rgba(248, 113, 113, 0.92)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(0, 0, 30, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-38, 0); ctx.lineTo(-22, 0);
    ctx.moveTo(22, 0); ctx.lineTo(38, 0);
    ctx.moveTo(0, -38); ctx.lineTo(0, -22);
    ctx.moveTo(0, 22); ctx.lineTo(0, 38);
    ctx.stroke();
    ctx.restore();
    ctx.font = '900 9.5px sans-serif';
    ctx.fillStyle = '#fca5a5';
    ctx.fillText('🎯 集火', u.x, tagY);
  }

  ctx.restore();
  drawStatusBadges(u, topCursor - 2);
}

function drawArenaSlots(W, H) {
  if (state.phase !== 'ROULETTE' || state.shotSeq) return;
  const drawRowSlots = (yPos, isMine) => {
    const gap = Math.min(82, (W - 44) / 4);
    const startX = W / 2 - 1.5 * gap;
    for (let i = 0; i < 4; i++) {
      const sx = startX + i * gap;
      ctx.save();
      ctx.strokeStyle = isMine
        ? (i === 0 ? 'rgba(52, 211, 153, 0.28)' : 'rgba(148, 163, 184, 0.14)')
        : 'rgba(248, 113, 113, 0.14)';
      ctx.lineWidth = i === 0 && isMine ? 1.6 : 1;
      ctx.beginPath();
      ctx.ellipse(sx, yPos + 32, 26, 8, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  };
  drawRowSlots(H * 0.27, false);
  drawRowSlots(H * 0.72, true);
}

function drawCylinder(cx, cy, R) {
  ctx.save();
  ctx.translate(cx, cy);

  ctx.strokeStyle = state.turn === 'mine' ? '#38bdf8' : '#ef4444';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 0, R + 6 + Math.sin(performance.now() / 130) * 2, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = '#181c28';
  ctx.beginPath();
  ctx.arc(0, 0, R, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#927345';
  ctx.lineWidth = 2.6;
  ctx.stroke();

  const dir = state.turn === 'mine' ? 1 : -1;
  ctx.fillStyle = state.turn === 'mine' ? '#38bdf8' : '#f87171';
  ctx.beginPath();
  ctx.moveTo(0, dir * (R + 12));
  ctx.lineTo(-6, dir * (R + 3));
  ctx.lineTo(6, dir * (R + 3));
  ctx.closePath();
  ctx.fill();

  const orbit = R * 0.57, hr = R * 0.24;
  for (let i = 0; i < 6; i++) {
    const ang = -Math.PI / 2 + (i * Math.PI / 3) - state.cylAngle;
    const hx = Math.cos(ang) * orbit, hy = Math.sin(ang) * orbit;
    const fired = i < state.chamberIdx, isNext = i === state.chamberIdx;
    ctx.beginPath();
    ctx.arc(hx, hy, hr, 0, Math.PI * 2);
    if (fired) {
      ctx.fillStyle = '#070a12';
      ctx.fill();
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    } else {
      ctx.fillStyle = isNext ? '#475569' : '#2a3345';
      ctx.fill();
      ctx.strokeStyle = isNext ? '#f59e0b' : '#94a3b8';
      ctx.lineWidth = isNext ? 2.2 : 1.5;
      ctx.stroke();
      ctx.font = `900 ${Math.round(hr * 0.95)}px sans-serif`;
      ctx.fillStyle = isNext ? '#fde047' : '#cbd5e1';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('?', hx, hy + 1);
    }
  }

  ctx.fillStyle = '#b48a4e';
  ctx.beginPath();
  ctx.arc(0, 0, R * 0.14, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** 第一人稱「黑洞洞左輪槍口直逼眼前」窒息特寫演出 */
function drawShotCinematic() {
  const seq = state.shotSeq;
  if (!seq) return;
  const { W, H } = viewport;
  const t = seq.t;
  const isMine = seq.shooter === 'mine';
  const cx = W / 2;
  const cy = H / 2;

  ctx.save();

  const darkAlpha = t < 1.30
    ? Math.min(0.9, (t / 0.55) * 0.9)
    : Math.max(0, 0.9 - (t - 1.30) * 1.9);
  ctx.fillStyle = `rgba(2, 4, 9, ${darkAlpha})`;
  ctx.fillRect(0, 0, W, H);

  if (isMine && t < 1.30) {
    const beat = Math.pow(Math.abs(Math.sin(t * 5.2)), 4) * 0.34;
    const vg = ctx.createRadialGradient(cx, cy, 40, cx, cy, Math.max(W, H) * 0.7);
    vg.addColorStop(0, 'rgba(185, 28, 28, 0)');
    vg.addColorStop(1, `rgba(185, 28, 28, ${beat})`);
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, W, H);
  }

  const approach = Math.min(1, t / 0.85);
  const easeApproach = 1 - Math.pow(1 - approach, 2.2);
  const hbPulse = t < 1.30 ? Math.pow(Math.abs(Math.sin(t * 5.2)), 6) * 0.05 : 0;
  const exitScale = t >= 1.30
    ? (seq.bullet === 'blank' ? Math.max(0.4, 1 - (t - 1.30) * 1.4) : 1 + Math.max(0, 0.35 - (t - 1.30) * 0.6))
    : 1;
  const scale = (0.55 + easeApproach * 0.72 + hbPulse) * exitScale;

  const shakeAmt = (t >= 0.85 && t < 1.30) ? 5.5 : (t >= 0.35 && t < 0.85 ? 1.8 : 0);
  const jx = (Math.random() - 0.5) * shakeAmt;
  const jy = (Math.random() - 0.5) * shakeAmt;
  const gunY = isMine ? cy + 8 : cy - 8;

  ctx.save();
  ctx.translate(cx + jx, gunY + jy);
  ctx.scale(scale, scale);

  ctx.save();
  ctx.translate(0, 20);
  const cylR = 64;
  ctx.fillStyle = '#141b2d';
  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 0, cylR, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  for (let i = 0; i < 6; i++) {
    const a = -Math.PI / 2 + (i * Math.PI / 3) - state.cylAngle;
    const hx = Math.cos(a) * 39;
    const hy = Math.sin(a) * 39;
    ctx.fillStyle = i < state.chamberIdx ? '#050810' : '#293548';
    ctx.strokeStyle = i === state.chamberIdx ? '#f59e0b' : '#475569';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(hx, hy, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    if (i >= state.chamberIdx) {
      ctx.fillStyle = 'rgba(203, 213, 225, 0.35)';
      ctx.beginPath();
      ctx.arc(hx - 3, hy - 3, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();

  const hammerPulled = (t >= 0.85 && t < 1.30);
  ctx.fillStyle = hammerPulled ? '#f59e0b' : '#334155';
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(-8, hammerPulled ? -82 : -62, 16, 28, 4);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#1e293b';
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-10, -42);
  ctx.lineTo(-5, -62);
  ctx.lineTo(5, -62);
  ctx.lineTo(10, -42);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  const barrelGrad = ctx.createRadialGradient(-10, -14, 8, 0, 0, 48);
  barrelGrad.addColorStop(0, '#475569');
  barrelGrad.addColorStop(0.55, '#1e293b');
  barrelGrad.addColorStop(1, '#090d16');
  ctx.fillStyle = barrelGrad;
  ctx.strokeStyle = hammerPulled ? '#f87171' : '#94a3b8';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.arc(0, 0, 44, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#0f172a';
  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(0, 48, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  const boreGrad = ctx.createRadialGradient(0, 0, 4, 0, 0, 29);
  boreGrad.addColorStop(0, '#000000');
  boreGrad.addColorStop(0.75, '#030712');
  boreGrad.addColorStop(1, '#334155');
  ctx.fillStyle = boreGrad;
  ctx.beginPath();
  ctx.arc(0, 0, 29, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = 'rgba(148, 163, 184, 0.22)';
  ctx.lineWidth = 1.5;
  for (let k = 0; k < 6; k++) {
    const a = (k * Math.PI) / 3 + t * 0.4;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * 10, Math.sin(a) * 10);
    ctx.lineTo(Math.cos(a + 0.35) * 28, Math.sin(a + 0.35) * 28);
    ctx.stroke();
  }

  if (t >= 1.30 && t < 1.65) {
    const fp = 1 - (t - 1.30) / 0.35;
    if (seq.bullet === 'blank') {
      ctx.strokeStyle = `rgba(110, 231, 183, ${fp})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, 22 + (1 - fp) * 50, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      ctx.fillStyle = `rgba(254, 240, 138, ${fp})`;
      ctx.beginPath();
      for (let i = 0; i < 14; i++) {
        const a = (i * Math.PI) / 7;
        const r = (i % 2 === 0 ? 125 : 42) * fp;
        if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
        else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      ctx.closePath();
      ctx.fill();
    }
  }

  ctx.restore();

  // A. 心跳壓槍 QTE 光圈（純視覺直覺提示，絕不改變子彈機率）
  const resolveT = seq.resolveT || (seq.isBurstShot ? 0.82 : 1.30);
  if (isMine && seq.qte && t < resolveT) {
    const qte = seq.qte;
    const prog = Math.max(0, Math.min(1, t / resolveT));
    const sweetMid = (qte.sweetMin + qte.sweetMax) / 2;
    const targetR = 165 - (sweetMid / resolveT) * 120;
    const curR = 165 - prog * 120;
    const inSweet = t >= qte.sweetMin && t <= qte.sweetMax;

    ctx.save();
    ctx.translate(cx, gunY);
    if (qte.hit) {
      ctx.strokeStyle = 'rgba(253, 224, 71, 0.95)';
      ctx.lineWidth = 5;
      ctx.shadowColor = '#fbbf24';
      ctx.shadowBlur = 18;
      ctx.beginPath();
      ctx.arc(0, 0, targetR + 6, 0, Math.PI * 2);
      ctx.stroke();
    } else if (qte.active) {
      // 黃金目標區光環
      ctx.strokeStyle = inSweet ? 'rgba(253, 224, 71, 0.96)' : 'rgba(251, 191, 36, 0.42)';
      ctx.lineWidth = inSweet ? 6 : 3;
      if (inSweet) {
        ctx.shadowColor = '#f59e0b';
        ctx.shadowBlur = 18;
      }
      ctx.beginPath();
      ctx.arc(0, 0, targetR, 0, Math.PI * 2);
      ctx.stroke();

      // 收縮心跳光圈
      ctx.shadowBlur = 0;
      ctx.strokeStyle = inSweet ? '#fef08a' : 'rgba(248, 250, 252, 0.78)';
      ctx.lineWidth = inSweet ? 3.5 : 2.2;
      ctx.beginPath();
      ctx.arc(0, 0, Math.max(36, curR), 0, Math.PI * 2);
      ctx.stroke();

      // 精簡直覺標籤（不寫說明書）
      ctx.font = '900 13px -apple-system, BlinkMacSystemFont, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = inSweet ? '#fde047' : 'rgba(226, 232, 240, 0.75)';
      ctx.fillText(inSweet ? '⚡ 點擊壓槍！' : '⚡ 光圈重合時點擊', 0, targetR + 28);
    }
    ctx.restore();
  }

  if (t >= resolveT && seq.bullet === 'live') {
    const crackA = Math.max(0, 1 - (t - 1.30) / 0.95);
    ctx.save();
    ctx.strokeStyle = `rgba(255, 255, 255, ${crackA * 0.75})`;
    ctx.lineWidth = 2;
    const rays = [0.2, 0.9, 1.7, 2.4, 3.2, 4.1, 5.0, 5.8];
    rays.forEach((ang, idx) => {
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      const midR = 55 + (idx % 3) * 25;
      const mx = cx + Math.cos(ang) * midR;
      const my = cy + Math.sin(ang) * midR;
      ctx.lineTo(mx, my);
      ctx.lineTo(cx + Math.cos(ang + 0.14) * 220, cy + Math.sin(ang + 0.14) * 220);
      ctx.stroke();
    });
    ctx.restore();
  }

  ctx.textAlign = 'center';
  ctx.shadowColor = '#000';
  ctx.shadowBlur = 10;
  if (t < 0.85) {
    ctx.font = '900 15px -apple-system, BlinkMacSystemFont, sans-serif';
    ctx.fillStyle = '#e2e8f0';
    ctx.fillText(isMine ? '槍口正對準你自己……' : `${state.stageSpec?.name || '對手'}舉槍對準自己……`, cx, 36);
  } else if (t < 1.30) {
    ctx.font = '900 18px -apple-system, BlinkMacSystemFont, sans-serif';
    ctx.fillStyle = '#fde047';
    ctx.fillText(isMine ? '「喀啦……」屏息，扣下扳機' : '「喀啦……」對手扣下扳機', cx, 38);
  } else {
    ctx.font = '900 24px -apple-system, BlinkMacSystemFont, sans-serif';
    ctx.fillStyle = seq.bullet === 'blank' ? '#6ee7b7' : '#f87171';
    ctx.fillText(seq.bullet === 'blank' ? '⚪ 咔噠！空彈存活！' : '💥 砰！！中彈了！', cx, H - 28);
  }
  ctx.shadowBlur = 0;

  ctx.restore();
}

function drawAfterimages() {
  state.afterimages.forEach(g => {
    const alpha = Math.max(0, (g.life / g.maxLife) * 0.52);
    ctx.save();
    ctx.globalAlpha = alpha;
    const grad = ctx.createRadialGradient(g.x, g.y - 6, 4, g.x, g.y - 6, g.radius * 1.45);
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(0.4, g.color);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(g.x, g.y - 4, g.radius * 1.1, g.radius * 1.4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  });
}

function drawBeams() {
  state.beams.forEach(b => {
    const alpha = Math.max(0, b.life / b.maxLife);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.lineCap = 'round';
    ctx.shadowColor = b.color;
    ctx.shadowBlur = b.style === 'laser' ? 28 : 16;

    if (b.style === 'siphon') {
      const mx = (b.x0 + b.x1) / 2 + Math.sin(b.life * 22) * 28;
      const my = (b.y0 + b.y1) / 2;
      ctx.strokeStyle = b.color;
      ctx.lineWidth = b.width * alpha + 2;
      ctx.beginPath();
      ctx.moveTo(b.x0, b.y0);
      ctx.quadraticCurveTo(mx, my, b.x1, b.y1);
      ctx.stroke();

      ctx.strokeStyle = b.coreColor;
      ctx.lineWidth = Math.max(2, b.width * 0.45 * alpha);
      ctx.beginPath();
      ctx.moveTo(b.x0, b.y0);
      ctx.quadraticCurveTo(mx, my, b.x1, b.y1);
      ctx.stroke();
    } else {
      const pulse = 1 + Math.sin(b.life * 45) * 0.16;
      ctx.strokeStyle = b.color;
      ctx.lineWidth = b.width * pulse * (0.5 + alpha * 0.5);
      ctx.beginPath();
      ctx.moveTo(b.x0, b.y0);
      ctx.lineTo(b.x1, b.y1);
      ctx.stroke();

      ctx.strokeStyle = b.coreColor;
      ctx.lineWidth = b.width * 0.42 * alpha;
      ctx.beginPath();
      ctx.moveTo(b.x0, b.y0);
      ctx.lineTo(b.x1, b.y1);
      ctx.stroke();

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(b.x0, b.y0, b.width * 0.6 * alpha, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  });
}

function drawShieldBursts() {
  state.shieldBursts.forEach(sb => {
    const p = 1 - sb.life / sb.maxLife;
    const alpha = Math.max(0, sb.life / sb.maxLife);
    const r = 30 + p * (sb.shattered ? 26 : 12);
    ctx.save();
    ctx.translate(sb.x, sb.y - 4);
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = sb.shattered ? '#f87171' : '#7dd3fc';
    ctx.shadowColor = sb.shattered ? '#ef4444' : '#38bdf8';
    ctx.shadowBlur = 14;
    ctx.lineWidth = sb.shattered ? 3 : 2.2;
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3 - Math.PI / 6;
      const ox = sb.shattered ? Math.cos(a) * p * 10 : 0;
      const oy = sb.shattered ? Math.sin(a) * p * 10 : 0;
      const px = Math.cos(a) * r + ox;
      const py = Math.sin(a) * r + oy;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.stroke();
    ctx.restore();
  });
}

function drawSlashes() {
  state.slashes.forEach(s => {
    const p = 1 - s.life / s.maxLife;
    const alpha = Math.max(0, s.life / s.maxLife);
    ctx.save();
    ctx.translate(s.x, s.y);
    ctx.scale(s.scale, s.scale);
    ctx.globalAlpha = alpha;
    ctx.shadowColor = s.color;
    ctx.shadowBlur = 22;
    ctx.lineCap = 'round';

    if (s.style === 'cross') {
      // X 字交叉二連斬！
      [-0.75, 0.75].forEach((ang, idx) => {
        const subP = Math.max(0, Math.min(1, p * 1.4 - idx * 0.22));
        if (subP <= 0) return;
        ctx.save();
        ctx.rotate(ang);
        const len = 46 * subP;
        ctx.strokeStyle = s.color;
        ctx.lineWidth = 11 * alpha + 2;
        ctx.beginPath();
        ctx.moveTo(-len, 0);
        ctx.lineTo(len, 0);
        ctx.stroke();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 4 * alpha;
        ctx.beginPath();
        ctx.moveTo(-len * 0.85, 0);
        ctx.lineTo(len * 0.85, 0);
        ctx.stroke();
        ctx.restore();
      });
    } else if (s.style === 'heavy') {
      // 重裝地裂衝擊弧＋放射裂紋
      ctx.strokeStyle = s.color;
      ctx.lineWidth = 14 * alpha + 3;
      ctx.beginPath();
      ctx.arc(0, 0, 38 + p * 26, 0, Math.PI * 2);
      ctx.stroke();
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3 + 0.3;
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 3 * alpha;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * 14, Math.sin(a) * 14);
        ctx.lineTo(Math.cos(a) * (36 + p * 28), Math.sin(a) * (36 + p * 28));
        ctx.stroke();
      }
    } else {
      ctx.rotate(s.angle + p * 0.55);
      ctx.strokeStyle = s.color;
      ctx.lineWidth = 14 * alpha + 3;
      ctx.beginPath();
      ctx.arc(0, 0, 42 + p * 18, -1.25, 1.05);
      ctx.stroke();

      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 5 * alpha;
      ctx.beginPath();
      ctx.arc(0, 0, 42 + p * 18, -1.05, 0.85);
      ctx.stroke();

    }
    ctx.restore();
  });
}

function drawProjectiles() {
  state.projectiles.forEach(pr => {
    if (pr.t < 0) return;
    ctx.save();
    ctx.shadowColor = pr.color;
    ctx.shadowBlur = 16;

    // 繪製動態尾跡
    if (pr.trail && pr.trail.length > 1) {
      for (let i = 1; i < pr.trail.length; i++) {
        const prev = pr.trail[i - 1];
        const curr = pr.trail[i];
        const frac = i / pr.trail.length;
        ctx.strokeStyle = pr.color;
        ctx.globalAlpha = frac * 0.78;
        ctx.lineWidth = (pr.style === 'bomb' ? 10 : 6) * frac;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(prev.x, prev.y);
        ctx.lineTo(curr.x, curr.y);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }

    const lastPt = pr.trail && pr.trail.length >= 2 ? pr.trail[pr.trail.length - 2] : { x: pr.x0, y: pr.y0 };
    const ang = Math.atan2(pr.y - lastPt.y, pr.x - lastPt.x);
    ctx.translate(pr.x, pr.y);
    ctx.rotate(ang);

    if (pr.style === 'arrow') {
      ctx.strokeStyle = pr.color;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(-22, 0); ctx.lineTo(12, 0);
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(18, 0); ctx.lineTo(5, -6); ctx.lineTo(5, 6);
      ctx.closePath();
      ctx.fill();
    } else if (pr.style === 'bomb') {
      ctx.fillStyle = '#f97316';
      ctx.beginPath();
      ctx.arc(0, 0, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.arc(-2, -2, 6, 0, Math.PI * 2);
      ctx.fill();
    } else if (pr.style === 'bat') {
      const flap = Math.sin(performance.now() / 45) * 7;
      ctx.fillStyle = '#c084fc';
      ctx.beginPath();
      ctx.moveTo(8, 0);
      ctx.lineTo(-4, -12 + flap);
      ctx.lineTo(-2, -2);
      ctx.lineTo(-10, 0);
      ctx.lineTo(-2, 2);
      ctx.lineTo(-4, 12 - flap);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#f5d0fe';
      ctx.beginPath();
      ctx.arc(3, 0, 2.5, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = pr.color;
      ctx.beginPath();
      ctx.arc(0, 0, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(0, 0, 5.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  });
}


function drawGroundCracks() {
  (state.groundCracks || []).forEach(cr => {
    const a = Math.max(0, cr.life / cr.maxLife);
    const p = 1 - a;
    ctx.save();
    ctx.translate(cr.x, cr.y);
    ctx.scale(1, 0.42);
    // Soft glowing ground ring
    ctx.globalAlpha = a * 0.55;
    ctx.strokeStyle = cr.color;
    ctx.lineWidth = 3.2 * a + 1;
    ctx.beginPath();
    ctx.arc(0, 0, cr.radius * (0.45 + 0.55 * Math.min(1, p * 2.2)), 0, Math.PI * 2);
    ctx.stroke();

    // Jagged dark-ink + elemental fissure rays
    cr.rays.forEach(ray => {
      const grow = Math.min(1, p * 3.8);
      const ex = Math.cos(ray.ang) * ray.len * grow;
      const ey = Math.sin(ray.ang) * ray.len * grow;
      const mx = Math.cos(ray.ang + ray.midBend) * ray.len * 0.52 * grow;
      const my = Math.sin(ray.ang + ray.midBend) * ray.len * 0.52 * grow;

      ctx.globalAlpha = a * 0.88;
      ctx.strokeStyle = '#07090f';
      ctx.lineWidth = 4.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(mx, my);
      ctx.lineTo(ex, ey);
      ctx.stroke();

      ctx.globalAlpha = a * 0.72;
      ctx.strokeStyle = cr.color;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(mx, my);
      ctx.lineTo(ex, ey);
      ctx.stroke();
    });
    ctx.restore();
  });
}

function drawDebris() {
  state.debris.forEach(d => {
    const alpha = Math.max(0, d.life / d.maxLife);
    ctx.save();
    ctx.translate(d.x, d.y);
    ctx.rotate(d.rot);
    ctx.globalAlpha = alpha;
    const ratio = d.img.naturalWidth / Math.max(1, d.img.naturalHeight);
    const dw = d.size * ratio;
    const dh = d.size;
    ctx.drawImage(d.img, -dw / 2, -dh / 2, dw, dh);
    ctx.restore();
  });
}

function drawCoverImage(img, W, H) {
  const ir = img.naturalWidth / Math.max(1, img.naturalHeight);
  const vr = W / Math.max(1, H);
  let sx = 0, sy = 0, sw = img.naturalWidth, sh = img.naturalHeight;
  if (ir > vr) {
    sw = img.naturalHeight * vr;
    sx = (img.naturalWidth - sw) / 2;
  } else {
    sh = img.naturalWidth / vr;
    sy = (img.naturalHeight - sh) / 2;
  }
  ctx.drawImage(img, sx, sy, sw, sh, 0, 0, W, H);
}

export function drawCanvas() {
  if (!ctx) return;
  const { W, H } = viewport;
  const now = performance.now() / 1000;

  ctx.save();
  if (state.shake > 0) {
    ctx.translate((Math.random() - 0.5) * state.shake * 18, (Math.random() - 0.5) * state.shake * 18);
  }

  // 黑曜石古神祭壇背景（等比例裁切不變形＋暗角壓深）
  const curBg = state.chapter === 3 && bgImgCh3 ? bgImgCh3 : (state.chapter === 2 && bgImgCh2 ? bgImgCh2 : bgImg);
  if (curBg) {
    drawCoverImage(curBg, W, H);
    const vig = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.25, W / 2, H / 2, Math.max(W, H) * 0.72);
    vig.addColorStop(0, 'rgba(6, 9, 16, 0.28)');
    vig.addColorStop(1, 'rgba(5, 7, 13, 0.72)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, W, H);
  } else {
    const bg = ctx.createRadialGradient(W / 2, H / 2, 20, W / 2, H / 2, Math.max(W, H) * 0.65);
    bg.addColorStop(0, '#182238');
    bg.addColorStop(1, '#080c15');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);
  }

  // 飄浮餘燼火星（第一章）或斜向暴風雪粒子（第二章）
  ambientEmbers.forEach(e => {
    if (state.chapter === 2) {
      const y = ((e.ry + now * (e.vy * 2.2)) % 1 + 1) % 1;
      const x = ((e.rx - now * 0.14 + Math.sin(now * 1.4 + e.phase) * 0.02) % 1 + 1) % 1;
      const a = 0.28 + Math.sin(now * 2.5 + e.phase) * 0.18;
      ctx.fillStyle = `rgba(186, 230, 253, ${Math.max(0.08, a)})`;
      ctx.beginPath();
      ctx.arc(x * W, y * H, e.size * 1.15, 0, Math.PI * 2);
      ctx.fill();
    } else {
      const y = ((e.ry - now * e.vy) % 1 + 1) % 1;
      const x = ((e.rx + Math.sin(now * 0.9 + e.phase) * 0.03) % 1 + 1) % 1;
      const a = 0.22 + Math.sin(now * 2.5 + e.phase) * 0.18;
      ctx.fillStyle = `rgba(251, 191, 36, ${Math.max(0.05, a)})`;
      ctx.beginPath();
      ctx.arc(x * W, y * H, e.size, 0, Math.PI * 2);
      ctx.fill();
    }
  });

  // 第二章極寒失溫／鍋爐灼熱過載邊框光暈
  if (state.chapter === 2 && state.thermalState !== 'normal') {
    const isHot = state.thermalState === 'overheat';
    const tg = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.3, W / 2, H / 2, Math.max(W, H) * 0.72);
    tg.addColorStop(0, 'rgba(0,0,0,0)');
    tg.addColorStop(1, isHot ? 'rgba(249, 115, 22, 0.34)' : 'rgba(56, 189, 248, 0.36)');
    ctx.fillStyle = tg;
    ctx.fillRect(0, 0, W, H);
  }

  // 召喚石台底座
  drawArenaSlots(W, H);
  drawGroundCracks();

  // 高實彈率（>= 50%）壓迫紅光脈動
  if (state.phase === 'ROULETTE' && !state.shotSeq) {
    const rem = 6 - state.chamberIdx;
    const remLive = state.chambers.slice(state.chamberIdx).filter(c => c === 'live').length;
    const liveProb = rem > 0 ? remLive / rem : 0;
    if (liveProb >= 0.5) {
      const pulse = 0.18 + Math.abs(Math.sin(performance.now() / 320)) * 0.24;
      const danger = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.25, W / 2, H / 2, Math.max(W, H) * 0.72);
      danger.addColorStop(0, 'rgba(220, 38, 38, 0)');
      danger.addColorStop(1, `rgba(220, 38, 38, ${pulse})`);
      ctx.fillStyle = danger;
      ctx.fillRect(0, 0, W, H);
    }
  }

  const anim = state.activeAnim;
  const inAction = anim && anim.stage !== 'pause';
  const getAnimState = u => {
    if (!anim || anim.unit !== u) return 'idle';
    if (anim.stage === 'windup') return 'windup';
    if (anim.stage === 'lunge' || anim.stage === 'cast') return 'strike';
    return 'idle';
  };

  if (inAction) {
    state.enemyUnits.forEach((u, i) => {
      if (u !== anim.unit && u !== anim.targetUnit) { drawSkeletalMonster(ctx, u, 'idle', H, null, u.side === 'mine' ? state.myUnits.length : state.enemyUnits.length); drawUnitHUD(u, i); }
    });
    state.myUnits.forEach((u, i) => {
      if (u !== anim.unit && u !== anim.targetUnit) { drawSkeletalMonster(ctx, u, 'idle', H, null, u.side === 'mine' ? state.myUnits.length : state.enemyUnits.length); drawUnitHUD(u, i); }
    });
    ctx.fillStyle = 'rgba(4, 7, 15, 0.48)';
    ctx.fillRect(0, 0, W, H);

    if (anim.isAoe && !anim.isBetrayal) {
      const oppUnits = anim.unit?.side === 'mine' ? state.enemyUnits : state.myUnits;
      oppUnits.forEach((tu) => {
        if (tu.hp <= 0) return;
        ctx.save();
        ctx.strokeStyle = 'rgba(251, 191, 36, 0.9)';
        ctx.lineWidth = 2.5;
        ctx.setLineDash([6, 4]);
        ctx.beginPath();
        ctx.ellipse(tu.x, tu.y + 34, 38, 12, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
        drawSkeletalMonster(ctx, tu, 'idle', H, null, tu.side === 'mine' ? state.myUnits.length : state.enemyUnits.length);
        drawUnitHUD(tu, -1);
      });
    } else if (anim.targetUnit && anim.targetUnit.hp > 0) {
      ctx.save();
      ctx.strokeStyle = 'rgba(248, 113, 113, 0.85)';
      ctx.lineWidth = 2.5;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.ellipse(anim.targetUnit.x, anim.targetUnit.y + 34, 38, 12, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
      drawSkeletalMonster(ctx, anim.targetUnit, 'idle', H, null, anim.targetUnit.side === 'mine' ? state.myUnits.length : state.enemyUnits.length);
      drawUnitHUD(anim.targetUnit, -1);
    }

    drawAfterimages();
    if (anim.unit) {
      const animMeta = {
        attackStyle: anim.attackStyle || 'default',
        progress: Math.max(0, Math.min(1, 1 - anim.timer / Math.max(0.01, anim.dur)))
      };
      drawSkeletalMonster(ctx, anim.unit, getAnimState(anim.unit), H, animMeta, anim.unit.side === 'mine' ? state.myUnits.length : state.enemyUnits.length);
      drawUnitHUD(anim.unit, -1);
      if (anim.stage === 'windup' && anim.skillName) {
        ctx.save();
        ctx.font = '900 13px -apple-system, BlinkMacSystemFont, sans-serif';
        ctx.textAlign = 'center';
        const txt = `⚡ ${anim.skillName}`;
        const tw = ctx.measureText(txt).width + 18;
        const bx = Math.max(tw / 2 + 8, Math.min(W - tw / 2 - 8, anim.unit.x));
        const by = anim.unit.side === 'mine' ? anim.unit.y - 78 : anim.unit.y + 68;
        ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.roundRect(bx - tw / 2, by - 12, tw, 24, 999);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#fde68a';
        ctx.fillText(txt, bx, by + 4.5);
        ctx.restore();
      }
    }
  } else {
    state.enemyUnits.forEach((u, i) => { drawSkeletalMonster(ctx, u, 'idle', H, null, u.side === 'mine' ? state.myUnits.length : state.enemyUnits.length); drawUnitHUD(u, i); });
    state.myUnits.forEach((u, i) => { drawSkeletalMonster(ctx, u, 'idle', H, null, u.side === 'mine' ? state.myUnits.length : state.enemyUnits.length); drawUnitHUD(u, i); });
  }

  drawDebris();
  drawBeams();
  drawProjectiles();
  drawSlashes();
  drawShieldBursts();
  drawUltimateFx(W, H);

  // v8.0: 戰場中央完全淨空（6 膛狀態改整合至底部圓形板機環，絕不再擋住中間怪獸的頭！）

  drawSoulLinkOverlay(W, H, now);
  if (state.phase === 'BATTLE') {
    drawBattleActiveQte(W, H, now);
  }
  if (state.snipe && state.snipe.active) {
    drawBulletTimeSnipe(W, H, now);
  }
  if (state.phase === 'FINISHING' && state.stageEndPending) {
    drawFinishingOverlay(W, H);
  }

  if (state.shotSeq) {
    drawShotCinematic();
  }

  state.shockwaves.forEach(sw => {
    const p = 1 - sw.life / sw.maxLife;
    ctx.save();
    ctx.globalAlpha = Math.max(0, sw.life / sw.maxLife);
    ctx.strokeStyle = sw.color;
    ctx.lineWidth = 4.5 * (1 - p * 0.5);
    ctx.beginPath();
    ctx.arc(sw.x, sw.y, sw.r + (sw.maxR - sw.r) * p, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  });

  state.particles.forEach(p => {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.globalAlpha = 1;

  if (state.bloodVignette > 0) {
    const bv = state.bloodVignette;
    const grad = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.2, W / 2, H / 2, Math.max(W, H) * 0.72);
    grad.addColorStop(0, 'rgba(185, 28, 28, 0)');
    grad.addColorStop(1, `rgba(185, 28, 28, ${bv * 0.78})`);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);
  }

  state.floats.forEach(ft => {
    ctx.globalAlpha = Math.max(0, Math.min(1, ft.life));
    ctx.font = `900 ${ft.size}px -apple-system, BlinkMacSystemFont, sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillStyle = '#000';
    ctx.fillText(ft.text, ft.x + 2, ft.y + 2);
    ctx.fillStyle = ft.color;
    ctx.fillText(ft.text, ft.x, ft.y);
  });
  ctx.globalAlpha = 1;

  // v7.0: 護眼無刺眼全屏閃白（僅保留血祭暗角與局部手繪特效）
  ctx.restore();
}

/** 戰中主動互動視覺提示：🎯 破綻補槍紅圈 ＆ 🛡️ 瞬間格擋藍金盾環 */
function drawBattleActiveQte(W, H, now) {
  // 1. 🎯 破綻補槍（敵方怪獸身上閃爍紅色瞄準環）
  const wp = state.battleWeakpoint;
  if (wp && wp.unit && wp.unit.hp > 0) {
    const u = wp.unit;
    const ratio = Math.max(0, Math.min(1, wp.life / wp.maxLife));
    const pulse = 1 + Math.sin(now * 16) * 0.08;
    const r = 36 * pulse;
    ctx.save();
    ctx.translate(u.x, u.y);
    ctx.strokeStyle = 'rgba(239, 68, 68, 0.35)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();

    // 倒數紅金弧
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 4.5;
    ctx.shadowColor = '#ef4444';
    ctx.shadowBlur = 14;
    ctx.beginPath();
    ctx.arc(0, 0, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * ratio);
    ctx.stroke();

    // 十字準星
    ctx.shadowBlur = 0;
    ctx.strokeStyle = '#fef08a';
    ctx.lineWidth = 2;
    [[-r - 8, 0, -r + 6, 0], [r - 6, 0, r + 8, 0], [0, -r - 8, 0, -r + 6], [0, r - 6, 0, r + 8]].forEach(([x1, y1, x2, y2]) => {
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    });

    ctx.font = '900 12px -apple-system, BlinkMacSystemFont, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fde047';
    ctx.shadowColor = '#000';
    ctx.shadowBlur = 6;
    ctx.fillText('🎯 補槍', 0, -r - 12);
    ctx.restore();
  }

  // 2. 🛡️ 瞬間格擋（敵方出招前，我方受擊點亮起藍金盾環）
  const a = state.activeAnim;
  if (a && a.blockQte && a.blockQte.active && (a.stage === 'windup' || a.stage === 'lunge' || a.stage === 'cast')) {
    const bx = a.isAoe ? W / 2 : (a.targetUnit ? a.targetUnit.x : W / 2);
    const by = a.isAoe ? H * 0.72 : (a.targetUnit ? a.targetUnit.y : H - 64);
    const pulse = 1 + Math.sin(now * 18) * 0.09;
    const r = (a.isAoe ? 52 : 42) * pulse;
    ctx.save();
    ctx.translate(bx, by);
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 4.5;
    ctx.shadowColor = '#38bdf8';
    ctx.shadowBlur = 16;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(253, 224, 71, 0.85)';
    ctx.lineWidth = 2;
    ctx.setLineDash([7, 5]);
    ctx.beginPath();
    ctx.arc(0, 0, r + 7, now * 3, now * 3 + Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.font = '900 13px -apple-system, BlinkMacSystemFont, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#bae6fd';
    ctx.shadowColor = '#000';
    ctx.shadowBlur = 6;
    ctx.fillText('🛡️ 點擊格擋', 0, -r - 12);
    ctx.restore();
  }
}

/** v9.0 帥氣全場終極大招特效渲染層（隕石雨／審判天雷／血月十字斬／天隕冰槍／永夜血雨／賢者核彈／絕對零度星環／深淵十字） */
function drawUltimateFx(W, H) {
  const list = state.ultimateFx || [];
  if (list.length === 0) return;

  list.forEach(fx => {
    const p = Math.max(0, Math.min(1, fx.t / Math.max(0.01, fx.dur)));
    const fade = p < 0.72 ? 1 : Math.max(0, (1 - p) / 0.28);
    const ty = fx.targetY;
    ctx.save();

    if (fx.type === 'meteor_rain') {
      // 暗紅末日天幕
      ctx.fillStyle = `rgba(127, 29, 29, ${0.38 * fade})`;
      ctx.fillRect(0, 0, W, H);
      const n = fx.count || 5;
      for (let i = 0; i < n; i++) {
        const delay = i * 0.09;
        const mp = Math.max(0, Math.min(1, (p - delay) / 0.48));
        if (mp <= 0) continue;
        const landX = W * (0.14 + (i / Math.max(1, n - 1)) * 0.72);
        const startX = landX + 95;
        const startY = -55;
        if (mp < 0.72) {
          const fp = mp / 0.72;
          const x = startX + (landX - startX) * fp;
          const y = startY + (ty - startY) * fp;
          // 烈焰尾跡
          const grad = ctx.createLinearGradient(x, y, x + 55, y - 90);
          grad.addColorStop(0, 'rgba(254, 240, 138, 0.95)');
          grad.addColorStop(0.45, 'rgba(249, 115, 22, 0.85)');
          grad.addColorStop(1, 'rgba(220, 38, 38, 0)');
          ctx.strokeStyle = grad;
          ctx.lineWidth = 22;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.lineTo(x + 55, y - 90);
          ctx.stroke();
          // 隕石熔岩核心
          ctx.fillStyle = '#451a03';
          ctx.strokeStyle = '#fb923c';
          ctx.lineWidth = 3.5;
          ctx.shadowColor = '#f97316';
          ctx.shadowBlur = 22;
          ctx.beginPath();
          ctx.arc(x, y, 19, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.shadowBlur = 0;
          ctx.fillStyle = '#fef08a';
          ctx.beginPath();
          ctx.arc(x - 4, y + 4, 8, 0, Math.PI * 2);
          ctx.fill();
        } else {
          // 墜地爆炎環
          const ep = (mp - 0.72) / 0.28;
          const ea = Math.max(0, 1 - ep);
          const bg = ctx.createRadialGradient(landX, ty, 4, landX, ty, 30 + ep * 75);
          bg.addColorStop(0, `rgba(254, 249, 195, ${ea})`);
          bg.addColorStop(0.5, `rgba(249, 115, 22, ${ea * 0.85})`);
          bg.addColorStop(1, 'rgba(185, 28, 28, 0)');
          ctx.fillStyle = bg;
          ctx.beginPath();
          ctx.arc(landX, ty, 30 + ep * 75, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    } else if (fx.type === 'thunder_storm') {
      // 雷雲壓暗＋瞬間白金電閃
      const flash = p < 0.22 ? (1 - p / 0.22) * 0.36 : 0;
      ctx.fillStyle = `rgba(7, 12, 28, ${0.52 * fade})`;
      ctx.fillRect(0, 0, W, H);
      if (flash > 0) {
        ctx.fillStyle = `rgba(186, 230, 253, ${flash})`;
        ctx.fillRect(0, 0, W, H);
      }
      const n = fx.count || 5;
      for (let i = 0; i < n; i++) {
        const delay = i * 0.06;
        const bp = Math.max(0, Math.min(1, (p - delay) / 0.65));
        if (bp <= 0 || bp >= 1) continue;
        const ba = Math.sin(bp * Math.PI);
        const bx = W * (0.12 + (i / Math.max(1, n - 1)) * 0.76);
        const segs = 7;
        const pts = [{ x: bx + (i % 2 ? 12 : -12), y: 0 }];
        for (let s = 1; s < segs; s++) {
          const jitter = Math.sin(fx.seed + i * 7 + s * 13) * 24;
          pts.push({ x: bx + jitter, y: (ty / segs) * s });
        }
        pts.push({ x: bx, y: ty + 18 });

        // 藍金粗電光外暈
        ctx.strokeStyle = `rgba(56, 189, 248, ${ba * 0.85})`;
        ctx.lineWidth = 14;
        ctx.shadowColor = '#38bdf8';
        ctx.shadowBlur = 24;
        ctx.beginPath();
        pts.forEach((pt, idx) => idx === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y));
        ctx.stroke();

        // 純白金雷柱核心
        ctx.shadowBlur = 0;
        ctx.strokeStyle = `rgba(254, 249, 195, ${ba})`;
        ctx.lineWidth = 4.5;
        ctx.beginPath();
        pts.forEach((pt, idx) => idx === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y));
        ctx.stroke();

        // 落點電弧圈
        ctx.strokeStyle = `rgba(253, 224, 71, ${ba})`;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.ellipse(bx, ty + 18, 22 + bp * 36, 9 + bp * 12, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    } else if (fx.type === 'blood_moon') {
      // 巨型血月升起＋全屏紅黑十字斬
      ctx.fillStyle = `rgba(15, 2, 8, ${0.58 * fade})`;
      ctx.fillRect(0, 0, W, H);
      const moonY = ty - 28;
      const moonR = 54 + Math.min(1, p * 2.5) * 24;
      const mg = ctx.createRadialGradient(W / 2, moonY, 8, W / 2, moonY, moonR * 1.45);
      mg.addColorStop(0, `rgba(254, 202, 202, ${0.9 * fade})`);
      mg.addColorStop(0.45, `rgba(220, 38, 38, ${0.85 * fade})`);
      mg.addColorStop(1, 'rgba(127, 29, 29, 0)');
      ctx.fillStyle = mg;
      ctx.beginPath();
      ctx.arc(W / 2, moonY, moonR * 1.45, 0, Math.PI * 2);
      ctx.fill();

      // 兩道全屏交叉血月巨刃
      const sp = Math.min(1, p / 0.55);
      const lines = [
        [W * 0.04, ty - 75, W * 0.96, ty + 75],
        [W * 0.96, ty - 75, W * 0.04, ty + 75]
      ];
      lines.forEach(([x1, y1, x2, y2]) => {
        const cx2 = x1 + (x2 - x1) * sp;
        const cy2 = y1 + (y2 - y1) * sp;
        ctx.strokeStyle = `rgba(239, 68, 68, ${0.92 * fade})`;
        ctx.lineWidth = 22 * fade;
        ctx.shadowColor = '#ef4444';
        ctx.shadowBlur = 24;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(cx2, cy2);
        ctx.stroke();

        ctx.shadowBlur = 0;
        ctx.strokeStyle = `rgba(255, 241, 242, ${fade})`;
        ctx.lineWidth = 6 * fade;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(cx2, cy2);
        ctx.stroke();
      });
    } else if (fx.type === 'ice_lances') {
      // 永凍天隕冰槍齊射
      ctx.fillStyle = `rgba(8, 30, 56, ${0.38 * fade})`;
      ctx.fillRect(0, 0, W, H);
      const n = fx.count || 5;
      for (let i = 0; i < n; i++) {
        const delay = i * 0.06;
        const lp = Math.max(0, Math.min(1, (p - delay) / 0.55));
        if (lp <= 0) continue;
        const lx = W * (0.14 + (i / Math.max(1, n - 1)) * 0.72);
        const ly = -60 + (ty + 75) * Math.min(1, lp * 1.45);
        ctx.save();
        ctx.translate(lx, ly);
        ctx.fillStyle = `rgba(186, 230, 253, ${0.95 * fade})`;
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 2.5;
        ctx.shadowColor = '#38bdf8';
        ctx.shadowBlur = 18;
        ctx.beginPath();
        ctx.moveTo(0, 26);
        ctx.lineTo(-11, -38);
        ctx.lineTo(0, -56);
        ctx.lineTo(11, -38);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
    } else if (fx.type === 'blood_rain') {
      // 永夜血雨
      ctx.fillStyle = `rgba(88, 10, 32, ${0.34 * fade})`;
      ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = `rgba(244, 63, 94, ${0.82 * fade})`;
      ctx.lineWidth = 2.6;
      for (let i = 0; i < 26; i++) {
        const rx = ((i * 53 + fx.seed * 19) % W);
        const ry = ((i * 41 + p * 420) % (ty + 110));
        ctx.beginPath();
        ctx.moveTo(rx, ry - 26);
        ctx.lineTo(rx - 10, ry);
        ctx.stroke();
      }
    } else if (fx.type === 'alch_nuke') {
      // 末日賢者紫金核爆
      const r = 24 + p * 185;
      const g = ctx.createRadialGradient(W / 2, ty, 6, W / 2, ty, r);
      g.addColorStop(0, `rgba(254, 240, 138, ${fade})`);
      g.addColorStop(0.45, `rgba(168, 85, 247, ${fade * 0.85})`);
      g.addColorStop(1, 'rgba(88, 28, 135, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(W / 2, ty, r, 0, Math.PI * 2);
      ctx.fill();
    } else if (fx.type === 'frost_ring') {
      // 絕對零度星環法陣
      ctx.save();
      ctx.translate(W / 2, ty);
      ctx.rotate(p * 2.2);
      const r = 42 + Math.min(1, p * 2) * 95;
      ctx.strokeStyle = `rgba(125, 211, 252, ${fade})`;
      ctx.lineWidth = 3.5;
      ctx.shadowColor = '#38bdf8';
      ctx.shadowBlur = 18;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.stroke();
      for (let k = 0; k < 6; k++) {
        const a = (k * Math.PI) / 3;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
        ctx.lineTo(Math.cos(a + Math.PI * 2 / 3) * r, Math.sin(a + Math.PI * 2 / 3) * r);
        ctx.stroke();
      }
      ctx.restore();
    } else if (fx.type === 'dark_cross') {
      // 深淵十字裁決（黑金巨十字劍氣）
      const sp = Math.min(1, p / 0.45);
      ctx.strokeStyle = `rgba(251, 191, 36, ${fade})`;
      ctx.lineWidth = 18 * fade;
      ctx.shadowColor = '#f59e0b';
      ctx.shadowBlur = 22;
      ctx.beginPath();
      ctx.moveTo(W / 2, ty - 110 * sp);
      ctx.lineTo(W / 2, ty + 110 * sp);
      ctx.moveTo(W / 2 - 145 * sp, ty);
      ctx.lineTo(W / 2 + 145 * sp, ty);
      ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = `rgba(15, 23, 42, ${fade})`;
      ctx.lineWidth = 7 * fade;
      ctx.beginPath();
      ctx.moveTo(W / 2, ty - 105 * sp);
      ctx.lineTo(W / 2, ty + 105 * sp);
      ctx.moveTo(W / 2 - 140 * sp, ty);
      ctx.lineTo(W / 2 + 140 * sp, ty);
      ctx.stroke();
    } else if (fx.type === 'seraph_judgment') {
      // 🌟 血月天罰・六翼隕滅（黑金審判光柱＋墜落猩紅羽刃）
      ctx.fillStyle = `rgba(40, 4, 16, ${0.42 * fade})`;
      ctx.fillRect(0, 0, W, H);
      [0.2, 0.5, 0.8].forEach((xr, idx) => {
        const px = W * xr;
        const bw = (idx === 1 ? 58 : 34) * (1 - p * 0.35);
        const grad = ctx.createLinearGradient(px - bw, 0, px + bw, 0);
        grad.addColorStop(0, 'rgba(244, 63, 94, 0)');
        grad.addColorStop(0.35, `rgba(244, 63, 94, ${0.78 * fade})`);
        grad.addColorStop(0.5, `rgba(254, 240, 138, ${0.95 * fade})`);
        grad.addColorStop(0.65, `rgba(244, 63, 94, ${0.78 * fade})`);
        grad.addColorStop(1, 'rgba(244, 63, 94, 0)');
        ctx.fillStyle = grad;
        ctx.fillRect(px - bw, 0, bw * 2, ty + 48);
      });
      for (let i = 0; i < 12; i++) {
        const fxX = W * (0.08 + ((i * 37 + fx.seed * 13) % 84) / 100);
        const fxY = ((p * 1.4 + i * 0.09) % 1) * (ty + 90);
        ctx.save();
        ctx.translate(fxX, fxY);
        ctx.rotate(-0.4 + Math.sin(p * 8 + i) * 0.35);
        ctx.fillStyle = i % 2 === 0 ? `rgba(253, 224, 71, ${fade})` : `rgba(244, 63, 94, ${fade})`;
        ctx.beginPath();
        ctx.ellipse(0, 0, 12, 3.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    ctx.restore();
  });
}

/** 子彈時間・拖曳狙擊視覺層（慢動作暗角、雷射瞄準線、六膛十字準星與目標鎖定框） */
function drawBulletTimeSnipe(W, H, now) {
  const sn = state.snipe;
  if (!sn || !sn.active) return;

  if (sn.inCancelZone) {
    ctx.save();
    ctx.fillStyle = 'rgba(2, 6, 16, 0.36)';
    ctx.fillRect(0, 0, W, H);
    const pulseY = Math.sin(now * 10) * 5;
    ctx.font = '900 15px -apple-system, BlinkMacSystemFont, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fde047';
    ctx.shadowColor = '#000';
    ctx.shadowBlur = 8;
    ctx.fillText('▲ 繼續往上拖曳進入子彈時間瞄準', W / 2, H - 36 + pulseY);
    ctx.font = '700 12px -apple-system, BlinkMacSystemFont, sans-serif';
    ctx.fillStyle = '#cbd5e1';
    ctx.fillText('（此處放手取消 · 不扣餘燼）', W / 2, H - 16);
    ctx.restore();
    return;
  }

  ctx.save();
  // 1. 子彈時間深色暗角 + 上下電影黑邊
  const vg = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.24, W / 2, H / 2, Math.max(W, H) * 0.72);
  vg.addColorStop(0, 'rgba(6, 10, 22, 0.18)');
  vg.addColorStop(1, 'rgba(2, 4, 12, 0.68)');
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, W, H);

  ctx.fillStyle = 'rgba(0, 0, 0, 0.58)';
  ctx.fillRect(0, 0, W, 12);
  ctx.fillRect(0, H - 12, W, 12);

  // 2. 頂部 Boss 本體可狙擊區提示
  const bossLocked = sn.targetType === 'boss';
  ctx.save();
  ctx.strokeStyle = bossLocked ? '#e879f9' : 'rgba(192, 132, 252, 0.45)';
  ctx.fillStyle = bossLocked ? 'rgba(88, 28, 135, 0.55)' : 'rgba(15, 23, 42, 0.52)';
  ctx.lineWidth = bossLocked ? 2.5 : 1.5;
  ctx.beginPath();
  ctx.roundRect(W / 2 - 78, 16, 156, 26, 999);
  ctx.fill();
  ctx.stroke();
  ctx.font = '900 12px -apple-system, BlinkMacSystemFont, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = bossLocked ? '#fef08a' : '#e9d5ff';
  ctx.fillText(bossLocked ? '💀 鎖定本體！放手狙殺' : '💀 瞄準此處直擊本體', W / 2, 33);
  ctx.restore();

  // 3. 標示可「打斷」的蓄力敵怪與可「融冰」的冰凍我方
  const anim = state.activeAnim;
  if (anim && anim.unit && anim.unit.side === 'enemy' && anim.unit.hp > 0 &&
      (anim.stage === 'windup' || anim.stage === 'lunge' || anim.stage === 'cast')) {
    const u = anim.unit;
    ctx.save();
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 3;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    ctx.arc(u.x, u.y, 44 + Math.sin(now * 16) * 3, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }
  state.myUnits.forEach(u => {
    if (u.hp > 0 && u.frozen) {
      ctx.save();
      ctx.strokeStyle = '#fb923c';
      ctx.lineWidth = 2.5;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.arc(u.x, u.y, 42 + Math.sin(now * 14) * 3, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }
  });

  // 4. 瞄準配色
  const palette = {
    counter: { main: '#fde047', glow: '#f59e0b', label: '⚡ 鎖定打斷！1.5× 貫穿' },
    enemy:   { main: '#ef4444', glow: '#f87171', label: '🎯 無視護盾貫穿狙擊' },
    thaw:    { main: '#fb923c', glow: '#f97316', label: '🔥 火彈融冰 +25% 狂熱' },
    boss:    { main: '#e879f9', glow: '#c084fc', label: '💀 直擊敵方本體真傷' },
    none:    { main: '#cbd5e1', glow: '#94a3b8', label: '拖至目標放手開火' }
  };
  const pal = palette[sn.targetType || 'none'] || palette.none;

  // 5. 從底部左輪射出的雷射瞄準線
  ctx.save();
  ctx.strokeStyle = pal.main;
  ctx.lineWidth = sn.targetType && sn.targetType !== 'none' ? 2.6 : 1.6;
  ctx.globalAlpha = sn.targetType && sn.targetType !== 'none' ? 0.85 : 0.45;
  ctx.setLineDash([8, 6]);
  ctx.beginPath();
  ctx.moveTo(W / 2, H);
  ctx.lineTo(sn.x, sn.y);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();

  // 6. 目標鎖定四角括號
  if (sn.targetUnit && sn.targetUnit.hp > 0) {
    const tu = sn.targetUnit;
    const boxR = 38 + Math.sin(now * 20) * 2.5;
    ctx.save();
    ctx.translate(tu.x, tu.y);
    ctx.strokeStyle = pal.main;
    ctx.lineWidth = 3.5;
    ctx.shadowColor = pal.glow;
    ctx.shadowBlur = 14;
    const arm = 13;
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sy]) => {
      ctx.beginPath();
      ctx.moveTo(sx * boxR, sy * (boxR - arm));
      ctx.lineTo(sx * boxR, sy * boxR);
      ctx.lineTo(sx * (boxR - arm), sy * boxR);
      ctx.stroke();
    });
    ctx.restore();
  }

  // 7. 旋轉六膛十字準星 + 3.5 秒倒數光環
  const ratio = Math.max(0, Math.min(1, sn.timer / Math.max(0.1, sn.maxTimer || 3.5)));
  const r = sn.targetType && sn.targetType !== 'none' ? 28 : 32;
  ctx.save();
  ctx.translate(sn.x, sn.y);

  // 倒數外環
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(0, 0, r + 6, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = pal.main;
  ctx.lineWidth = 4.5;
  ctx.shadowColor = pal.glow;
  ctx.shadowBlur = 16;
  ctx.beginPath();
  ctx.arc(0, 0, r + 6, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * ratio);
  ctx.stroke();

  // 內圈與旋轉六膛點
  ctx.shadowBlur = 0;
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.55, 0, Math.PI * 2);
  ctx.stroke();

  for (let i = 0; i < 6; i++) {
    const ang = now * 2.4 + (i * Math.PI) / 3;
    ctx.fillStyle = pal.main;
    ctx.beginPath();
    ctx.arc(Math.cos(ang) * (r * 0.8), Math.sin(ang) * (r * 0.8), 2.3, 0, Math.PI * 2);
    ctx.fill();
  }

  // 十字線
  ctx.strokeStyle = pal.main;
  ctx.lineWidth = 2.2;
  [[-r - 12, 0, -r + 5, 0], [r - 5, 0, r + 12, 0], [0, -r - 12, 0, -r + 5], [0, r - 5, 0, r + 12]].forEach(([x1, y1, x2, y2]) => {
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  });

  // 準星上方狀態字
  ctx.font = '900 13px -apple-system, BlinkMacSystemFont, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = pal.main;
  ctx.shadowColor = '#000';
  ctx.shadowBlur = 7;
  ctx.fillText(pal.label, 0, -r - 18);
  ctx.restore();

  ctx.restore();
}

/** 最後一擊終結停頓暗角過場 */
function drawFinishingOverlay(W, H) {
  const pend = state.stageEndPending;
  if (!pend) return;
  const p = 1 - Math.max(0, Math.min(1, pend.timer / Math.max(0.1, pend.maxTimer || 1.15)));
  ctx.save();
  if (pend.outcome === 'win') {
    const grad = ctx.createRadialGradient(W / 2, H * 0.3, 20, W / 2, H * 0.4, Math.max(W, H) * 0.8);
    grad.addColorStop(0, `rgba(253, 224, 71, ${Math.max(0, 0.24 * (1 - p))})`);
    grad.addColorStop(1, `rgba(4, 6, 14, ${p * 0.58})`);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);
  } else {
    ctx.fillStyle = `rgba(30, 4, 8, ${0.18 + p * 0.52})`;
    ctx.fillRect(0, 0, W, H);
  }
  ctx.restore();
}

/** 第三章永久解鎖「一筆劃雙魔合擊（靈魂血契）」連線視覺層 */
function drawSoulLinkOverlay(W, H, now) {
  const canDrawPre = (state.phase === 'ROULETTE' || state.phase === 'PRE_BATTLE') && isSoulLinkUnlocked() && state.myUnits.length >= 2 && !state.shotSeq;

  // 1. 已締結的靈魂血契鎖鏈（戰前＆戰鬥觸發前持續顯示）
  if (state.soulLink && !state.soulLink.triggered) {
    const a = state.myUnits.find(u => u.uid === state.soulLink.aUid && u.hp > 0);
    const b = state.myUnits.find(u => u.uid === state.soulLink.bUid && u.hp > 0);
    if (a && b) {
      ctx.save();
      const grad = ctx.createLinearGradient(a.x, a.y, b.x, b.y);
      grad.addColorStop(0, '#fde047');
      grad.addColorStop(0.5, '#f43f5e');
      grad.addColorStop(1, '#fde047');
      ctx.strokeStyle = grad;
      ctx.lineWidth = 4.5 + Math.sin(now * 10) * 1.2;
      ctx.shadowColor = '#fde047';
      ctx.shadowBlur = 14;
      ctx.setLineDash([10, 6]);
      ctx.lineDashOffset = -now * 48;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.quadraticCurveTo((a.x + b.x) / 2, (a.y + b.y) / 2 - 22, b.x, b.y);
      ctx.stroke();
      ctx.setLineDash([]);

      [a, b].forEach(u => {
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.arc(u.x, u.y + 8, 34, 0, Math.PI * 2);
        ctx.stroke();
      });

      const mx = (a.x + b.x) / 2;
      const my = (a.y + b.y) / 2 - 18;
      ctx.shadowBlur = 0;
      ctx.fillStyle = 'rgba(15, 10, 24, 0.88)';
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.roundRect(mx - 44, my - 10, 88, 20, 999);
      ctx.fill();
      ctx.stroke();
      ctx.font = '900 10.5px -apple-system, BlinkMacSystemFont, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#fef08a';
      ctx.fillText('⚡ 雙魔合擊', mx, my + 3.5);
      ctx.restore();
    }
  } else if (canDrawPre && !state.soulLinkDrag) {
    // 尚未結契時的極簡提示（不佔版面）
    ctx.save();
    ctx.font = '800 11px -apple-system, BlinkMacSystemFont, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = `rgba(253, 224, 71, ${0.55 + Math.sin(now * 5) * 0.25})`;
    ctx.shadowColor = '#000';
    ctx.shadowBlur = 5;
    ctx.fillText('⚡ 拖曳連兩隻我方怪獸 → 締結雙魔合擊', W / 2, H - 12);
    ctx.restore();
  }

  // 2. 正在一筆劃拖曳連線中
  const drag = state.soulLinkDrag;
  if (drag && drag.fromUnit && drag.moved) {
    const u = drag.fromUnit;
    ctx.save();
    ctx.strokeStyle = drag.hoverUnit ? '#fde047' : '#fb7185';
    ctx.lineWidth = drag.hoverUnit ? 5 : 3.5;
    ctx.shadowColor = '#fde047';
    ctx.shadowBlur = 14;
    ctx.setLineDash([8, 5]);
    ctx.beginPath();
    ctx.moveTo(u.x, u.y);
    ctx.lineTo(drag.hoverUnit ? drag.hoverUnit.x : drag.x, drag.hoverUnit ? drag.hoverUnit.y : drag.y);
    ctx.stroke();
    ctx.setLineDash([]);

    if (drag.hoverUnit) {
      const h = drag.hoverUnit;
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(h.x, h.y, 40 + Math.sin(now * 16) * 3, 0, Math.PI * 2);
      ctx.stroke();
      ctx.font = '900 12px -apple-system, BlinkMacSystemFont, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#fef08a';
      ctx.fillText('⚡ 放手結契！', h.x, h.y - 48);
    }
    ctx.restore();
  }
}
