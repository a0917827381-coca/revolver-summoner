// v23.1 召喚獸全螢幕 3★ 滿星奧義無限輪播鑑賞舞台
// 支援正統 DragonBones 5.5 多關節骨骼動畫（於 dragonbonesManifest.js 登錄即自動切換）與原版高畫質立繪＋手繪刀光特效

import { hasDragonBonesRig, preloadDragonBonesRig, isDragonBonesReady, drawDragonBonesMonster } from './dragonBonesRuntime.js?v=24.4';
import { hasSpriteSheet, preloadSpriteSheet, isSpriteSheetReady, getSpriteSheetSpec, getSpriteAnimDuration, drawSpriteSheetFrame } from './spriteSheetEngine.js?v=24.4';

const SLASH_IDS = new Set(['golem', 'wolf', 'clockwork_knight', 'abyss_anchor', 'reaper', 'titan', 'ash_hound']);
const BEAM_IDS = new Set(['archer', 'fallen_seraph', 'eclipse_automaton', 'pale_arbiter', 'crimson_nun']);
const NOVA_IDS = new Set(['slime', 'frost_guard', 'ice_inquisitor', 'abyss_jelly', 'permafrost_mech', 'leviathan']);

let paintedSlashImg = null;
function getPaintedSlashImg() {
  if (!paintedSlashImg) {
    paintedSlashImg = new Image();
    paintedSlashImg.decoding = 'async';
    paintedSlashImg.src = 'assets/vfx/shadow_slash.png';
  }
  return (paintedSlashImg.complete && paintedSlashImg.naturalWidth > 0) ? paintedSlashImg : null;
}

function getUltStyle(monId) {
  if (SLASH_IDS.has(monId)) return 'slash';
  if (BEAM_IDS.has(monId)) return 'beam';
  if (NOVA_IDS.has(monId)) return 'nova';
  return 'inferno';
}

