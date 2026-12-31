// v23.1 原生 DragonBones 5.5 / 5.0 JSON + Texture Atlas 2D 骨骼動畫 Runtime（零外部依賴、60fps Canvas 2D）
// 支援任意 20+ 關節父子階層矩陣運算、translateFrame/rotateFrame/scaleFrame 與舊版 frame.transform、
// Cubic-Bezier 曲線插值、slot 層級排序、多動作狀態機（idle / windup / attack / ult / hit）。

import { DRAGONBONES_RIGS } from '../data/dragonbonesManifest.js?v=23.2';

const DEG2RAD = Math.PI / 180;
const rigCache = new Map(); // monId -> { status, cfg, ske, tex, img, armature, subTexMap, boneOrder, animMap }

export function hasDragonBonesRig(monId) {
  return Boolean(DRAGONBONES_RIGS[monId]);
}

export function preloadDragonBonesRig(monId) {
  const cfg = DRAGONBONES_RIGS[monId];
  if (!cfg) return false;
  if (rigCache.has(monId)) return true;

  const entry = {
    status: 'loading',
    cfg,
    ske: null,
    tex: null,
    img: null,
    armature: null,
    subTexMap: new Map(),
    boneMap: new Map(),
    boneOrder: [],
    animMap: new Map()
  };
  rigCache.set(monId, entry);

  const prefix = cfg.prefix || monId;
  const dir = (cfg.dir || `assets/dragonbones/${monId}`).replace(/\/$/, '');
  const skeUrl = `${dir}/${prefix}_ske.json`;
  const texUrl = `${dir}/${prefix}_tex.json`;

  Promise.all([
    fetch(skeUrl).then(r => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json(); }),
    fetch(texUrl).then(r => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json(); })
  ]).then(([ske, tex]) => {
    const imgName = tex.imagePath || `${prefix}_tex.png`;
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      initRigEntry(entry, ske, tex, img);
    };
    img.onerror = () => {
      entry.status = 'error';
    };
    img.src = `${dir}/${imgName}`;
  }).catch(() => {
    entry.status = 'error';
  });

  return true;
}

/** 供測試或記憶體直接注入已解析好的 DragonBones 5.5 骨架資料 */
export function registerDragonBonesData(monId, ske, tex, img, cfg = {}) {
  const entry = {
    status: 'loading',
    cfg: { baseHeight: cfg.baseHeight || 420, offsetY: cfg.offsetY ?? 0.42, armature: cfg.armature || '' },
    ske: null,
    tex: null,
    img: null,
    armature: null,
    subTexMap: new Map(),
    boneMap: new Map(),
    boneOrder: [],
    animMap: new Map()
  };
  initRigEntry(entry, ske, tex, img);
  rigCache.set(monId, entry);
  return entry.status === 'ready';
}

function initRigEntry(entry, ske, tex, img) {
  const armatures = Array.isArray(ske?.armature) ? ske.armature : [];
  if (armatures.length === 0) {
    entry.status = 'error';
    return;
  }
  const arm = (entry.cfg.armature && armatures.find(a => a.name === entry.cfg.armature)) || armatures[0];

  entry.ske = ske;
  entry.tex = tex;
  entry.img = img;
  entry.armature = arm;
  entry.frameRate = arm.frameRate || ske.frameRate || 24;

  // 建立 SubTexture 查詢表
  const subs = Array.isArray(tex?.SubTexture) ? tex.SubTexture : [];
  for (const st of subs) {
    entry.subTexMap.set(st.name, st);
  }

  // 建立骨骼拓樸排序（確保父骨永遠早於子骨計算世界矩陣）
  const bones = Array.isArray(arm.bone) ? arm.bone : [];
  const rawMap = new Map();
  for (const b of bones) rawMap.set(b.name, b);

  const visited = new Set();
  const ordered = [];
  function visit(b) {
    if (!b || visited.has(b.name)) return;
    if (b.parent && rawMap.has(b.parent)) visit(rawMap.get(b.parent));
    visited.add(b.name);
    ordered.push(b);
  }
  for (const b of bones) visit(b);
  entry.boneMap = rawMap;
  entry.boneOrder = ordered;

  // 建立 Slot -> Skin Display 映射表
  const skinSlots = new Map();
  const firstSkin = Array.isArray(arm.skin) && arm.skin[0];
  if (firstSkin && Array.isArray(firstSkin.slot)) {
    for (const ss of firstSkin.slot) {
      skinSlots.set(ss.name, Array.isArray(ss.display) ? ss.display : []);
    }
  }
  entry.slots = (Array.isArray(arm.slot) ? arm.slot : []).map(sl => ({
    name: sl.name,
    parent: sl.parent,
    displayIndex: sl.displayIndex !== undefined ? sl.displayIndex : 0,
    displays: skinSlots.get(sl.name) || []
  }));

  // 建立動作查詢表（小寫索引，容錯大小寫）
  const anims = Array.isArray(arm.animation) ? arm.animation : [];
  for (const a of anims) {
    if (a?.name) entry.animMap.set(a.name.toLowerCase(), a);
  }

  entry.status = 'ready';
}

