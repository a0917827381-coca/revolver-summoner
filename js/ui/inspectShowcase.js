// v22.4 召喚獸全螢幕 3★ 滿星奧義無限輪播鑑賞舞台（Canvas 2D，零 shadowBlur，60fps 流暢）
// 節奏：蓄力集氣（0.65s）→ 滿星 3★ 大招釋放＋殘影＋專屬特效（0.75s）→ 收招回正（0.25s）→ 停頓呼吸 1.00s → 無限輪迴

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

  const img = new Image();
  img.decoding = 'async';
  img.src = mon.sprite || '';

  // 粒子池（蓄力吸能＋爆散火花＋常駐飄浮微光）
  const ambient = Array.from({ length: 18 }, (_, i) => ({
    angle: (i / 18) * Math.PI * 2,
    radius: W * (0.24 + (i % 4) * 0.065),
    yOff: (Math.random() - 0.5) * H * 0.5,
    speed: 0.45 + (i % 5) * 0.14,
    size: 1.6 + (i % 3) * 0.9
  }));
  let burstSparks = [];

  function spawnBurstSparks() {
    burstSparks = [];
    const count = 26;
    for (let i = 0; i < count; i++) {
      const ang = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.22;
      const spd = 85 + Math.random() * 145;
      burstSparks.push({
        x: cx,
        y: cy - 8,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        size: 2.2 + Math.random() * 3.2,
        life: 0.55 + Math.random() * 0.35,
        maxLife: 0.9,
        gold: i % 3 === 0
      });
    }
  }

  // 單輪時間軸：0~0.65s 蓄力 → 0.65~1.40s 釋放大招 → 1.40~1.65s 收招 → 1.65~2.65s 停頓 1 秒
  const T_CHARGE = 0.65;
  const T_CAST = 0.75;
  const T_SETTLE = 0.25;
  const T_PAUSE = 1.00;
  const CYCLE = T_CHARGE + T_CAST + T_SETTLE + T_PAUSE; // 2.65s

  let rafId = 0;
  let stopped = false;
  let startTs = performance.now();
  let lastTs = startTs;
  let lastCycleIdx = -1;
  let firedUltInCycle = -1;

  function drawRuneRing(radius, rot, alpha, lineWidth, dashed = false) {
    ctx.save();
    ctx.translate(cx, cy + baseSize * 0.34);
    ctx.scale(1, 0.28);
    ctx.rotate(rot);
    ctx.strokeStyle = hexToRgba(accent, alpha);
    ctx.lineWidth = lineWidth;
    if (dashed) ctx.setLineDash([12, 8]);
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    // 6 個星芒符文節點
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      ctx.fillStyle = hexToRgba('#fef08a', alpha);
      ctx.beginPath();
      ctx.arc(Math.cos(a) * radius, Math.sin(a) * radius, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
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

  function drawUltVfx(castP) {
    const inv = 1 - castP;
    ctx.save();

    // 共用：3★ 雙層擴散衝擊波
    const ringR1 = W * (0.14 + castP * 0.42);
    const ringR2 = W * (0.08 + castP * 0.34);
    ctx.strokeStyle = hexToRgba(accent, inv * 0.9);
    ctx.lineWidth = Math.max(1.5, 6 * inv);
    ctx.beginPath();
    ctx.arc(cx, cy - 4, ringR1, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = hexToRgba(col, inv * 0.85);
    ctx.lineWidth = Math.max(1, 3.5 * inv);
    ctx.beginPath();
    ctx.arc(cx, cy - 4, ringR2, 0, Math.PI * 2);
    ctx.stroke();

    if (style === 'slash') {
      // 十字雙斬＋弦月劍氣
      const len = W * 0.44 * Math.min(1, castP * 3.2);
      const thick = Math.max(2, 16 * inv);
      for (const ang of [-Math.PI * 0.24, Math.PI * 0.24]) {
        ctx.save();
        ctx.translate(cx, cy - 8);
        ctx.rotate(ang);
        const grad = ctx.createLinearGradient(-len, 0, len, 0);
        grad.addColorStop(0, hexToRgba(col, 0));
        grad.addColorStop(0.5, hexToRgba('#fffbeb', inv));
        grad.addColorStop(1, hexToRgba(col, 0));
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(-len, 0);
        ctx.quadraticCurveTo(0, -thick, len, 0);
        ctx.quadraticCurveTo(0, thick, -len, 0);
        ctx.fill();
        ctx.restore();
      }
      // 橫掃弦月弧
      ctx.strokeStyle = hexToRgba('#fef08a', inv * 0.92);
      ctx.lineWidth = Math.max(2, 9 * inv);
      ctx.beginPath();
      ctx.arc(cx, cy + 4, W * (0.28 + castP * 0.16), -Math.PI * 0.82, -Math.PI * 0.18);
      ctx.stroke();
    } else if (style === 'beam') {
      // 天降星塵／極光審判光柱＋放射星芒
      const beamW = W * 0.24 * Math.sin(Math.min(1, castP * 1.4) * Math.PI);
      if (beamW > 1) {
        const bg = ctx.createLinearGradient(cx - beamW, 0, cx + beamW, 0);
        bg.addColorStop(0, hexToRgba(col, 0));
        bg.addColorStop(0.35, hexToRgba(col, inv * 0.85));
        bg.addColorStop(0.5, hexToRgba('#ffffff', inv * 0.96));
        bg.addColorStop(0.65, hexToRgba(col, inv * 0.85));
        bg.addColorStop(1, hexToRgba(col, 0));
        ctx.fillStyle = bg;
        ctx.fillRect(cx - beamW, 0, beamW * 2, H * 0.88);
      }
      // 8 道星芒射線
      ctx.save();
      ctx.translate(cx, cy - 6);
      ctx.rotate(castP * 0.6);
      for (let i = 0; i < 8; i++) {
        ctx.rotate(Math.PI / 4);
        ctx.strokeStyle = hexToRgba(i % 2 === 0 ? '#fef08a' : col, inv * 0.85);
        ctx.lineWidth = Math.max(1.2, 4 * inv);
        ctx.beginPath();
        ctx.moveTo(W * 0.08, 0);
        ctx.lineTo(W * (0.24 + castP * 0.22), 0);
        ctx.stroke();
      }
      ctx.restore();
    } else if (style === 'nova') {
      // 六角冰晶／深海霜環爆裂＋8 枚晶錐飛散
      const hexR = W * (0.16 + castP * 0.32);
      ctx.save();
      ctx.translate(cx, cy - 4);
      ctx.rotate(castP * 0.9);
      ctx.strokeStyle = hexToRgba('#e0f2fe', inv * 0.95);
      ctx.lineWidth = Math.max(1.5, 4.5 * inv);
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const px = Math.cos(a) * hexR;
        const py = Math.sin(a) * hexR;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.stroke();
      // 8 枚放射冰晶／水刃
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const d = W * (0.14 + castP * 0.3);
        ctx.save();
        ctx.rotate(a);
        ctx.translate(d, 0);
        ctx.fillStyle = hexToRgba(i % 2 === 0 ? '#bae6fd' : col, inv * 0.92);
        ctx.beginPath();
        ctx.moveTo(16, 0);
        ctx.lineTo(0, -5);
        ctx.lineTo(-10, 0);
        ctx.lineTo(0, 5);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
      ctx.restore();
    } else {
      // 煉獄龍息／猩紅日蝕大爆裂
      const blastR = W * (0.15 + castP * 0.36);
      const rg = ctx.createRadialGradient(cx, cy - 4, 4, cx, cy - 4, blastR);
      rg.addColorStop(0, hexToRgba('#fffbeb', inv * 0.9));
      rg.addColorStop(0.38, hexToRgba(col, inv * 0.72));
      rg.addColorStop(1, hexToRgba(col, 0));
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.arc(cx, cy - 4, blastR, 0, Math.PI * 2);
      ctx.fill();

      // 旋渦火焰弧線
      ctx.save();
      ctx.translate(cx, cy - 4);
      ctx.rotate(castP * 3.8);
      for (let i = 0; i < 4; i++) {
        ctx.rotate(Math.PI / 2);
        ctx.strokeStyle = hexToRgba(i % 2 === 0 ? '#fde047' : col, inv * 0.92);
        ctx.lineWidth = Math.max(2, 6 * inv);
        ctx.beginPath();
        ctx.arc(0, 0, W * (0.18 + castP * 0.24), 0, Math.PI * 0.55);
        ctx.stroke();
      }
      ctx.restore();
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

    if (cycleIdx !== lastCycleIdx) {
      lastCycleIdx = cycleIdx;
    }

    ctx.clearRect(0, 0, W, H);

    // 判斷目前所處階段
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
        spawnBurstSparks();
        if (onUltTrigger) onUltTrigger();
      }
    } else if (t < T_CHARGE + T_CAST + T_SETTLE) {
      phase = 'settle';
      p = (t - T_CHARGE - T_CAST) / T_SETTLE;
    } else {
      phase = 'pause';
      p = (t - T_CHARGE - T_CAST - T_SETTLE) / T_PAUSE;
    }

    // 釋放大招初期的鏡頭微震
    let shakeX = 0;
    let shakeY = 0;
    if (phase === 'cast' && p < 0.35) {
      const mag = (1 - p / 0.35) * 6.5;
      shakeX = (Math.random() - 0.5) * mag * 2;
      shakeY = (Math.random() - 0.5) * mag * 2;
    }

    ctx.save();
    ctx.translate(shakeX, shakeY);

    // 1. 背景靈氣光暈
    const auraBoost = phase === 'charge' ? 0.34 + p * 0.28 : (phase === 'cast' ? 0.56 * (1 - p * 0.5) : 0.26);
    const auraR = W * (phase === 'cast' ? 0.48 : 0.42);
    const bgAura = ctx.createRadialGradient(cx, cy, 8, cx, cy, auraR);
    bgAura.addColorStop(0, hexToRgba(col, auraBoost));
    bgAura.addColorStop(0.6, hexToRgba(col, auraBoost * 0.3));
    bgAura.addColorStop(1, hexToRgba(col, 0));
    ctx.fillStyle = bgAura;
    ctx.beginPath();
    ctx.arc(cx, cy, auraR, 0, Math.PI * 2);
    ctx.fill();

    // 2. 腳底 3★ 雙層旋轉法陣底座
    const ringSpeed = phase === 'charge' ? 2.6 : (phase === 'cast' ? 3.8 : 0.75);
    const rotBase = elapsed * ringSpeed;
    const outerR = W * (phase === 'charge' ? (0.37 - p * 0.06) : (phase === 'cast' ? 0.41 : 0.35));
    drawRuneRing(outerR, rotBase, phase === 'pause' ? 0.42 : 0.88, phase === 'pause' ? 1.8 : 2.6, true);
    drawRuneRing(outerR * 0.72, -rotBase * 1.3, phase === 'pause' ? 0.3 : 0.72, 1.5, false);

    // 3. 常駐飄浮微光粒子（蓄力時向角色核心匯聚）
    for (const pt of ambient) {
      const a = pt.angle + elapsed * pt.speed;
      const pull = phase === 'charge' ? (1 - p * 0.72) : 1;
      const px = cx + Math.cos(a) * pt.radius * pull;
      const py = cy + pt.yOff * pull + Math.sin(elapsed * 2 + pt.angle) * 8;
      ctx.fillStyle = hexToRgba(phase === 'charge' ? '#fef08a' : col, phase === 'charge' ? 0.85 : 0.45);
      ctx.beginPath();
      ctx.arc(px, py, pt.size * (phase === 'charge' ? 1.3 : 1), 0, Math.PI * 2);
      ctx.fill();
    }

    // 4. 計算角色動態變形（蓄力下壓 → 爆發躍擊＋3 層金框殘影 → 回正 → 1 秒呼吸停頓）
    let dx = 0;
    let dy = 0;
    let sx = 1;
    let sy = 1;
    let rot = 0;
    let flash = 0;

    if (phase === 'charge') {
      const crouch = Math.sin(p * Math.PI * 0.5);
      sx = 1 + crouch * 0.16;
      sy = 1 - crouch * 0.18;
      dy = crouch * 14;
      dx = Math.sin(p * 42) * p * 3.5;
      rot = -0.10 * crouch;
      flash = p * 0.45;
    } else if (phase === 'cast') {
      const surge = Math.sin(Math.min(1, p * 1.15) * Math.PI);
      sx = 1 + surge * 0.14;
      sy = 1 + surge * 0.18;
      dy = -surge * 32;
      rot = Math.sin(p * Math.PI) * 0.13;
      flash = Math.max(0, 1 - p * 2.2);

      // 爆發瞬間的 3 層殘影拖尾
      if (p < 0.65) {
        for (let g = 3; g >= 1; g--) {
          const ga = (1 - p / 0.65) * (0.28 / g);
          drawMonsterSprite(cx, cy + dy + g * 11, sx * (1 + g * 0.05), sy * (1 + g * 0.05), rot * 0.7, ga, 0.8);
        }
      }
    } else if (phase === 'settle') {
      const ease = 1 - p;
      sx = 1 + ease * 0.05;
      sy = 1 - ease * 0.05;
      dy = ease * 4;
    } else {
      // 1 秒停頓期：沉穩呼吸律動
      const breath = Math.sin(p * Math.PI * 2);
      sy = 1 + breath * 0.032;
      sx = 1 - breath * 0.022;
      dy = -Math.sin(p * Math.PI) * 4;
      rot = Math.sin(p * Math.PI * 2) * 0.02;
    }

    // 5. 繪製召喚獸本體
    drawMonsterSprite(cx + dx, cy + dy, sx, sy, rot, 1, flash);

    // 6. 疊加專屬 3★ 滿星奧義特效
    if (phase === 'cast') {
      drawUltVfx(p);
    }

    // 7. 更新並繪製爆散火花
    for (let i = burstSparks.length - 1; i >= 0; i--) {
      const sp = burstSparks[i];
      sp.life -= dt;
      if (sp.life <= 0) {
        burstSparks.splice(i, 1);
        continue;
      }
      sp.x += sp.vx * dt;
      sp.y += sp.vy * dt;
      sp.vx *= 0.94;
      sp.vy *= 0.94;
      const a = Math.max(0, sp.life / sp.maxLife);
      ctx.fillStyle = hexToRgba(sp.gold ? '#fef08a' : col, a);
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
