// 純 JS 2D 骨骼關節動畫引擎（Cut-out / Skeletal Rig Renderer）
// 支援分門別類待機動作、4 大專屬多段攻擊姿態（躍砸／殘影連斬／拉弓齊射／吐息吸魂／果凍彈跳）、受擊擠壓回彈與 3★ 古神符文陣。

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

/** 預載全部怪獸骨骼 PNG、角色肖像、場景背景與異變／天賦圖示 */
export function preloadAllMonsterAssets(onProgress) {
  const urls = [
    'assets/bg/arena_bg.jpg',
    'assets/bg/arena_ch2_bg.jpg',
    'assets/bg/story_ch2_intro.jpg',
    'assets/bg/story_ch2_mid.jpg',
    'assets/bg/story_ch2_end.jpg',
    'assets/avatars/enemy_ch2_1.jpg',
    'assets/avatars/enemy_ch2_2.jpg',
    'assets/avatars/enemy_ch2_3.jpg',
    'assets/avatars/enemy_ch2_4.jpg',
    'assets/avatars/enemy_ch2_5.jpg',
    'assets/avatars/enemy_ch2_6.jpg',
    'assets/bg/sanctum_bg.jpg',
    'assets/bg/altar_evolve_bg.jpg',
    'assets/bg/story_prologue.jpg',
    'assets/bg/story_midAct.jpg',
    'assets/bg/story_ending.jpg',
    'assets/bg/story_ch1_gate.jpg',
    'assets/bg/story_ch2_vip.jpg',
    'assets/portraits/player.png',
    'assets/portraits/npc_dealer.png',
    'assets/avatars/player.jpg',
    'assets/avatars/enemy_1.jpg',
    'assets/avatars/enemy_2.jpg',
    'assets/avatars/enemy_3.jpg',
    'assets/avatars/enemy_4.jpg',
    'assets/avatars/enemy_5.jpg',
    'assets/avatars/enemy_6.jpg',
    'assets/mutations/thorns.jpg',
    'assets/mutations/aegis.jpg',
    'assets/mutations/double_strike.jpg',
    'assets/mutations/frenzy.jpg',
    'assets/mutations/soul_bomb.jpg',
    'assets/mutations/gambler_pact.jpg',
    'assets/talents/vitality.jpg',
    'assets/talents/ember_soul.jpg',
    'assets/talents/blood_lord.jpg',
    'assets/talents/reroll_eye.jpg'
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
      if (loaded >= total) {
        // 背景靜默預載其餘半身立繪，不阻擋開局進場
        const lazyPortraits = [
          'enemy_1', 'enemy_2', 'enemy_3', 'enemy_4', 'enemy_5', 'enemy_6',
          'enemy_ch2_1', 'enemy_ch2_2', 'enemy_ch2_3', 'enemy_ch2_4', 'enemy_ch2_5', 'enemy_ch2_6',
          'npc_gambler', 'npc_rift', 'npc_frozen', 'npc_stoker'
        ];
        setTimeout(() => {
          lazyPortraits.forEach(name => {
            const u = `assets/portraits/${name}.png`;
            if (!imageCache.has(u)) {
              const im = new Image();
              im.src = u;
              imageCache.set(u, im);
            }
          });
        }, 400);
        resolve();
      }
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

function drawPartFitted(ctx, img, targetH, anchorX = 0.5, anchorY = 0.5) {
  const ratio = img.naturalWidth / img.naturalHeight;
  const drawH = targetH;
  const drawW = targetH * ratio;
  ctx.drawImage(img, -drawW * anchorX, -drawH * anchorY, drawW, drawH);
}

function easeOutCubic(x) { return 1 - Math.pow(1 - Math.max(0, Math.min(1, x)), 3); }
function easeOutBack(x) {
  const c1 = 1.70158, c3 = c1 + 1;
  const t = Math.max(0, Math.min(1, x));
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
}

export function getRigScale(viewportH, star = 1) {
  const base = Math.min(1.04, Math.max(0.76, (viewportH || 330) / 315));
  const starMul = 1 + Math.min(3, Math.max(0, (star || 1) - 1)) * 0.055;
  return base * starMul;
}

export function drawSkeletalMonster(ctx, u, animState = 'idle', viewportH = 280, animMeta = null) {
  const def = MONSTERS[u.monId] || MONSTERS.blood;
  const t = u.wobble || 0;
  const hit = u.hitFlash || 0;
  const pwr = u.powerFlash || 0;
  const isEvolved = (u.star || 1) >= 3;
  const dir = u.side === 'mine' ? -1 : 1;

  const parts = def.parts || {};
  const imgBody = getPartImage(parts.body);
  const imgHead = getPartImage(parts.head);
  const imgArmL = getPartImage(parts.armL);
  const imgArmR = getPartImage(parts.armR);
  const imgWeapon = getPartImage(parts.weapon);
  const hasPngRig = !!(imgBody || imgHead || imgArmL || imgArmR);

  const starScale = getRigScale(viewportH, u.star);
  const rigStyle = def.rigStyle || 'heavy';
  const isFlying = rigStyle === 'winged' || rigStyle === 'dragon' || u.monId === 'blood';

  // 差異化待機動作：飛行懸浮 / 重裝沉重呼吸 / 野獸低伏 / 黏魔果凍彈跳
  let speed = 2.6;
  let breathY = 0;
  let sxFactor = 1;
  let syFactor = 1;
  let headTilt = 0;
  let armLRot = 0;
  let armRRot = 0;
  let weaponRot = 0;
  let bodyLean = 0;

  if (animState === 'idle') {
    // v8.0 沉穩深淵呼吸節奏（約 2.8～3.6 秒完整起伏一次，完全不暈眩、不抽搐）
    if (isFlying) {
      speed = 1.6;
      breathY = Math.sin(t * speed) * 4.2 - 2.5;
      sxFactor = 1 - Math.sin(t * speed) * 0.018;
      syFactor = 1 + Math.sin(t * speed) * 0.022;
      armLRot = Math.sin(t * 2.1 - 0.4) * 0.22 - 0.16;
      armRRot = -Math.sin(t * 2.1 - 0.4) * 0.22 + 0.16;
      headTilt = Math.sin(t * speed - 0.7) * 0.07;
      weaponRot = Math.sin(t * speed - 1.1) * 0.09;
    } else if (rigStyle === 'heavy') {
      speed = 1.25;
      breathY = Math.sin(t * speed) * 2.0;
      sxFactor = 1 + Math.sin(t * speed) * 0.022;
      syFactor = 1 - Math.sin(t * speed) * 0.026;
      armLRot = Math.sin(t * speed - 0.5) * 0.09 - 0.08;
      armRRot = -Math.sin(t * speed - 0.5) * 0.09 + 0.08;
      headTilt = Math.sin(t * speed - 0.9) * 0.05;
      weaponRot = Math.sin(t * speed - 1.2) * 0.06;
    } else if (rigStyle === 'beast') {
      speed = 1.75;
      breathY = Math.sin(t * speed) * 2.2;
      sxFactor = 1 + Math.sin(t * speed) * 0.02;
      syFactor = 1 - Math.sin(t * speed) * 0.024;
      bodyLean = dir * 0.06 + Math.sin(t * speed - 0.3) * 0.03;
      armLRot = Math.sin(t * speed - 0.5) * 0.16 - 0.12;
      armRRot = -Math.sin(t * speed - 0.5) * 0.16 + 0.12;
      headTilt = Math.sin(t * speed - 0.8) * 0.08;
      weaponRot = Math.sin(t * speed - 1.1) * 0.1;
    } else if (rigStyle === 'blob') {
      speed = 1.6;
      breathY = Math.sin(t * speed) * 2.6;
      sxFactor = 1 + Math.cos(t * speed) * 0.045;
      syFactor = 1 - Math.cos(t * speed) * 0.045;
      armLRot = Math.sin(t * speed - 0.4) * 0.18;
      armRRot = -Math.sin(t * speed - 0.4) * 0.18;
      headTilt = Math.sin(t * speed - 0.8) * 0.06;
    } else {
      speed = 1.45;
      breathY = Math.sin(t * speed) * 2.2;
      sxFactor = 1 - Math.sin(t * speed) * 0.02;
      syFactor = 1 + Math.sin(t * speed) * 0.026;
      headTilt = Math.sin(t * speed - 0.8) * 0.07;
      armLRot = Math.sin(t * speed - 0.5) * 0.14 - 0.1;
      armRRot = -Math.sin(t * speed - 0.5) * 0.14 + 0.1;
      weaponRot = Math.sin(t * speed - 1.1) * 0.08;
    }
  }

  // 登場破陣彈跳（spawnPop: 1 -> 0 阻尼回彈）與受擊後仰傾斜
  const pop = u.spawnPop || 0;
  if (pop > 0) {
    const sp = 1 - pop;
    const bounce = Math.sin(sp * Math.PI * 1.35) * pop;
    breathY += (1 - easeOutBack(sp)) * 22;
    sxFactor *= 1 + bounce * 0.14;
    syFactor *= 1 - bounce * 0.12;
  }
  if (hit > 0 && animState === 'idle') {
    bodyLean += dir * -0.22 * hit;
    headTilt += dir * -0.28 * hit;
    weaponRot += Math.sin(hit * 14) * 0.35 * hit;
  }

  // 專屬攻擊姿態（依 animStyle 與階段加入物理緩動＋預備／過衝演出）
  const atkStyle = animMeta?.attackStyle || 'default';
  const rawP = animMeta?.progress || 0;
  const p = animState === 'windup' ? easeOutCubic(rawP) : easeOutBack(rawP);

  if (animState === 'windup') {
    const tremor = Math.sin(rawP * 28) * 0.055 * p;
    if (atkStyle === 'slam') {
      // 重裝深蹲蓄力＋高舉雙臂
      sxFactor = 1.18;
      syFactor = 0.82;
      bodyLean = dir * -0.18;
      headTilt = dir * -0.22;
      armLRot = -2.05;
      armRRot = 2.05;
      weaponRot = -1.18 * p + tremor;
    } else if (atkStyle === 'dash') {
      // 刺客低伏壓身蓄勢
      sxFactor = 1.16;
      syFactor = 0.84;
      bodyLean = dir * 0.26;
      headTilt = dir * -0.15;
      armLRot = -1.6;
      armRRot = -1.8;
      weaponRot = -1.05 * p + tremor;
    } else if (atkStyle === 'volley') {
      // 骨弓後仰拉滿光弦
      sxFactor = 0.94;
      syFactor = 1.08;
      bodyLean = dir * -0.2;
      headTilt = dir * -0.12;
      armLRot = -1.45;
      armRRot = 1.25;
      weaponRot = -0.58 * p + tremor;
    } else if (atkStyle === 'lob') {
      // 自爆侍從旋轉甩臂蓄力
      sxFactor = 1.1;
      syFactor = 0.9;
      bodyLean = Math.sin(p * Math.PI * 3) * 0.28;
      armLRot = -1.8 + p * 1.4;
      armRRot = 1.9 - p * 1.4;
      weaponRot = p * 2.2;
    } else if (atkStyle === 'beam') {
      // 星海古龍仰頭深吸聚氣
      sxFactor = 1.12;
      syFactor = 0.92;
      bodyLean = dir * -0.24;
      headTilt = dir * -0.42;
      armLRot = -1.75;
      armRRot = 1.75;
      weaponRot = -0.7;
    } else if (atkStyle === 'siphon') {
      // 夜魘蝠魔振翅懸浮展開雙臂
      breathY = -10 * p;
      sxFactor = 1.08;
      syFactor = 1.06;
      armLRot = -1.9 + Math.sin(p * 12) * 0.35;
      armRRot = 1.9 - Math.sin(p * 12) * 0.35;
      headTilt = dir * -0.2;
    } else if (atkStyle === 'jelly') {
      // 黏魔極限壓扁蓄力彈跳
      sxFactor = 1.32;
      syFactor = 0.68;
      armLRot = -1.1;
      armRRot = 1.1;
    } else {
      sxFactor = 1.12;
      syFactor = 0.88;
      bodyLean = dir * -0.14;
      headTilt = dir * -0.18;
      armLRot = -1.35;
      armRRot = -1.55;
      weaponRot = -0.65;
    }
  } else if (animState === 'strike') {
    if (atkStyle === 'slam') {
      // 空中騰躍拉伸 → 落地重砸擠壓
      if (p < 0.75) {
        sxFactor = 0.88;
        syFactor = 1.18;
        bodyLean = dir * 0.16;
        armLRot = -2.2;
        armRRot = 2.2;
        weaponRot = -1.3;
      } else {
        sxFactor = 1.24;
        syFactor = 0.78;
        bodyLean = dir * 0.34;
        armLRot = 1.35;
        armRRot = 1.85;
        weaponRot = 1.25;
      }
    } else if (atkStyle === 'dash') {
      // 殘影高速連斬
      sxFactor = 0.88;
      syFactor = 1.14;
      bodyLean = dir * 0.36;
      headTilt = dir * 0.2;
      const swing = Math.sin(p * Math.PI * 2);
      armLRot = 1.25 * swing;
      armRRot = 1.95 * (swing >= 0 ? 1 : -0.8);
      weaponRot = 1.35 * (swing >= 0 ? 1 : -1);
    } else if (atkStyle === 'beam') {
      // 猛然前傾噴吐星焰光束
      sxFactor = 0.94;
      syFactor = 1.12;
      bodyLean = dir * 0.28;
      headTilt = dir * 0.35;
      armLRot = 0.95;
      armRRot = -0.95;
      weaponRot = 0.65;
    } else if (atkStyle === 'siphon') {
      // 懸浮聚魂收割
      breathY = -8;
      sxFactor = 0.95;
      syFactor = 1.1;
      armLRot = 1.1 + Math.sin(p * 14) * 0.3;
      armRRot = -1.1 - Math.sin(p * 14) * 0.3;
    } else if (atkStyle === 'jelly') {
      // 空中拉長彈射
      sxFactor = 0.78;
      syFactor = 1.28;
      bodyLean = dir * 0.25;
    } else {
      sxFactor = 0.92;
      syFactor = 1.12;
      bodyLean = dir * 0.22;
      headTilt = dir * 0.15;
      armLRot = 0.85;
      armRRot = 1.55;
      weaponRot = 0.75;
    }
  }

  // 受擊擠壓回彈（Hit Squash & Recoil）
  if (hit > 0.1) {
    sxFactor *= 1 + hit * 0.18;
    syFactor *= 1 - hit * 0.14;
    headTilt = -0.42 * hit;
  }

  const scaleX = sxFactor * starScale;
  const scaleY = syFactor * starScale;
  const wingFlap = Math.sin(t * 5.2) * 0.35;

  ctx.save();
  ctx.translate(u.x, u.y + breathY);
  if (u.phantom) ctx.globalAlpha = 0.78;

  // 👑 3★+ 古神化專屬：旋轉金紅法陣光環＋出手展開大法陣！
  if (isEvolved && hasPngRig) {
    const now = performance.now() / 1000;
    const castBoost = animState !== 'idle' ? 1.32 : 1.0;
    ctx.save();
    ctx.rotate(now * (animState !== 'idle' ? 2.4 : 0.9));
    ctx.strokeStyle = animState !== 'idle' ? 'rgba(253, 224, 71, 0.92)' : 'rgba(251, 191, 36, 0.65)';
    ctx.lineWidth = animState !== 'idle' ? 2.6 : 2;
    ctx.setLineDash([7, 5]);
    ctx.beginPath();
    ctx.arc(0, -6, 46 * starScale * castBoost, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    for (let k = 0; k < 4; k++) {
      const a = (k * Math.PI) / 2;
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.arc(Math.cos(a) * 46 * starScale * castBoost, -6 + Math.sin(a) * 46 * starScale * castBoost, 2.8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // 暗黑角色背光光環
  if (hasPngRig) {
    const auraR = (52 + (u.star > 1 ? 8 : 0) + (isEvolved ? 10 : 0) + (animState === 'windup' ? 16 : 0) + pwr * 22) * starScale;
    const aura = ctx.createRadialGradient(0, -4, 6, 0, -4, auraR);
    if (u.madness || u.phantom) {
      aura.addColorStop(0, 'rgba(192, 132, 252, 0.58)');
      aura.addColorStop(0.55, 'rgba(139, 92, 246, 0.24)');
      aura.addColorStop(1, 'rgba(139, 92, 246, 0)');
    } else if (u.overkill) {
      aura.addColorStop(0, 'rgba(239, 68, 68, 0.62)');
      aura.addColorStop(0.55, 'rgba(249, 115, 22, 0.25)');
      aura.addColorStop(1, 'rgba(239, 68, 68, 0)');
    } else if (isEvolved || u.deathVengeance) {
      aura.addColorStop(0, 'rgba(251, 191, 36, 0.58)');
      aura.addColorStop(0.55, 'rgba(234, 88, 12, 0.24)');
      aura.addColorStop(1, 'rgba(245, 158, 11, 0)');
    } else if (u.vuln) {
      aura.addColorStop(0, 'rgba(52, 211, 153, 0.52)');
      aura.addColorStop(0.55, 'rgba(16, 185, 129, 0.22)');
      aura.addColorStop(1, 'rgba(16, 185, 129, 0)');
    } else if (pwr > 0.15 || animState === 'windup') {
      aura.addColorStop(0, 'rgba(253, 224, 71, 0.6)');
      aura.addColorStop(0.55, 'rgba(110, 231, 183, 0.24)');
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

  if (hit > 0.2) ctx.rotate(dir * -0.24);
  else if (bodyLean !== 0) ctx.rotate(bodyLean);
  ctx.scale(scaleX, scaleY);

  if (hasPngRig) {
    if (u.madness || u.phantom) {
      ctx.shadowColor = 'rgba(216, 180, 254, 0.95)';
      ctx.shadowBlur = 15;
    } else if (u.overkill) {
      ctx.shadowColor = 'rgba(248, 113, 113, 0.95)';
      ctx.shadowBlur = 15;
    } else if (isEvolved || u.deathVengeance) {
      ctx.shadowColor = 'rgba(253, 224, 71, 0.95)';
      ctx.shadowBlur = 16;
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
        : (isEvolved || pwr > 0.2 || animState === 'windup')
          ? 'brightness(1.42) contrast(1.12)'
          : 'brightness(1.25) contrast(1.08)';
  }

  const mainCol = hit > 0.25 ? '#ffffff' : def.color;
  const accCol = hit > 0.25 ? '#ffffff' : (def.accent || '#e2e8f0');

  if (!hasPngRig && (rigStyle === 'winged' || rigStyle === 'dragon')) {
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

  ctx.save();
  if (imgBody) {
    drawPartFitted(ctx, imgBody, 74, 0.5, 0.5);
  } else {
    ctx.fillStyle = mainCol;
    ctx.strokeStyle = u.side === 'mine' ? '#e0f2fe' : '#1e293b';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    if (rigStyle === 'heavy') ctx.roundRect(-16, -13, 32, 30, 8);
    else if (rigStyle === 'blob') ctx.ellipse(0, 4, 18, 15, 0, 0, Math.PI * 2);
    else ctx.roundRect(-13, -11, 26, 27, 10);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();

  ctx.save();
  if (imgArmR) {
    ctx.translate(24, -13);
    ctx.rotate(armRRot);
    drawPartFitted(ctx, imgArmR, 70, 0.42, 0.16);
    ctx.translate(10, 34);
    ctx.rotate(weaponRot);
    if (imgWeapon) drawPartFitted(ctx, imgWeapon, 56, 0.5, 0.5);
  } else {
    ctx.translate(14, 1);
    ctx.rotate(armRRot);
    ctx.fillStyle = accCol;
    ctx.beginPath();
    ctx.roundRect(-4, -3, 9, 15, 4);
    ctx.fill();
    ctx.translate(2, 10);
    if (imgWeapon) drawPartFitted(ctx, imgWeapon, 34, 0.5, 0.5);
    else if (rigStyle === 'ranger' || rigStyle === 'heavy') {
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(0, 0, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();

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
