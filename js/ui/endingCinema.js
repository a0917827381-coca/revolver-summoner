// 第五章真結局：2.5D 互動電影劇院（雙結局專屬 CG ＋ Ken Burns 運鏡 ＋ 輕量 Canvas 粒子 ＋ 互動最後一槍）
// 嚴格按需載入：平常不預載結局 CG，僅於觸發第五章真結局或圖鑑重播時載入；零 backdrop-filter、零 shadowBlur。

import { state, recordEndingUnlocked } from '../core/state.js?v=24.0';
import { MONSTERS, starStr } from '../data/monsters.js?v=24.0';
import { SFX } from '../core/audio.js?v=24.0';

const ENDING_BRANCHES = {
  A: {
    id: 'A',
    code: 'TRUE ENDING A',
    badge: '真結局 A · 破曉',
    title: '無 槍 之 世',
    choiceTitle: '真結局 A · 破曉：無槍之世',
    choiceDesc: '擊碎蒼白王座，讓魔力徹底回歸大地',
    triggerLabel: '扣下最後一槍 · 擊碎王座',
    triggerSub: '點擊畫面中央，終結五十年大枯竭',
    cg: 'assets/ui/ending_a_dawn.jpg',
    themeClass: 'theme-dawn',
    particleMode: 'dawn',
    lines: [
      '你對準蒼白王座，扣下了這場漫長賭局的最後一槍。',
      '七座漂浮賭城化作金色暴雨，穿過雲海傾瀉回枯竭的大陸。',
      '荒原重新綻放魔力之花，你微笑著將滾燙的左輪鬆手沉入晨光——',
      '帶著失而復得的名字，以凡人之身，走入真正的黎明。'
    ]
  },
  B: {
    id: 'B',
    code: 'TRUE ENDING B',
    badge: '真結局 B · 新神紀元',
    title: '永 恆 執 槍 者',
    choiceTitle: '真結局 B · 新神紀元：永恆執槍者',
    choiceDesc: '坐上最高席，由你改寫世界鐵律',
    triggerLabel: '踏上最高席 · 改寫鐵律',
    triggerSub: '點擊畫面中央，接管蒼白雲城王座',
    cg: 'assets/ui/ending_b_throne.jpg',
    themeClass: 'theme-throne',
    particleMode: 'throne',
    lines: [
      '你沒有毀掉王座，而是披上極光大氅，親手坐上了最高席。',
      '抽乾凡人的舊規矩在青金火光中徹底焚毀，魔力重獲自由流轉。',
      '從此之後，世間再無人能以賭局奴役蒼生——',
      '唯獨企圖再造大枯竭的貪婪神明，會在午夜收到你寄出的蒼白邀請函。'
    ]
  }
};

const INTRO_BEATS = [
  {
    speaker: '',
    text: '最後一聲震天槍響中，你與身後的守衡者同時扣下扳機——原初大莊家的日蝕王冠轟然碎裂，五十年的大枯竭枷鎖在雲端之上徹底崩解。'
  },
  {
    speaker: '原初大莊家・大枯竭本源',
    text: '「呵……竟真的輸給了凡人的六發左輪……王座空出來了。你要徹底毀掉這一切，還是親自坐上最高席？」'
  },
  {
    speaker: '',
    text: '守衡者在你身後微微頷首，化作溫暖的金青星塵融入晨光。這場橫跨七座賭城的漫長賭局，最後一槍由你決定世界的模樣——'
  }
];

let activeCleanup = null;

export function closeEndingCinema() {
  if (typeof activeCleanup === 'function') {
    activeCleanup();
    activeCleanup = null;
  }
}

