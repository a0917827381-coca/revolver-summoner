// 戰場畫布：第一人稱黑洞槍口逼近特寫、聚光燈焦點戰鬥、巨幅刀光與碎屏血霧渲染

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
  ctx.fillStyle = 'rgba(8, 12, 21, 0.84)';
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

  // 1. 隧道視野極致壓迫暗場（開槍前一路收緊到 0.92 黑度）
  const darkAlpha = t < 1.30
    ? Math.min(0.9, (t / 0.55) * 0.9)
    : Math.max(0, 0.9 - (t - 1.30) * 1.9);
  ctx.fillStyle = `rgba(2, 4, 9, ${darkAlpha})`;
  ctx.fillRect(0, 0, W, H);

  // 心跳紅光脈動（僅在對自己開槍時）
  if (isMine && t < 1.30) {
    const beat = Math.pow(Math.abs(Math.sin(t * 5.2)), 4) * 0.34;
    const vg = ctx.createRadialGradient(cx, cy, 40, cx, cy, Math.max(W, H) * 0.7);
    vg.addColorStop(0, 'rgba(185, 28, 28, 0)');
    vg.addColorStop(1, `rgba(185, 28, 28, ${beat})`);
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, W, H);
  }

  // 2. 第一人稱正視黑鐵槍口（緩緩逼近眼前！）
  const approach = Math.min(1, t / 0.85);
  const easeApproach = 1 - Math.pow(1 - approach, 2.2);
  const hbPulse = t < 1.30 ? Math.pow(Math.abs(Math.sin(t * 5.2)), 6) * 0.05 : 0;
  // 空彈開槍後迅速移開；實彈中彈時劇烈後座上揚
  const exitScale = t >= 1.30
    ? (seq.bullet === 'blank' ? Math.max(0.4, 1 - (t - 1.30) * 1.4) : 1 + Math.max(0, 0.35 - (t - 1.30) * 0.6))
    : 1;
  const scale = (0.55 + easeApproach * 0.72 + hbPulse) * exitScale;

  // 拉滿擊錘後的呼吸微抖（0.85s ~ 1.30s 極致緊張）
  const shakeAmt = (t >= 0.85 && t < 1.30) ? 5.5 : (t >= 0.35 && t < 0.85 ? 1.8 : 0);
  const jx = (Math.random() - 0.5) * shakeAmt;
  const jy = (Math.random() - 0.5) * shakeAmt;
  const gunY = isMine ? cy + 8 : cy - 8;

  ctx.save();
  ctx.translate(cx + jx, gunY + jy);
  ctx.scale(scale, scale);

  // 外層左輪轉輪輪廓（在槍管後方露出兩側六膛彈巢，一眼認出是左輪！）
  ctx.save();
  ctx.translate(0, 20);
  const cylR = 64;
  ctx.fillStyle = '#141b2d';
  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 0, cylR, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // 露出左右兩側的彈巢孔（隨轉輪轉動）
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
    // 還沒打掉的彈巢裡隱約可見金屬彈頭反光
    if (i >= state.chamberIdx) {
      ctx.fillStyle = 'rgba(203, 213, 225, 0.35)';
      ctx.beginPath();
      ctx.arc(hx - 3, hy - 3, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();

  // 上方準星（Iron Sight）與拉起的擊錘（Hammer）
  const hammerPulled = (t >= 0.85 && t < 1.30);
  ctx.fillStyle = hammerPulled ? '#f59e0b' : '#334155';
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(-8, hammerPulled ? -82 : -62, 16, 28, 4);
  ctx.fill();
  ctx.stroke();

  // 槍管頂部厚重金屬準星片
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

  // 槍管外鋼殼（厚重八角暗鐵槍管，直對玩家鏡頭！）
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

  // 下方退殼桿套管
  ctx.fillStyle = '#0f172a';
  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(0, 48, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // 黑洞洞的槍膛深處（直視膛線！）
  const boreGrad = ctx.createRadialGradient(0, 0, 4, 0, 0, 29);
  boreGrad.addColorStop(0, '#000000');
  boreGrad.addColorStop(0.75, '#030712');
  boreGrad.addColorStop(1, '#334155');
  ctx.fillStyle = boreGrad;
  ctx.beginPath();
  ctx.arc(0, 0, 29, 0, Math.PI * 2);
  ctx.fill();

  // 膛線旋轉刻痕
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.22)';
  ctx.lineWidth = 1.5;
  for (let k = 0; k < 6; k++) {
    const a = (k * Math.PI) / 3 + t * 0.4;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * 10, Math.sin(a) * 10);
    ctx.lineTo(Math.cos(a + 0.35) * 28, Math.sin(a + 0.35) * 28);
    ctx.stroke();
  }

  // 開槍瞬間：空彈冷火花 vs 實彈毀滅級槍口焰！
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

  // 3. 實彈中彈後的螢幕碎裂裂痕（1.30s 之後）
  if (t >= 1.30 && seq.bullet === 'live') {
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

  // 4. 窒息字幕（跟隨階段變換）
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

function drawSlashes() {
  state.slashes.forEach(s => {
    const p = 1 - s.life / s.maxLife;
    const alpha = Math.max(0, s.life / s.maxLife);
    ctx.save();
    ctx.translate(s.x, s.y);
    ctx.rotate(s.angle + p * 0.55);
    ctx.scale(s.scale, s.scale);
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = s.color;
    ctx.shadowColor = s.color;
    ctx.shadowBlur = 22;
    ctx.lineWidth = 14 * alpha + 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0, 0, 42 + p * 18, -1.25, 1.05);
    ctx.stroke();

    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 5 * alpha;
    ctx.beginPath();
    ctx.arc(0, 0, 42 + p * 18, -1.05, 0.85);
    ctx.stroke();
    ctx.restore();
  });
}

function drawProjectiles() {
  state.projectiles.forEach(pr => {
    const ang = Math.atan2(pr.y1 - pr.y0, pr.x1 - pr.x0);
    ctx.save();
    ctx.shadowColor = pr.color;
    ctx.shadowBlur = 18;

    // 清晰能量拖尾光束
    const grad = ctx.createLinearGradient(pr.x0, pr.y0, pr.x, pr.y);
    grad.addColorStop(0, 'rgba(255,255,255,0)');
    grad.addColorStop(0.55, pr.color);
    grad.addColorStop(1, '#ffffff');
    ctx.strokeStyle = grad;
    ctx.lineWidth = pr.style === 'beam' ? 16 : 9;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(pr.x0 + (pr.x - pr.x0) * 0.15, pr.y0 + (pr.y - pr.y0) * 0.15);
    ctx.lineTo(pr.x, pr.y);
    ctx.stroke();

    ctx.translate(pr.x, pr.y);
    ctx.rotate(ang);
    if (pr.style === 'arrow') {
      ctx.strokeStyle = pr.color;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(-28, 0); ctx.lineTo(14, 0);
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(20, 0); ctx.lineTo(4, -8); ctx.lineTo(4, 8);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.fillStyle = pr.color;
      ctx.beginPath();
      ctx.arc(0, 0, pr.style === 'beam' ? 14 : 11.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(0, 0, 6, 0, Math.PI * 2);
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
    ctx.translate((Math.random() - 0.5) * state.shake * 18, (Math.random() - 0.5) * state.shake * 18);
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

  // 高實彈率（>= 50%）壓迫紅光脈動
  if (state.phase === 'ROULETTE' && !state.shotSeq) {
    const rem = 6 - state.chamberIdx;
    const liveProb = rem > 0 ? 1 / rem : 0;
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

  // 非主角先畫，再加一層柔和聚光燈壓暗，最後畫出招者＋受擊者，讓 1v1 交鋒一眼鎖定！
  const allUnits = [...state.enemyUnits, ...state.myUnits];
  if (inAction) {
    allUnits.forEach(u => {
      if (u !== anim.unit && u !== anim.targetUnit) {
        drawSkeletalMonster(ctx, u, 'idle');
        drawUnitHUD(u);
      }
    });
    ctx.fillStyle = 'rgba(4, 7, 15, 0.48)';
    ctx.fillRect(0, 0, W, H);

    // 目標鎖定紅圈
    if (anim.targetUnit && anim.targetUnit.hp > 0) {
      ctx.save();
      ctx.strokeStyle = 'rgba(248, 113, 113, 0.85)';
      ctx.lineWidth = 2.5;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.ellipse(anim.targetUnit.x, anim.targetUnit.y + 34, 38, 12, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
      drawSkeletalMonster(ctx, anim.targetUnit, 'idle');
      drawUnitHUD(anim.targetUnit);
    }

    // 繪製主角攻擊者（最上層、帶蓄力招式名條）
    if (anim.unit) {
      drawSkeletalMonster(ctx, anim.unit, getAnimState(anim.unit));
      drawUnitHUD(anim.unit);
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
    allUnits.forEach(u => {
      drawSkeletalMonster(ctx, u, 'idle');
      drawUnitHUD(u);
    });
  }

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

  if (state.flashAlpha > 0 && state.flashColor) {
    ctx.fillStyle = state.flashColor;
    ctx.globalAlpha = state.flashAlpha;
    ctx.fillRect(0, 0, W, H);
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}
