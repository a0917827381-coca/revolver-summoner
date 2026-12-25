// 戰場畫布與共用 6 格左輪轉輪渲染

import { state } from '../core/state.js';
import { starStr } from '../data/monsters.js';
import { drawSkeletalMonster, hasPngSkeleton } from './skeleton.js';

let canvasEl = null;
let ctx = null;
let bgImg = null;

export const viewport = { W: 380, H: 260 };

export function initCanvas(canvas, stageWrap) {
  canvasEl = canvas;
  ctx = canvas.getContext('2d');

  // 若 assets/bg/arena_bg.png 存在則自動載入
  const img = new Image();
  img.src = 'assets/bg/arena_bg.png';
  img.onload = () => { bgImg = img; };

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
  resize();
}

export function layoutUnits() {
  const { W, H } = viewport;
  const placeRow = (list, yPos) => {
    const n = list.length;
    const gap = Math.min(104, (W - 44) / Math.max(1, n));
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
  placeRow(state.enemyUnits, H * 0.22);
  placeRow(state.myUnits, H * 0.78);
}

function drawUnitHUD(u) {
  const isPng = hasPngSkeleton(u.monId);
  const bw = isPng ? 56 : 44;
  const bh = 5;
  const bx = u.x - bw / 2;
  const by = u.y - (isPng ? 58 : 34);
  const textY = u.y + (isPng ? 48 : 34);

  ctx.save();
  // 血條底框（已移到頭角上方，不再壓到臉）
  ctx.fillStyle = 'rgba(8, 12, 21, 0.9)';
  ctx.fillRect(bx - 1.5, by - 1.5, bw + 3, bh + 3);
  ctx.fillStyle = u.side === 'mine' ? '#22c55e' : '#ef4444';
  ctx.fillRect(bx, by, bw * Math.max(0, Math.min(1, u.hp / u.maxHp)), bh);
  if (u.shield > 0) {
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(bx, by, bw * Math.min(1, u.shield / u.maxHp), 2.5);
  }

  // 數值半透明底條（清楚不跟怪獸重疊）
  const label = `⚔${u.atk} ♥${Math.ceil(u.hp)}${u.shield > 0 ? `+${u.shield}` : ''}`;
  ctx.font = '800 10.5px -apple-system, BlinkMacSystemFont, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const tw = ctx.measureText(label).width + 10;
  ctx.fillStyle = 'rgba(8, 12, 21, 0.78)';
  ctx.beginPath();
  ctx.roundRect(u.x - tw / 2, textY - 8, tw, 15, 6);
  ctx.fill();
  ctx.fillStyle = '#f8fafc';
  ctx.fillText(label, u.x, textY);

  if (u.star && u.star > 1) {
    ctx.fillStyle = '#fde047';
    ctx.fillText(starStr(u.star), u.x, by - 7);
  }
  ctx.restore();
}

function drawCylinder() {
  const { W, H } = viewport;
  // 稍微縮小轉輪半徑，讓上下兩排骨骼怪獸有更大展示空間
  const cx = W / 2, cy = H / 2, R = Math.min(W, H) * 0.135;
  ctx.save();
  ctx.translate(cx, cy);

  ctx.strokeStyle = state.turn === 'mine' ? '#38bdf8' : '#ef4444';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 0, R + 6 + Math.sin(performance.now() / 130) * 2, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = '#1e293b';
  ctx.beginPath();
  ctx.arc(0, 0, R, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = 2.5;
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
      ctx.fillStyle = isNext ? '#475569' : '#334155';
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

  ctx.fillStyle = '#94a3b8';
  ctx.beginPath();
  ctx.arc(0, 0, R * 0.14, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawCanvas() {
  if (!ctx) return;
  const { W, H } = viewport;
  ctx.save();
  if (state.shake > 0) {
    ctx.translate((Math.random() - 0.5) * state.shake * 14, (Math.random() - 0.5) * state.shake * 14);
  }

  if (bgImg) {
    ctx.drawImage(bgImg, 0, 0, W, H);
    ctx.fillStyle = 'rgba(8, 12, 21, 0.58)';
    ctx.fillRect(0, 0, W, H);
  } else {
    const bg = ctx.createRadialGradient(W / 2, H / 2, 20, W / 2, H / 2, Math.max(W, H) * 0.65);
    bg.addColorStop(0, '#182238');
    bg.addColorStop(1, '#080c15');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);
  }

  ctx.strokeStyle = 'rgba(148, 163, 184, 0.16)';
  ctx.lineWidth = 1.5;
  ctx.setLineDash([6, 6]);
  ctx.beginPath();
  ctx.moveTo(20, H / 2);
  ctx.lineTo(W - 20, H / 2);
  ctx.stroke();
  ctx.setLineDash([]);

  const activeUnit = state.activeAnim && state.activeAnim.stage === 'lunge' ? state.activeAnim.unit : null;
  state.enemyUnits.forEach(u => { drawSkeletalMonster(ctx, u, u === activeUnit); drawUnitHUD(u); });
  state.myUnits.forEach(u => { drawSkeletalMonster(ctx, u, u === activeUnit); drawUnitHUD(u); });

  if (state.phase === 'ROULETTE') drawCylinder();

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

  state.floats.forEach(ft => {
    ctx.globalAlpha = Math.max(0, ft.life);
    ctx.font = `900 ${ft.size}px -apple-system, BlinkMacSystemFont, sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillStyle = '#000';
    ctx.fillText(ft.text, ft.x + 1.5, ft.y + 1.5);
    ctx.fillStyle = ft.color;
    ctx.fillText(ft.text, ft.x, ft.y);
  });
  ctx.globalAlpha = 1;

  if (state.flashAlpha > 0 && state.flashColor) {
    ctx.fillStyle = state.flashColor;
    ctx.globalAlpha = state.flashAlpha;
    ctx.fillRect(0, 0, W, H);
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}
