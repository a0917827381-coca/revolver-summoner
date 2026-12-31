// v24.2 通用高幀率透明精靈圖動畫引擎（實戰戰場＋全螢幕鑑賞舞台雙端共用，零 shadowBlur，60fps）

import { SPRITE_SHEETS } from '../data/spriteSheetManifest.js?v=24.2';

const sheetImages = new Map();

export function hasSpriteSheet(monId) {
  return Boolean(SPRITE_SHEETS[monId]);
}

export function getSpriteSheetSpec(monId) {
  return SPRITE_SHEETS[monId] || null;
}

let bgPreloadScheduled = false;

export function preloadSpriteSheet(monId) {
  const spec = SPRITE_SHEETS[monId];
  if (!spec) return false;
  const existing = sheetImages.get(monId);
  // 若尚未載入、或前次因網路瞬斷失敗（complete 但寬度為 0），重新發起載入
  if (!existing || (existing.complete && existing.naturalWidth === 0)) {
    const img = new Image();
    img.decoding = 'async';
    img.src = spec.src;
    sheetImages.set(monId, img);
  }
  return true;
}

/** v24.2 背景錯峰預載所有已登錄精靈圖（優先載入目前出戰陣容，其餘每隔 160ms 靜默載入，避免點鑑賞空白等待） */
export function preloadAllSpriteSheets(priorityIds = []) {
  if (bgPreloadScheduled) return;
  bgPreloadScheduled = true;
  const allIds = Object.keys(SPRITE_SHEETS);
  const prio = Array.isArray(priorityIds) ? priorityIds.filter(id => SPRITE_SHEETS[id]) : [];
  const rest = allIds.filter(id => !prio.includes(id));
  prio.forEach(id => preloadSpriteSheet(id));
  rest.forEach((id, idx) => {
    setTimeout(() => preloadSpriteSheet(id), 180 * (idx + 1));
  });
}

export function isSpriteSheetReady(monId) {
  if (!SPRITE_SHEETS[monId]) return false;
  preloadSpriteSheet(monId);
  const img = sheetImages.get(monId);
  return Boolean(img && img.complete && img.naturalWidth > 0);
}

/** 計算指定動畫區段的總秒數 */
export function getSpriteAnimDuration(monId, animName = 'ult') {
  const spec = SPRITE_SHEETS[monId];
  if (!spec) return 1.0;
  const a = spec.anims[animName] || spec.anims.ult || spec.anims.idle;
  if (!a) return 1.0;
  const count = Math.max(1, a.end - a.start + 1);
  return count / Math.max(1, a.fps || 12);
}

/**
 * 根據進度（0..1）或經過秒數取得對應的影格索引
 */
function pickFrameIndex(anim, timeOrProgress, useProgress = false) {
  const count = Math.max(1, anim.end - anim.start + 1);
  if (count === 1) return anim.start;

  if (useProgress) {
    const p = Math.max(0, Math.min(0.9999, timeOrProgress || 0));
    return anim.start + Math.floor(p * count);
  }

  const rawFrame = Math.floor(Math.max(0, timeOrProgress || 0) * (anim.fps || 12));
  if (anim.pingPong && count > 2) {
    const span = count * 2 - 2;
    const mod = rawFrame % span;
    const off = mod < count ? mod : (span - mod);
    return anim.start + off;
  }
  return anim.start + (rawFrame % count);
}

/**
 * 在 Canvas 2D 繪製透明精靈圖影格
 * @param {CanvasRenderingContext2D} ctx
 * @param {string} monId
 * @param {number} cx 繪製中心 X
 * @param {number} footOrCenterY 若 alignFoot=true 為腳底 Y，否則為畫布中心 Y
 * @param {number} size 繪製目標方形尺寸（像素）
 * @param {string} animName 'idle' | 'windup' | 'strike' | 'ult'
 * @param {number} timeOrProgress 秒數（useProgress=false）或 0..1 進度（useProgress=true）
 * @param {object} [opts] { useProgress, alignFoot, flipX, alpha, tint: 'none'|'locked'|'frozen', flashAmt }
 */
export function drawSpriteSheetFrame(ctx, monId, cx, footOrCenterY, size, animName = 'idle', timeOrProgress = 0, opts = {}) {
  const spec = SPRITE_SHEETS[monId];
  if (!spec || !isSpriteSheetReady(monId)) return false;
  const img = sheetImages.get(monId);
  const anim = spec.anims[animName] || spec.anims.idle;
  if (!anim) return false;

  const idx = pickFrameIndex(anim, timeOrProgress, Boolean(opts.useProgress));
  const col = idx % spec.cols;
  const row = Math.floor(idx / spec.cols);
  const sx = col * spec.frameW;
  const sy = row * spec.frameH;

  const flipX = opts.flipX ? -1 : 1;
  const alpha = opts.alpha !== undefined ? opts.alpha : 1;
  const footRatio = spec.footRatio ?? 0.72;
  const drawTopY = opts.alignFoot ? (footOrCenterY - size * footRatio) : (footOrCenterY - size * 0.5);

  ctx.save();
  ctx.translate(cx, drawTopY + size * 0.5);
  ctx.scale(flipX, 1);
  ctx.globalAlpha = alpha;

  if (opts.tint === 'locked') {
    ctx.filter = 'brightness(0.28) saturate(0.22)';
  } else if (opts.tint === 'frozen') {
    ctx.filter = 'saturate(0.35) brightness(1.16) contrast(1.08)';
  } else if ((opts.flashAmt || 0) > 0.05) {
    ctx.filter = `brightness(${(1 + opts.flashAmt * 1.15).toFixed(2)})`;
  }

  ctx.drawImage(img, sx, sy, spec.frameW, spec.frameH, -size * 0.5, -size * 0.5, size, size);
  ctx.restore();
  return true;
}
