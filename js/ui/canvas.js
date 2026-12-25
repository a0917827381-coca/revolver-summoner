// 戰場畫布、電影級「對自己開槍」特寫、斬擊刀光、遠程彈道與骨骼解體渲染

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
    const gap = Math.min(96, (W - 36) / Math.max(1, n));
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
  const starScale = 1 + Math.min(4, Math.max(0, (u.star || 1) - 1)) * 0.075;
  const bw = isPng ? 56 : 44;
  const bh = 5;
  const bx = u.x - bw / 2;
  const by = u.y - (isPng ? Math.round(56 * starScale) : 34);
  const textY = u.y + (isPng ? Math.round(46 * starScale) : 34);

  ctx.save();
  ctx.fillStyle = 'rgba(8, 12, 21, 0.9)';
  ctx.fillRect(bx - 1.5, by - 1.5, bw + 3, bh + 3);
  ctx.fillStyle = u.side === 'mine' ? '#22c55e' : '#ef4444';
  ctx.fillRect(bx, by, bw * Math.max(0, Math.min(1, u.hp / u.maxHp)), bh);
  if (u.shield > 0) {
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(bx, by, bw * Math.min(1, u.shield / u.maxHp), 2.5);
  }

  const label = `⚔${u.atk} ♥${Math.ceil(u.hp)}${u.shield > 0 ? `+${u.shield}` : ''}`;
  ctx.font = '800 10.5px -apple-system, BlinkMacSystemFont, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const tw = ctx.measureText(label).width + 10;
  ctx.fillStyle = 'rgba(8, 12, 21, 0.8)';
  ctx.beginPath();
  ctx.roundRect(u.x - tw / 2, textY - 8, tw, 15, 6);
  ctx.fill();
  ctx.fillStyle = '#f8fafc';
  ctx.fillText(label, u.x, textY);

  if (u.star && u.star > 1) {
    ctx.fillStyle = '#fde047';
    ctx.font = '900 11px sans-serif';
    ctx.fillText(u.star <= 3 ? starStr(u.star) : `★${u.star}`, u.x, by - 8);
  }
  ctx.restore();
}

