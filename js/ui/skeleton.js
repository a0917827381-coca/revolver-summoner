// 純 JS 2D 骨骼關節動畫引擎（Cut-out / Skeletal Rig Renderer）
// 1) 若在 monsters.js 填入透明底 PNG 零件路徑，會自動載入、保持原圖長寬比並綁在對應關節上。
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

  // 骨骼動態參數（待機呼吸 / 攻擊舉臂 / 受擊後仰）
  const breathY = Math.sin(t * 2.2) * 2.4;
  const breathScaleY = 1 + Math.sin(t * 2.2) * 0.045;
  const breathScaleX = 1 - Math.sin(t * 2.2) * 0.03;

  const headTilt = hit > 0.2 ? -0.32 : Math.sin(t * 2.2 - 0.6) * 0.09;
  const armLRot = isAttacking ? -0.95 : Math.sin(t * 2.6) * 0.22 - 0.14;
  const armRRot = isAttacking ? 1.05 : -Math.sin(t * 2.6) * 0.22 + 0.16;
  const wingFlap = Math.sin(t * 5.2) * 0.35;

  const parts = def.parts || {};
  const imgBody = getPartImage(parts.body);
  const imgHead = getPartImage(parts.head);
  const imgArmL = getPartImage(parts.armL);
  const imgArmR = getPartImage(parts.armR);
  const imgWeapon = getPartImage(parts.weapon);
  const hasPngRig = !!(imgBody || imgHead || imgArmL || imgArmR);

  ctx.save();
  ctx.translate(u.x, u.y + breathY);

  // 腳底陰影
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.beginPath();
  ctx.ellipse(0, 26 - breathY, hasPngRig ? 24 : 19, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  // 受擊傾斜與呼吸擠壓
  if (hit > 0.2) ctx.rotate(dir * -0.18);
  ctx.scale(breathScaleX, breathScaleY);

  // PNG 零件受擊白閃效果
  if (hasPngRig && hit > 0.25) {
    ctx.filter = 'brightness(2.4) contrast(1.1)';
  }

  const mainCol = hit > 0.25 ? '#ffffff' : def.color;
  const accCol = hit > 0.25 ? '#ffffff' : (def.accent || '#e2e8f0');

  // ===== 關節 1：背部翅膀（巨龍 / 蝠魔 / 戰神） =====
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
    ctx.translate(-18, -9);
    ctx.rotate(armLRot);
    drawPartFitted(ctx, imgArmL, 50, 0.58, 0.16);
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
    drawPartFitted(ctx, imgBody, 52, 0.5, 0.5);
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
    ctx.translate(17, -9);
    ctx.rotate(armRRot);
    drawPartFitted(ctx, imgArmR, 50, 0.42, 0.16);
    // 子關節：盾牌／武器掛在右手前腕
    ctx.translate(8, 25);
    ctx.rotate(isAttacking ? -0.35 : 0.08);
    if (imgWeapon) {
      drawPartFitted(ctx, imgWeapon, 40, 0.5, 0.5);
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
      drawPartFitted(ctx, imgWeapon, 28, 0.5, 0.5);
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
    ctx.translate(0, -22);
    ctx.rotate(headTilt);
    drawPartFitted(ctx, imgHead, 38, 0.5, 0.72);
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

    // 怪獸代表圖示繪製在臉部，確保一眼辨識
    ctx.font = '15px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(def.icon, 0, 1);
  }
  ctx.restore();

  ctx.restore();
}
