// v23.0 原生階層式 2D 骨骼動畫引擎（Hierarchical 2D Bone Rigging Engine）
// 支援多關節父子連動、關鍵幀貝茲插值、披風二次物理擺動、實戰＋鑑賞雙端無縫切換，零外部授權依賴、零 shadowBlur。

const RIG_DEFS = {
  wolf: {
    baseH: 240,
    partsDir: 'assets/rigs/wolf',
    vfxSlash: 'assets/vfx/shadow_slash.png',
    drawOrder: ['cloak', 'leg_back', 'leg_front', 'arm_back', 'torso', 'head', 'arm_front'],
    bones: {
      cloak:     { file: 'cloak.png',     w: 190, h: 175, px: 0.72, py: 0.18, x: -18, y: -24, parent: 'torso' },
      leg_back:  { file: 'leg_back.png',  w: 72,  h: 98,  px: 0.35, py: 0.14, x: 24,  y: 38,  parent: 'hip'   },
      leg_front: { file: 'leg_front.png', w: 72,  h: 112, px: 0.65, py: 0.14, x: -18, y: 38,  parent: 'hip'   },
      arm_back:  { file: 'arm_back.png',  w: 122, h: 100, px: 0.14, py: 0.22, x: 26,  y: -14, parent: 'torso' },
      torso:     { file: 'torso.png',     w: 98,  h: 138, px: 0.50, py: 0.55, x: 0,   y: 8,   parent: 'root'  },
      head:      { file: 'head.png',      w: 156, h: 192, px: 0.50, py: 0.80, x: 2,   y: -26, parent: 'torso' },
      arm_front: { file: 'arm_front.png', w: 118, h: 124, px: 0.68, py: 0.16, x: -24, y: -14, parent: 'torso' }
    }
  }
};

const imageCache = new Map();

function loadImg(src) {
  if (!src) return null;
  let img = imageCache.get(src);
  if (!img) {
    img = new Image();
    img.decoding = 'async';
    img.src = src;
    imageCache.set(src, img);
  }
  return img;
}

export function hasRig(monId) {
  return Boolean(RIG_DEFS[monId]);
}

export function preloadRig(monId) {
  const def = RIG_DEFS[monId];
  if (!def) return false;
  for (const key of def.drawOrder) {
    const b = def.bones[key];
    loadImg(`${def.partsDir}/${b.file}`);
  }
  if (def.vfxSlash) loadImg(def.vfxSlash);
  return true;
}

export function getRigVfxImage(monId) {
  const def = RIG_DEFS[monId];
  if (!def || !def.vfxSlash) return null;
  const img = loadImg(def.vfxSlash);
  return (img && img.complete && img.naturalWidth > 0) ? img : null;
}

