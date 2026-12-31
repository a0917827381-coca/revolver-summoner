// 戰場畫布：黑曜石古神祭壇、點擊換位／集火標記、第一人稱槍口逼近特寫與聚光燈戰鬥

import { state, spawnFloat, spawnShock, isSoulLinkUnlocked, isSoulLinkReady } from '../core/state.js?v=23.7';
import { starStr } from '../data/monsters.js?v=23.7';
import { MUTATIONS } from '../data/evolution.js?v=23.7';
import { SFX } from '../core/audio.js?v=23.7';
import { drawSkeletalMonster, drawSkeletalSummoner, hasPngSkeleton, getRigScale, getUnitSpriteHeight, getMonsterPartImages } from './skeleton.js?v=23.7';
import { getChapter, listChapters } from '../data/chapters/index.js?v=23.7';

let summonCircleImg = null;
let oldGodImg = null;
if (typeof Image !== 'undefined') {
  summonCircleImg = new Image();
  summonCircleImg.src = 'assets/ui/summon_circle.png?v=23.7';
  oldGodImg = new Image();
  oldGodImg.src = 'assets/sprites/summoners/old_god_arbiter.png?v=23.7';
}

let canvasEl = null;
let ctx = null;
const bgImgCache = new Map();

function getChapterBgImage(url) {
  if (!url || typeof Image === 'undefined') return null;
  if (!bgImgCache.has(url)) {
    const img = new Image();
    img.decoding = 'async';
    img.src = url;
    bgImgCache.set(url, img);
  }
  const img = bgImgCache.get(url);
  return img && img.complete && img.naturalWidth > 0 ? img : null;
}

// 飄浮灰燼火星（增加祭壇氛圍）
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

  listChapters().forEach(ch => {
    if (ch.arenaBg) getChapterBgImage(ch.arenaBg);
  });

  const resize = () => {
    const r = stageWrap.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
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
  // v23.7 方案 B：暗黑地牢左右橫向對峙（左排我方朝右、右排敵方朝左，縱向錯位不遮血條）
  const placeCol = (list, isMine) => {
    const n = list.length;
    const topY = isMine ? H * 0.19 : H * 0.25;
    const botY = isMine ? H * 0.58 : H * 0.59; // 左排下緣避開左下召喚師、右排上避 Boss 下避按鈕
    const xOffsets = [0.035, -0.025, 0.015, -0.035]; // 1 號前排主坦站最靠中央
    const baseX = isMine ? W * 0.275 : W * 0.725;
    list.forEach((u, i) => {
      const ratio = n === 1 ? 0.5 : (i / (n - 1));
      const xShift = (xOffsets[i % xOffsets.length] || 0) * W * (isMine ? 1 : -1);
      u.homeX = baseX + xShift;
      u.homeY = topY + (botY - topY) * ratio;
      if (!state.activeAnim || state.activeAnim.unit !== u) {
        u.x = u.homeX;
        u.y = u.homeY;
      }
    });
  };
  placeCol(state.myUnits, true);
  placeCol(state.enemyUnits, false);
}

let qteHandlers = { onHeartbeatQte: null, onBattleBlock: null };

export function setCanvasQteHandlers(handlers) {
  qteHandlers = { ...qteHandlers, ...handlers };
}

