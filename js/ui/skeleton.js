// 純 JS 2D 骨骼關節動畫引擎（Cut-out / Skeletal Rig Renderer）
// 支援預載全部 50 張透明底骨骼零件＋7 張肖像＋4 張場景背景、升星體型放大、古神禁術狀態光環、蓄力前搖／大揮砍動作。

import { MONSTERS } from '../data/monsters.js';

const imageCache = new Map();

function getPartImage(url) {
  if (!url) return null;
  if (!imageCache.has(url)) {
    const img = new Image();
    img.src = url;
    imageCache.set(url, img);
  }
  const img = imageCache.get(url);
  return img.complete && img.naturalWidth > 0 ? img : null;
}

/** 預載全部怪獸骨骼 PNG、角色肖像與場景背景，回報 (loaded, total) 進度 */
export function preloadAllMonsterAssets(onProgress) {
  const urls = [
    'assets/bg/arena_bg.jpg',
    'assets/bg/story_prologue.jpg',
    'assets/bg/story_midAct.jpg',
    'assets/bg/story_ending.jpg',
    'assets/avatars/player.jpg',
    'assets/avatars/enemy_1.jpg',
    'assets/avatars/enemy_2.jpg',
    'assets/avatars/enemy_3.jpg',
    'assets/avatars/enemy_4.jpg',
    'assets/avatars/enemy_5.jpg',
    'assets/avatars/enemy_6.jpg'
  ];
  Object.values(MONSTERS).forEach(def => {
    if (!def.parts) return;
    Object.values(def.parts).forEach(u => {
      if (u && !urls.includes(u)) urls.push(u);
    });
  });

  const total = urls.length;
  if (total === 0) {
    if (onProgress) onProgress(1, 1);
    return Promise.resolve();
  }

  let loaded = 0;
  return new Promise(resolve => {
    const step = () => {
      loaded += 1;
      if (onProgress) onProgress(loaded, total);
      if (loaded >= total) resolve();
    };
    urls.forEach(url => {
      const img = new Image();
      img.onload = step;
      img.onerror = step;
      img.src = url;
      imageCache.set(url, img);
    });
  });
}

export function getMonsterPartImages(monId) {
  const def = MONSTERS[monId];
  if (!def || !def.parts) return [];
  return ['head', 'body', 'armL', 'armR', 'weapon']
    .map(k => getPartImage(def.parts[k]))
    .filter(Boolean);
}

export function hasPngSkeleton(monId) {
  const def = MONSTERS[monId];
  if (!def || !def.parts) return false;
  return !!(getPartImage(def.parts.body) || getPartImage(def.parts.head));
}

/** 保持原圖長寬比，以錨點 (anchorX, anchorY) 繪製骨骼零件 */
function drawPartFitted(ctx, img, targetH, anchorX = 0.5, anchorY = 0.5) {
  const ratio = img.naturalWidth / img.naturalHeight;
  const drawH = targetH;
  const drawW = targetH * ratio;
  ctx.drawImage(img, -drawW * anchorX, -drawH * anchorY, drawW, drawH);
}

/**
 * 繪製一隻具有 2D 骨骼動畫的怪獸
 * @param {CanvasRenderingContext2D} ctx
 * @param {object} u - 戰場上的怪獸實例
 * @param {'idle'|'windup'|'strike'} animState - 當前動作階段
 */