export function isDragonBonesReady(monId) {
  const e = rigCache.get(monId);
  if (e) return e.status === 'ready';
  if (hasDragonBonesRig(monId)) {
    preloadDragonBonesRig(monId);
  }
  return false;
}

function evalEasing(t, frame) {
  if (Array.isArray(frame?.curve) && frame.curve.length >= 4) {
    // 標準 1D Cubic-Bezier 近似插值
    const [, y1, , y2] = frame.curve;
    const u = 1 - t;
    return 3 * u * u * t * y1 + 3 * u * t * t * y2 + t * t * t;
  }
  const tw = frame?.tweenEasing;
  if (tw === null || tw === undefined || Number.isNaN(tw)) return 0; // 無補間（階梯跳幀）
  if (tw === 0) return t;
  if (tw < 0) return Math.pow(t, 1 - tw);
  return 1 - Math.pow(1 - t, 1 + tw);
}

function sampleTrack(frames, curFrame, defaultVal, keys) {
  if (!Array.isArray(frames) || frames.length === 0) return defaultVal;
  let acc = 0;
  for (let i = 0; i < frames.length; i++) {
    const f = frames[i];
    const dur = Math.max(0, Number(f.duration) || 0);
    if (dur === 0 || curFrame < acc + dur || i === frames.length - 1) {
      const next = frames[Math.min(i + 1, frames.length - 1)];
      const rawT = dur > 0 ? Math.max(0, Math.min(1, (curFrame - acc) / dur)) : 0;
      const k = (f.tweenEasing === null || f.tweenEasing === undefined) && !f.curve ? 0 : evalEasing(rawT, f);
      const out = {};
      for (const key of keys) {
        const v0 = f[key] !== undefined ? Number(f[key]) : (defaultVal[key] || 0);
        const v1 = next[key] !== undefined ? Number(next[key]) : (defaultVal[key] || 0);
        out[key] = v0 + (v1 - v0) * k;
      }
      return out;
    }
    acc += dur;
  }
  return defaultVal;
}

function resolveAnimation(entry, animState) {
  const candidates = {
    idle:   ['idle', 'stand', 'breath'],
    windup: ['windup', 'charge', 'ready', 'attack', 'idle'],
    strike: ['attack', 'strike', 'skill', 'ult', 'idle'],
    ult:    ['ult', 'ultimate', 'skill3', 'attack', 'idle'],
    hit:    ['hit', 'hurt', 'damage', 'idle']
  };
  const list = candidates[animState] || [animState, 'idle'];
  for (const name of list) {
    const found = entry.animMap.get(name);
    if (found) return found;
  }
  return entry.animMap.values().next().value || null;
}

/** 計算 2D 仿射矩陣乘積 [a, b, c, d, tx, ty] */
function composeLocalMatrix(x, y, skXDeg, skYDeg, scX, scY) {
  const rx = skXDeg * DEG2RAD;
  const ry = skYDeg * DEG2RAD;
  const a = scX * Math.cos(ry);
  const b = scX * Math.sin(ry);
  const c = -scY * Math.sin(rx);
  const d = scY * Math.cos(rx);
  return [a, b, c, d, x, y];
}

function mulMatrix(p, l) {
  return [
    p[0] * l[0] + p[2] * l[1],
    p[1] * l[0] + p[3] * l[1],
    p[0] * l[2] + p[2] * l[3],
    p[1] * l[2] + p[3] * l[3],
    p[0] * l[4] + p[2] * l[5] + p[4],
    p[1] * l[4] + p[3] * l[5] + p[5]
  ];
}

/**
 * 繪製 DragonBones 5.5 多關節骨骼角色
 * @param {CanvasRenderingContext2D} ctx
 * @param {string} monId
 * @param {number} x 角色中心 X
 * @param {number} y 角色中心 Y
 * @param {number} targetH 目標視覺高度（像素）
 * @param {string} animState 'idle' | 'windup' | 'strike' | 'ult' | 'hit'
 * @param {number} timeSec 經過秒數（或動作進度秒數）
 * @param {object} [opts] { flipX, alpha, tint: 'none'|'locked'|'flash', flashAmt }
 * @returns {boolean} 是否成功繪製
 */
