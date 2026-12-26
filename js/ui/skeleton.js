// v9.0 二頭身暗黑奇幻立繪動畫引擎（Chibi Full-Body Procedural Sprite Animator）
// 支援高精細單張透明底二頭身立繪、雙腳著地投影、呼吸擠壓、蓄力法陣、衝刺躍動、受擊閃白與 ★2/★3 覺醒光環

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
    if (def.sprite && !urls.includes(def.sprite)) urls.push(def.sprite);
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
  return Math.max(0.76, Math.min(1.12, viewportH / 540));
}

export function hasPngSkeleton(monId) {
  const def = MONSTERS[monId];
  if (!def) return false;
  return !!getPartImage(def.sprite || def.parts?.head);
}

/** 繪製二頭身暗黑奇幻怪獸（完整雙腳站姿＋動態呼吸／蓄力／衝刺／覺醒光環） */
export function drawSkeletalMonster(ctx, u, animState = 'idle', viewportH = 540, animMeta = null) {
  const def = MONSTERS[u.monId] || MONSTERS.blood;
  const img = getPartImage(def.sprite || def.parts?.head);
  const now = performance.now() / 1000;
  const t = (u.wobble || 0) * 1.15;
  const star = u.star || 1;
  const tierBoost = def.tier === 3 ? 1.14 : (def.tier === 2 ? 1.04 : 0.96);
  const starScale = star >= 3 ? 1.16 : (star === 2 ? 1.07 : 1.0);
  const baseH = Math.max(82, Math.min(118, viewportH * 0.175)) * tierBoost * starScale;

  // 角色座標原點在身體中心，腳底大約在 +baseH * 0.42
  const footY = u.y + baseH * 0.42;

  ctx.save();

  // 1. 雙腳著地投影（讓角色踩穩戰場地板）
  ctx.fillStyle = 'rgba(2, 6, 15, 0.58)';
  ctx.beginPath();
  ctx.ellipse(u.x, footY, baseH * 0.34, baseH * 0.10, 0, 0, Math.PI * 2);
  ctx.fill();

  // 2. ★2 / ★3 腳底魔力法陣光環（覺醒感一目了然）
  if (star >= 2 || animState === 'windup') {
    ctx.save();
    ctx.translate(u.x, footY);
    const ringColor = animState === 'windup'
      ? (def.accent || '#fde047')
      : (star >= 3 ? '#fbbf24' : 'rgba(148, 163, 184, 0.65)');
    const pulse = 1 + Math.sin(now * 6) * 0.06;
    ctx.strokeStyle = ringColor;
    ctx.lineWidth = star >= 3 || animState === 'windup' ? 2.4 : 1.5;
    ctx.globalAlpha = animState === 'windup' ? 0.9 : (star >= 3 ? 0.78 : 0.45);
    ctx.setLineDash(star >= 3 ? [8, 4] : [4, 4]);
    ctx.beginPath();
    ctx.ellipse(0, 0, baseH * 0.42 * pulse, baseH * 0.13 * pulse, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    if (star >= 3) {
      const glow = ctx.createRadialGradient(0, 0, 4, 0, 0, baseH * 0.44);
      glow.addColorStop(0, 'rgba(251, 191, 36, 0.28)');
      glow.addColorStop(1, 'rgba(251, 191, 36, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.ellipse(0, 0, baseH * 0.44, baseH * 0.15, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // 3. 動態姿態計算（以雙腳著地為軸心做呼吸、蓄力下蹲、出招前傾與受擊彈跳）
  const p = animMeta ? Math.max(0, Math.min(1, animMeta.progress || 0)) : 0;
  let sx = 1;
  let sy = 1;
  let rot = 0;
  let dy = 0;

  if (animState === 'idle') {
    const breath = Math.sin(t * 2.4);
    sy = 1 + breath * 0.032;
    sx = 1 - breath * 0.022;
    rot = Math.sin(t * 1.2) * 0.025;
  } else if (animState === 'windup') {
    const crouch = Math.sin(p * Math.PI * 0.5);
    sy = 1 - crouch * 0.14;
    sx = 1 + crouch * 0.12;
    rot = (u.side === 'mine' ? -0.10 : 0.10) * crouch;
  } else if (animState === 'strike') {
    const pop = Math.sin(p * Math.PI);
    sy = 1 + pop * 0.14;
    sx = 1 - pop * 0.06;
    dy = -pop * 14;
    rot = (u.side === 'mine' ? 0.14 : -0.14) * pop;
  }

  if (u.hitFlash > 0) {
    sx *= 1 + u.hitFlash * 0.12;
    sy *= 1 - u.hitFlash * 0.10;
  }

  // 敵方怪獸朝左、我方怪獸朝右，形成對峙感
  const faceDir = u.side === 'enemy' ? -1 : 1;

  ctx.translate(u.x, footY + dy);
  ctx.rotate(rot);
  ctx.scale(faceDir * sx, sy);

  if (img) {
    const drawW = baseH * (img.naturalWidth / Math.max(1, img.naturalHeight));
    const drawH = baseH;
    // 蓄力／狂熱／覺醒外發光
    if (animState === 'windup' || u.fervor || star >= 3) {
      ctx.shadowColor = u.fervor ? '#f97316' : (star >= 3 ? '#fbbf24' : (def.accent || def.color));
      ctx.shadowBlur = animState === 'windup' ? 22 : (star >= 3 ? 14 : 10);
    }
    ctx.drawImage(img, -drawW / 2, -drawH, drawW, drawH);
    ctx.shadowBlur = 0;

    // 受擊高對比閃紅白
    if (u.hitFlash > 0.05) {
      ctx.globalCompositeOperation = 'source-atop';
      ctx.fillStyle = `rgba(255, 255, 255, ${Math.min(0.65, u.hitFlash * 0.65)})`;
      ctx.fillRect(-drawW / 2, -drawH, drawW, drawH);
      ctx.globalCompositeOperation = 'source-over';
    }
    // 冰封效果覆蓋
    if (u.frozen) {
      ctx.fillStyle = 'rgba(56, 189, 248, 0.34)';
      ctx.strokeStyle = '#bae6fd';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(-drawW * 0.38, -drawH * 0.92, drawW * 0.76, drawH * 0.9, 12);
      ctx.fill();
      ctx.stroke();
    }
  } else {
    // 載入前保底圖示
    ctx.font = `${Math.round(baseH * 0.55)}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText(def.icon || '⚔️', 0, -baseH * 0.32);
  }

  ctx.restore();
}
