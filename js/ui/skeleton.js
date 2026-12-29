// v9.1 二頭身暗黑奇幻立繪動畫引擎（放大 1.45× 比例＋多面體水晶冰棺冰封特效）
// 支援高精細單張透明底二頭身立繪、雙腳著地投影、呼吸擠壓、蓄力法陣、衝刺躍動、受擊閃白與 ★2/★3 覺醒光環

import { MONSTERS } from '../data/monsters.js?v=18.10';
import { listChapters } from '../data/chapters/index.js?v=18.10';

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

/** 預載全部二頭身怪獸立繪、角色肖像、場景背景與異變／天賦圖示 */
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
    'assets/bg/arena_ch3_bg.jpg',
    'assets/bg/story_ch3_belfry.jpg',
    'assets/avatars/ch3_enemy_1.jpg',
    'assets/avatars/ch3_enemy_2.jpg',
    'assets/avatars/ch3_enemy_3.jpg',
    'assets/avatars/ch3_enemy_4.jpg',
    'assets/avatars/ch3_enemy_5.jpg',
    'assets/avatars/ch3_enemy_6.jpg',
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
    'assets/mutations/frost_vein.jpg',
    'assets/mutations/boiler_core.jpg',
    'assets/mutations/ice_shatter.jpg',
    'assets/ui/clear_ch1.jpg',
    'assets/ui/clear_ch2.jpg',
    'assets/ui/clear_ch3.jpg',
    'assets/talents/vitality.jpg',
    'assets/talents/ember_soul.jpg',
    'assets/talents/blood_lord.jpg',
    'assets/talents/reroll_eye.jpg'
  ];

  listChapters().forEach(ch => {
    [ch.arenaBg, ch.eventBg, ch.clearScreen?.bg, ch.playerSprite, ...(ch.preloadAssets || [])].forEach(u => {
      if (u && !urls.includes(u)) urls.push(u);
    });
    (ch.stages || []).forEach(st => {
      if (st?.avatarImg && !urls.includes(st.avatarImg)) urls.push(st.avatarImg);
      if (st?.summonerSprite && !urls.includes(st.summonerSprite)) urls.push(st.summonerSprite);
    });
  });

  Object.values(MONSTERS).forEach(def => {
    if (def.sprite && !urls.includes(def.sprite)) urls.push(def.sprite);
    if (def.parts?.head && !urls.includes(def.parts.head)) urls.push(def.parts.head);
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
  if (!def) return [];
  const img = getPartImage(def.sprite || def.parts?.head);
  return img ? [img] : [];
}

export function getRigScale(viewportH = 540) {
  return Math.max(0.85, Math.min(1.25, viewportH / 480));
}

/** 統一計算怪獸顯示高度（供立繪與血條／星級銘牌同步對齊，放大 ~1.45×） */
export function getUnitSpriteHeight(u, viewportH = 540, rowCount = 3) {
  const def = MONSTERS[u?.monId] || MONSTERS.blood;
  const star = u?.star || 1;
  const base = Math.max(104, Math.min(144, viewportH * 0.232));
  const crowdScale = rowCount >= 4 ? 0.90 : 1.0;
  const tierBoost = def.tier === 3 ? 1.12 : (def.tier === 2 ? 1.05 : 1.0);
  const starScale = star >= 3 ? 1.07 : (star === 2 ? 1.04 : 1.0);
  return base * crowdScale * tierBoost * starScale;
}

export function hasPngSkeleton(monId) {
  const def = MONSTERS[monId];
  if (!def) return false;
  return !!getPartImage(def.sprite || def.parts?.head);
}

/** 多面體水晶冰棺特效（取代舊版陽春藍方框：冰錐底座＋折射晶面＋高光斜線＋裂紋＋飄散寒霧） */
function drawFrozenCrystalCage(ctx, w, h, now) {
  ctx.save();
  const hw = w * 0.44;
  const topY = -h * 1.03;

  // 1. 腳底散發寒氣薄霧
  const mist = ctx.createRadialGradient(0, -6, 6, 0, -6, hw * 1.45);
  mist.addColorStop(0, 'rgba(186, 230, 253, 0.45)');
  mist.addColorStop(0.6, 'rgba(56, 189, 248, 0.18)');
  mist.addColorStop(1, 'rgba(14, 165, 233, 0)');
  ctx.fillStyle = mist;
  ctx.beginPath();
  ctx.ellipse(0, -4, hw * 1.45, h * 0.14, 0, 0, Math.PI * 2);
  ctx.fill();

  // 2. 主體不規則多面體水晶冰棺
  const pts = [
    [-hw * 0.88, 2],
    [-hw * 1.04, -h * 0.34],
    [-hw * 0.78, -h * 0.86],
    [-hw * 0.12, topY],
    [hw * 0.68, -h * 0.90],
    [hw * 1.02, -h * 0.40],
    [hw * 0.86, 2]
  ];
  const bodyGrad = ctx.createLinearGradient(-hw, topY, hw, 0);
  bodyGrad.addColorStop(0, 'rgba(224, 242, 254, 0.42)');
  bodyGrad.addColorStop(0.45, 'rgba(56, 189, 248, 0.28)');
  bodyGrad.addColorStop(1, 'rgba(2, 132, 199, 0.42)');

  ctx.fillStyle = bodyGrad;
  ctx.strokeStyle = 'rgba(224, 242, 254, 0.92)';
  ctx.lineWidth = 2.2;
  ctx.shadowColor = '#38bdf8';
  ctx.shadowBlur = 14;
  ctx.beginPath();
  pts.forEach(([px, py], i) => (i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py)));
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.shadowBlur = 0;

  // 3. 晶體內部稜線與折射斜面（立體感關鍵）
  ctx.fillStyle = 'rgba(255, 255, 255, 0.20)';
  ctx.beginPath();
  ctx.moveTo(-hw * 0.12, topY);
  ctx.lineTo(-hw * 0.78, -h * 0.86);
  ctx.lineTo(-hw * 0.28, -h * 0.46);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = 'rgba(186, 230, 253, 0.16)';
  ctx.beginPath();
  ctx.moveTo(hw * 0.68, -h * 0.90);
  ctx.lineTo(hw * 1.02, -h * 0.40);
  ctx.lineTo(hw * 0.24, -h * 0.35);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = 'rgba(224, 242, 254, 0.55)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(-hw * 0.12, topY);
  ctx.lineTo(-hw * 0.28, -h * 0.46);
  ctx.lineTo(-hw * 0.88, 2);
  ctx.moveTo(-hw * 0.28, -h * 0.46);
  ctx.lineTo(hw * 0.24, -h * 0.35);
  ctx.lineTo(hw * 0.68, -h * 0.90);
  ctx.moveTo(hw * 0.24, -h * 0.35);
  ctx.lineTo(hw * 0.86, 2);
  ctx.stroke();

  // 4. 斜向鏡面高光＋細微冰裂紋
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.68)';
  ctx.lineWidth = 2.6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-hw * 0.58, -h * 0.78);
  ctx.lineTo(-hw * 0.10, -h * 0.50);
  ctx.moveTo(-hw * 0.44, -h * 0.60);
  ctx.lineTo(-hw * 0.18, -h * 0.45);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(186, 230, 253, 0.72)';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(hw * 0.42, -h * 0.64);
  ctx.lineTo(hw * 0.18, -h * 0.54);
  ctx.lineTo(hw * 0.28, -h * 0.42);
  ctx.moveTo(hw * 0.18, -h * 0.54);
  ctx.lineTo(hw * 0.04, -h * 0.58);
  ctx.stroke();

  // 5. 底部尖銳破土冰錐群
  const spikes = [
    [-hw * 1.15, -h * 0.24, -hw * 0.92, -h * 0.02, -hw * 0.62, 3],
    [-hw * 0.50, -h * 0.30, -hw * 0.22, 3, -hw * 0.68, 3],
    [hw * 0.52, -h * 0.28, hw * 0.24, 3, hw * 0.72, 3],
    [hw * 1.16, -h * 0.22, hw * 0.90, -h * 0.02, hw * 0.60, 3]
  ];
  ctx.fillStyle = 'rgba(186, 230, 253, 0.72)';
  ctx.strokeStyle = '#e0f2fe';
  ctx.lineWidth = 1.4;
  spikes.forEach(([tx, ty, x1, y1, x2, y2]) => {
    ctx.beginPath();
    ctx.moveTo(tx, ty);
    ctx.lineTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  });

  // 6. 飄散微光冰晶粒子
  for (let i = 0; i < 6; i++) {
    const phase = (now * 0.7 + i * 0.37) % 1;
    const mx = Math.sin(i * 2.3 + now * 1.4) * hw * 1.12;
    const my = -h * (0.95 - phase * 0.85);
    const ma = Math.sin(phase * Math.PI) * 0.85;
    ctx.fillStyle = `rgba(224, 242, 254, ${ma})`;
    ctx.beginPath();
    ctx.moveTo(mx, my - 4);
    ctx.lineTo(mx + 3, my);
    ctx.lineTo(mx, my + 4);
    ctx.lineTo(mx - 3, my);
    ctx.closePath();
    ctx.fill();
  }

  ctx.restore();
}