function hexToRgba(hex, alpha = 1) {
  const clean = String(hex || '#f59e0b').replace('#', '');
  const full = clean.length === 3 ? clean.split('').map(c => c + c).join('') : clean.padEnd(6, '0');
  const n = parseInt(full.slice(0, 6), 16);
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

/**
 * 啟動全螢幕召喚獸 3★ 大招無限輪播動畫
 * @returns {() => void} stop 清理函式（關閉燈箱時務必呼叫）
 */
export function startInspectShowcase(canvas, mon, opts = {}) {
  if (!canvas || !mon) return () => {};
  const ctx = canvas.getContext('2d');
  if (!ctx) return () => {};

  const dpr = Math.min(1.5, window.devicePixelRatio || 1);
  const cssSize = Math.round(canvas.clientWidth || 330);
  canvas.width = Math.round(cssSize * dpr);
  canvas.height = Math.round(cssSize * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  const W = cssSize;
  const H = cssSize;
  const cx = W * 0.5;
  const cy = H * 0.52;
  const baseSize = W * 0.66;
  const col = mon.color || '#f59e0b';
  const accent = mon.accent || '#fde047';
  const style = getUltStyle(mon.id);
  const unlocked = opts.unlocked !== false;
  const onUltTrigger = typeof opts.onUltTrigger === 'function' ? opts.onUltTrigger : null;

  const useSS = hasSpriteSheet(mon.id);
  if (useSS) preloadSpriteSheet(mon.id);
  const useDB = hasDragonBonesRig(mon.id);
  if (useDB) preloadDragonBonesRig(mon.id);
  if (style === 'slash') getPaintedSlashImg();

  const img = new Image();
  img.decoding = 'async';
  img.src = mon.sprite || '';

  const ambient = Array.from({ length: 16 }, (_, i) => ({
    angle: (i / 16) * Math.PI * 2,
    radius: W * (0.24 + (i % 4) * 0.065),
    yOff: (Math.random() - 0.5) * H * 0.48,
    speed: 0.45 + (i % 5) * 0.14,
    size: 1.6 + (i % 3) * 0.85
  }));
  let burstSparks = [];

  function spawnBurstSparks(count = 22) {
    for (let i = 0; i < count; i++) {
      const ang = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.25;
      const spd = 85 + Math.random() * 145;
      burstSparks.push({
        x: cx,
        y: cy - 6,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        size: 2.0 + Math.random() * 2.8,
        life: 0.5 + Math.random() * 0.34,
        maxLife: 0.84,
        tint: i % 3 === 0 ? '#fef08a' : col
      });
    }
  }

  // 單輪時間軸：若為精靈圖則完整播放整段 3★ 奧義動畫後停頓呼吸 1.00 秒，無限輪迴
  const T_CHARGE = useSS ? 0 : 0.65;
  const T_CAST = useSS ? getSpriteAnimDuration(mon.id, 'ult') : 0.85;
  const T_SETTLE = useSS ? 0 : 0.25;
  const T_PAUSE = 1.00;
  const CYCLE = T_CHARGE + T_CAST + T_SETTLE + T_PAUSE;

  let rafId = 0;
  let stopped = false;
  let startTs = performance.now();
  let lastTs = startTs;
  let firedUltInCycle = -1;
  let ssStarted = useSS && isSpriteSheetReady(mon.id);

  function drawRuneRing(radius, rot, alpha, lineWidth, dashed = false) {
    ctx.save();
    ctx.translate(cx, cy + baseSize * 0.36);
    ctx.scale(1, 0.28);
    ctx.rotate(rot);
    ctx.strokeStyle = hexToRgba(accent, alpha);
    ctx.lineWidth = lineWidth;
    if (dashed) ctx.setLineDash([12, 8]);
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      ctx.fillStyle = hexToRgba('#fef08a', alpha);
      ctx.beginPath();
      ctx.arc(Math.cos(a) * radius, Math.sin(a) * radius, 2.8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawPaintedSlash(slashImg, x, y, size, rotDeg, progress, flipX = false) {
    if (!slashImg) return;
    const p = Math.max(0, Math.min(1, progress));
    const fadeIn = Math.min(1, p * 5);
    const fadeOut = Math.max(0, 1 - Math.max(0, (p - 0.35) / 0.65));
    const alpha = fadeIn * fadeOut;
    if (alpha <= 0.02) return;

    const sweepScale = 0.72 + Math.sin(Math.min(1, p * 1.3) * Math.PI * 0.5) * 0.42;
    const sweepRot = (rotDeg + (p - 0.5) * 26) * (Math.PI / 180);

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = alpha;
    ctx.translate(x, y);
    ctx.rotate(sweepRot);
    ctx.scale(flipX ? -sweepScale : sweepScale, sweepScale);
    ctx.drawImage(slashImg, -size * 0.5, -size * 0.5, size, size);
    ctx.restore();
  }

  function drawMonsterSprite(x, y, sx, sy, rot, alpha = 1, tintFlash = 0) {
    if (!img.complete || !img.naturalWidth) return;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.scale(sx, sy);
    ctx.globalAlpha = alpha;
    if (!unlocked) {
      ctx.filter = 'brightness(0.28) saturate(0.25)';
    } else if (tintFlash > 0.05) {
      ctx.filter = `brightness(${(1 + tintFlash * 1.1).toFixed(2)})`;
    }
    ctx.drawImage(img, -baseSize * 0.5, -baseSize * 0.5, baseSize, baseSize);
    ctx.restore();
  }

  function drawUltVfx(castP) {
    const inv = 1 - castP;
    if (style === 'slash') {
      const slashImg = getPaintedSlashImg();
      if (slashImg) {
        if (castP <= 0.58) {
          drawPaintedSlash(slashImg, cx + 6, cy - 6, W * 0.88, -26, castP / 0.58, false);
        }
        if (castP >= 0.34) {
          drawPaintedSlash(slashImg, cx - 6, cy - 8, W * 0.92, 28, (castP - 0.34) / 0.66, true);
        }
        return;
      }
    }

    ctx.save();
    const ringR1 = W * (0.14 + castP * 0.42);
    ctx.strokeStyle = hexToRgba(accent, inv * 0.85);
    ctx.lineWidth = Math.max(1.5, 5 * inv);
    ctx.beginPath();
    ctx.arc(cx, cy - 4, ringR1, 0, Math.PI * 2);
    ctx.stroke();

    if (style === 'beam') {
      const beamW = W * 0.24 * Math.sin(Math.min(1, castP * 1.4) * Math.PI);
      if (beamW > 1) {
        const bg = ctx.createLinearGradient(cx - beamW, 0, cx + beamW, 0);
        bg.addColorStop(0, hexToRgba(col, 0));
        bg.addColorStop(0.5, hexToRgba('#ffffff', inv * 0.95));
        bg.addColorStop(1, hexToRgba(col, 0));
        ctx.fillStyle = bg;
        ctx.fillRect(cx - beamW, 0, beamW * 2, H * 0.88);
      }
    } else if (style === 'nova') {
      const hexR = W * (0.16 + castP * 0.32);
      ctx.save();
      ctx.translate(cx, cy - 4);
      ctx.rotate(castP * 0.9);
      ctx.strokeStyle = hexToRgba('#e0f2fe', inv * 0.92);
      ctx.lineWidth = Math.max(1.5, 4 * inv);
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const px = Math.cos(a) * hexR;
        const py = Math.sin(a) * hexR;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.stroke();
      ctx.restore();
    } else {
      const blastR = W * (0.15 + castP * 0.36);
      const rg = ctx.createRadialGradient(cx, cy - 4, 4, cx, cy - 4, blastR);
      rg.addColorStop(0, hexToRgba('#fffbeb', inv * 0.85));
      rg.addColorStop(0.42, hexToRgba(col, inv * 0.65));
      rg.addColorStop(1, hexToRgba(col, 0));
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.arc(cx, cy - 4, blastR, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function frame(now) {
    if (stopped) return;
    try {
    // 修正 rAF 回傳時間戳可能早於 performance.now() 導致 elapsed < 0 進而除以 T_CHARGE(0) 產生 -Infinity 崩潰
    if (now < startTs) startTs = now;
    const dt = Math.max(0, Math.min(0.05, (now - lastTs) / 1000));
    lastTs = now;
    const ssReady = useSS && isSpriteSheetReady(mon.id);
    if (ssReady && !ssStarted) {
      ssStarted = true;
      startTs = now;
      firedUltInCycle = -1;
    }
    const elapsed = Math.max(0, (now - startTs) / 1000);
    const safeCycle = Math.max(0.1, CYCLE);
    const cycleIdx = Math.floor(elapsed / safeCycle);
    const t = elapsed % safeCycle;

    ctx.clearRect(0, 0, W, H);

    let phase = 'pause';
    let p = 0;
    if (T_CHARGE > 0 && t < T_CHARGE) {
      phase = 'charge';
      p = t / T_CHARGE;
    } else if (T_CAST > 0 && t < T_CHARGE + T_CAST) {
      phase = 'cast';
      p = (t - T_CHARGE) / T_CAST;
      if (firedUltInCycle !== cycleIdx) {
        firedUltInCycle = cycleIdx;
        spawnBurstSparks(22);
        if (onUltTrigger) onUltTrigger();
      }
    } else if (T_SETTLE > 0 && t < T_CHARGE + T_CAST + T_SETTLE) {
      phase = 'settle';
      p = (t - T_CHARGE - T_CAST) / T_SETTLE;
    } else {
      phase = 'pause';
      p = (t - T_CHARGE - T_CAST - T_SETTLE) / Math.max(0.05, T_PAUSE);
    }

    let shakeX = 0;
    let shakeY = 0;
    if (phase === 'cast' && !useSS && p < 0.30) {
      const mag = (1 - p / 0.30) * 5.5;
      shakeX = (Math.random() - 0.5) * mag * 2;
      shakeY = (Math.random() - 0.5) * mag * 2;
    }

    ctx.save();
    ctx.translate(shakeX, shakeY);

    // 1. 背景靈氣光暈
    const auraBoost = phase === 'charge' ? 0.32 + p * 0.22 : (phase === 'cast' ? 0.48 * (1 - p * 0.4) : 0.24);
    const auraR = W * (phase === 'cast' ? 0.48 : 0.42);
    const bgAura = ctx.createRadialGradient(cx, cy, 8, cx, cy, auraR);
    bgAura.addColorStop(0, hexToRgba(col, auraBoost));
    bgAura.addColorStop(0.6, hexToRgba(col, auraBoost * 0.28));
    bgAura.addColorStop(1, hexToRgba(col, 0));
    ctx.fillStyle = bgAura;
    ctx.beginPath();
    ctx.arc(cx, cy, auraR, 0, Math.PI * 2);
    ctx.fill();

    // 2. 腳底旋轉 3★ 法陣底座
    const ringSpeed = phase === 'charge' ? 2.2 : (phase === 'cast' ? 3.2 : 0.7);
    const rotBase = elapsed * ringSpeed;
    const outerR = W * (phase === 'charge' ? (0.37 - p * 0.05) : (phase === 'cast' ? 0.40 : 0.35));
    drawRuneRing(outerR, rotBase, phase === 'pause' ? 0.38 : 0.80, phase === 'pause' ? 1.6 : 2.3, true);
    drawRuneRing(outerR * 0.72, -rotBase * 1.25, phase === 'pause' ? 0.26 : 0.62, 1.4, false);

    // 3. 飄浮微光粒子
    for (const pt of ambient) {
      const a = pt.angle + elapsed * pt.speed;
      const pull = phase === 'charge' ? (1 - p * 0.7) : 1;
      const px = cx + Math.cos(a) * pt.radius * pull;
      const py = cy + pt.yOff * pull + Math.sin(elapsed * 2 + pt.angle) * 8;
      ctx.fillStyle = hexToRgba(phase === 'charge' ? '#fef08a' : col, phase === 'charge' ? 0.8 : 0.42);
      ctx.beginPath();
      ctx.arc(px, py, pt.size * (phase === 'charge' ? 1.2 : 1), 0, Math.PI * 2);
      ctx.fill();
    }

    // 4. 繪製角色（精靈圖動畫最優先 → 若尚在下載則先顯示原版立繪呼吸＋載入提示，下載完自動從第 0 格起播）
    if (ssReady) {
      const spec = getSpriteSheetSpec(mon.id);
      const ssSize = W * (spec?.inspectScale || 1.0);
      const isCast = phase === 'cast';
      drawSpriteSheetFrame(ctx, mon.id, cx, cy - 2, ssSize, isCast ? 'ult' : 'idle', isCast ? p : elapsed, {
        useProgress: isCast,
        alignFoot: false,
        tint: unlocked ? 'none' : 'locked'
      });
    } else if (useSS) {
      const breath = Math.sin(elapsed * 3.2);
      drawMonsterSprite(cx, cy - breath * 3, 1 - breath * 0.015, 1 + breath * 0.024, 0, 0.92, 0);
      ctx.save();
      ctx.font = '600 12px system-ui, -apple-system, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const label = '載入精靈圖動畫中...';
      const tw = ctx.measureText(label).width + 22;
      ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.65)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(cx - tw * 0.5, H - 30, tw, 22, 11);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fde68a';
      ctx.fillText(label, cx, H - 19);
      ctx.restore();
    } else if (useDB && isDragonBonesReady(mon.id)) {
      const dbState = phase === 'charge' ? 'windup' : (phase === 'cast' ? 'ult' : 'idle');
      const phaseTime = phase === 'charge' ? t : (phase === 'cast' ? (t - T_CHARGE) : elapsed);
      drawDragonBonesMonster(ctx, mon.id, cx, cy, baseSize, dbState, phaseTime, {
        tint: unlocked ? 'none' : 'locked',
        flashAmt: phase === 'cast' && p < 0.2 ? 0.45 : 0
      });
    } else {
      let dx = 0, dy = 0, sx = 1, sy = 1, rot = 0, flash = 0;
      if (phase === 'charge') {
        const crouch = Math.sin(p * Math.PI * 0.5);
        sx = 1 + crouch * 0.12; sy = 1 - crouch * 0.14; dy = crouch * 10;
        dx = Math.sin(p * 38) * p * 2.5; rot = -0.07 * crouch; flash = p * 0.35;
      } else if (phase === 'cast') {
        const surge = Math.sin(Math.min(1, p * 1.15) * Math.PI);
        sx = 1 + surge * 0.10; sy = 1 + surge * 0.14; dy = -surge * 24;
        rot = Math.sin(p * Math.PI) * 0.09; flash = Math.max(0, 1 - p * 2.4);
      } else {
        const breath = Math.sin(p * Math.PI * 2);
        sy = 1 + breath * 0.028; sx = 1 - breath * 0.018; dy = -Math.sin(p * Math.PI) * 3;
      }
      drawMonsterSprite(cx + dx, cy + dy, sx, sy, rot, 1, flash);
    }

    if (phase === 'cast' && !useSS) {
      drawUltVfx(p);
    }

    // 5. 爆散火花
    for (let i = burstSparks.length - 1; i >= 0; i--) {
      const sp = burstSparks[i];
      sp.life -= dt;
      if (sp.life <= 0) {
        burstSparks.splice(i, 1);
        continue;
      }
      sp.x += sp.vx * dt;
      sp.y += sp.vy * dt;
      sp.vx *= 0.93;
      sp.vy *= 0.93;
      const a = Math.max(0, sp.life / sp.maxLife);
      ctx.fillStyle = hexToRgba(sp.tint || col, a);
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, sp.size * a, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
    } catch (err) {
      console.error('[InspectShowcase] frame error:', err);
    }
    if (!stopped) rafId = requestAnimationFrame(frame);
  }

  rafId = requestAnimationFrame(frame);

  return () => {
    stopped = true;
    if (rafId) cancelAnimationFrame(rafId);
  };
}