export function showEndingCinema(scene, onContinue, opts = {}) {
  closeEndingCinema();

  const host = document.getElementById('overlay')?.parentElement || document.body;
  const isReplay = Boolean(opts.isReplay);
  const settlementNote = scene?.settlementNote || '';
  const finalBtnText = scene?.btn || (isReplay ? '返回劇情回顧' : '查看章節凱旋結算');

  let disposed = false;
  let rafId = 0;
  const timers = new Set();
  const safeTimeout = (fn, ms) => {
    const id = setTimeout(() => {
      timers.delete(id);
      if (!disposed) fn();
    }, ms);
    timers.add(id);
    return id;
  };
  const clearAllTimers = () => {
    timers.forEach(id => clearTimeout(id));
    timers.clear();
  };

  // 建立獨立全螢幕電影劇院容器
  const root = document.createElement('div');
  root.className = 'ending-cinema';
  root.innerHTML = `
    <div class="ec-stage">
      <div class="ec-bg-wrap">
        <img class="ec-bg-img is-intro" src="assets/ui/clear_ch5.jpg" alt="" decoding="async" />
        <img class="ec-bg-img ec-bg-next" alt="" decoding="async" />
      </div>
      <div class="ec-vignette"></div>
      <canvas class="ec-fx-canvas"></canvas>
      <div class="ec-flash"></div>
    </div>

    <div class="ec-bar ec-bar-top">
      <div class="ec-chapter-chip">第五章 · 真結局演出</div>
      <button type="button" class="ec-skip-btn">跳過 ⏭</button>
    </div>

    <div class="ec-center-slot"></div>

    <div class="ec-bar ec-bar-bottom">
      <div class="ec-sub-box">
        <div class="ec-speaker hidden"></div>
        <div class="ec-sub-text"></div>
        <div class="ec-tap-hint">點擊畫面繼續 ▸</div>
      </div>
    </div>
  `;
  host.appendChild(root);

  const stageEl = root.querySelector('.ec-stage');
  const bgCurrent = root.querySelector('.ec-bg-img.is-intro');
  const bgNext = root.querySelector('.ec-bg-img.ec-bg-next');
  const fxCanvas = root.querySelector('.ec-fx-canvas');
  const flashEl = root.querySelector('.ec-flash');
  const chapterChip = root.querySelector('.ec-chapter-chip');
  const skipBtn = root.querySelector('.ec-skip-btn');
  const centerSlot = root.querySelector('.ec-center-slot');
  const subBox = root.querySelector('.ec-sub-box');
  const speakerEl = root.querySelector('.ec-speaker');
  const subTextEl = root.querySelector('.ec-sub-text');
  const tapHintEl = root.querySelector('.ec-tap-hint');

  // --- 輕量 2D Canvas 粒子系統（零 shadowBlur，DPR 上限 1.5）---
  const ctx = fxCanvas.getContext('2d');
  let cw = 360;
  let ch = 640;
  let particleMode = 'intro'; // 'intro' | 'dawn' | 'throne'
  const particles = [];
  const shards = [];

  function resizeCanvas() {
    const rect = root.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    cw = Math.max(300, Math.floor(rect.width || 360));
    ch = Math.max(480, Math.floor(rect.height || 640));
    fxCanvas.width = Math.floor(cw * dpr);
    fxCanvas.height = Math.floor(ch * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  resizeCanvas();
  window.addEventListener('resize', resizeCanvas);

  function seedParticles(mode) {
    particleMode = mode;
    particles.length = 0;
    const count = mode === 'dawn' ? 54 : mode === 'throne' ? 46 : 28;
    for (let i = 0; i < count; i++) {
      particles.push(makeParticle(mode, true));
    }
  }

  function makeParticle(mode, randomY = false) {
    if (mode === 'dawn') {
      const isRain = Math.random() < 0.62;
      return {
        kind: isRain ? 'rain' : 'spark',
        x: Math.random() * cw,
        y: randomY ? Math.random() * ch : (isRain ? -20 : ch + 10),
        vx: isRain ? -12 - Math.random() * 14 : (Math.random() - 0.5) * 18,
        vy: isRain ? 110 + Math.random() * 120 : -22 - Math.random() * 28,
        len: isRain ? 12 + Math.random() * 18 : 0,
        r: isRain ? 1.2 + Math.random() * 1.1 : 1.5 + Math.random() * 2.4,
        alpha: isRain ? 0.35 + Math.random() * 0.45 : 0.45 + Math.random() * 0.45,
        phase: Math.random() * Math.PI * 2,
        color: Math.random() < 0.72 ? '#fde68a' : '#fffbeb'
      };
    }
    if (mode === 'throne') {
      const isCard = Math.random() < 0.16;
      return {
        kind: isCard ? 'card' : 'stardust',
        x: Math.random() * cw,
        y: randomY ? Math.random() * ch : ch + 20,
        vx: (Math.random() - 0.5) * (isCard ? 26 : 20),
        vy: isCard ? -28 - Math.random() * 22 : -18 - Math.random() * 30,
        w: isCard ? 10 + Math.random() * 6 : 0,
        h: isCard ? 7 + Math.random() * 4 : 0,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 1.6,
        r: 1.2 + Math.random() * 2.3,
        alpha: isCard ? 0.55 + Math.random() * 0.35 : 0.4 + Math.random() * 0.5,
        phase: Math.random() * Math.PI * 2,
        color: isCard ? '#fde68a' : (Math.random() < 0.58 ? '#5eead4' : '#facc15')
      };
    }
    // intro 漂浮星塵
    return {
      kind: 'spark',
      x: Math.random() * cw,
      y: randomY ? Math.random() * ch : ch + 10,
      vx: (Math.random() - 0.5) * 14,
      vy: -16 - Math.random() * 24,
      r: 1.2 + Math.random() * 2,
      alpha: 0.3 + Math.random() * 0.45,
      phase: Math.random() * Math.PI * 2,
      color: Math.random() < 0.5 ? '#fde68a' : '#67e8f9'
    };
  }

  function spawnCrownShatter(branchId) {
    const cx = cw * 0.5;
    const cy = ch * 0.44;
    const colors = branchId === 'A'
      ? ['#fef08a', '#f59e0b', '#ffffff', '#fb923c']
      : ['#5eead4', '#fde68a', '#38bdf8', '#ffffff'];
    for (let i = 0; i < 42; i++) {
      const ang = (Math.PI * 2 * i) / 42 + (Math.random() - 0.5) * 0.25;
      const spd = 140 + Math.random() * 340;
      shards.push({
        x: cx,
        y: cy,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 40,
        size: 4 + Math.random() * 8,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 10,
        life: 0.9 + Math.random() * 0.55,
        maxLife: 1.45,
        color: colors[i % colors.length]
      });
    }
  }

  seedParticles('intro');

  let lastTs = performance.now();
  function tick(ts) {
    if (disposed) return;
    const dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
    lastTs = ts;

    ctx.clearRect(0, 0, cw, ch);

    // 更新並繪製環境粒子
    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      p.phase += dt * 2.4;
      p.x += (p.vx + Math.sin(p.phase) * 8) * dt;
      p.y += p.vy * dt;

      if (p.kind === 'rain') {
        if (p.y > ch + 24 || p.x < -24) {
          particles[i] = makeParticle(particleMode, false);
          continue;
        }
        ctx.strokeStyle = p.color;
        ctx.globalAlpha = p.alpha;
        ctx.lineWidth = p.r;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x - p.vx * 0.08, p.y - p.len);
        ctx.stroke();
      } else if (p.kind === 'card') {
        if (p.y < -24) {
          particles[i] = makeParticle(particleMode, false);
          continue;
        }
        p.rot += p.vrot * dt;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.globalAlpha = p.alpha * (0.7 + 0.3 * Math.sin(p.phase));
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        ctx.fillStyle = '#dc2626';
        ctx.fillRect(-1.5, -1.5, 3, 3);
        ctx.restore();
      } else {
        if (p.y < -18 || p.x < -18 || p.x > cw + 18) {
          particles[i] = makeParticle(particleMode, false);
          continue;
        }
        ctx.fillStyle = p.color;
        ctx.globalAlpha = p.alpha * (0.55 + 0.45 * Math.sin(p.phase));
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 更新並繪製碎裂光片
    for (let i = shards.length - 1; i >= 0; i--) {
      const s = shards[i];
      s.life -= dt;
      if (s.life <= 0) {
        shards.splice(i, 1);
        continue;
      }
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.vy += 240 * dt;
      s.vx *= 0.985;
      s.rot += s.vrot * dt;
      const ratio = Math.max(0, s.life / s.maxLife);
      ctx.save();
      ctx.translate(s.x, s.y);
      ctx.rotate(s.rot);
      ctx.globalAlpha = Math.min(1, ratio * 1.4);
      ctx.fillStyle = s.color;
      ctx.beginPath();
      ctx.moveTo(0, -s.size);
      ctx.lineTo(s.size * 0.55, 0);
      ctx.lineTo(0, s.size * 0.75);
      ctx.lineTo(-s.size * 0.55, 0);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    ctx.globalAlpha = 1;
    rafId = requestAnimationFrame(tick);
  }
  rafId = requestAnimationFrame(tick);

  // --- 階段狀態控制 ---
  let phase = 'intro'; // 'intro' | 'choice' | 'trigger' | 'cinema' | 'epilogue'
  let introIdx = 0;
  let activeBranch = null;
  let lineIdx = 0;

  function setSubtitle(text, speaker = '', showHint = true) {
    if (speaker) {
      speakerEl.textContent = speaker;
      speakerEl.classList.remove('hidden');
    } else {
      speakerEl.classList.add('hidden');
    }
    subTextEl.classList.remove('is-visible');
    subTextEl.textContent = text;
    tapHintEl.classList.toggle('hidden', !showHint);
    requestAnimationFrame(() => {
      if (!disposed) subTextEl.classList.add('is-visible');
    });
  }

  function showIntroBeat(idx) {
    introIdx = idx;
    const beat = INTRO_BEATS[idx];
    setSubtitle(beat.text, beat.speaker, true);
  }

  function showDestinyChoices() {
    phase = 'choice';
    clearAllTimers();
    tapHintEl.classList.add('hidden');
    speakerEl.classList.add('hidden');
    subTextEl.textContent = '扣下最後一槍之前，選擇世界的終局——';
    subTextEl.classList.add('is-visible');

    const unlockedEndings = Array.isArray(state.meta?.unlockedEndings) ? state.meta.unlockedEndings : [];
    const lockReplay = isReplay && unlockedEndings.length > 0;
    const canA = !lockReplay || unlockedEndings.includes('A');
    const canB = !lockReplay || unlockedEndings.includes('B');

    centerSlot.innerHTML = `
      <div class="ec-choice-panel">
        <div class="ec-choice-kicker">${isReplay ? 'ARCHIVE · 選擇已見證的真結局' : 'FINAL CHAMBER · 本輪命運定案（單次僅能擇一）'}</div>
        <button type="button" class="ec-choice-card is-dawn ${canA ? '' : 'is-locked'}" data-branch="A" ${canA ? '' : 'disabled'}>
          <div class="ec-cc-title">${canA ? '🌅' : '🔒'} ${ENDING_BRANCHES.A.choiceTitle}</div>
          <div class="ec-cc-desc">${canA ? ENDING_BRANCHES.A.choiceDesc : '尚未見證：需透過輪迴再次通關第五章並選擇此結局'}</div>
        </button>
        <button type="button" class="ec-choice-card is-throne ${canB ? '' : 'is-locked'}" data-branch="B" ${canB ? '' : 'disabled'}>
          <div class="ec-cc-title">${canB ? '👑' : '🔒'} ${ENDING_BRANCHES.B.choiceTitle}</div>
          <div class="ec-cc-desc">${canB ? ENDING_BRANCHES.B.choiceDesc : '尚未見證：需透過輪迴再次通關第五章並選擇此結局'}</div>
        </button>
      </div>
    `;

    centerSlot.querySelectorAll('.ec-choice-card:not([disabled])').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const bId = btn.dataset.branch;
        if (!isReplay || unlockedEndings.length === 0) {
          recordEndingUnlocked(bId);
        }
        SFX.hammerCock();
        startFinalShotTrigger(ENDING_BRANCHES[bId]);
      });
    });
  }

  function startFinalShotTrigger(branch) {
    phase = 'trigger';
    activeBranch = branch;
    clearAllTimers();

    // 預先按需載入目標結局 CG（只載入玩家選中的那一張）
    bgNext.src = branch.cg;
    chapterChip.textContent = `${branch.badge} · ${branch.title.replace(/\s+/g, '')}`;
    setSubtitle(branch.id === 'A' ? '準星已鎖定蒼白王座——點擊畫面扣下最後一槍' : '極光權柄共鳴中——點擊畫面伸手接管最高席', '', false);

    const isDawn = branch.id === 'A';
    const fpvImg = isDawn ? 'assets/ui/fpv_revolver_hand.png' : 'assets/ui/fpv_throne_hand.png';
    const reticleSvg = isDawn
      ? `<svg viewBox="0 0 120 120" class="ec-reticle-svg" aria-hidden="true">
           <circle cx="60" cy="60" r="46" fill="none" stroke="rgba(253,230,138,0.85)" stroke-width="1.6" stroke-dasharray="10 6"/>
           <circle cx="60" cy="60" r="24" fill="none" stroke="rgba(251,146,60,0.9)" stroke-width="1.4"/>
           <line x1="60" y1="4" x2="60" y2="28" stroke="#fef08a" stroke-width="2"/>
           <line x1="60" y1="92" x2="60" y2="116" stroke="#fef08a" stroke-width="2"/>
           <line x1="4" y1="60" x2="28" y2="60" stroke="#fef08a" stroke-width="2"/>
           <line x1="92" y1="60" x2="116" y2="60" stroke="#fef08a" stroke-width="2"/>
           <circle cx="60" cy="60" r="3.5" fill="#fef08a"/>
         </svg>`
      : `<svg viewBox="0 0 120 120" class="ec-reticle-svg" aria-hidden="true">
           <circle cx="60" cy="60" r="46" fill="none" stroke="rgba(94,234,212,0.82)" stroke-width="1.5" stroke-dasharray="8 8"/>
           <polygon points="60,14 72,48 106,60 72,72 60,106 48,72 14,60 48,48" fill="none" stroke="rgba(253,230,138,0.85)" stroke-width="1.4"/>
           <circle cx="60" cy="60" r="5" fill="#5eead4"/>
         </svg>`;

    centerSlot.innerHTML = `
      <div class="ec-fpv-stage ${branch.themeClass}" role="button" tabindex="0" aria-label="${branch.triggerLabel}">
        <div class="ec-fpv-reticle">
          ${reticleSvg}
          <div class="ec-fpv-lock-tag">${isDawn ? 'LOCKED · 擊碎蒼白王座' : 'RESONATE · 執掌最高席'}</div>
        </div>
        <div class="ec-fpv-hand-wrap ${isDawn ? 'is-gun' : 'is-hand'}">
          <div class="ec-muzzle-flash ${isDawn ? 'is-gun' : 'is-hand'}"></div>
          <img class="ec-fpv-img" src="${fpvImg}" alt="" decoding="async" />
        </div>
        <div class="ec-fpv-cta">${branch.triggerLabel}</div>
      </div>
    `;

    SFX.heartbeat();
    const fpvStage = centerSlot.querySelector('.ec-fpv-stage');
    fpvStage.addEventListener('click', (e) => {
      e.stopPropagation();
      fireFinalShot(branch);
    });
  }

  function fireFinalShot(branch) {
    if (phase !== 'trigger') return;
    phase = 'cinema';
    clearAllTimers();

    const handWrap = centerSlot.querySelector('.ec-fpv-hand-wrap');
    const muzzle = centerSlot.querySelector('.ec-muzzle-flash');
    const reticle = centerSlot.querySelector('.ec-fpv-reticle');
    if (handWrap) handWrap.classList.add(branch.id === 'A' ? 'is-recoiling' : 'is-surging');
    if (muzzle) muzzle.classList.add('is-burst');
    if (reticle) reticle.classList.add('is-shattered');

    // 擊發音效 + 槍口火光 + 白金閃光 + 鏡頭震動 + 日蝕王冠碎裂粒子
    SFX.finisher();
    safeTimeout(() => SFX.shatter(), 90);
    spawnCrownShatter(branch.id);

    flashEl.classList.remove('is-firing');
    stageEl.classList.remove('is-shaking');
    requestAnimationFrame(() => {
      if (disposed) return;
      flashEl.classList.add('is-firing');
      stageEl.classList.add('is-shaking');
    });

    // 切換專屬結局 CG 與 Ken Burns 運鏡
    safeTimeout(() => {
      centerSlot.innerHTML = '';
      bgCurrent.classList.add('is-fading-out');
      bgNext.classList.remove('ken-burns-a', 'ken-burns-b', 'is-active');
      bgNext.classList.add('is-active', branch.id === 'A' ? 'ken-burns-a' : 'ken-burns-b');
      seedParticles(branch.particleMode);

      if (branch.id === 'A' && typeof SFX.endingDawn === 'function') {
        SFX.endingDawn();
      } else if (branch.id === 'B' && typeof SFX.endingThrone === 'function') {
        SFX.endingThrone();
      } else {
        SFX.chapterVictory();
      }

      lineIdx = 0;
      playCinemaLine(0);
    }, 240);
  }

  function playCinemaLine(idx) {
    if (!activeBranch) return;
    clearAllTimers();
    if (idx >= activeBranch.lines.length) {
      showTitleReveal();
      return;
    }
    lineIdx = idx;
    setSubtitle(activeBranch.lines[idx], '', true);
    safeTimeout(() => {
      if (phase === 'cinema' && lineIdx === idx) {
        playCinemaLine(idx + 1);
      }
    }, 3600);
  }

  function showTitleReveal() {
    clearAllTimers();
    subBox.classList.add('is-hidden');
    centerSlot.innerHTML = `
      <div class="ec-fin-card ${activeBranch.themeClass}">
        <div class="ec-fin-code">${activeBranch.code}</div>
        <div class="ec-fin-badge">${activeBranch.badge}</div>
        <div class="ec-fin-title">${activeBranch.title}</div>
        <div class="ec-fin-divider"></div>
        <div class="ec-fin-sub">左輪召喚師：六膛鎮魂場 · 全五章完結</div>
      </div>
    `;
    safeTimeout(() => {
      if (phase === 'cinema') showEpilogueCard();
    }, 2600);
  }

  function showEpilogueCard() {
    phase = 'epilogue';
    clearAllTimers();
    subBox.classList.add('is-hidden');
    root.classList.add('is-epilogue');

    const unlockedEndings = Array.isArray(state.meta?.unlockedEndings) ? state.meta.unlockedEndings : [];
    const endingCount = unlockedEndings.length;
    const endingHint = endingCount >= 2
      ? '🌌 雙真結局制霸達成！限定 T3【蒼白守衡者・星塵遺影】已永久解鎖'
      : `已見證真結局 ${Math.max(1, endingCount)}/2 · 輪迴再通第五章可解鎖另一條結局`;
    const rosterList = Array.isArray(state.roster) && state.roster.length > 0
      ? state.roster
      : (state.meta?.loadout || ['golem', 'archer', 'dragon']).map(id => ({ id, star: 1 }));

    const squadHtml = rosterList.map(m => {
      const def = MONSTERS[m.id];
      if (!def) return '';
      const imgSrc = def.img || '';
      return `
        <div class="ec-squad-chip">
          ${imgSrc ? `<img src="${imgSrc}" alt="${def.name}" decoding="async" />` : ''}
          <div class="ec-sq-info">
            <div class="ec-sq-name">${def.name}</div>
            <div class="ec-sq-star">${starStr(m.star || 1)}</div>
          </div>
        </div>
      `;
    }).join('');

    const loopNum = (state.meta?.loop || 0) + 1;
    const loopPrefix = loopNum > 1 ? `第 ${loopNum} 周目通關 · ` : '';
    const statsLine = isReplay
      ? `鎮魂殿堂 · 劇情回顧模式${loopNum > 1 ? `（目前第 ${loopNum} 周目）` : ''}`
      : `${loopPrefix}本輪勝場 ${state.stats?.wins || 6} · 累計空彈 ${state.stats?.blanks || 0} · 實彈 ${state.stats?.bangs || 0}`;

    centerSlot.innerHTML = `
      <div class="ec-epilogue-card ${activeBranch.themeClass}">
        <div class="ec-ep-tag">${activeBranch.badge}</div>
        <div class="ec-ep-title">${activeBranch.title.replace(/\s+/g, '')}</div>
        <div class="ec-ep-meta">${statsLine}</div>
        ${settlementNote ? `<div class="ec-ep-settle">${settlementNote}</div>` : ''}
        <div class="ec-squad-label">最終同行魔獸</div>
        <div class="ec-squad-row">${squadHtml}</div>
        <div class="ec-ep-ending-note">${endingHint}</div>
        <div class="ec-ep-actions">
          <button type="button" class="ec-btn-primary">${finalBtnText}</button>
        </div>
      </div>
    `;

    centerSlot.querySelector('.ec-btn-primary').addEventListener('click', (e) => {
      e.stopPropagation();
      SFX.click();
      finish();
    });
  }

  function finish() {
    closeEndingCinema();
    if (typeof onContinue === 'function') onContinue();
  }

  // 點擊畫面推進字幕
  root.addEventListener('click', () => {
    if (phase === 'intro') {
      SFX.click();
      if (introIdx + 1 < INTRO_BEATS.length) {
        showIntroBeat(introIdx + 1);
      } else {
        showDestinyChoices();
      }
    } else if (phase === 'cinema') {
      SFX.click();
      if (lineIdx + 1 < activeBranch.lines.length) {
        playCinemaLine(lineIdx + 1);
      } else if (centerSlot.querySelector('.ec-fin-card')) {
        showEpilogueCard();
      } else {
        showTitleReveal();
      }
    }
  });

  skipBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    SFX.click();
    finish();
  });

  activeCleanup = () => {
    if (disposed) return;
    disposed = true;
    clearAllTimers();
    if (rafId) cancelAnimationFrame(rafId);
    window.removeEventListener('resize', resizeCanvas);
    root.remove();
  };

  // 啟動進場淡入與第一句字幕
  requestAnimationFrame(() => {
    if (!disposed) {
      root.classList.add('is-open');
      showIntroBeat(0);
    }
  });
}