/** 畫布互動點擊：開槍心跳壓槍 QTE、戰中格擋／破綻彈反、戰前換位／集火 */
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

  // B. 戰中主動互動：🛡️ 瞬間格擋 ＆ ⚡ 破綻彈反
  if (state.phase === 'BATTLE') {
    const a = state.activeAnim;
    if (a && a.blockQte && a.blockQte.active && (a.stage === 'windup' || a.stage === 'lunge' || a.stage === 'cast')) {
      const bx = a.isAoe ? W * 0.28 : (a.targetUnit ? a.targetUnit.x : W * 0.145);
      const by = a.isAoe ? H * 0.46 : (a.targetUnit ? a.targetUnit.y : H - 52);
      const hitBlock = a.isAoe
        ? (x <= W * 0.65)
        : (Math.hypot(x - bx, y - by) <= 118 || x <= W * 0.55);
      if (hitBlock && qteHandlers.onBattleBlock) {
        qteHandlers.onBattleBlock();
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

  // 3. 點擊底部玩家召喚師本體 → 快速開啟「出戰怪獸編隊與異變」視窗
  const pFootY = H - 6;
  const pH = Math.max(74, Math.min(100, H * 0.195));
  if (Math.hypot(x - W * 0.145, y - (pFootY - pH * 0.5)) <= 48) {
    const peekBtn = document.getElementById('btnPeekRoster');
    if (peekBtn) peekBtn.click();
    return null;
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
  if (u.injuredStun) {
    ctx.font = '900 10.5px sans-serif';
    ctx.fillStyle = '#fca5a5';
    ctx.fillText('🩸重傷停動', u.x, Math.max(10, topCursor));
    topCursor -= 13;
  }
  if (u.fervor) {
    ctx.font = '900 10px sans-serif';
    ctx.fillStyle = '#fde047';
    ctx.fillText('🔥狂熱', u.x, Math.max(10, topCursor));
    topCursor -= 13;
  }
  // 登場就定位時，名字與星級放大彈跳發光一次
  if (u.namePop && u.namePop > 0) {
    const np = u.namePop;
    const popScale = 1 + Math.sin(np * Math.PI) * 0.56;
    const starLbl = (u.star || 1) <= 3 ? starStr(u.star || 1) : `★${u.star}`;
    const bannerTxt = `${u.name} ${starLbl}`;
    ctx.save();
    ctx.translate(u.x, Math.max(24, topCursor - 10));
    ctx.scale(popScale, popScale);
    ctx.globalAlpha = Math.min(1, np * 2.2);
    ctx.font = '900 13px -apple-system, BlinkMacSystemFont, sans-serif';
    const bwPop = ctx.measureText(bannerTxt).width + 18;
    ctx.fillStyle = 'rgba(10, 14, 26, 0.92)';
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 1.8;
    ctx.shadowColor = '#fbbf24';
    ctx.shadowBlur = 0;
    ctx.beginPath();
    ctx.roundRect(-bwPop / 2, -12, bwPop, 24, 999);
    ctx.fill();
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#fef08a';
    ctx.fillText(bannerTxt, 0, 0.5);
    ctx.restore();
  }
  if (u.mutations && u.mutations.length > 0) {
    const mIcons = u.mutations.map(id => MUTATIONS[id]?.icon || '').join('');
    if (mIcons) {
      ctx.font = '10px sans-serif';
      ctx.fillText(mIcons, u.x, Math.max(12, topCursor));
      topCursor -= 16;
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
  const minBadgeY = u.y - Math.min(78, Math.round(spriteH * 0.56));
  drawStatusBadges(u, Math.max(minBadgeY, topCursor - 4));
}

function drawArenaSlots(W, H) {
  if (state.phase !== 'ROULETTE' || state.shotSeq) return;
  const drawColSlots = (isMine) => {
    const topY = isMine ? H * 0.19 : H * 0.25;
    const botY = isMine ? H * 0.58 : H * 0.59;
    const xOffsets = [0.035, -0.025, 0.015];
    const baseX = isMine ? W * 0.275 : W * 0.725;
    for (let i = 0; i < 3; i++) {
      const ratio = i / 2;
      const sx = baseX + xOffsets[i] * W * (isMine ? 1 : -1);
      const sy = topY + (botY - topY) * ratio;
      ctx.save();
      ctx.strokeStyle = isMine
        ? (i === 0 ? 'rgba(52, 211, 153, 0.34)' : 'rgba(148, 163, 184, 0.16)')
        : (i === 0 ? 'rgba(248, 113, 113, 0.28)' : 'rgba(248, 113, 113, 0.14)');
      ctx.lineWidth = i === 0 ? 1.6 : 1;
      ctx.beginPath();
      ctx.ellipse(sx, sy + 30, 28, 9, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  };
  drawColSlots(true);
  drawColSlots(false);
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

  const isCurTide = state.chambers && state.chambers[state.chamberIdx] === 'tide';
  if (isCurTide) {
    const tidePulse = 0.5 + 0.5 * Math.sin(performance.now() / 220);
    ctx.save();
    ctx.strokeStyle = `rgba(45, 212, 191, ${0.42 + tidePulse * 0.45})`;
    ctx.lineWidth = 3 + tidePulse * 2;
    ctx.shadowColor = '#2dd4bf';
    ctx.shadowBlur = 0;
    ctx.beginPath();
    ctx.arc(0, 0, R + 3.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  const orbit = R * 0.57, hr = R * 0.24;
  for (let i = 0; i < 6; i++) {
    const ang = -Math.PI / 2 + (i * Math.PI / 3) - state.cylAngle;
    const hx = Math.cos(ang) * orbit, hy = Math.sin(ang) * orbit;
    const fired = i < state.chamberIdx, isNext = i === state.chamberIdx;
    const isTide = !fired && state.chambers && state.chambers[i] === 'tide';
    ctx.beginPath();
    ctx.arc(hx, hy, hr, 0, Math.PI * 2);
    if (fired) {
      ctx.fillStyle = '#070a12';
      ctx.fill();
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    } else if (isTide) {
      const tp = 0.5 + 0.5 * Math.sin(performance.now() / 190);
      const tg = ctx.createRadialGradient(hx - 2, hy - 2, 1, hx, hy, hr);
      tg.addColorStop(0, '#ccfbf1');
      tg.addColorStop(0.5, '#2dd4bf');
      tg.addColorStop(1, '#0f766e');
      ctx.save();
      ctx.shadowColor = '#2dd4bf';
      ctx.shadowBlur = 0;
      ctx.fillStyle = tg;
      ctx.fill();
      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 2.4;
      ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.font = `900 ${Math.round(hr * 1.05)}px sans-serif`;
      ctx.fillStyle = '#042f2e';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('🔱', hx, hy + 0.5);
      ctx.restore();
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
  const isAimEnemy = seq.target === 'enemy';
  const isAimPlayer = !isMine && seq.target === 'mine';
  const cx = W / 2;
  const cy = H / 2;

  ctx.save();

  const darkAlpha = t < 1.30
    ? Math.min(0.9, (t / 0.55) * 0.9)
    : Math.max(0, 0.9 - (t - 1.30) * 1.9);
  ctx.fillStyle = `rgba(2, 4, 9, ${darkAlpha})`;
  ctx.fillRect(0, 0, W, H);

  const isTideShot = seq.bullet === 'tide';
  if (isMine && t < 1.30) {
    const beat = Math.pow(Math.abs(Math.sin(t * 5.2)), 4) * 0.34;
    const vg = ctx.createRadialGradient(cx, cy, 40, cx, cy, Math.max(W, H) * 0.7);
    if (isTideShot) {
      vg.addColorStop(0, 'rgba(20, 184, 166, 0)');
      vg.addColorStop(1, `rgba(45, 212, 191, ${0.14 + beat})`);
    } else {
      vg.addColorStop(0, 'rgba(185, 28, 28, 0)');
      vg.addColorStop(1, `rgba(185, 28, 28, ${beat})`);
    }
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
  const gunY = isAimEnemy ? cy + 6 : (isMine ? cy + 8 : cy - 8);

  if (isAimPlayer) {
    // 對手「指槍決鬥」瞄準玩家時的醒目猩紅準星與警示，絕不會誤以為對手在射自己
    const lockR = Math.max(26, 68 - Math.min(1, t / 0.85) * 38);
    ctx.save();
    ctx.translate(cx, H * 0.78);
    ctx.strokeStyle = 'rgba(239, 68, 68, 0.94)';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.arc(0, 0, lockR, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-lockR - 12, 0); ctx.lineTo(-lockR + 10, 0);
    ctx.moveTo(lockR - 10, 0); ctx.lineTo(lockR + 12, 0);
    ctx.moveTo(0, -lockR - 12); ctx.lineTo(0, -lockR + 10);
    ctx.moveTo(0, lockR - 10); ctx.lineTo(0, lockR + 12);
    ctx.stroke();
    ctx.font = '900 13px -apple-system, BlinkMacSystemFont, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fca5a5';
    ctx.fillText('⚠️ 對手調轉槍口！指槍決鬥鎖定你', 0, -lockR - 16);
    ctx.restore();
  }
  if (isAimEnemy) {
    // 射敵準星鎖定圈（猩紅金十字準星，置於彈倉上方留白處，絕不與彈倉重疊）
    const lockR = Math.max(26, 68 - Math.min(1, t / 0.85) * 38);
    ctx.save();
    ctx.translate(cx, H * 0.21);
    ctx.strokeStyle = isTideShot ? 'rgba(45, 212, 191, 0.96)' : 'rgba(244, 63, 94, 0.88)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, lockR, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-lockR - 12, 0); ctx.lineTo(-lockR + 10, 0);
    ctx.moveTo(lockR - 10, 0); ctx.lineTo(lockR + 12, 0);
    ctx.moveTo(0, -lockR - 12); ctx.lineTo(0, -lockR + 10);
    ctx.moveTo(0, lockR - 10); ctx.lineTo(0, lockR + 12);
    ctx.stroke();
    ctx.restore();
  }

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
    const slotIsTide = i >= state.chamberIdx && state.chambers && state.chambers[i] === 'tide';
    ctx.fillStyle = i < state.chamberIdx ? '#050810' : (slotIsTide ? '#14b8a6' : '#293548');
    ctx.strokeStyle = slotIsTide ? '#fef08a' : (i === state.chamberIdx ? '#f59e0b' : '#475569');
    ctx.lineWidth = slotIsTide ? 2.6 : 2;
    ctx.beginPath();
    ctx.arc(hx, hy, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    if (i >= state.chamberIdx) {
      ctx.fillStyle = slotIsTide ? 'rgba(204, 251, 241, 0.85)' : 'rgba(203, 213, 225, 0.35)';
      ctx.beginPath();
      ctx.arc(hx - 3, hy - 3, slotIsTide ? 5.2 : 4.5, 0, Math.PI * 2);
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

  const muzzleT = seq.resolveT || (seq.isBurstShot ? 0.82 : 1.30);
  if (t >= muzzleT && t < muzzleT + 0.42) {
    const fp = 1 - (t - muzzleT) / 0.42;
    if (seq.bullet === 'tide') {
      ctx.save();
      ctx.strokeStyle = `rgba(94, 234, 212, ${fp})`;
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.arc(0, 0, 26 + (1 - fp) * 86, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = `rgba(254, 240, 138, ${fp * 0.9})`;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, 14 + (1 - fp) * 56, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = `rgba(45, 212, 191, ${fp * 0.92})`;
      ctx.beginPath();
      for (let i = 0; i < 16; i++) {
        const a = (i * Math.PI) / 8 + (1 - fp) * 0.4;
        const r = (i % 2 === 0 ? 132 : 46) * fp;
        if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
        else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    } else if (seq.bullet === 'blank') {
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
      ctx.shadowBlur = 0;
      ctx.beginPath();
      ctx.arc(0, 0, targetR + 6, 0, Math.PI * 2);
      ctx.stroke();
    } else if (qte.active) {
      // 黃金目標區光環
      ctx.strokeStyle = inSweet ? 'rgba(253, 224, 71, 0.96)' : 'rgba(251, 191, 36, 0.42)';
      ctx.lineWidth = inSweet ? 6 : 3;
      if (inSweet) {
        ctx.shadowColor = '#f59e0b';
        ctx.shadowBlur = 0;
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

      // 精簡直覺標籤置於金環上方暗幕留白區（不遮擋我方怪獸血條）
      const qteLabel = inSweet ? '⚡ 點擊壓槍！' : '⚡ 光圈重合時點擊';
      ctx.font = '900 12.5px -apple-system, BlinkMacSystemFont, sans-serif';
      ctx.textAlign = 'center';
      const qtw = ctx.measureText(qteLabel).width + 18;
      const qty = -targetR - 22;
      ctx.fillStyle = 'rgba(6, 10, 20, 0.84)';
      ctx.strokeStyle = inSweet ? 'rgba(253, 224, 71, 0.92)' : 'rgba(148, 163, 184, 0.45)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.roundRect(-qtw / 2, qty - 12, qtw, 22, 999);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = inSweet ? '#fde047' : '#e2e8f0';
      ctx.fillText(qteLabel, 0, qty + 3);
    }
    ctx.restore();
  }

  if (t >= resolveT && (seq.bullet === 'live' || seq.bullet === 'tide')) {
    const crackA = Math.max(0, 1 - (t - resolveT) / 0.85);
    ctx.save();
    ctx.strokeStyle = isTideShot ? `rgba(94, 234, 212, ${crackA * 0.85})` : `rgba(255, 255, 255, ${crackA * 0.75})`;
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
  ctx.shadowBlur = 0;
  if (t < 0.85) {
    ctx.font = '900 15px -apple-system, BlinkMacSystemFont, sans-serif';
    ctx.fillStyle = isTideShot ? '#5eead4' : (isAimEnemy ? '#fda4af' : '#e2e8f0');
    const aimTxt = isTideShot
      ? (isAimEnemy ? '🔱 潮汐神彈上膛！鎖定對手必中貫穿……' : '🔱 潮汐神彈上膛！深淵契約必召 2★……')
      : (isAimEnemy
        ? '🎯 調轉槍口，鎖定對手開火……'
        : (isMine ? '對準自身契約印記……空彈召怪／實彈反噬' : `${state.stageSpec?.name || '對手'}對準自身轉膛試運……`));
    ctx.fillText(aimTxt, cx, 36);
  } else if (t < resolveT) {
    ctx.font = '900 18px -apple-system, BlinkMacSystemFont, sans-serif';
    ctx.fillStyle = isTideShot ? '#2dd4bf' : (isAimEnemy ? '#fca5a5' : '#fde047');
    const pullTxt = isTideShot
      ? '「嗡鳴……」釋放萬能潮汐神彈！'
      : (isAimEnemy
        ? '「喀啦……」扣下對敵扳機！'
        : (isMine ? '「喀啦……」屏息，扣下扳機' : '「喀啦……」對手扣下扳機'));
    ctx.fillText(pullTxt, cx, 38);
  } else {
    ctx.font = '900 24px -apple-system, BlinkMacSystemFont, sans-serif';
    if (isTideShot) {
      ctx.fillStyle = '#5eead4';
      ctx.fillText(isAimEnemy ? '🔱 潮彈貫穿！！破盾 -42 HP！' : '🔱 潮彈召靈！！2★降臨＋全盾！', cx, H - 86);
    } else if (isAimEnemy) {
      ctx.fillStyle = seq.bullet === 'live' ? '#f87171' : '#94a3b8';
      ctx.fillText(seq.bullet === 'live' ? '🎯 砰！！貫穿敵方！' : '💨 咔噠……空彈失手！', cx, H - 86);
    } else {
      ctx.fillStyle = seq.bullet === 'blank' ? '#6ee7b7' : '#f87171';
      ctx.fillText(seq.bullet === 'blank' ? '⚪ 咔噠！空彈存活！' : '💥 砰！！中彈了！', cx, H - 86);
    }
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
    ctx.shadowBlur = 0;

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
    ctx.shadowBlur = 0;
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
    ctx.shadowBlur = 0;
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
    ctx.shadowBlur = 0;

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

function drawOldGodCompanion(W, H, now) {
  if (!state.oldGod?.active) return;
  if (state.oldGod.enterAnim > 0) state.oldGod.enterAnim = Math.max(0, state.oldGod.enterAnim - 0.04);
  if (state.oldGod.attackFlash > 0) state.oldGod.attackFlash = Math.max(0, state.oldGod.attackFlash - 0.045);

  const hover = Math.sin(now * 2.6) * 4.5;
  const enterY = (state.oldGod.enterAnim || 0) * 28;
  const drawH = Math.max(88, Math.min(114, H * 0.22));
  const drawW = drawH;
  // v23.7 守衡者置於下方正中央（左下召喚師與右下按鈕正中間，與左排 3 隻怪完全零重疊）
  const cx = W * 0.50;
  const cy = H * 0.855 + hover - enterY;

  ctx.save();
  // Rotating sacred pale-gold & cyan halo behind Old God
  ctx.translate(cx, cy - drawH * 0.10);
  const haloR = drawH * 0.42;
  const aura = ctx.createRadialGradient(0, 0, haloR * 0.15, 0, 0, haloR * 1.35);
  aura.addColorStop(0, `rgba(254, 240, 138, ${0.34 + (state.oldGod.attackFlash || 0) * 0.3})`);
  aura.addColorStop(0.55, 'rgba(94, 234, 212, 0.18)');
  aura.addColorStop(1, 'rgba(94, 234, 212, 0)');
  ctx.fillStyle = aura;
  ctx.beginPath();
  ctx.arc(0, 0, haloR * 1.35, 0, Math.PI * 2);
  ctx.fill();

  ctx.rotate(now * 0.45);
  ctx.strokeStyle = 'rgba(254, 240, 138, 0.52)';
  ctx.lineWidth = 1.6;
  ctx.setLineDash([8, 6]);
  ctx.beginPath();
  ctx.arc(0, 0, haloR, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();

  // Draw the majestic Arbiter sprite behind player summoner
  if (oldGodImg && oldGodImg.complete && oldGodImg.naturalWidth > 0) {
    ctx.save();
    ctx.globalAlpha = 0.90 + (state.oldGod.attackFlash || 0) * 0.1;
    ctx.shadowColor = (state.oldGod.attackFlash || 0) > 0.1 ? '#fef08a' : 'rgba(94, 234, 212, 0.55)';
    ctx.shadowBlur = 0;
    ctx.drawImage(oldGodImg, cx - drawW / 2, cy - drawH / 2, drawW, drawH);
    ctx.restore();
  }
}

function drawSummonerDuelist(side, W, H, now, chCfg) {
  const isMine = side === 'mine';
  const spriteUrl = isMine
    ? (chCfg?.playerSprite || 'assets/sprites/summoners/summoner_ch1.png')
    : (state.stageSpec?.summonerSprite || 'assets/sprites/summoners/enemy_1.png');
  const drawH = isMine
    ? Math.max(74, Math.min(100, H * 0.195))
    : Math.max(70, Math.min(96, H * 0.185));
  const footY = isMine
    ? H - 8
    : Math.max(drawH + 6, H * 0.205);
  const sumX = isMine ? W * 0.145 : W * 0.855;
  const hpRatio = isMine
    ? (state.playerHp / Math.max(1, state.playerMaxHp))
    : (state.enemyHp / Math.max(1, state.enemyMaxHp));
  const isTurn = state.phase === 'ROULETTE' && !state.shotSeq && state.turn === side;
  drawSkeletalSummoner(ctx, {
    spriteUrl,
    x: sumX,
    footY,
    height: drawH,
    side,
    mood: isMine ? (chCfg?.playerMood || 'exhausted') : 'enemy',
    isTurn,
    hpRatio,
    anim: isMine ? state.playerSummonerAnim : state.enemySummonerAnim,
    now
  });
}

export function drawCanvas() {
  if (!ctx) return;
  const { W, H } = viewport;
  const now = performance.now() / 1000;

  ctx.save();
  if (state.shake > 0) {
    ctx.translate((Math.random() - 0.5) * state.shake * 18, (Math.random() - 0.5) * state.shake * 18);
  }

  // 依章節註冊表動態載入戰場背景（等比例裁切不變形＋暗角壓深）
  const chCfg = getChapter(state.chapter);
  const curBg = getChapterBgImage(chCfg.arenaBg) || getChapterBgImage(getChapter(1).arenaBg);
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

  // 依章節氛圍主題繪製飄浮灰燼火星或斜向暴風雪粒子
  ambientEmbers.forEach(e => {
    if (chCfg.ambientTheme === 'aurora') {
      const y = ((e.ry - now * (e.vy * 1.15)) % 1 + 1) % 1;
      const x = ((e.rx + Math.sin(now * 1.1 + e.phase) * 0.04) % 1 + 1) % 1;
      const a = 0.28 + Math.sin(now * 2.8 + e.phase) * 0.22;
      ctx.fillStyle = (e.phase > 3.14)
        ? `rgba(94, 234, 212, ${Math.max(0.08, a)})`
        : `rgba(254, 240, 138, ${Math.max(0.08, a)})`;
      ctx.beginPath();
      ctx.arc(x * W, y * H, e.size * 1.25, 0, Math.PI * 2);
      ctx.fill();
    } else if (chCfg.ambientTheme === 'snow') {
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

  // 極寒失溫／鍋爐灼熱過載邊框光暈（啟用熱能機制之章節）
  if (chCfg.mechanics.thermalSystem && state.thermalState !== 'normal') {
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
  drawSummonRitualsGround(W, H);

  // 敵方召喚師立於敵陣後方主位（戰場景深後排）
  drawSummonerDuelist('enemy', W, H, now, chCfg);

  // 高實彈率（>= 50%）壓迫紅光脈動；若當前槍膛已改膛為萬能潮彈則切換為柔和碧青微光
  if (state.phase === 'ROULETTE' && !state.shotSeq) {
    const curIsTide = state.chambers && state.chambers[state.chamberIdx] === 'tide';
    const rem = 6 - state.chamberIdx;
    const remLive = state.chambers.slice(state.chamberIdx).filter(c => c === 'live').length;
    const liveProb = rem > 0 ? remLive / rem : 0;
    if (curIsTide) {
      const pulse = 0.10 + Math.abs(Math.sin(performance.now() / 360)) * 0.14;
      const aura = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.3, W / 2, H / 2, Math.max(W, H) * 0.72);
      aura.addColorStop(0, 'rgba(20, 184, 166, 0)');
      aura.addColorStop(1, `rgba(45, 212, 191, ${pulse})`);
      ctx.fillStyle = aura;
      ctx.fillRect(0, 0, W, H);
    } else if (liveProb >= 0.5) {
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
        const by = anim.unit.side === 'mine' ? Math.max(24, anim.unit.y - 78) : Math.max(24, anim.unit.y - 74);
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
    const drawWithDrop = (u, i, total) => {
      const wk = u.walkFromMuzzle || 0;
      const sa = u.spawnAnim || 0;
      const savedX = u.x;
      const savedY = u.y;
      if (wk > 0) {
        const prog = 1 - wk;
        const ease = 1 - Math.pow(1 - prog, 2.2);
        const hop = Math.abs(Math.sin(prog * Math.PI * 3)) * 13;
        u.x = W / 2 + (savedX - W / 2) * ease;
        u.y = H * 0.50 + (savedY - H * 0.50) * ease - hop;
      } else if (sa > 0) {
        u.y = savedY - Math.pow(sa, 2) * 76;
      }
      drawSkeletalMonster(ctx, u, 'idle', H, null, total);
      drawUnitHUD(u, i);
      u.x = savedX;
      u.y = savedY;
    };
    state.enemyUnits.forEach((u, i) => drawWithDrop(u, i, state.enemyUnits.length));
    state.myUnits.forEach((u, i) => drawWithDrop(u, i, state.myUnits.length));
  }

  // 玩家召喚師立於我方陣列後方前景位（隨章節推進從瀕死疲憊進化至覺醒燃魂）
  drawOldGodCompanion(W, H, now);
  drawSummonerDuelist('mine', W, H, now, chCfg);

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

  drawSummonRitualsFront(W, H);

  if (state.shotSeq) {
    drawShotCinematic();
  }

  if (state.aceCutIn) {
    drawAceCutIn(W, H);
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
    ctx.globalAlpha = Math.max(0, Math.min(1, ft.life / 0.55));
    let fSize = ft.size;
    ctx.font = `900 ${fSize}px -apple-system, BlinkMacSystemFont, sans-serif`;
    let tw = ctx.measureText(ft.text).width;
    const maxW = Math.max(120, W - 20);
    if (tw > maxW) {
      fSize = Math.max(11, Math.floor(ft.size * (maxW / tw)));
      ctx.font = `900 ${fSize}px -apple-system, BlinkMacSystemFont, sans-serif`;
      tw = ctx.measureText(ft.text).width;
    }
    const drawX = Math.max(tw / 2 + 10, Math.min(W - tw / 2 - 10, ft.x));
    const drawY = Math.max(54, Math.min(H - 86, ft.y));
    ctx.textAlign = 'center';
    ctx.fillStyle = '#000';
    ctx.fillText(ft.text, drawX + 2, drawY + 2);
    ctx.fillStyle = ft.color;
    ctx.fillText(ft.text, drawX, drawY);
  });
  ctx.globalAlpha = 1;

  // v7.0: 護眼無刺眼全屏閃白（僅保留血祭暗角與局部手繪特效）
  ctx.restore();
}

/** 戰中主動互動視覺提示：⚡ 破綻印記 ＆ 🛡️ 格擋／破綻彈反環 */
function drawBattleActiveQte(W, H, now) {
  const a = state.activeAnim;
  // 1. ⚡ 破綻印記（標記即將出手的敵方怪獸；其攻擊我方時格擋將直接反傷！）
  const wp = state.battleWeakpoint;
  if (wp && wp.unit && wp.unit.hp > 0) {
    const u = wp.unit;
    const isAttackingNow = Boolean(a && a.unit === u && a.blockQte && a.blockQte.active);
    const pulse = 1 + Math.sin(now * (isAttackingNow ? 18 : 8)) * (isAttackingNow ? 0.11 : 0.06);
    const r = (isAttackingNow ? 46 : 40) * pulse;
    ctx.save();
    ctx.translate(u.x, u.y);
    const glow = ctx.createRadialGradient(0, 0, 6, 0, 0, r + 16);
    glow.addColorStop(0, isAttackingNow ? 'rgba(249, 115, 22, 0.42)' : 'rgba(239, 68, 68, 0.24)');
    glow.addColorStop(0.65, 'rgba(251, 191, 36, 0.16)');
    glow.addColorStop(1, 'rgba(239, 68, 68, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, r + 16, 0, Math.PI * 2);
    ctx.fill();

    // 旋轉紅金破綻符文環
    ctx.strokeStyle = isAttackingNow ? '#fde047' : 'rgba(251, 146, 60, 0.85)';
    ctx.lineWidth = isAttackingNow ? 3.5 : 2.4;
    ctx.shadowColor = '#f97316';
    ctx.shadowBlur = 0;
    ctx.setLineDash([10, 6]);
    ctx.beginPath();
    ctx.arc(0, 0, r, now * 2.6, now * 2.6 + Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // 四角裂痕標記
    ctx.shadowBlur = 0;
    ctx.strokeStyle = '#fef08a';
    ctx.lineWidth = 2;
    [[-r - 6, 0, -r + 5, 0], [r - 5, 0, r + 6, 0], [0, -r - 6, 0, -r + 5], [0, r - 5, 0, r + 6]].forEach(([x1, y1, x2, y2]) => {
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    });

    ctx.font = '900 12px -apple-system, BlinkMacSystemFont, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = isAttackingNow ? '#fef08a' : '#fdba74';
    ctx.shadowColor = '#000';
    ctx.shadowBlur = 0;
    ctx.fillText(isAttackingNow ? '⚡ 破綻出招!' : '⚡ 破綻', 0, r + 16);
    ctx.restore();
  }

  // 2. 🛡️ 格擋／破綻彈反（敵方出招前，我方受擊點亮起高顯眼雙層收縮環；破綻敵怪改為熾烈紅金！）
  if (a && a.blockQte && a.blockQte.active && (a.stage === 'windup' || a.stage === 'lunge' || a.stage === 'cast')) {
    const isCounter = !!a.blockQte.isWeakpointCounter;
    const bx = a.isAoe ? W / 2 : (a.targetUnit ? a.targetUnit.x : W / 2);
    const by = a.isAoe ? H * 0.72 : (a.targetUnit ? a.targetUnit.y : H - 64);
    const stageProg = Math.max(0, Math.min(1, 1 - (a.timer || 0) / Math.max(0.01, a.dur || 0.4)));
    const totalProg = a.stage === 'windup' ? stageProg * 0.55 : (0.55 + stageProg * 0.45);
    const pulse = 1 + Math.sin(now * 20) * 0.08;
    const r = (a.isAoe ? 58 : 48) * pulse;
    const shrinkR = r + (1 - totalProg) * 58;

    // 柔和邊緣警示光暈（破綻彈反＝紅金、一般格擋＝青藍）
    ctx.save();
    const edgeA = 0.17 + Math.abs(Math.sin(now * 10)) * 0.15;
    const edgeGrad = ctx.createRadialGradient(W / 2, H * 0.65, Math.min(W, H) * 0.25, W / 2, H * 0.65, Math.max(W, H) * 0.72);
    edgeGrad.addColorStop(0, isCounter ? 'rgba(249, 115, 22, 0)' : 'rgba(56, 189, 248, 0)');
    edgeGrad.addColorStop(1, isCounter ? `rgba(249, 115, 22, ${edgeA})` : `rgba(56, 189, 248, ${edgeA})`);
    ctx.fillStyle = edgeGrad;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();

    ctx.save();
    ctx.translate(bx, by);

    // 內圈發光護盾氣場填充
    const fillGrad = ctx.createRadialGradient(0, 0, 6, 0, 0, r * 1.15);
    if (isCounter) {
      fillGrad.addColorStop(0, 'rgba(253, 224, 71, 0.38)');
      fillGrad.addColorStop(0.65, 'rgba(249, 115, 22, 0.20)');
      fillGrad.addColorStop(1, 'rgba(239, 68, 68, 0)');
    } else {
      fillGrad.addColorStop(0, 'rgba(125, 211, 252, 0.34)');
      fillGrad.addColorStop(0.65, 'rgba(56, 189, 248, 0.16)');
      fillGrad.addColorStop(1, 'rgba(56, 189, 248, 0)');
    }
    ctx.fillStyle = fillGrad;
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.15, 0, Math.PI * 2);
    ctx.fill();

    // 外圈收縮倒數光環
    const nearHit = totalProg >= 0.55;
    ctx.strokeStyle = isCounter
      ? (nearHit ? 'rgba(254, 240, 138, 0.98)' : 'rgba(251, 146, 60, 0.90)')
      : (nearHit ? 'rgba(253, 224, 71, 0.96)' : 'rgba(186, 230, 253, 0.85)');
    ctx.lineWidth = nearHit ? 4.5 : 3;
    ctx.shadowColor = isCounter ? '#f97316' : (nearHit ? '#fbbf24' : '#38bdf8');
    ctx.shadowBlur = 0;
    ctx.beginPath();
    ctx.arc(0, 0, shrinkR, 0, Math.PI * 2);
    ctx.stroke();

    // 核心主發光環
    ctx.strokeStyle = isCounter ? (nearHit ? '#fef08a' : '#f97316') : (nearHit ? '#fef08a' : '#38bdf8');
    ctx.lineWidth = 5.5;
    ctx.shadowColor = isCounter ? '#ef4444' : (nearHit ? '#f59e0b' : '#38bdf8');
    ctx.shadowBlur = 0;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();

    // 旋轉虛線符文環
    ctx.shadowBlur = 0;
    ctx.strokeStyle = 'rgba(254, 249, 195, 0.92)';
    ctx.lineWidth = 2.2;
    ctx.setLineDash([8, 5]);
    ctx.beginPath();
    ctx.arc(0, 0, r + 9, now * 3.8, now * 3.8 + Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.font = '900 13px -apple-system, BlinkMacSystemFont, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = isCounter ? '#fde047' : '#bae6fd';
    ctx.shadowColor = '#000';
    ctx.shadowBlur = 0;
    const blockLabelY = (by + r + 24 <= H - 16) ? (r + 18) : (-r - 12);
    ctx.fillText(isCounter ? '⚡ 點擊破綻彈反' : '🛡️ 點擊格擋', 0, blockLabelY);
    ctx.restore();
  }
}

/** v10.1 電影級全場終極大招特效渲染層（多層加光混合、衝擊波、法陣、碎裂殘影與粒子） */
function drawUltimateFx(W, H) {
  const list = state.ultimateFx || [];
  if (list.length === 0) return;

  list.forEach(fx => {
    const p = Math.max(0, Math.min(1, fx.t / Math.max(0.01, fx.dur)));
    const fade = p < 0.72 ? 1 : Math.max(0, (1 - p) / 0.28);
    const ty = fx.targetY;
    const seed = fx.seed || 7;
    ctx.save();
    if (typeof fx.targetX === 'number') {
      ctx.translate(fx.targetX, ty);
      ctx.scale(0.56, 1.0);
      ctx.translate(-W * 0.5, -ty);
    }

    // 共用電影感暗角與初期閃白脈衝輔助函式（相容橫向位移縮放）
    const drawVignette = (rgb, strength) => {
      const vg = ctx.createRadialGradient(W / 2, ty, Math.min(W, H) * 0.16, W / 2, H / 2, Math.max(W, H) * 0.95);
      vg.addColorStop(0, `rgba(${rgb}, ${strength * 0.18 * fade})`);
      vg.addColorStop(1, `rgba(${rgb}, ${strength * fade})`);
      ctx.fillStyle = vg;
      ctx.fillRect(-W, -H, W * 3, H * 3);
      // 上下極細電影黑邊
      ctx.fillStyle = `rgba(0, 0, 0, ${0.42 * fade})`;
      ctx.fillRect(-W, 0, W * 3, 10);
      ctx.fillRect(-W, H - 10, W * 3, 10);
    };

    const drawGroundRing = (cx, cy, rx, ry, color, alpha, lw = 3.5) => {
      if (alpha <= 0.01) return;
      ctx.save();
      ctx.strokeStyle = color;
      ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
      ctx.lineWidth = lw;
      ctx.beginPath();
      ctx.ellipse(cx, cy, Math.max(1, rx), Math.max(1, ry), 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    };

    if (fx.type === 'meteor_rain') {
      // 🔥 滅世熔岩隕石雨：暗紅末日天幕 + 地面熔岩裂縫 + 拖尾火球 + 雙環衝擊波 + 噴濺火星
      drawVignette('90, 12, 8', 0.72);
      const n = fx.count || 5;

      // 地面高溫預警裂紋
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < n; i++) {
        const lx = W * (0.12 + (i / Math.max(1, n - 1)) * 0.76);
        const glow = ctx.createRadialGradient(lx, ty + 10, 2, lx, ty + 10, 44);
        glow.addColorStop(0, `rgba(251, 146, 60, ${0.55 * fade})`);
        glow.addColorStop(1, 'rgba(220, 38, 38, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.ellipse(lx, ty + 10, 44, 14, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      for (let i = 0; i < n; i++) {
        const delay = i * 0.085;
        const mp = Math.max(0, Math.min(1, (p - delay) / 0.52));
        if (mp <= 0) continue;
        const landX = W * (0.12 + (i / Math.max(1, n - 1)) * 0.76);
        const startX = landX + 115;
        const startY = -65;

        if (mp < 0.62) {
          const fp = mp / 0.62;
          const ease = fp * fp;
          const x = startX + (landX - startX) * ease;
          const y = startY + (ty - startY) * ease;

          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          // 外層廣域火焰尾跡
          const gradOut = ctx.createLinearGradient(x, y, x + 78, y - 125);
          gradOut.addColorStop(0, 'rgba(254, 240, 138, 0.98)');
          gradOut.addColorStop(0.35, 'rgba(249, 115, 22, 0.85)');
          gradOut.addColorStop(0.75, 'rgba(220, 38, 38, 0.45)');
          gradOut.addColorStop(1, 'rgba(127, 29, 29, 0)');
          ctx.strokeStyle = gradOut;
          ctx.lineWidth = 30;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.lineTo(x + 78, y - 125);
          ctx.stroke();

          // 內層熾白氣流核心
          ctx.strokeStyle = 'rgba(255, 251, 235, 0.92)';
          ctx.lineWidth = 8;
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.lineTo(x + 38, y - 62);
          ctx.stroke();
          ctx.restore();

          // 熔岩黑曜石核
          ctx.fillStyle = '#451a03';
          ctx.strokeStyle = '#fb923c';
          ctx.lineWidth = 3.5;
          ctx.shadowColor = '#f97316';
          ctx.shadowBlur = 0;
          ctx.beginPath();
          ctx.arc(x, y, 18, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.shadowBlur = 0;
          ctx.fillStyle = '#fef9c3';
          ctx.beginPath();
          ctx.arc(x - 4, y + 4, 8, 0, Math.PI * 2);
          ctx.fill();
        } else {
          // 墜地超熱爆炎柱 + 雙層衝擊波 + 飛濺熔岩火星
          const ep = (mp - 0.62) / 0.38;
          const ea = Math.max(0, 1 - ep);

          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          // 衝天火柱
          const colW = (28 + ep * 24) * ea;
          const colG = ctx.createLinearGradient(landX, ty + 16, landX, ty - 140);
          colG.addColorStop(0, `rgba(254, 249, 195, ${ea * 0.95})`);
          colG.addColorStop(0.45, `rgba(249, 115, 22, ${ea * 0.78})`);
          colG.addColorStop(1, 'rgba(220, 38, 38, 0)');
          ctx.fillStyle = colG;
          ctx.fillRect(landX - colW, ty - 140, colW * 2, 156);

          // 球形爆炎
          const bg = ctx.createRadialGradient(landX, ty, 4, landX, ty, 32 + ep * 88);
          bg.addColorStop(0, `rgba(255, 251, 235, ${ea})`);
          bg.addColorStop(0.4, `rgba(251, 146, 60, ${ea * 0.9})`);
          bg.addColorStop(0.75, `rgba(220, 38, 38, ${ea * 0.5})`);
          bg.addColorStop(1, 'rgba(127, 29, 29, 0)');
          ctx.fillStyle = bg;
          ctx.beginPath();
          ctx.arc(landX, ty, 32 + ep * 88, 0, Math.PI * 2);
          ctx.fill();

          // 地面雙環衝擊波
          drawGroundRing(landX, ty + 12, 24 + ep * 82, 9 + ep * 24, '#fde047', ea * 0.9, 4 * ea + 1);
          drawGroundRing(landX, ty + 12, 14 + ep * 54, 6 + ep * 16, '#fb923c', ea * 0.75, 2.5);

          // 飛濺火星
          for (let k = 0; k < 6; k++) {
            const ang = -Math.PI * (0.15 + (k / 5) * 0.7);
            const dist = 18 + ep * (55 + ((i * 19 + k * 23) % 45));
            const sx = landX + Math.cos(ang) * dist;
            const sy = ty + Math.sin(ang) * dist + ep * ep * 28;
            ctx.fillStyle = k % 2 === 0 ? `rgba(254, 240, 138, ${ea})` : `rgba(249, 115, 22, ${ea})`;
            ctx.beginPath();
            ctx.arc(sx, sy, 3.2 * ea + 1, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        }
      }

    } else if (fx.type === 'thunder_storm') {
      // ⚡ 審判天雷風暴：雷雲壓境 + 雙次頻閃 + 主幹分叉閃電 + 電漿漩渦 + 地面電弧炸裂
      drawVignette('8, 18, 42', 0.78);
      const flash = (p < 0.14 ? (1 - p / 0.14) * 0.42 : 0) + (p > 0.28 && p < 0.38 ? (1 - (p - 0.28) / 0.1) * 0.26 : 0);
      if (flash > 0) {
        ctx.fillStyle = `rgba(224, 242, 254, ${flash})`;
        ctx.fillRect(0, 0, W, H);
      }

      // 頂部雷雲電磁光暈
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const cloudG = ctx.createRadialGradient(W / 2, 0, 10, W / 2, 0, W * 0.65);
      cloudG.addColorStop(0, `rgba(125, 211, 252, ${0.48 * fade})`);
      cloudG.addColorStop(0.55, `rgba(56, 189, 248, ${0.22 * fade})`);
      cloudG.addColorStop(1, 'rgba(14, 165, 233, 0)');
      ctx.fillStyle = cloudG;
      ctx.fillRect(0, 0, W, 110);

      const n = fx.count || 5;
      for (let i = 0; i < n; i++) {
        const delay = i * 0.055;
        const bp = Math.max(0, Math.min(1, (p - delay) / 0.65));
        if (bp <= 0 || bp >= 1) continue;
        const ba = Math.sin(bp * Math.PI);
        const bx = W * (0.11 + (i / Math.max(1, n - 1)) * 0.78);
        const segs = 8;
        const pts = [{ x: bx + (i % 2 ? 14 : -14), y: 0 }];
        for (let s = 1; s < segs; s++) {
          const jitter = Math.sin(seed + i * 7 + s * 13 + Math.floor(p * 18)) * 22;
          pts.push({ x: bx + jitter, y: ((ty + 14) / segs) * s });
        }
        pts.push({ x: bx, y: ty + 14 });

        // 藍金粗電光外暈
        ctx.strokeStyle = `rgba(56, 189, 248, ${ba * 0.88})`;
        ctx.lineWidth = 18;
        ctx.shadowColor = '#38bdf8';
        ctx.shadowBlur = 0;
        ctx.lineJoin = 'bevel';
        ctx.beginPath();
        pts.forEach((pt, idx) => idx === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y));
        ctx.stroke();

        // 分叉次級雷弧（從第 2、4、6 節點分出）
        ctx.shadowBlur = 0;
        ctx.lineWidth = 3.2;
        ctx.strokeStyle = `rgba(186, 230, 253, ${ba * 0.85})`;
        [2, 4, 6].forEach(bi => {
          const basePt = pts[bi];
          const dir = (bi + i) % 2 === 0 ? 1 : -1;
          ctx.beginPath();
          ctx.moveTo(basePt.x, basePt.y);
          ctx.lineTo(basePt.x + dir * 24, basePt.y + 22);
          ctx.lineTo(basePt.x + dir * 42, basePt.y + 44);
          ctx.stroke();
        });

        // 純白金雷柱核心
        ctx.shadowBlur = 0;
        ctx.strokeStyle = `rgba(255, 255, 255, ${ba})`;
        ctx.lineWidth = 5;
        ctx.beginPath();
        pts.forEach((pt, idx) => idx === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y));
        ctx.stroke();

        // 落點電漿爆炸 + 雙電弧環
        const lg = ctx.createRadialGradient(bx, ty + 12, 2, bx, ty + 12, 48);
        lg.addColorStop(0, `rgba(254, 249, 195, ${ba})`);
        lg.addColorStop(0.5, `rgba(56, 189, 248, ${ba * 0.7})`);
        lg.addColorStop(1, 'rgba(56, 189, 248, 0)');
        ctx.fillStyle = lg;
        ctx.beginPath();
        ctx.arc(bx, ty + 12, 48, 0, Math.PI * 2);
        ctx.fill();

        drawGroundRing(bx, ty + 14, 18 + bp * 52, 7 + bp * 16, '#fde047', ba, 3.2);
        drawGroundRing(bx, ty + 14, 10 + bp * 34, 4 + bp * 10, '#e0f2fe', ba * 0.8, 2);
      }
      ctx.restore();

    } else if (fx.type === 'blood_moon') {
      // 🌑 猩紅血月・十字空間斬：巨型日蝕血月 + 旋轉血咒符環 + 全屏空間裂縫雙斬 + 飛散血羽花瓣
      drawVignette('28, 2, 12', 0.85);
      const moonY = ty - 26;
      const moonR = 48 + Math.min(1, p * 2.6) * 26;

      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      // 血月日冕光環
      const mg = ctx.createRadialGradient(W / 2, moonY, moonR * 0.45, W / 2, moonY, moonR * 1.9);
      mg.addColorStop(0, `rgba(254, 202, 202, ${0.95 * fade})`);
      mg.addColorStop(0.38, `rgba(220, 38, 38, ${0.88 * fade})`);
      mg.addColorStop(0.7, `rgba(153, 27, 27, ${0.42 * fade})`);
      mg.addColorStop(1, 'rgba(127, 29, 29, 0)');
      ctx.fillStyle = mg;
      ctx.beginPath();
      ctx.arc(W / 2, moonY, moonR * 1.9, 0, Math.PI * 2);
      ctx.fill();

      // 旋轉血月符文環
      ctx.save();
      ctx.translate(W / 2, moonY);
      ctx.rotate(p * 1.9);
      ctx.strokeStyle = `rgba(248, 113, 113, ${0.72 * fade})`;
      ctx.lineWidth = 2.2;
      ctx.setLineDash([10, 7]);
      ctx.beginPath();
      ctx.arc(0, 0, moonR * 1.28, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
      ctx.restore();

      // 中心黑蝕月核（製造強烈暗黑高對比）
      ctx.fillStyle = `rgba(12, 2, 8, ${0.88 * fade})`;
      ctx.beginPath();
      ctx.arc(W / 2, moonY, moonR * 0.66, 0, Math.PI * 2);
      ctx.fill();

      // 兩道全屏空間裂縫十字斬（先劃第一刀、0.12 秒後補第二刀交叉引爆）
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const slashes = [
        { x1: W * 0.02, y1: ty - 92, x2: W * 0.98, y2: ty + 88, delay: 0.04 },
        { x1: W * 0.98, y1: ty - 92, x2: W * 0.02, y2: ty + 88, delay: 0.16 }
      ];
      slashes.forEach(sl => {
        const sp = Math.max(0, Math.min(1, (p - sl.delay) / 0.38));
        if (sp <= 0) return;
        const cx2 = sl.x1 + (sl.x2 - sl.x1) * sp;
        const cy2 = sl.y1 + (sl.y2 - sl.y1) * sp;
        const mx = (sl.x1 + cx2) / 2;
        const my = (sl.y1 + cy2) / 2;
        const ang = Math.atan2(sl.y2 - sl.y1, sl.x2 - sl.x1);
        const len = Math.hypot(cx2 - sl.x1, cy2 - sl.y1);

        ctx.save();
        ctx.translate(mx, my);
        ctx.rotate(ang);
        // 寬紅月弧刃（兩端尖細）
        ctx.fillStyle = `rgba(239, 68, 68, ${0.9 * fade})`;
        ctx.shadowColor = '#ef4444';
        ctx.shadowBlur = 0;
        ctx.beginPath();
        ctx.moveTo(-len / 2, 0);
        ctx.quadraticCurveTo(0, -18 * fade, len / 2, 0);
        ctx.quadraticCurveTo(0, 18 * fade, -len / 2, 0);
        ctx.fill();

        // 熾白內刃
        ctx.shadowBlur = 0;
        ctx.fillStyle = `rgba(255, 241, 242, ${fade})`;
        ctx.beginPath();
        ctx.moveTo(-len / 2, 0);
        ctx.quadraticCurveTo(0, -5 * fade, len / 2, 0);
        ctx.quadraticCurveTo(0, 5 * fade, -len / 2, 0);
        ctx.fill();
        ctx.restore();
      });

      // 十字交點爆裂衝擊環 + 飛散血火花
      if (p > 0.22) {
        const bp = Math.min(1, (p - 0.22) / 0.78);
        drawGroundRing(W / 2, ty, 22 + bp * 155, 10 + bp * 48, '#fb7185', (1 - bp) * 0.95, 4);
        for (let k = 0; k < 20; k++) {
          const a = (k / 20) * Math.PI * 2 + seed;
          const r = 18 + bp * (75 + (k % 4) * 34);
          ctx.fillStyle = k % 2 === 0 ? `rgba(254, 202, 202, ${(1 - bp)})` : `rgba(239, 68, 68, ${(1 - bp)})`;
          ctx.beginPath();
          ctx.ellipse(W / 2 + Math.cos(a) * r, ty + Math.sin(a) * r * 0.55, 6, 2.2, a, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();

    } else if (fx.type === 'ice_lances') {
      // ❄️ 永凍天隕・極冰槍陣：空中冰晶法陣 + 立體寒冰長槍齊墜 + 地面爆裂冰刺叢 + 鑽石碎雪
      drawVignette('6, 28, 58', 0.72);
      const n = fx.count || 6;

      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < n; i++) {
        const delay = i * 0.055;
        const lp = Math.max(0, Math.min(1, (p - delay) / 0.56));
        if (lp <= 0) continue;
        const lx = W * (0.1 + (i / Math.max(1, n - 1)) * 0.8);

        // 空中召喚六角冰法陣
        const gateAlpha = lp < 0.7 ? fade * 0.85 : Math.max(0, (1 - lp) / 0.3);
        drawGroundRing(lx, 26, 20, 7, '#7dd3fc', gateAlpha, 2.2);

        const hitT = 0.55;
        const dropFrac = Math.min(1, lp / hitT);
        const ly = 26 + (ty - 14) * (dropFrac * dropFrac);

        // 寒冰氣流尾跡
        const trailG = ctx.createLinearGradient(lx, ly, lx, ly - 92);
        trailG.addColorStop(0, `rgba(186, 230, 253, ${0.85 * fade})`);
        trailG.addColorStop(1, 'rgba(56, 189, 248, 0)');
        ctx.strokeStyle = trailG;
        ctx.lineWidth = 10;
        ctx.beginPath();
        ctx.moveTo(lx, ly);
        ctx.lineTo(lx, ly - 92);
        ctx.stroke();

        // 雙面立體冰槍本體
        ctx.save();
        ctx.translate(lx, ly);
        ctx.shadowColor = '#38bdf8';
        ctx.shadowBlur = 0;
        ctx.fillStyle = `rgba(224, 242, 254, ${0.96 * fade})`;
        ctx.beginPath();
        ctx.moveTo(0, 32);
        ctx.lineTo(-10, -24);
        ctx.lineTo(0, -54);
        ctx.lineTo(0, 32);
        ctx.fill();
        ctx.fillStyle = `rgba(56, 189, 248, ${0.9 * fade})`;
        ctx.beginPath();
        ctx.moveTo(0, 32);
        ctx.lineTo(10, -24);
        ctx.lineTo(0, -54);
        ctx.lineTo(0, 32);
        ctx.fill();
        ctx.restore();

        // 落地爆裂冰刺叢 + 霜霧衝擊環
        if (lp >= hitT) {
          const ep = (lp - hitT) / (1 - hitT);
          const ea = Math.max(0, 1 - ep);
          drawGroundRing(lx, ty + 14, 16 + ep * 52, 6 + ep * 16, '#bae6fd', ea, 3);
          for (let s = -2; s <= 2; s++) {
            const h = (26 + (2 - Math.abs(s)) * 12) * Math.min(1, ep * 3.5) * ea;
            ctx.fillStyle = s % 2 === 0 ? `rgba(224, 242, 254, ${ea})` : `rgba(56, 189, 248, ${ea * 0.9})`;
            ctx.beginPath();
            ctx.moveTo(lx + s * 10 - 5, ty + 16);
            ctx.lineTo(lx + s * 14, ty + 16 - h);
            ctx.lineTo(lx + s * 10 + 5, ty + 16);
            ctx.closePath();
            ctx.fill();
          }
        }
      }
      // 滿屏飄散冰晶碎鑽
      for (let k = 0; k < 24; k++) {
        const sx = ((k * 47 + seed * 31) % W);
        const sy = ((k * 37 + p * 260) % (ty + 80));
        ctx.fillStyle = `rgba(224, 242, 254, ${0.75 * fade})`;
        ctx.save();
        ctx.translate(sx, sy);
        ctx.rotate(p * 5 + k);
        ctx.fillRect(-2.5, -2.5, 5, 5);
        ctx.restore();
      }
      ctx.restore();

    } else if (fx.type === 'blood_rain') {
      // 🩸 永夜血雨・猩紅領域：底部旋轉血池漩渦 + 42 道高速血矛暴雨 + 地面血花飛濺環
      drawVignette('76, 5, 25', 0.78);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';

      // 敵陣腳下猩紅血陣漩渦
      const poolG = ctx.createRadialGradient(W / 2, ty + 16, 12, W / 2, ty + 16, W * 0.48);
      poolG.addColorStop(0, `rgba(244, 63, 94, ${0.72 * fade})`);
      poolG.addColorStop(0.55, `rgba(190, 18, 60, ${0.42 * fade})`);
      poolG.addColorStop(1, 'rgba(136, 19, 55, 0)');
      ctx.fillStyle = poolG;
      ctx.beginPath();
      ctx.ellipse(W / 2, ty + 16, W * 0.48, 36, 0, 0, Math.PI * 2);
      ctx.fill();
      drawGroundRing(W / 2, ty + 16, 40 + p * 125, 12 + p * 26, '#fb7185', fade * 0.85, 3);

      // 42 道高速斜刺血矛雨
      for (let i = 0; i < 42; i++) {
        const rx = ((i * 53 + seed * 19) % (W + 40)) - 20;
        const speed = 360 + (i % 5) * 85;
        const ry = ((i * 41 + p * speed) % (ty + 95));
        const len = 26 + (i % 3) * 14;
        const lg = ctx.createLinearGradient(rx, ry, rx + len * 0.35, ry - len);
        lg.addColorStop(0, `rgba(255, 228, 230, ${0.95 * fade})`);
        lg.addColorStop(0.45, `rgba(244, 63, 94, ${0.88 * fade})`);
        lg.addColorStop(1, 'rgba(159, 18, 57, 0)');
        ctx.strokeStyle = lg;
        ctx.lineWidth = i % 4 === 0 ? 4 : 2.4;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(rx, ry);
        ctx.lineTo(rx + len * 0.35, ry - len);
        ctx.stroke();

        // 落地血花漣漪
        if (ry > ty - 14 && ry < ty + 32) {
          drawGroundRing(rx, ty + 14, 10 + (i % 4) * 6, 4 + (i % 3) * 2, '#fda4af', fade * 0.8, 1.8);
        }
      }
      ctx.restore();

    } else if (fx.type === 'alch_nuke') {
      // ⚛️ 末日賢者・煉金超新星：雙層旋轉煉金法陣收縮 → 紫金光柱核爆 + 雙衝擊環 + 放射奧術星火
      drawVignette('36, 8, 66', 0.8);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';

      // 雙層旋轉煉金術法陣
      ctx.save();
      ctx.translate(W / 2, ty);
      const circleScale = p < 0.25 ? (1.2 - p * 2.2) : (0.65 + (p - 0.25) * 1.45);
      const cr = 56 * Math.max(0.35, circleScale);
      ctx.rotate(p * 3.4);
      ctx.strokeStyle = `rgba(250, 204, 21, ${0.9 * fade})`;
      ctx.lineWidth = 3;
      ctx.shadowColor = '#c084fc';
      ctx.shadowBlur = 0;
      ctx.beginPath();
      ctx.arc(0, 0, cr, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, cr * 0.78, 0, Math.PI * 2);
      ctx.stroke();
      // 六芒煉金星
      for (let k = 0; k < 6; k++) {
        const a = (k * Math.PI) / 3;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * cr, Math.sin(a) * cr);
        ctx.lineTo(Math.cos(a + (Math.PI * 2) / 3) * cr, Math.sin(a + (Math.PI * 2) / 3) * cr);
        ctx.stroke();
      }
      ctx.restore();

      // 核爆階段（p >= 0.2）
      if (p >= 0.2) {
        const np = (p - 0.2) / 0.8;
        const na = Math.max(0, 1 - np);
        // 貫穿天際的紫金能量柱
        const bw = (44 + np * 52) * na;
        const colG = ctx.createLinearGradient(W / 2 - bw, 0, W / 2 + bw, 0);
        colG.addColorStop(0, 'rgba(168, 85, 247, 0)');
        colG.addColorStop(0.35, `rgba(192, 132, 252, ${0.85 * na})`);
        colG.addColorStop(0.5, `rgba(254, 249, 195, ${na})`);
        colG.addColorStop(0.65, `rgba(192, 132, 252, ${0.85 * na})`);
        colG.addColorStop(1, 'rgba(168, 85, 247, 0)');
        ctx.fillStyle = colG;
        ctx.fillRect(W / 2 - bw, 0, bw * 2, ty + 64);

        // 超新星核心球
        const r = 28 + np * 195;
        const g = ctx.createRadialGradient(W / 2, ty, 6, W / 2, ty, r);
        g.addColorStop(0, `rgba(255, 251, 235, ${na})`);
        g.addColorStop(0.32, `rgba(250, 204, 21, ${na * 0.92})`);
        g.addColorStop(0.62, `rgba(168, 85, 247, ${na * 0.8})`);
        g.addColorStop(1, 'rgba(88, 28, 135, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(W / 2, ty, r, 0, Math.PI * 2);
        ctx.fill();

        // 雙層衝擊波
        drawGroundRing(W / 2, ty + 10, 24 + np * 175, 10 + np * 52, '#fef08a', na, 4.5);
        drawGroundRing(W / 2, ty + 10, 14 + np * 125, 6 + np * 36, '#d8b4fe', na * 0.85, 3);

        // 28 顆放射奧術星火
        for (let k = 0; k < 28; k++) {
          const a = (k / 28) * Math.PI * 2 + seed;
          const dist = 20 + np * (95 + (k % 5) * 28);
          ctx.fillStyle = k % 2 === 0 ? `rgba(254, 240, 138, ${na})` : `rgba(216, 180, 254, ${na})`;
          ctx.beginPath();
          ctx.arc(W / 2 + Math.cos(a) * dist, ty + Math.sin(a) * dist * 0.72, 3.5 * na + 1, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();

    } else if (fx.type === 'frost_ring') {
      // 🧊 絕對零度・六芒冰結界：透視雙層旋轉法陣 + 6 根沖天寒冰結晶柱 + 暴風雪旋風弧 + 鑽石爆閃
      drawVignette('4, 24, 48', 0.78);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';

      const r = 46 + Math.min(1, p * 2.4) * 102;
      // 地面透視旋轉冰法陣
      ctx.save();
      ctx.translate(W / 2, ty + 14);
      ctx.scale(1, 0.42);
      ctx.rotate(p * 2.6);
      ctx.strokeStyle = `rgba(125, 211, 252, ${0.95 * fade})`;
      ctx.lineWidth = 4.5;
      ctx.shadowColor = '#38bdf8';
      ctx.shadowBlur = 0;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.72, 0, Math.PI * 2);
      ctx.stroke();
      for (let k = 0; k < 6; k++) {
        const a = (k * Math.PI) / 3;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
        ctx.lineTo(Math.cos(a + (Math.PI * 2) / 3) * r, Math.sin(a + (Math.PI * 2) / 3) * r);
        ctx.stroke();
      }
      ctx.restore();

      // 6 個頂點噴發垂直寒冰結晶柱
      const pillarH = 125 * Math.min(1, p * 3.2) * fade;
      for (let k = 0; k < 6; k++) {
        const a = (k * Math.PI) / 3 + p * 2.6;
        const px = W / 2 + Math.cos(a) * r;
        const py = ty + 14 + Math.sin(a) * r * 0.42;
        const pg = ctx.createLinearGradient(px, py, px, py - pillarH);
        pg.addColorStop(0, `rgba(224, 242, 254, ${0.92 * fade})`);
        pg.addColorStop(0.55, `rgba(56, 189, 248, ${0.65 * fade})`);
        pg.addColorStop(1, 'rgba(14, 165, 233, 0)');
        ctx.fillStyle = pg;
        ctx.beginPath();
        ctx.moveTo(px - 10, py);
        ctx.lineTo(px, py - pillarH);
        ctx.lineTo(px + 10, py);
        ctx.closePath();
        ctx.fill();
      }

      // 中心極寒星芒爆閃
      const flashG = ctx.createRadialGradient(W / 2, ty, 2, W / 2, ty, 82);
      flashG.addColorStop(0, `rgba(255, 255, 255, ${0.92 * fade})`);
      flashG.addColorStop(0.45, `rgba(125, 211, 252, ${0.62 * fade})`);
      flashG.addColorStop(1, 'rgba(56, 189, 248, 0)');
      ctx.fillStyle = flashG;
      ctx.beginPath();
      ctx.arc(W / 2, ty, 82, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

    } else if (fx.type === 'dark_cross') {
      // ✝️ 深淵十字・黑金審判斬：黑金蝕日神環 + 巨型十字菱形光劍 + 雙重衝擊波 + 爆散金黑劍花
      drawVignette('14, 10, 24', 0.82);
      const sp = Math.min(1, p / 0.36);

      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      // 中心審判光環
      drawGroundRing(W / 2, ty, 38 + p * 115, 38 + p * 115, '#fbbf24', fade * 0.85, 3.5);
      drawGroundRing(W / 2, ty, 22 + p * 78, 22 + p * 78, '#fde68a', fade * 0.65, 2);

      // 巨型菱形光刃（垂直＋水平，兩端尖刺如聖劍）
      const vLen = 145 * sp;
      const hLen = W * 0.48 * sp;
      const drawBlade = (w, h, fill, blur) => {
        ctx.fillStyle = fill;
        ctx.shadowColor = '#f59e0b';
        ctx.shadowBlur = 0;
        ctx.beginPath();
        ctx.moveTo(W / 2, ty - h);
        ctx.lineTo(W / 2 + w, ty);
        ctx.lineTo(W / 2, ty + h);
        ctx.lineTo(W / 2 - w, ty);
        ctx.closePath();
        ctx.fill();

        ctx.beginPath();
        ctx.moveTo(W / 2 - hLen, ty);
        ctx.lineTo(W / 2, ty - w);
        ctx.lineTo(W / 2 + hLen, ty);
        ctx.lineTo(W / 2, ty + w);
        ctx.closePath();
        ctx.fill();
      };
      drawBlade(22 * fade, vLen, `rgba(245, 158, 11, ${0.88 * fade})`, 28);
      drawBlade(10 * fade, vLen * 0.94, `rgba(254, 249, 195, ${fade})`, 10);
      ctx.restore();

      // 深淵黑金內核（營造暗黑聖騎反差感）
      ctx.fillStyle = `rgba(15, 23, 42, ${0.9 * fade})`;
      ctx.beginPath();
      ctx.moveTo(W / 2, ty - vLen * 0.72);
      ctx.lineTo(W / 2 + 5 * fade, ty);
      ctx.lineTo(W / 2, ty + vLen * 0.72);
      ctx.lineTo(W / 2 - 5 * fade, ty);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(W / 2 - hLen * 0.8, ty);
      ctx.lineTo(W / 2, ty - 5 * fade);
      ctx.lineTo(W / 2 + hLen * 0.8, ty);
      ctx.lineTo(W / 2, ty + 5 * fade);
      ctx.closePath();
      ctx.fill();

      // 24 顆爆散金黑星火
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (let k = 0; k < 24; k++) {
        const a = (k / 24) * Math.PI * 2 + seed;
        const dist = 16 + p * (88 + (k % 4) * 32);
        ctx.fillStyle = k % 2 === 0 ? `rgba(253, 224, 71, ${fade})` : `rgba(245, 158, 11, ${fade})`;
        ctx.beginPath();
        ctx.arc(W / 2 + Math.cos(a) * dist, ty + Math.sin(a) * dist * 0.65, 3 * fade + 1, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

    } else if (fx.type === 'seraph_judgment') {
      // 👼 血月天罰・六翼隕滅：展開巨型六翼黑金聖羽 + 3 道審判天罰光柱 + 螺旋聖血絲帶 + 28 枚墜落羽刃
      drawVignette('42, 4, 18', 0.82);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';

      // 背後展開的巨型六翼光輪
      const wingSpread = Math.min(1, p * 2.8);
      for (let side of [-1, 1]) {
        for (let w = 0; w < 3; w++) {
          const baseAng = side * (0.28 + w * 0.28) - Math.PI / 2;
          const len = (105 + w * 18) * wingSpread;
          ctx.save();
          ctx.translate(W / 2, ty - 18);
          ctx.rotate(baseAng + side * Math.sin(p * 6 + w) * 0.08);
          const wg = ctx.createLinearGradient(0, 0, 0, -len);
          wg.addColorStop(0, `rgba(254, 240, 138, ${0.82 * fade})`);
          wg.addColorStop(0.55, `rgba(244, 63, 94, ${0.65 * fade})`);
          wg.addColorStop(1, 'rgba(190, 18, 60, 0)');
          ctx.fillStyle = wg;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.quadraticCurveTo(side * 26, -len * 0.55, side * 8, -len);
          ctx.quadraticCurveTo(-side * 12, -len * 0.45, 0, 0);
          ctx.fill();
          ctx.restore();
        }
      }

      // 3 道貫穿全場的黑金猩紅審判光柱
      [0.18, 0.5, 0.82].forEach((xr, idx) => {
        const px = W * xr;
        const bw = (idx === 1 ? 62 : 36) * (1 - p * 0.28);
        const grad = ctx.createLinearGradient(px - bw, 0, px + bw, 0);
        grad.addColorStop(0, 'rgba(244, 63, 94, 0)');
        grad.addColorStop(0.3, `rgba(244, 63, 94, ${0.84 * fade})`);
        grad.addColorStop(0.5, `rgba(255, 251, 235, ${fade})`);
        grad.addColorStop(0.7, `rgba(244, 63, 94, ${0.84 * fade})`);
        grad.addColorStop(1, 'rgba(244, 63, 94, 0)');
        ctx.fillStyle = grad;
        ctx.fillRect(px - bw, 0, bw * 2, ty + 32);

        // 光柱落點審判聖環
        drawGroundRing(px, ty + 16, (idx === 1 ? 36 : 22) + p * 54, 10 + p * 16, '#fde047', fade, 3.2);
        drawGroundRing(px, ty + 16, (idx === 1 ? 20 : 12) + p * 34, 6 + p * 10, '#fb7185', fade * 0.85, 2);
      });

      // 28 枚高速迴旋墜落的黑金／猩紅羽刃
      for (let i = 0; i < 28; i++) {
        const fxX = W * (0.05 + ((i * 37 + seed * 13) % 90) / 100) + Math.sin(p * 7 + i) * 14;
        const fxY = ((p * 1.45 + i * 0.07) % 1) * (ty + 95);
        ctx.save();
        ctx.translate(fxX, fxY);
        ctx.rotate(-0.45 + Math.sin(p * 9 + i) * 0.45);
        ctx.fillStyle = i % 2 === 0 ? `rgba(254, 240, 138, ${fade})` : `rgba(251, 113, 133, ${fade})`;
        ctx.beginPath();
        ctx.moveTo(-14, 0);
        ctx.quadraticCurveTo(0, -5.5, 14, 0);
        ctx.quadraticCurveTo(0, 5.5, -14, 0);
        ctx.fill();
        ctx.restore();
      }
      ctx.restore();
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
    ctx.shadowBlur = 0;
    ctx.fillText('▲ 繼續往上拖曳進入子彈時間瞄準', W / 2, H - 36 + pulseY);
    ctx.font = '700 12px -apple-system, BlinkMacSystemFont, sans-serif';
    ctx.fillStyle = '#cbd5e1';
    ctx.fillText('（此處放手取消 · 不扣灰燼）', W / 2, H - 16);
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

  // 2. 直接在場上敵方召喚師本體周圍繪製可狙擊光圈與鎖定括號（不再用文字方框遮擋角色）
  const bossLocked = sn.targetType === 'boss';
  const eDrawH = Math.max(70, Math.min(96, H * 0.185));
  const eFootY = Math.max(eDrawH + 4, H * 0.195);
  const bossX = W * 0.5;
  const bossY = eFootY - eDrawH * 0.5;
  ctx.save();
  ctx.translate(bossX, bossY);
  if (bossLocked) {
    const boxR = eDrawH * 0.52 + Math.sin(now * 20) * 2.5;
    ctx.strokeStyle = '#e879f9';
    ctx.lineWidth = 3.5;
    ctx.shadowColor = '#c084fc';
    ctx.shadowBlur = 0;
    const arm = 14;
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sy]) => {
      ctx.beginPath();
      ctx.moveTo(sx * boxR, sy * (boxR - arm));
      ctx.lineTo(sx * boxR, sy * boxR);
      ctx.lineTo(sx * (boxR - arm), sy * boxR);
      ctx.stroke();
    });
  } else {
    ctx.strokeStyle = 'rgba(232, 121, 249, 0.52)';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 5]);
    ctx.beginPath();
    ctx.arc(0, 0, eDrawH * 0.50 + Math.sin(now * 10) * 2.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }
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
    ctx.shadowBlur = 0;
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
  const ratio = Math.max(0, Math.min(1, sn.timer / Math.max(0.1, sn.maxTimer || 5.5)));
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
  ctx.shadowBlur = 0;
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
  ctx.shadowBlur = 0;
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
      ctx.shadowBlur = 0;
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
  }

  // 2. 正在一筆劃拖曳連線中
  const drag = state.soulLinkDrag;
  if (drag && drag.fromUnit && drag.moved) {
    const u = drag.fromUnit;
    ctx.save();
    ctx.strokeStyle = !isSoulLinkReady() ? '#94a3b8' : (drag.hoverUnit ? '#fde047' : '#fb7185');
    ctx.lineWidth = drag.hoverUnit ? 5 : 3.5;
    ctx.shadowColor = '#fde047';
    ctx.shadowBlur = 0;
    ctx.setLineDash([8, 5]);
    ctx.beginPath();
    ctx.moveTo(u.x, u.y - 18);
    ctx.lineTo(drag.hoverUnit ? drag.hoverUnit.x : drag.x, drag.hoverUnit ? drag.hoverUnit.y - 18 : drag.y);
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

/** 召喚儀式底層：中央彈巢魂流連線 ＋ 哥德旋轉六膛法陣 */
function drawSummonRitualsGround(W, H) {
  const list = state.summonRituals || [];
  if (!list.length) return;
  const cx = W / 2;
  const cy = H * 0.50;

  for (const r of list) {
    const p = Math.max(0, Math.min(1, r.t / r.dur));
    const fadeIn = Math.min(1, p / 0.16);
    const fadeOut = p > 0.65 ? Math.max(0, 1 - (p - 0.65) / 0.35) : 1;
    const alpha = fadeIn * fadeOut;

    if (p < 0.38 && !r.isUpgrade) {
      const bp = 1 - p / 0.38;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = r.color;
      ctx.globalAlpha = bp * 0.85;
      ctx.lineWidth = r.tier >= 2 ? 7 : (r.tier === 1 ? 4.5 : 3);
      ctx.shadowColor = r.color;
      ctx.shadowBlur = 0;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.quadraticCurveTo((cx + r.x) / 2, (cy + r.y) / 2 - 28, r.x, r.y);
      ctx.stroke();
      ctx.restore();
    }

    const baseR = r.isCrown ? 92 : (r.tier >= 2 ? 84 : (r.tier === 1 ? 66 : 50));
    const scalePop = p < 0.2 ? (0.4 + (p / 0.2) * 0.68) : (1.08 - (p - 0.2) * 0.08);
    ctx.save();
    ctx.translate(r.x, r.y + 24);
    ctx.scale(1, 0.44);
    ctx.globalAlpha = alpha * 0.92;
    ctx.globalCompositeOperation = 'lighter';

    const glow = ctx.createRadialGradient(0, 0, 4, 0, 0, baseR * scalePop * 1.15);
    glow.addColorStop(0, r.color);
    glow.addColorStop(0.55, 'rgba(251, 191, 36, 0.25)');
    glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, baseR * scalePop * 1.15, 0, Math.PI * 2);
    ctx.fill();

    if (summonCircleImg && summonCircleImg.complete && summonCircleImg.naturalWidth > 0) {
      ctx.save();
      ctx.rotate(r.t * (r.tier >= 2 ? 2.6 : 1.8));
      const sz = baseR * 2 * scalePop;
      ctx.drawImage(summonCircleImg, -sz / 2, -sz / 2, sz, sz);
      ctx.restore();

      if (r.tier >= 1) {
        ctx.save();
        ctx.globalAlpha = alpha * 0.45;
        ctx.rotate(-r.t * 1.4);
        const sz2 = baseR * 2.32 * scalePop;
        ctx.drawImage(summonCircleImg, -sz2 / 2, -sz2 / 2, sz2, sz2);
        ctx.restore();
      }
    } else {
      ctx.strokeStyle = r.color;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, baseR * scalePop, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }
}

/** 召喚儀式前景：垂直降臨光柱 ＋ 古神日蝕光環 */
function drawSummonRitualsFront(W, H) {
  const list = state.summonRituals || [];
  if (!list.length) return;

  for (const r of list) {
    const p = Math.max(0, Math.min(1, r.t / r.dur));
    if (r.tier < 1 && !r.isCrown) continue;
    const beamA = p < 0.15 ? p / 0.15 : Math.max(0, 1 - (p - 0.15) / 0.65);
    if (beamA <= 0.01) continue;

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const colW = (r.isCrown ? 74 : (r.tier >= 2 ? 64 : 42)) * (0.65 + 0.55 * beamA);
    const grad = ctx.createLinearGradient(r.x - colW / 2, 0, r.x + colW / 2, 0);
    grad.addColorStop(0, 'rgba(0,0,0,0)');
    grad.addColorStop(0.28, r.color);
    grad.addColorStop(0.5, '#fef9c3');
    grad.addColorStop(0.72, r.color);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalAlpha = beamA * (r.tier >= 2 ? 0.62 : 0.42);
    ctx.fillStyle = grad;
    ctx.fillRect(r.x - colW / 2, 0, colW, r.y + 30);

    if (r.isCrown) {
      ctx.globalAlpha = beamA * 0.9;
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(r.x, r.y - 12, 34 + p * 78, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }
}

/** 0.88 秒全螢幕「王牌降臨 Cut-In」：電影黑邊＋斜切猩紅金斬帶＋王牌特寫與稱號 */
function drawAceCutIn(W, H) {
  const c = state.aceCutIn;
  if (!c) return;
  const p = Math.max(0, Math.min(1, c.t / c.dur));
  const enter = Math.min(1, p / 0.16);
  const exit = p > 0.74 ? Math.max(0, 1 - (p - 0.74) / 0.26) : 1;
  const alpha = enter * exit;
  if (alpha <= 0.01) return;

  ctx.save();
  ctx.fillStyle = `rgba(4, 6, 14, ${alpha * 0.58})`;
  ctx.fillRect(0, 0, W, H);
  const barH = 38 * enter * exit;
  ctx.fillStyle = '#03050b';
  ctx.fillRect(0, 0, W, barH);
  ctx.fillRect(0, H - barH, W, barH);

  const cy = H * 0.47;
  const bandH = 112 * (0.45 + 0.55 * enter);
  ctx.save();
  ctx.translate(W / 2, cy);
  ctx.rotate(-0.085);

  const bgGrad = ctx.createLinearGradient(-W * 0.6, 0, W * 0.6, 0);
  bgGrad.addColorStop(0, 'rgba(10, 12, 22, 0.92)');
  bgGrad.addColorStop(0.5, c.color === '#fbbf24' ? 'rgba(120, 53, 15, 0.94)' : 'rgba(136, 19, 55, 0.94)');
  bgGrad.addColorStop(1, 'rgba(10, 12, 22, 0.92)');
  ctx.globalAlpha = alpha;
  ctx.fillStyle = bgGrad;
  ctx.fillRect(-W * 0.75, -bandH / 2, W * 1.5, bandH);

  ctx.strokeStyle = c.accent;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(-W * 0.75, -bandH / 2); ctx.lineTo(W * 0.75, -bandH / 2);
  ctx.moveTo(-W * 0.75, bandH / 2); ctx.lineTo(W * 0.75, bandH / 2);
  ctx.stroke();

  ctx.globalCompositeOperation = 'lighter';
  ctx.strokeStyle = 'rgba(254, 240, 138, 0.22)';
  ctx.lineWidth = 2;
  for (let i = -3; i <= 3; i++) {
    const sx = ((c.t * 520 + i * 90) % (W * 1.2)) - W * 0.6;
    ctx.beginPath();
    ctx.moveTo(sx, -bandH / 2 + 8);
    ctx.lineTo(sx + 68, -bandH / 2 + 8);
    ctx.stroke();
  }
  ctx.restore();

  const slideX = (1 - enter) * -90;
  const parts = getMonsterPartImages(c.monId);
  const spriteImg = parts && (parts.chibi || parts.head);
  if (spriteImg && spriteImg.complete && spriteImg.naturalWidth > 0) {
    ctx.save();
    ctx.globalAlpha = alpha;
    const drawS = 136;
    ctx.shadowColor = c.color;
    ctx.shadowBlur = 0;
    ctx.drawImage(spriteImg, W * 0.22 - drawS / 2 + slideX, cy - drawS / 2 - 4, drawS, drawS);
    ctx.restore();
  }

  const textSlide = (1 - enter) * 75;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.textAlign = 'left';
  const tx = W * 0.42 + textSlide;
  ctx.font = '800 12.5px -apple-system, BlinkMacSystemFont, sans-serif';
  ctx.fillStyle = c.accent;
  ctx.fillText(c.tag, tx, cy - 12);

  ctx.font = '900 26px -apple-system, BlinkMacSystemFont, sans-serif';
  ctx.shadowColor = '#000';
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#fffbeb';
  ctx.fillText(c.name, tx, cy + 22);
  ctx.restore();

  ctx.restore();
}