export function isRigReady(monId) {
  const def = RIG_DEFS[monId];
  if (!def) return false;
  preloadRig(monId);
  for (const key of def.drawOrder) {
    const b = def.bones[key];
    const img = imageCache.get(`${def.partsDir}/${b.file}`);
    if (!img || !img.complete || img.naturalWidth === 0) return false;
  }
  return true;
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function easeOutCubic(t) {
  const u = 1 - Math.max(0, Math.min(1, t));
  return 1 - u * u * u;
}

function easeInOutQuad(t) {
  const x = Math.max(0, Math.min(1, t));
  return x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2;
}

function lerpPose(a, b, t) {
  const keys = ['rootX', 'rootY', 'torso', 'head', 'cloak', 'arm_front', 'arm_back', 'leg_front', 'leg_back'];
  const out = {};
  for (const k of keys) {
    out[k] = lerp(a[k] || 0, b[k] || 0, t);
  }
  return out;
}

const WOLF_POSES = {
  idleBase:   { rootX: 0,  rootY: 0,   torso: 0,   head: 0,   cloak: 0,   arm_front: 0,    arm_back: 0,    leg_front: 0,   leg_back: 0   },
  windup:     { rootX: -6, rootY: 16,  torso: -14, head: 11,  cloak: 28,  arm_front: 62,   arm_back: -54,  leg_front: -18, leg_back: 18  },
  slash1:     { rootX: 18, rootY: -16, torso: 18,  head: -10, cloak: -28, arm_front: -108, arm_back: -32,  leg_front: 22,  leg_back: -24 },
  slash2Prep: { rootX: 6,  rootY: 6,   torso: -8,  head: 6,   cloak: 16,  arm_front: -45,  arm_back: 38,   leg_front: -8,  leg_back: 12  },
  slash2:     { rootX: 22, rootY: -22, torso: 20,  head: -12, cloak: -34, arm_front: 52,   arm_back: -116, leg_front: 26,  leg_back: -28 },
  crossFin:   { rootX: 10, rootY: -10, torso: 12,  head: -6,  cloak: -24, arm_front: -98,  arm_back: -96,  leg_front: 16,  leg_back: -18 },
  hit:        { rootX: -14,rootY: 6,   torso: -22, head: -16, cloak: 32,  arm_front: 48,   arm_back: -42,  leg_front: -12, leg_back: 14  }
};

/**
 * 計算指定動作狀態的即時骨骼姿態（單位：像素位移、角度度數）
 */
export function evalRigPose(monId, animState = 'idle', progress = 0, timeSec = 0) {
  const p = Math.max(0, Math.min(1, progress));
  const t = timeSec || 0;

  if (animState === 'idle') {
    const breath = Math.sin(t * 2.6);
    const cloakWave = Math.sin(t * 2.6 - 0.9);
    const daggerSway = Math.sin(t * 2.6 - 0.4);
    return {
      rootX: 0,
      rootY: breath * 3.5,
      torso: breath * 2.4,
      head: -breath * 3.2,
      cloak: cloakWave * 11 + 4,
      arm_front: daggerSway * 7,
      arm_back: -daggerSway * 6,
      leg_front: -breath * 2.2,
      leg_back: breath * 2.2
    };
  }

  if (animState === 'windup') {
    const k = easeOutCubic(p);
    const pose = lerpPose(WOLF_POSES.idleBase, WOLF_POSES.windup, k);
    pose.rootX += Math.sin(p * 42) * p * 2.8;
    pose.cloak += Math.sin(p * 18) * 5;
    return pose;
  }

  if (animState === 'strike') {
    // 實戰快速雙刃連斬（0~0.48 右刃斜斬 → 0.48~0.82 左刃十字反斬 → 0.82~1.0 回正）
    if (p < 0.45) {
      return lerpPose(WOLF_POSES.windup, WOLF_POSES.slash1, easeOutCubic(p / 0.45));
    }
    if (p < 0.82) {
      return lerpPose(WOLF_POSES.slash1, WOLF_POSES.slash2, easeInOutQuad((p - 0.45) / 0.37));
    }
    return lerpPose(WOLF_POSES.slash2, WOLF_POSES.idleBase, easeInOutQuad((p - 0.82) / 0.18));
  }

  if (animState === 'ult') {
    // 鑑賞／滿星 3★【幽冥影分身】三段式真雙刃交叉連斬
    if (p < 0.28) {
      return lerpPose(WOLF_POSES.windup, WOLF_POSES.slash1, easeOutCubic(p / 0.28));
    }
    if (p < 0.44) {
      return lerpPose(WOLF_POSES.slash1, WOLF_POSES.slash2Prep, easeInOutQuad((p - 0.28) / 0.16));
    }
    if (p < 0.68) {
      return lerpPose(WOLF_POSES.slash2Prep, WOLF_POSES.slash2, easeOutCubic((p - 0.44) / 0.24));
    }
    if (p < 0.88) {
      return lerpPose(WOLF_POSES.slash2, WOLF_POSES.crossFin, easeOutCubic((p - 0.68) / 0.20));
    }
    return lerpPose(WOLF_POSES.crossFin, WOLF_POSES.idleBase, easeInOutQuad((p - 0.88) / 0.12));
  }

  if (animState === 'hit') {
    const k = Math.sin(p * Math.PI);
    return lerpPose(WOLF_POSES.idleBase, WOLF_POSES.hit, k);
  }

  return { ...WOLF_POSES.idleBase };
}

/**
 * 在 Canvas 2D 繪製階層式 2D 骨骼角色
 * @param {CanvasRenderingContext2D} ctx
 * @param {string} monId
 * @param {number} x 角色中心 X
 * @param {number} y 角色中心 Y
 * @param {number} targetH 目標視覺高度（像素）
 * @param {object} pose 由 evalRigPose 產生的骨骼姿態
 * @param {object} [opts] { alpha, flipX, tint: 'none'|'shadow'|'locked'|'flash', flashAmt }
 */
export function drawRiggedMonster(ctx, monId, x, y, targetH, pose, opts = {}) {
  const def = RIG_DEFS[monId];
  if (!def || !isRigReady(monId)) return false;

  const scale = targetH / def.baseH;
  const alpha = opts.alpha !== undefined ? opts.alpha : 1;
  const flipX = opts.flipX ? -1 : 1;
  const tint = opts.tint || 'none';
  const flashAmt = opts.flashAmt || 0;

  const rootX = (pose.rootX || 0) * scale;
  const rootY = (pose.rootY || 0) * scale;
  const torsoDeg = pose.torso || 0;
  const torsoRad = (torsoDeg * Math.PI) / 180;
  const ca = Math.cos(torsoRad);
  const sa = Math.sin(torsoRad);

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(flipX, 1);
  ctx.globalAlpha = alpha;

  if (tint === 'locked') {
    ctx.filter = 'brightness(0.28) saturate(0.22)';
  } else if (tint === 'shadow') {
    ctx.filter = 'brightness(1.42) saturate(1.55) hue-rotate(16deg)';
  } else if (flashAmt > 0.05) {
    ctx.filter = `brightness(${(1 + flashAmt * 0.9).toFixed(2)})`;
  }

  for (const name of def.drawOrder) {
    const b = def.bones[name];
    const img = imageCache.get(`${def.partsDir}/${b.file}`);
    if (!img || !img.complete || img.naturalWidth === 0) continue;

    let bx = rootX;
    let by = rootY;
    let deg = torsoDeg;

    if (b.parent === 'root') {
      bx = rootX;
      by = rootY;
      deg = torsoDeg;
    } else if (b.parent === 'hip') {
      const dx = b.x * scale;
      const dy = b.y * scale;
      bx = rootX + dx * ca - dy * sa;
      by = rootY + dx * sa + dy * ca;
      deg = pose[name] || 0;
    } else {
      const dx = b.x * scale;
      const dy = b.y * scale;
      bx = rootX + dx * ca - dy * sa;
      by = rootY + dx * sa + dy * ca;
      deg = torsoDeg + (pose[name] || 0);
    }

    const dw = b.w * scale;
    const dh = b.h * scale;

    ctx.save();
    ctx.translate(bx, by);
    ctx.rotate((deg * Math.PI) / 180);
    ctx.drawImage(img, -b.px * dw, -b.py * dh, dw, dh);
    ctx.restore();
  }

  ctx.restore();
  return true;
}