export function drawSkeletalMonster(ctx, u, animState = 'idle') {
  const def = MONSTERS[u.monId] || MONSTERS.blood;
  const t = u.wobble || 0;
  const hit = u.hitFlash || 0;
  const pwr = u.powerFlash || 0;
  const dir = u.side === 'mine' ? -1 : 1; // 我方朝上(-1)，敵方朝下(+1)

  const parts = def.parts || {};
  const imgBody = getPartImage(parts.body);
  const imgHead = getPartImage(parts.head);
  const imgArmL = getPartImage(parts.armL);
  const imgArmR = getPartImage(parts.armR);
  const imgWeapon = getPartImage(parts.weapon);
  const hasPngRig = !!(imgBody || imgHead || imgArmL || imgArmR);

  // 升星體型加成（每升 1 星放大 7.5%，上限 +30%）
  const starScale = 1 + Math.min(4, Math.max(0, (u.star || 1) - 1)) * 0.075;

  // 骨骼動態參數：待機呼吸 / 蓄力後拉高舉 / 猛力劈砍
  const speed = 2.6;
  const breathY = animState === 'idle' ? Math.sin(t * speed) * (hasPngRig ? 3.8 : 2.4) : 0;
  let scaleX = (1 - Math.sin(t * speed) * (hasPngRig ? 0.04 : 0.03)) * starScale;
  let scaleY = (1 + Math.sin(t * speed) * (hasPngRig ? 0.06 : 0.045)) * starScale;

  let headTilt = hit > 0.2 ? -0.38 : Math.sin(t * speed - 0.7) * (hasPngRig ? 0.16 : 0.09);
  let armLRot = Math.sin(t * speed) * (hasPngRig ? 0.34 : 0.22) - 0.16;
  let armRRot = -Math.sin(t * speed) * (hasPngRig ? 0.34 : 0.22) + 0.18;
  let weaponRot = Math.sin(t * speed + 0.5) * 0.14;
  let bodyLean = 0;

  if (animState === 'windup') {
    scaleX = 1.12 * starScale;
    scaleY = 0.88 * starScale;
    bodyLean = dir * -0.14;
    headTilt = dir * -0.18;
    armLRot = -1.35;
    armRRot = -1.55;
    weaponRot = -0.65;
  } else if (animState === 'strike') {
    scaleX = 0.92 * starScale;
    scaleY = 1.12 * starScale;
    bodyLean = dir * 0.22;
    headTilt = dir * 0.15;
    armLRot = 0.85;
    armRRot = 1.55;
    weaponRot = 0.75;
  }

  const wingFlap = Math.sin(t * 5.2) * 0.35;

  ctx.save();
  ctx.translate(u.x, u.y + breathY);
  if (u.phantom) ctx.globalAlpha = 0.78;

  // 暗黑角色背光光環（依古神禁術狀態變色）
  if (hasPngRig) {
    const auraR = (52 + (u.star > 1 ? 8 : 0) + (animState === 'windup' ? 14 : 0) + pwr * 22) * starScale;
    const aura = ctx.createRadialGradient(0, -4, 6, 0, -4, auraR);
    if (u.madness || u.phantom) {
      aura.addColorStop(0, 'rgba(192, 132, 252, 0.58)');
      aura.addColorStop(0.55, 'rgba(139, 92, 246, 0.24)');
      aura.addColorStop(1, 'rgba(139, 92, 246, 0)');
    } else if (u.overkill) {
      aura.addColorStop(0, 'rgba(239, 68, 68, 0.62)');
      aura.addColorStop(0.55, 'rgba(249, 115, 22, 0.25)');
      aura.addColorStop(1, 'rgba(239, 68, 68, 0)');
    } else if (u.deathVengeance) {
      aura.addColorStop(0, 'rgba(251, 191, 36, 0.52)');
      aura.addColorStop(0.55, 'rgba(245, 158, 11, 0.22)');
      aura.addColorStop(1, 'rgba(245, 158, 11, 0)');
    } else if (u.vuln) {
      aura.addColorStop(0, 'rgba(52, 211, 153, 0.52)');
      aura.addColorStop(0.55, 'rgba(16, 185, 129, 0.22)');
      aura.addColorStop(1, 'rgba(16, 185, 129, 0)');
    } else if (pwr > 0.15 || animState === 'windup') {
      aura.addColorStop(0, 'rgba(253, 224, 71, 0.55)');
      aura.addColorStop(0.55, 'rgba(110, 231, 183, 0.22)');
      aura.addColorStop(1, 'rgba(253, 224, 71, 0)');
    } else if (u.side === 'mine') {
      aura.addColorStop(0, 'rgba(110, 231, 183, 0.42)');
      aura.addColorStop(0.55, 'rgba(56, 189, 248, 0.16)');
      aura.addColorStop(1, 'rgba(56, 189, 248, 0)');
    } else {
      aura.addColorStop(0, 'rgba(248, 113, 113, 0.42)');
      aura.addColorStop(0.55, 'rgba(192, 132, 252, 0.16)');
      aura.addColorStop(1, 'rgba(248, 113, 113, 0)');
    }
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, -4, auraR, 0, Math.PI * 2);
    ctx.fill();
  }

  // 腳底陰影
  ctx.fillStyle = 'rgba(0,0,0,0.52)';
  ctx.beginPath();
  ctx.ellipse(0, (hasPngRig ? 36 * starScale : 24) - breathY, (hasPngRig ? 32 : 19) * starScale, 7, 0, 0, Math.PI * 2);
  ctx.fill();

  // 受擊傾斜、攻擊前傾與呼吸擠壓
  if (hit > 0.2) ctx.rotate(dir * -0.24);
  else if (bodyLean !== 0) ctx.rotate(bodyLean);
  ctx.scale(scaleX, scaleY);

  // PNG 零件提亮＋陣營／禁術發光描邊
  if (hasPngRig) {
    if (u.madness || u.phantom) {
      ctx.shadowColor = 'rgba(216, 180, 254, 0.95)';
      ctx.shadowBlur = 15;
    } else if (u.overkill) {
      ctx.shadowColor = 'rgba(248, 113, 113, 0.95)';
      ctx.shadowBlur = 15;
    } else if (u.deathVengeance) {
      ctx.shadowColor = 'rgba(253, 224, 71, 0.9)';
      ctx.shadowBlur = 14;
    } else if (pwr > 0.15 || animState === 'windup') {
      ctx.shadowColor = 'rgba(253, 224, 71, 0.95)';
      ctx.shadowBlur = 16;
    } else {
      ctx.shadowColor = u.side === 'mine' ? 'rgba(110, 231, 183, 0.85)' : 'rgba(248, 113, 113, 0.85)';
      ctx.shadowBlur = hit > 0.25 ? 18 : 9;
    }
    ctx.filter = hit > 0.25
      ? 'brightness(2.8) contrast(1.1)'
      : u.phantom
        ? 'hue-rotate(25deg) brightness(1.35) saturate(1.25)'
        : (pwr > 0.2 || animState === 'windup')
          ? 'brightness(1.55) contrast(1.12)'
          : 'brightness(1.25) contrast(1.08)';
  }

  const mainCol = hit > 0.25 ? '#ffffff' : def.color;
  const accCol = hit > 0.25 ? '#ffffff' : (def.accent || '#e2e8f0');

  // ===== 關節 1：背部翅膀（僅向量骨架使用） =====
  if (!hasPngRig && (def.rigStyle === 'winged' || def.rigStyle === 'dragon')) {
    [-1, 1].forEach(side => {
      ctx.save();
      ctx.translate(side * 10, -2);
      ctx.rotate(side * (0.45 + wingFlap));
      ctx.fillStyle = accCol;
      ctx.globalAlpha = 0.85;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(side * 18, -12);
      ctx.lineTo(side * 13, 6);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    });
  }

  // ===== 關節 2：左手臂（肩關節 Pivot） =====
  ctx.save();
  if (imgArmL) {
    ctx.translate(-25, -13);
    ctx.rotate(armLRot);
    drawPartFitted(ctx, imgArmL, 70, 0.58, 0.16);
  } else {
    ctx.translate(-14, 1);
    ctx.rotate(armLRot);
    ctx.fillStyle = accCol;
    ctx.beginPath();
    ctx.roundRect(-5, -3, 9, 15, 4);
    ctx.fill();
  }
  ctx.restore();

  // ===== 關節 3：軀幹（Root Bone） =====
  ctx.save();
  if (imgBody) {
    drawPartFitted(ctx, imgBody, 74, 0.5, 0.5);
  } else {
    ctx.fillStyle = mainCol;
    ctx.strokeStyle = u.side === 'mine' ? '#e0f2fe' : '#1e293b';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    if (def.rigStyle === 'heavy') ctx.roundRect(-16, -13, 32, 30, 8);
    else if (def.rigStyle === 'blob') ctx.ellipse(0, 4, 18, 15, 0, 0, Math.PI * 2);
    else ctx.roundRect(-13, -11, 26, 27, 10);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();

  // ===== 關節 4：右手臂 + 武器（肩關節 → 腕關節階層） =====
  ctx.save();
  if (imgArmR) {
    ctx.translate(24, -13);
    ctx.rotate(armRRot);
    drawPartFitted(ctx, imgArmR, 70, 0.42, 0.16);
    ctx.translate(10, 34);
    ctx.rotate(weaponRot);
    if (imgWeapon) {
      drawPartFitted(ctx, imgWeapon, 56, 0.5, 0.5);
    }
  } else {
    ctx.translate(14, 1);
    ctx.rotate(armRRot);
    ctx.fillStyle = accCol;
    ctx.beginPath();
    ctx.roundRect(-4, -3, 9, 15, 4);
    ctx.fill();
    ctx.translate(2, 10);
    if (imgWeapon) drawPartFitted(ctx, imgWeapon, 34, 0.5, 0.5);
    else if (def.rigStyle === 'ranger' || def.rigStyle === 'heavy') {
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(0, 0, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();

  // ===== 關節 5：頭部（頸關節 Pivot） =====
  ctx.save();
  if (imgHead) {
    ctx.translate(0, -31);
    ctx.rotate(headTilt);
    drawPartFitted(ctx, imgHead, 54, 0.5, 0.72);
  } else {
    ctx.translate(0, -14);
    ctx.rotate(headTilt);
    ctx.fillStyle = mainCol;
    ctx.strokeStyle = u.side === 'mine' ? '#ffffff' : '#0f172a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 12.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.font = '15px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(def.icon, 0, 1);
  }
  ctx.restore();

  ctx.restore();
}