function drawCylinder(cx, cy, R) {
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

/** 電影級「對自己開槍」4 階段特寫演出 */
function drawShotCinematic() {
  const seq = state.shotSeq;
  if (!seq) return;
  const { W, H } = viewport;
  const t = seq.t;
  const isMine = seq.shooter === 'mine';
  const dir = isMine ? 1 : -1; // 1 = 槍口朝下對準玩家自己；-1 = 槍口朝上對準敵人

  ctx.save();

  // 1. 壓迫暗場遮罩（在扣板機前收緊，開槍瞬間爆散）
  const darkAlpha = t < 0.76
    ? Math.min(0.8, (t / 0.3) * 0.8)
    : Math.max(0, 0.8 - (t - 0.76) * 2.2);
  ctx.fillStyle = `rgba(3, 5, 11, ${darkAlpha})`;
  ctx.fillRect(0, 0, W, H);

  // 2. 對準玩家的壓迫準星（下方或上方邊緣）
  const aimY = isMine ? H - 22 : 22;
  if (t < 0.76) {
    const lockP = Math.min(1, t / 0.45);
    const pulse = 1 + Math.sin(t * 24) * 0.06;
    const rad = (52 - lockP * 24) * pulse;
    ctx.save();
    ctx.translate(W / 2, aimY);
    ctx.strokeStyle = isMine ? 'rgba(248, 113, 113, 0.85)' : 'rgba(56, 189, 248, 0.85)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, rad, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-rad - 8, 0); ctx.lineTo(-rad + 8, 0);
    ctx.moveTo(rad - 8, 0); ctx.lineTo(rad + 8, 0);
    ctx.stroke();
    ctx.restore();
  }

  // 3. 中央暗鐵左輪槍管＋轉輪特寫（朝向開槍者自己）
  const cx = W / 2;
  const cy = H / 2;
  const tremor = (t >= 0.48 && t < 0.76) ? (Math.random() - 0.5) * 4.5 : 0; // 拉滿擊錘的微抖
  const recoil = (t >= 0.76 && seq.bullet === 'live') ? -dir * Math.max(0, 26 - (t - 0.76) * 65) : 0;
  const zoom = 1 + Math.min(0.28, (t / 0.5) * 0.28);

  ctx.save();
  ctx.translate(cx + tremor, cy + tremor + recoil);
  ctx.scale(zoom, zoom);

  // 雷射／紅光瞄準線直指自己
  if (t < 0.76) {
    const beamGrad = ctx.createLinearGradient(0, dir * 32, 0, dir * (H * 0.46));
    beamGrad.addColorStop(0, 'rgba(239, 68, 68, 0.85)');
    beamGrad.addColorStop(1, 'rgba(239, 68, 68, 0)');
    ctx.strokeStyle = beamGrad;
    ctx.lineWidth = t >= 0.48 ? 2.5 : 1.5;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.moveTo(0, dir * 32);
    ctx.lineTo(0, dir * (H * 0.46));
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // 黑鐵槍管延伸（朝向開槍者）
  ctx.fillStyle = '#0f172a';
  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.roundRect(-13, dir > 0 ? 18 : -78, 26, 60, 5);
  ctx.fill();
  ctx.stroke();

  // 槍管金屬高光線
  ctx.fillStyle = 'rgba(148, 163, 184, 0.35)';
  ctx.fillRect(-5, dir > 0 ? 22 : -74, 4, 52);

  // 槍口黑洞（對準自己的視角壓迫感！）
  const muzzleY = dir > 0 ? 78 : -78;
  ctx.fillStyle = '#020617';
  ctx.strokeStyle = t >= 0.48 ? '#ef4444' : '#94a3b8';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.ellipse(0, muzzleY, 13, 6.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // 擊錘（在 0.48s 拉起，0.76s 猛然落下）
  const hammerY = dir > 0 ? -36 : 36;
  const hammerPulled = (t >= 0.48 && t < 0.76) ? -dir * 9 : 0;
  ctx.fillStyle = t >= 0.48 && t < 0.76 ? '#f59e0b' : '#475569';
  ctx.beginPath();
  ctx.roundRect(-7, hammerY + hammerPulled - 5, 14, 10, 3);
  ctx.fill();

  // 特寫左輪轉輪本體
  drawCylinder(0, 0, 34);

  // 開槍瞬間的槍口焰（實彈爆發）
  if (t >= 0.76 && t < 1.0 && seq.bullet === 'live') {
    const fp = 1 - (t - 0.76) / 0.24;
    ctx.save();
    ctx.translate(0, muzzleY + dir * 10);
    ctx.fillStyle = `rgba(254, 240, 138, ${fp})`;
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = (i * Math.PI) / 5;
      const r = (i % 2 === 0 ? 48 : 18) * fp;
      if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  ctx.restore();

  // 4. 死寂台詞提示（0.48s ~ 0.76s）
  if (t >= 0.46 && t < 0.76) {
    ctx.font = '900 15px -apple-system, BlinkMacSystemFont, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fde68a';
    ctx.shadowColor = '#000';
    ctx.shadowBlur = 8;
    ctx.fillText(isMine ? '……屏息，扣下扳機……' : '……對手扣下扳機……', W / 2, isMine ? H * 0.24 : H * 0.76);
    ctx.shadowBlur = 0;
  }

  ctx.restore();
}

function drawSlashes() {
  state.slashes.forEach(s => {
    const p = 1 - s.life / s.maxLife;
    const alpha = Math.max(0, s.life / s.maxLife);
    ctx.save();
    ctx.translate(s.x, s.y);
    ctx.rotate(s.angle + p * 0.45);
    ctx.scale(s.scale, s.scale);
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = s.color;
    ctx.shadowColor = s.color;
    ctx.shadowBlur = 16;
    ctx.lineWidth = 10 * alpha + 2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0, 0, 36 + p * 14, -1.15, 0.95);
    ctx.stroke();

    // 內層純白高光刀鋒
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3.5 * alpha;
    ctx.beginPath();
    ctx.arc(0, 0, 36 + p * 14, -0.95, 0.8);
    ctx.stroke();
    ctx.restore();
  });
}

function drawProjectiles() {
  state.projectiles.forEach(pr => {
    const ang = Math.atan2(pr.y1 - pr.y0, pr.x1 - pr.x0);
    ctx.save();
    ctx.shadowColor = pr.color;
    ctx.shadowBlur = 14;

    if (pr.style === 'beam' || pr.style === 'lance') {
      const grad = ctx.createLinearGradient(pr.x0, pr.y0, pr.x, pr.y);
      grad.addColorStop(0, 'rgba(255,255,255,0)');
      grad.addColorStop(0.65, pr.color);
      grad.addColorStop(1, '#ffffff');
      ctx.strokeStyle = grad;
      ctx.lineWidth = pr.style === 'beam' ? 11 : 6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(pr.x0 + (pr.x - pr.x0) * 0.25, pr.y0 + (pr.y - pr.y0) * 0.25);
      ctx.lineTo(pr.x, pr.y);
      ctx.stroke();
    }

    ctx.translate(pr.x, pr.y);
    ctx.rotate(ang);
    if (pr.style === 'arrow') {
      ctx.strokeStyle = pr.color;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(-22, 0); ctx.lineTo(10, 0);
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(14, 0); ctx.lineTo(3, -6); ctx.lineTo(3, 6);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.fillStyle = pr.color;
      ctx.beginPath();
      ctx.arc(0, 0, pr.style === 'beam' ? 10 : 8.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(0, 0, 4.2, 0, Math.PI * 2);
      ctx.fill();
    }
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

export function drawCanvas() {
  if (!ctx) return;
  const { W, H } = viewport;
  ctx.save();
  if (state.shake > 0) {
    ctx.translate((Math.random() - 0.5) * state.shake * 16, (Math.random() - 0.5) * state.shake * 16);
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

  // 高實彈率（>= 50%）的壓迫紅光邊緣脈動
  if (state.phase === 'ROULETTE' && !state.shotSeq) {
    const rem = 6 - state.chamberIdx;
    const liveProb = rem > 0 ? 1 / rem : 0;
    if (liveProb >= 0.5) {
      const pulse = 0.16 + Math.abs(Math.sin(performance.now() / 360)) * 0.22;
      const danger = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.28, W / 2, H / 2, Math.max(W, H) * 0.72);
      danger.addColorStop(0, 'rgba(220, 38, 38, 0)');
      danger.addColorStop(1, `rgba(220, 38, 38, ${pulse})`);
      ctx.fillStyle = danger;
      ctx.fillRect(0, 0, W, H);
    }
  }

  // 判斷目前怪獸動作狀態（蓄力前搖 / 猛力揮砍 / 待機）
  const anim = state.activeAnim;
  const getAnimState = u => {
    if (!anim || anim.unit !== u) return 'idle';
    if (anim.stage === 'windup') return 'windup';
    if (anim.stage === 'lunge' || anim.stage === 'cast') return 'strike';
    return 'idle';
  };

  state.enemyUnits.forEach(u => { drawSkeletalMonster(ctx, u, getAnimState(u)); drawUnitHUD(u); });
  state.myUnits.forEach(u => { drawSkeletalMonster(ctx, u, getAnimState(u)); drawUnitHUD(u); });

  drawDebris();
  drawProjectiles();
  drawSlashes();

  if (state.phase === 'ROULETTE' && !state.shotSeq) {
    drawCylinder(W / 2, H / 2, Math.min(W, H) * 0.135);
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

  // 中彈深紅血霧＋裂痕濾鏡
  if (state.bloodVignette > 0) {
    const bv = state.bloodVignette;
    const grad = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.2, W / 2, H / 2, Math.max(W, H) * 0.72);
    grad.addColorStop(0, 'rgba(185, 28, 28, 0)');
    grad.addColorStop(1, `rgba(185, 28, 28, ${bv * 0.72})`);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);
  }

  state.floats.forEach(ft => {
    ctx.globalAlpha = Math.max(0, Math.min(1, ft.life));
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