export function drawDragonBonesMonster(ctx, monId, x, y, targetH, animState = 'idle', timeSec = 0, opts = {}) {
  const entry = rigCache.get(monId);
  if (!entry || entry.status !== 'ready') return false;

  const anim = resolveAnimation(entry, animState);
  const duration = Math.max(1, Number(anim?.duration) || 24);
  const fps = entry.frameRate || 24;
  const curFrame = ((timeSec * fps) % duration + duration) % duration;

  // 建立當前幀的骨骼動畫覆寫表
  const animBoneMap = new Map();
  if (anim && Array.isArray(anim.bone)) {
    for (const ab of anim.bone) animBoneMap.set(ab.name, ab);
  }

  // 逐骨計算世界矩陣（支援任意 20+ 關節階層）
  const worldMats = new Map();
  for (const bone of entry.boneOrder) {
    const bt = bone.transform || {};
    let lx = Number(bt.x) || 0;
    let ly = Number(bt.y) || 0;
    let lSkX = Number(bt.skX) || 0;
    let lSkY = Number(bt.skY) || 0;
    let lScX = bt.scX !== undefined ? Number(bt.scX) : 1;
    let lScY = bt.scY !== undefined ? Number(bt.scY) : 1;

    const ab = animBoneMap.get(bone.name);
    if (ab) {
      if (ab.translateFrame) {
        const tr = sampleTrack(ab.translateFrame, curFrame, { x: 0, y: 0 }, ['x', 'y']);
        lx += tr.x;
        ly += tr.y;
      }
      if (ab.rotateFrame) {
        const rr = sampleTrack(ab.rotateFrame, curFrame, { rotate: 0, skew: 0 }, ['rotate', 'skew']);
        lSkX += rr.rotate + (rr.skew || 0);
        lSkY += rr.rotate;
      }
      if (ab.scaleFrame) {
        const sr = sampleTrack(ab.scaleFrame, curFrame, { x: 1, y: 1 }, ['x', 'y']);
        lScX *= sr.x;
        lScY *= sr.y;
      }
      // 相容 DragonBones 4.5 / 5.0 舊版合併 frame[].transform 格式
      if (!ab.translateFrame && !ab.rotateFrame && !ab.scaleFrame && Array.isArray(ab.frame)) {
        const flat = ab.frame.map(f => ({
          duration: f.duration,
          tweenEasing: f.tweenEasing,
          curve: f.curve,
          x: f.transform?.x || 0,
          y: f.transform?.y || 0,
          skX: f.transform?.skX || 0,
          skY: f.transform?.skY || 0,
          scX: f.transform?.scX !== undefined ? f.transform.scX : 1,
          scY: f.transform?.scY !== undefined ? f.transform.scY : 1
        }));
        const fr = sampleTrack(flat, curFrame, { x: 0, y: 0, skX: 0, skY: 0, scX: 1, scY: 1 }, ['x', 'y', 'skX', 'skY', 'scX', 'scY']);
        lx += fr.x;
        ly += fr.y;
        lSkX += fr.skX;
        lSkY += fr.skY;
        lScX *= fr.scX;
        lScY *= fr.scY;
      }
    }

    const localMat = composeLocalMatrix(lx, ly, lSkX, lSkY, lScX, lScY);
    const parentMat = bone.parent && worldMats.get(bone.parent);
    worldMats.set(bone.name, parentMat ? mulMatrix(parentMat, localMat) : localMat);
  }

  const baseH = entry.cfg.baseHeight || 420;
  const scale = targetH / baseH;
  const footOffset = (entry.cfg.offsetY ?? 0.42) * targetH;
  const flipX = opts.flipX ? -1 : 1;
  const alpha = opts.alpha !== undefined ? opts.alpha : 1;

  ctx.save();
  ctx.translate(x, y + footOffset);
  ctx.scale(flipX * scale, scale);
  ctx.globalAlpha = alpha;

  if (opts.tint === 'locked') {
    ctx.filter = 'brightness(0.28) saturate(0.22)';
  } else if ((opts.flashAmt || 0) > 0.05) {
    ctx.filter = `brightness(${(1 + opts.flashAmt * 0.9).toFixed(2)})`;
  }

  // 依 Slot 繪製順序畫出所有部件
  for (const slot of entry.slots) {
    const dIdx = slot.displayIndex;
    if (dIdx < 0 || dIdx >= slot.displays.length) continue;
    const disp = slot.displays[dIdx];
    if (!disp) continue;

    const texName = disp.path || disp.name;
    const st = entry.subTexMap.get(texName);
    if (!st) continue;

    const boneMat = worldMats.get(slot.parent) || [1, 0, 0, 1, 0, 0];
    const dt = disp.transform || {};
    const dispMat = composeLocalMatrix(
      Number(dt.x) || 0,
      Number(dt.y) || 0,
      Number(dt.skX) || 0,
      Number(dt.skY) || 0,
      dt.scX !== undefined ? Number(dt.scX) : 1,
      dt.scY !== undefined ? Number(dt.scY) : 1
    );
    const finalMat = mulMatrix(boneMat, dispMat);

    ctx.save();
    ctx.transform(finalMat[0], finalMat[1], finalMat[2], finalMat[3], finalMat[4], finalMat[5]);
    const w = st.width;
    const h = st.height;
    const fw = st.frameWidth || w;
    const fh = st.frameHeight || h;
    const fx = st.frameX || 0;
    const fy = st.frameY || 0;
    const pivX = disp.pivot?.x !== undefined ? disp.pivot.x * fw : fw * 0.5;
    const pivY = disp.pivot?.y !== undefined ? disp.pivot.y * fh : fh * 0.5;
    ctx.drawImage(entry.img, st.x, st.y, w, h, -pivX - fx, -pivY - fy, w, h);
    ctx.restore();
  }

  ctx.restore();
  return true;
}
