// 純 JS 2D 骨骼關節動畫引擎（Cut-out / Skeletal Rig Renderer）
// 1) 若在 monsters.js 填入透明底 PNG 零件路徑，會自動載入、保持原圖長寬比、加上陣營背光輪廓並綁在對應關節上。
// 2) 若尚未提供 PNG，會使用內建多關節向量骨架繪製（呼吸起伏、左右臂/翅膀揮動、攻擊舉臂劈砍、受擊後仰）。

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
 * @param {boolean} isAttacking - 是否正在衝刺攻擊
 */
export function drawSkeletalMonster(ctx, u, isAttacking = false) {
  const def = MONSTERS[u.monId] || MONSTERS.blood;
  const t = u.wobble || 0;
  const hit = u.hitFlash || 0;
  const dir = u.side === 'mine' ? -1 : 1; // 我方朝上(-1)，敵方朝下(+1)

  const parts = def.parts || {};
  const imgBody = getPartImage(parts.body);
  const imgHead = getPartImage(parts.head);
  const imgArmL = getPartImage(parts.armL);
  const imgArmR = getPartImage(parts.armR);
  const imgWeapon = getPartImage(parts.weapon);
  const hasPngRig = !!(imgBody || imgHead || imgArmL || imgArmR);

  // 骨骼動態參數（加大幅度讓待機呼吸、擺臂、點頭與衝刺揮砍一眼有感）
  const speed = 2.6;
  const breathY = Math.sin(t * speed) * (hasPngRig ? 3.8 : 2.4);
  const breathScaleY = 1 + Math.sin(t * speed) * (hasPngRig ? 0.06 : 0.045);
  const breathScaleX = 1 - Math.sin(t * speed) * (hasPngRig ? 0.04 : 0.03);

  const headTilt = hit > 0.2 ? -0.35 : Math.sin(t * speed - 0.7) * (hasPngRig ? 0.16 : 0.09);
  const armLRot = isAttacking ? -1.25 : Math.sin(t * speed) * (hasPngRig ? 0.34 : 0.22) - 0.16;
  const armRRot = isAttacking ? 1.32 : -Math.sin(t * speed) * (hasPngRig ? 0.34 : 0.22) + 0.18;
  const wingFlap = Math.sin(t * 5.2) * 0.35;

  ctx.save();
  ctx.translate(u.x, u.y + breathY);

  // 暗黑角色專屬背光光環（把暗色克蘇魯石魔從深色戰場清楚托出來）
  if (hasPngRig) {
    const aura = ctx.createRadialGradient(0, -4, 6, 0, -4, 52);
    if (u.side === 'mine') {
      aura.addColorStop(0, 'rgba(110, 231, 183, 0.38)');
      aura.addColorStop(0.55, 'rgba(56, 189, 248, 0.16)');
      aura.addColorStop(1, 'rgba(56, 189, 248, 0)');
    } else {
      aura.addColorStop(0, 'rgba(248, 113, 113, 0.38)');
      aura.addColorStop(0.55, 'rgba(192, 132, 252, 0.16)');
      aura.addColorStop(1, 'rgba(248, 113, 113, 0)');
    }
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, -4, 52, 0, Math.PI * 2);
    ctx.fill();
  }

  // 腳底陰影
  ctx.fillStyle = 'rgba(0,0,0,0.52)';
  ctx.beginPath();
  ctx.ellipse(0, (hasPngRig ? 36 : 24) - breathY, hasPngRig ? 32 : 19, 7, 0, 0, Math.PI * 2);
  ctx.fill();

  // 受擊傾斜與呼吸擠壓
  if (hit > 0.2) ctx.rotate(dir * -0.2);
  ctx.scale(breathScaleX, breathScaleY);

  // PNG 零件提亮＋陣營發光描邊（在深色背景中超清晰）
  if (hasPngRig) {
    ctx.shadowColor = u.side === 'mine' ? 'rgba(110, 231, 183, 0.85)' : 'rgba(248, 113, 113, 0.85)';
    ctx.shadowBlur = hit > 0.25 ? 16 : 9;
    ctx.filter = hit > 0.25 ? 'brightness(2.5) contrast(1.1)' : 'brightness(1.25) contrast(1.08)';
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
    if (def.rigStyle === 'heavy') {
      ctx.roundRect(-16, -13, 32, 30, 8);
    } else if (def.rigStyle === 'blob') {
      ctx.ellipse(0, 4, 18, 15, 0, 0, Math.PI * 2);
    } else {
      ctx.roundRect(-13, -11, 26, 27, 10);
    }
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
    // 子關節：盾牌／武器掛在右手前腕
    ctx.translate(10, 34);
    ctx.rotate(isAttacking ? -0.45 : Math.sin(t * speed + 0.5) * 0.14);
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
    if (imgWeapon) {
      drawPartFitted(ctx, imgWeapon, 34, 0.5, 0.5);
    } else if (def.rigStyle === 'ranger' || def.rigStyle === 'heavy') {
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
