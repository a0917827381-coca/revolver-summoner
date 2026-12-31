// v23.0 召喚獸全螢幕 3★ 滿星奧義無限輪播鑑賞舞台（支援真 2D 多關節骨骼動畫＋手繪刀光特效貼圖）
// 節奏：蓄力集氣（0.65s）→ 滿星 3★ 大招釋放（0.95s）→ 收招回正（0.25s）→ 停頓呼吸 1.00s → 無限輪迴

import { hasRig, preloadRig, isRigReady, evalRigPose, drawRiggedMonster, getRigVfxImage } from './rigEngine.js?v=23.0';

const SLASH_IDS = new Set(['golem', 'wolf', 'clockwork_knight', 'abyss_anchor', 'reaper', 'titan', 'ash_hound']);
const BEAM_IDS = new Set(['archer', 'fallen_seraph', 'eclipse_automaton', 'pale_arbiter', 'crimson_nun']);
const NOVA_IDS = new Set(['slime', 'frost_guard', 'ice_inquisitor', 'abyss_jelly', 'permafrost_mech', 'leviathan']);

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
  const baseSize = W * 0.64;
  const col = mon.color || '#f59e0b';
  const accent = mon.accent || '#fde047';
  const style = getUltStyle(mon.id);
  const unlocked = opts.unlocked !== false;
  const onUltTrigger = typeof opts.onUltTrigger === 'function' ? opts.onUltTrigger : null;
  const useRig = hasRig(mon.id);
  if (useRig) preloadRig(mon.id);

  const img = new Image();
  img.decoding = 'async';
  img.src = mon.sprite || '';

  const ambient = Array.from({ length: 18 }, (_, i) => ({
    angle: (i / 18) * Math.PI * 2,
    radius: W * (0.24 + (i % 4) * 0.065),
    yOff: (Math.random() - 0.5) * H * 0.5,
    speed: 0.45 + (i % 5) * 0.14,
    size: 1.6 + (i % 3) * 0.9
  }));
  let burstSparks = [];

  function spawnBurstSparks(count = 24, cyanBias = false) {
    for (let i = 0; i < count; i++) {
      const ang = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.3;
      const spd = 90 + Math.random() * 155;
      burstSparks.push({
        x: cx + (Math.random() - 0.5) * 24,
        y: cy - 8 + (Math.random() - 0.5) * 24,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        size: 2.0 + Math.random() * 3.0,
        life: 0.48 + Math.random() * 0.34,
        maxLife: 0.82,
        tint: cyanBias ? (i % 2 === 0 ? '#7dd3fc' : '#a855f7') : (i % 3 === 0 ? '#fef08a' : col)
      });
    }
  }

  // 單輪時間軸：蓄力 0.65s → 釋放大招 0.95s → 收招 0.25s → 停頓呼吸 1.00s
  const T_CHARGE = 0.65;
  const T_CAST = useRig ? 0.95 : 0.75;
  const T_SETTLE = 0.25;
  const T_PAUSE = 1.00;
  const CYCLE = T_CHARGE + T_CAST + T_SETTLE + T_PAUSE;

  let rafId = 0;
  let stopped = false;
  const startTs = performance.now();
  let lastTs = startTs;
  let firedUltInCycle = -1;
  let firedBeat2InCycle = -1;
  let firedBeat3InCycle = -1;

  function drawRuneRing(radius, rot, alpha, lineWidth, dashed = false) {
    ctx.save();
    ctx.translate(cx, cy + baseSize * 0.36);
    ctx.scale(1, 0.28);
    ctx.rotate(rot);
    ctx.strokeStyle = hexToRgba(useRig ? '#38bdf8' : accent, alpha);
    ctx.lineWidth = lineWidth;
    if (dashed) ctx.setLineDash([12, 8]);
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      ctx.fillStyle = hexToRgba(useRig ? '#bae6fd' : '#fef08a', alpha);
      ctx.beginPath();
      ctx.arc(Math.cos(a) * radius, Math.sin(a) * radius, 3.0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  /** 繪製手繪暗影刀光貼圖（Additive 混合模式，徹底告別陽春幾何線） */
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
      ctx.filter = `brightness(${(1 + tintFlash * 1.15).toFixed(2)})`;
    }
    ctx.drawImage(img, -baseSize * 0.5, -baseSize * 0.5, baseSize, baseSize);
    ctx.restore();
  }

  function drawLegacyUltVfx(castP) {
    const inv = 1 - castP;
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
    const dt = Math.min(0.05, (now - lastTs) / 1000);
    lastTs = now;
    const elapsed = (now - startTs) / 1000;
    const cycleIdx = Math.floor(elapsed / CYCLE);
    const t = elapsed % CYCLE;

    ctx.clearRect(0, 0, W, H);

    let phase = 'pause';
    let p = 0;
    if (t < T_CHARGE) {
      phase = 'charge';
      p = t / T_CHARGE;
    } else if (t < T_CHARGE + T_CAST) {
      phase = 'cast';
      p = (t - T_CHARGE) / T_CAST;
      if (firedUltInCycle !== cycleIdx) {
        firedUltInCycle = cycleIdx;
        spawnBurstSparks(18, useRig);
        if (onUltTrigger) onUltTrigger();
      }
      if (useRig && p >= 0.35 && firedBeat2InCycle !== cycleIdx) {
        firedBeat2InCycle = cycleIdx;
        spawnBurstSparks(16, true);
      }
      if (useRig && p >= 0.66 && firedBeat3InCycle !== cycleIdx) {
        firedBeat3InCycle = cycleIdx;
        spawnBurstSparks(28, true);
      }
    } else if (t < T_CHARGE + T_CAST + T_SETTLE) {
      phase = 'settle';
      p = (t - T_CHARGE - T_CAST) / T_SETTLE;
    } else {
      phase = 'pause';
      p = (t - T_CHARGE - T_CAST - T_SETTLE) / T_PAUSE;
    }

    // 每次斬擊命中的短促微震
    let shakeX = 0;
    let shakeY = 0;
    if (phase === 'cast') {
      const hitMag = useRig
        ? ((p < 0.14 ? 5 : 0) + (p >= 0.35 && p < 0.48 ? 5.5 : 0) + (p >= 0.66 && p < 0.84 ? 7.5 : 0))
        : (p < 0.32 ? (1 - p / 0.32) * 6 : 0);
      if (hitMag > 0) {
        shakeX = (Math.random() - 0.5) * hitMag * 2;
        shakeY = (Math.random() - 0.5) * hitMag * 2;
      }
    }

    ctx.save();
    ctx.translate(shakeX, shakeY);

    // 1. 背景暗影／元素靈氣光暈
    const auraCol = useRig ? '#6366f1' : col;
    const auraBoost = phase === 'charge' ? 0.32 + p * 0.25 : (phase === 'cast' ? 0.52 * (1 - p * 0.35) : 0.24);
    const auraR = W * (phase === 'cast' ? 0.48 : 0.42);
    const bgAura = ctx.createRadialGradient(cx, cy, 8, cx, cy, auraR);
    bgAura.addColorStop(0, hexToRgba(auraCol, auraBoost));
    bgAura.addColorStop(0.6, hexToRgba(auraCol, auraBoost * 0.28));
    bgAura.addColorStop(1, hexToRgba(auraCol, 0));
    ctx.fillStyle = bgAura;
    ctx.beginPath();
    ctx.arc(cx, cy, auraR, 0, Math.PI * 2);
    ctx.fill();

    // 2. 腳底旋轉 3★ 法陣底座
    const ringSpeed = phase === 'charge' ? 2.4 : (phase === 'cast' ? 3.5 : 0.7);
    const rotBase = elapsed * ringSpeed;
    const outerR = W * (phase === 'charge' ? (0.37 - p * 0.05) : (phase === 'cast' ? 0.41 : 0.35));
    drawRuneRing(outerR, rotBase, phase === 'pause' ? 0.38 : 0.82, phase === 'pause' ? 1.6 : 2.4, true);
    drawRuneRing(outerR * 0.72, -rotBase * 1.25, phase === 'pause' ? 0.26 : 0.65, 1.4, false);

    // 3. 環境微光粒子
    for (const pt of ambient) {
      const a = pt.angle + elapsed * pt.speed;
      const pull = phase === 'charge' ? (1 - p * 0.72) : 1;
      const px = cx + Math.cos(a) * pt.radius * pull;
      const py = cy + pt.yOff * pull + Math.sin(elapsed * 2 + pt.angle) * 8;
      ctx.fillStyle = hexToRgba(useRig ? '#7dd3fc' : (phase === 'charge' ? '#fef08a' : col), phase === 'charge' ? 0.82 : 0.42);
      ctx.beginPath();
      ctx.arc(px, py, pt.size * (phase === 'charge' ? 1.25 : 1), 0, Math.PI * 2);
      ctx.fill();
    }

    // 4. 繪製角色（真 2D 多關節骨骼動畫優先；未拆件角色回退立繪）
    if (useRig && isRigReady(mon.id)) {
      const rigTargetH = W * 0.62;
      const tintMode = unlocked ? 'none' : 'locked';
      const slashImg = getRigVfxImage(mon.id);

      let pose;
      if (phase === 'charge') {
        pose = evalRigPose(mon.id, 'windup', p, elapsed);
      } else if (phase === 'cast') {
        pose = evalRigPose(mon.id, 'ult', p, elapsed);
      } else if (phase === 'settle') {
        // 從收招平順過渡回呼吸待機
        pose = evalRigPose(mon.id, 'idle', p, elapsed);
      } else {
        pose = evalRigPose(mon.id, 'idle', p, elapsed);
      }

      // ★★★【幽冥影分身】第 3 段高潮：左右兩道真骨骼影分身同時夾擊揮刃！
      if (phase === 'cast' && p >= 0.56) {
        const cloneP = Math.min(1, (p - 0.56) / 0.44);
        const dashIn = Math.sin(Math.min(1, cloneP * 1.15) * Math.PI);
        const cloneAlpha = Math.max(0, Math.sin(cloneP * Math.PI) * 0.68);
        const spreadX = W * (0.29 - dashIn * 0.08);
        const clonePoseL = evalRigPose(mon.id, 'ult', Math.min(1, 0.25 + cloneP * 0.6), elapsed);
        const clonePoseR = evalRigPose(mon.id, 'ult', Math.min(1, 0.55 + cloneP * 0.45), elapsed);

        drawRiggedMonster(ctx, mon.id, cx - spreadX, cy + 6, rigTargetH * 0.9, clonePoseL, {
          alpha: cloneAlpha,
          flipX: false,
          tint: unlocked ? 'shadow' : 'locked'
        });
        drawRiggedMonster(ctx, mon.id, cx + spreadX, cy + 6, rigTargetH * 0.9, clonePoseR, {
          alpha: cloneAlpha,
          flipX: true,
          tint: unlocked ? 'shadow' : 'locked'
        });
      }

      // 繪製主體真 2D 骨骼影狼
      const flashAmt = phase === 'cast' && (p < 0.12 || (p >= 0.66 && p < 0.78)) ? 0.55 : 0;
      drawRiggedMonster(ctx, mon.id, cx, cy, rigTargetH, pose, {
        alpha: 1,
        flipX: false,
        tint: tintMode,
        flashAmt
      });

      // 疊加三段手繪暗影刀光特效貼圖（完全取代幾何白線！）
      if (phase === 'cast' && slashImg) {
        // 第 1 斬：右刃斜下揮斬
        if (p >= 0.04 && p <= 0.46) {
          drawPaintedSlash(slashImg, cx + 8, cy - 6, W * 0.86, -24, (p - 0.04) / 0.42, false);
        }
        // 第 2 斬：左刃反手交叉上挑
        if (p >= 0.36 && p <= 0.76) {
          drawPaintedSlash(slashImg, cx - 6, cy - 10, W * 0.88, 28, (p - 0.36) / 0.40, true);
        }
        // 第 3 斬：幽冥影分身雙十字終結大斬
        if (p >= 0.64) {
          const fp = (p - 0.64) / 0.36;
          drawPaintedSlash(slashImg, cx, cy - 8, W * 0.98, -32, fp, false);
          drawPaintedSlash(slashImg, cx, cy - 8, W * 0.98, 32, fp, true);
        }
      }
    } else {
      // 未拆件角色的相容演出
      let dx = 0, dy = 0, sx = 1, sy = 1, rot = 0, flash = 0;
      if (phase === 'charge') {
        const crouch = Math.sin(p * Math.PI * 0.5);
        sx = 1 + crouch * 0.14; sy = 1 - crouch * 0.16; dy = crouch * 12;
        dx = Math.sin(p * 42) * p * 3; rot = -0.09 * crouch; flash = p * 0.4;
      } else if (phase === 'cast') {
        const surge = Math.sin(Math.min(1, p * 1.15) * Math.PI);
        sx = 1 + surge * 0.12; sy = 1 + surge * 0.16; dy = -surge * 28;
        rot = Math.sin(p * Math.PI) * 0.11; flash = Math.max(0, 1 - p * 2.2);
      } else {
        const breath = Math.sin(p * Math.PI * 2);
        sy = 1 + breath * 0.03; sx = 1 - breath * 0.02; dy = -Math.sin(p * Math.PI) * 3;
      }
      drawMonsterSprite(cx + dx, cy + dy, sx, sy, rot, 1, flash);
      if (phase === 'cast') drawLegacyUltVfx(p);
    }

    // 5. 更新並繪製爆散暗影／元素火花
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
    rafId = requestAnimationFrame(frame);
  }

  rafId = requestAnimationFrame(frame);

  return () => {
    stopped = true;
    if (rafId) cancelAnimationFrame(rafId);
  };
}