/** 繪製二頭身暗黑奇幻怪獸（完整雙腳站姿＋放大 1.45×＋多面體水晶冰棺） */
export function drawSkeletalMonster(ctx, u, animState = 'idle', viewportH = 540, animMeta = null, rowCount = 3) {
  const def = MONSTERS[u.monId] || MONSTERS.blood;
  const img = getPartImage(def.sprite || def.parts?.head);
  const now = performance.now() / 1000;
  const t = (u.wobble || 0) * 1.15;
  const star = u.star || 1;
  const baseH = getUnitSpriteHeight(u, viewportH, rowCount);

  // 角色座標原點在身體中心，腳底大約在 +baseH * 0.42
  const footY = u.y + baseH * 0.42;

  ctx.save();

  // 1. 雙腳著地投影（讓角色踩穩戰場地板）
  ctx.fillStyle = 'rgba(2, 6, 15, 0.62)';
  ctx.beginPath();
  ctx.ellipse(u.x, footY, baseH * 0.34, baseH * 0.095, 0, 0, Math.PI * 2);
  ctx.fill();

  // 2. ★2 / ★3 腳底魔力法陣光環（覺醒感一目了然）
  if ((star >= 2 || animState === 'windup') && !u.frozen) {
    ctx.save();
    ctx.translate(u.x, footY);
    const ringColor = animState === 'windup'
      ? (def.accent || '#fde047')
      : (star >= 3 ? '#fbbf24' : 'rgba(148, 163, 184, 0.65)');
    const pulse = 1 + Math.sin(now * 6) * 0.06;
    ctx.strokeStyle = ringColor;
    ctx.lineWidth = star >= 3 || animState === 'windup' ? 2.6 : 1.6;
    ctx.globalAlpha = animState === 'windup' ? 0.92 : (star >= 3 ? 0.8 : 0.45);
    ctx.setLineDash(star >= 3 ? [8, 4] : [4, 4]);
    ctx.beginPath();
    ctx.ellipse(0, 0, baseH * 0.42 * pulse, baseH * 0.125 * pulse, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    if (star >= 3) {
      const glow = ctx.createRadialGradient(0, 0, 4, 0, 0, baseH * 0.44);
      glow.addColorStop(0, 'rgba(251, 191, 36, 0.28)');
      glow.addColorStop(1, 'rgba(251, 191, 36, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.ellipse(0, 0, baseH * 0.44, baseH * 0.14, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // 3. 動態姿態計算（被冰封時徹底凍僵不動！）
  const p = animMeta ? Math.max(0, Math.min(1, animMeta.progress || 0)) : 0;
  let sx = 1;
  let sy = 1;
  let rot = 0;
  let dx = 0;
  let dy = 0;

  if (!u.frozen) {
    if (animState === 'idle') {
      const breath = Math.sin(t * 2.4);
      sy = 1 + breath * 0.035;
      sx = 1 - breath * 0.024;
      rot = Math.sin(t * 1.2) * 0.025;
    } else if (animState === 'windup') {
      const crouch = Math.sin(p * Math.PI * 0.5);
      sy = 1 - crouch * 0.20;
      sx = 1 + crouch * 0.18;
      dy = (u.side === 'mine' ? 1 : -1) * crouch * 6;
      rot = (u.side === 'mine' ? -0.16 : 0.16) * crouch;
    } else if (animState === 'strike') {
      const pop = Math.sin(p * Math.PI);
      const lungeDir = u.side === 'mine' ? -1 : 1;
      sy = 1 + pop * 0.22;
      sx = 1 - pop * 0.10;
      dy = lungeDir * pop * 28;
      rot = (u.side === 'mine' ? 0.20 : -0.20) * pop;
    }
  }

  if (u.hitFlash > 0) {
    const recoilDir = u.side === 'mine' ? 1 : -1;
    dx += Math.sin(u.hitFlash * 46) * u.hitFlash * 7;
    dy += recoilDir * u.hitFlash * 13;
    sx *= 1 + u.hitFlash * 0.20;
    sy *= 1 - u.hitFlash * 0.16;
    rot += (u.side === 'mine' ? -0.14 : 0.14) * u.hitFlash;
  }

  const faceDir = u.side === 'enemy' ? -1 : 1;

  ctx.translate(u.x + dx, footY + dy);
  ctx.rotate(rot);
  ctx.scale(faceDir * sx, sy);

  const drawW = img ? baseH * (img.naturalWidth / Math.max(1, img.naturalHeight)) : baseH;
  const drawH = baseH;

  if (img) {
    if (!u.frozen && (animState === 'windup' || u.fervor || star >= 3)) {
      ctx.shadowColor = u.fervor ? '#f97316' : (star >= 3 ? '#fbbf24' : (def.accent || def.color));
      ctx.shadowBlur = animState === 'windup' ? 24 : (star >= 3 ? 16 : 11);
    }
    // 使用 ctx.filter 直接作用於透明底立繪像素，邊緣完全貼合角色輪廓、絕不出現方塊
    if (u.hitFlash > 0.05) {
      ctx.filter = `brightness(${(1 + u.hitFlash * 1.45).toFixed(2)}) contrast(${(1 + u.hitFlash * 0.35).toFixed(2)})`;
    } else if (u.frozen) {
      ctx.filter = 'saturate(0.35) brightness(1.16) contrast(1.08)';
    }
    ctx.drawImage(img, -drawW / 2, -drawH, drawW, drawH);
    ctx.filter = 'none';
    ctx.shadowBlur = 0;
  } else {
    ctx.font = `${Math.round(baseH * 0.55)}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText(def.icon || '⚔️', 0, -baseH * 0.32);
  }

  // 4. 多面體水晶冰棺包覆層（取消翻轉讓高光方向一致）
  if (u.frozen) {
    ctx.scale(faceDir, 1);
    drawFrozenCrystalCage(ctx, drawW, drawH, now);
  }

  ctx.restore();
}

/**
 * 繪製戰場召喚師二頭身骨骼立繪（支援玩家三章節神態進化：瀕死疲憊 → 復甦沉著 → 覺醒燃魂，以及全 18 名敵方召喚師）
 */
export function drawSkeletalSummoner(ctx, opts) {
  const {
    spriteUrl,
    x,
    footY,
    height = 100,
    side = 'mine',       // 'mine' | 'enemy'
    mood = 'focused',    // 'exhausted' | 'focused' | 'awakened' | 'enemy'
    isTurn = false,
    hpRatio = 1,
    anim = null,
    now = performance.now() / 1000
  } = opts || {};

  const img = getPartImage(spriteUrl);
  if (!img) return;

  const isMine = side === 'mine';
  const lowHp = hpRatio > 0 && hpRatio <= 0.35;
  const hitFlash = anim?.hitFlash || 0;
  const recoil = anim?.recoil || 0;
  const castGlow = anim?.castGlow || 0;
  const lunge = anim?.lunge || 0;
  const shake = anim?.shake || 0;

  ctx.save();

  // 1. 雙腳落地暗影
  ctx.fillStyle = 'rgba(2, 6, 15, 0.68)';
  ctx.beginPath();
  ctx.ellipse(x, footY, height * 0.38, height * 0.10, 0, 0, Math.PI * 2);
  ctx.fill();

  // 2. 回合啟動法陣光環 / 第三章覺醒魂焰氣場 / 施法光暈
  const showAura = isTurn || castGlow > 0.08 || (isMine && mood === 'awakened');
  if (showAura) {
    ctx.save();
    ctx.translate(x, footY);
    const pulse = 1 + Math.sin(now * (isTurn ? 5.2 : 3.4)) * 0.06;
    const ringColor = isMine
      ? (mood === 'awakened' ? '#fbbf24' : (mood === 'exhausted' ? '#94a3b8' : '#38bdf8'))
      : '#f43f5e';
    const glowAlpha = Math.min(0.88, (isTurn ? 0.55 : 0.24) + castGlow * 0.45);

    const g = ctx.createRadialGradient(0, 0, 4, 0, 0, height * 0.54 * pulse);
    if (isMine && mood === 'awakened') {
      g.addColorStop(0, `rgba(251, 191, 36, ${glowAlpha * 0.65})`);
      g.addColorStop(0.55, `rgba(244, 63, 94, ${glowAlpha * 0.28})`);
      g.addColorStop(1, 'rgba(0, 0, 0, 0)');
    } else if (isMine) {
      g.addColorStop(0, `rgba(56, 189, 248, ${glowAlpha * 0.50})`);
      g.addColorStop(1, 'rgba(0, 0, 0, 0)');
    } else {
      g.addColorStop(0, `rgba(244, 63, 94, ${glowAlpha * 0.52})`);
      g.addColorStop(1, 'rgba(0, 0, 0, 0)');
    }
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(0, 0, height * 0.54 * pulse, height * 0.16 * pulse, 0, 0, Math.PI * 2);
    ctx.fill();

    if (isTurn || castGlow > 0.15) {
      ctx.strokeStyle = ringColor;
      ctx.lineWidth = isTurn ? 2.0 : 1.5;
      ctx.globalAlpha = glowAlpha;
      ctx.setLineDash([7, 5]);
      ctx.lineDashOffset = (isMine ? -1 : 1) * now * 26;
      ctx.beginPath();
      ctx.ellipse(0, 0, height * 0.46 * pulse, height * 0.13 * pulse, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    ctx.restore();
  }

  // 3. 依章節神態計算骨骼呼吸、姿態傾斜與互動反饋
  let sx = 1;
  let sy = 1;
  let rot = 0;
  let dx = 0;
  let dy = 0;

  if (isMine && mood === 'exhausted') {
    // 第一章：要死不活、沉重慢呼吸、微駝垂頭、偶爾虛弱寒顫
    const breath = Math.sin(now * 1.55);
    sy = 0.96 + breath * 0.032;
    sx = 1.03 - breath * 0.022;
    rot = -0.045 + breath * 0.024;
    dy = 2 + Math.max(0, -breath) * 2.2;
    const shiverPhase = Math.sin(now * 0.85);
    if (shiverPhase > 0.86) {
      dx += Math.sin(now * 48) * 1.3;
    }
  } else if (isMine && mood === 'focused') {
    // 第二章：重燃生氣、挺身警戒、沉穩節奏
    const breath = Math.sin(now * (lowHp ? 3.2 : 2.3));
    sy = 1 + breath * 0.030;
    sx = 1 - breath * 0.020;
    rot = Math.sin(now * 1.15) * 0.018;
  } else if (isMine && mood === 'awakened') {
    // 第三章：覺醒主宰、氣場全開、昂首微浮蓄勢
    const breath = Math.sin(now * (lowHp ? 3.5 : 2.7));
    sy = 1.02 + breath * 0.036;
    sx = 0.99 - breath * 0.020;
    rot = Math.sin(now * 1.45) * 0.022;
    dy = -2.5 - Math.abs(Math.sin(now * 1.35)) * 2.8;
  } else {
    // 敵方召喚師：壓迫感呼吸節奏
    const breath = Math.sin(now * (lowHp ? 3.4 : 2.2) + 1.2);
    sy = 1 + breath * 0.034;
    sx = 1 - breath * 0.022;
    rot = Math.sin(now * 1.1 + 0.7) * 0.022;
  }

  // 開槍／施法前傾突刺
  if (lunge > 0.01) {
    const dir = isMine ? -1 : 1;
    dy += dir * lunge * 11;
    sy *= 1 + lunge * 0.08;
    sx *= 1 - lunge * 0.04;
    rot += (isMine ? 0.07 : -0.07) * lunge;
  }

  // 受擊後仰震動
  if (recoil > 0.01 || shake > 0.01) {
    const dir = isMine ? 1 : -1;
    dx += Math.sin(now * 58) * shake * 6.5;
    dy += dir * recoil * 10;
    sx *= 1 + recoil * 0.14;
    sy *= 1 - recoil * 0.11;
    rot += (isMine ? -0.11 : 0.11) * recoil;
  }

  // 4. 繪製召喚師本體立繪
  const drawH = height;
  const drawW = drawH * (img.naturalWidth / Math.max(1, img.naturalHeight));

  ctx.translate(x + dx, footY + dy);
  ctx.rotate(rot);
  ctx.scale(sx, sy);

  if (castGlow > 0.1 || (isMine && mood === 'awakened')) {
    ctx.shadowColor = isMine
      ? (mood === 'awakened' ? '#f59e0b' : '#38bdf8')
      : '#f43f5e';
    ctx.shadowBlur = Math.round(10 + castGlow * 18);
  } else if (lowHp) {
    ctx.shadowColor = 'rgba(239, 68, 68, 0.75)';
    ctx.shadowBlur = Math.round(6 + Math.abs(Math.sin(now * 5)) * 10);
  }

  if (hitFlash > 0.05) {
    ctx.filter = `brightness(${(1 + hitFlash * 1.4).toFixed(2)}) saturate(${(1 + hitFlash * 0.6).toFixed(2)})`;
  } else if (isMine && mood === 'exhausted') {
    // 第一章略帶疲憊冷暗色調，與第二、三章的生氣形成鮮明對比
    ctx.filter = 'saturate(0.84) brightness(0.92)';
  }

  ctx.drawImage(img, -drawW / 2, -drawH, drawW, drawH);
  ctx.filter = 'none';
  ctx.shadowBlur = 0;

  // 5. 第三章覺醒主宰：背後升騰金色魂焰粒子
  if (isMine && mood === 'awakened') {
    for (let i = 0; i < 5; i++) {
      const ph = (now * 0.85 + i * 0.21) % 1;
      const px = Math.sin(i * 2.6 + now * 2.2) * drawW * 0.36;
      const py = -drawH * (0.12 + ph * 0.85);
      const pa = Math.sin(ph * Math.PI) * 0.78;
      ctx.fillStyle = i % 2 === 0 ? `rgba(253, 224, 71, ${pa})` : `rgba(251, 113, 133, ${pa})`;
      ctx.beginPath();
      ctx.arc(px, py, 2.2 * (1 - ph * 0.4), 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.restore();
}
