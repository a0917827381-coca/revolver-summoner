// HUD 更新、怪獸實圖＋異變微章、深淵培育祭壇（3 選 1 異變／升星＋免費重骰）、鎮魂幣結算

import { state, isSnipeUnlocked, isSoulLinkUnlocked, isSoulLinkReady, isBlindEjectUnlocked, isOldGodUnlocked, saveMeta, recordCareerMutation, setTitleToastHandler } from '../core/state.js?v=24.4';
import { renderTutorialHint } from '../core/tutorial.js?v=24.4';
import { MONSTERS, starMult, starStr } from '../data/monsters.js?v=24.4';
import { MUTATIONS, EVOLVED_TITLES, getMonsterLevelMult, getMutationsForChapter, getMaxMutationSlots } from '../data/evolution.js?v=24.4';
import { SFX } from '../core/audio.js?v=24.4';
import { ICONS } from './icons.js?v=24.4';
import { getChapter, getNextChapter, listChapters } from '../data/chapters/index.js?v=24.4';
import { showEndingCinema, closeEndingCinema } from './endingCinema.js?v=24.4';
import { shouldOfferForbidden, drawForbiddenMutation } from '../data/forbidden.js?v=24.4';
import { hasEquippedTitle, getEquippedTitleIds, TITLE_MAP } from '../data/titles.js?v=24.4';
import { getLoopConfig } from '../data/reincarnation.js?v=24.4';

export const el = {
  hudBrand: document.getElementById('hudBrand'),
  hudStage: document.getElementById('hudStage'),
  hudLoopPill: document.getElementById('hudLoopPill'),
  enemyEmberBar: document.getElementById('enemyEmberBar'),
  hudRound: document.getElementById('hudRound'),
  btnHome: document.getElementById('btnHome'),
  btnHomeSound: document.getElementById('btnHomeSound'),
  btnHomeHelp: document.getElementById('btnHomeHelp'),
  btnHomeFullscreen: document.getElementById('btnHomeFullscreen'),
  btnTutSkip: document.getElementById('btnTutSkip'),
  btnResetTutorial: document.getElementById('btnResetTutorial'),
  btnFullscreen: document.getElementById('btnFullscreen'),
  btnSound: document.getElementById('btnSound'),
  btnHelp: document.getElementById('btnHelp'),
  avEnemy: document.getElementById('avEnemy'),
  enemyName: document.getElementById('enemyName'),
  enemySub: document.getElementById('enemySub'),
  enemyHpBanner: document.getElementById('enemyHpBanner'),
  enemyHpTrail: document.getElementById('enemyHpTrail'),
  enemyHpTxt: document.getElementById('enemyHpTxt'),
  enemyHpFill: document.getElementById('enemyHpFill'),
  enemyBubble: document.getElementById('enemyBubble'),
  avPlayer: document.getElementById('avPlayer'),
  playerSub: document.getElementById('playerSub'),
  playerHpBanner: document.getElementById('playerHpBanner'),
  playerHpTrail: document.getElementById('playerHpTrail'),
  playerHpTxt: document.getElementById('playerHpTxt'),
  playerHpFill: document.getElementById('playerHpFill'),
  stageWrap: document.getElementById('stageWrap'),
  canvas: document.getElementById('gameCanvas'),
  oddsPill: document.getElementById('oddsPill'),
  affixBar: document.getElementById('affixBar'),
  btnBlindEject: document.getElementById('btnBlindEject'),
  btnOldGod: document.getElementById('btnOldGod'),
  btnSoulLink: document.getElementById('btnSoulLink'),
  ammoTxt: document.getElementById('ammoTxt'),
  pctTxt: document.getElementById('pctTxt'),
  rosterGrid: document.getElementById('rosterGrid'),
  streakTxt: document.getElementById('streakTxt'),
  rosterModal: document.getElementById('rosterModal'),
  btnPeekRoster: document.getElementById('btnPeekRoster'),
  btnCloseRoster: document.getElementById('btnCloseRoster'),
  rosterDetail: document.getElementById('rosterDetail'),
  emberMiniWrap: document.getElementById('emberMiniWrap'),
  miniEmberOrb: document.getElementById('miniEmberOrb'),
  allInOrbBg: document.getElementById('allInOrbBg'),
  emberStatus: document.getElementById('emberStatus'),
  btnAllIn: document.getElementById('btnAllIn'),
  allInIco: document.getElementById('allInIco'),
  allInTxt: document.getElementById('allInTxt'),
  logBar: document.getElementById('logBar'),
  statusBanner: document.getElementById('statusBanner'),
  btnCenterTrigger: document.getElementById('btnCenterTrigger'),
  centerMain: document.getElementById('centerMain'),
  centerSub: document.getElementById('centerSub'),
  dockChambers: document.getElementById('dockChambers'),
  btnRightAction: document.getElementById('btnRightAction'),
  rightIco: document.getElementById('rightIco'),
  rightTxt: document.getElementById('rightTxt'),
  overlay: document.getElementById('overlay'),
  ovTag: document.getElementById('ovTag'),
  ovTitle: document.getElementById('ovTitle'),
  ovSub: document.getElementById('ovSub'),
  rewardList: document.getElementById('rewardList'),
  ovBtn: document.getElementById('ovBtn'),
  ovBtn2: document.getElementById('ovBtn2'),
  cmdModal: document.getElementById('cmdModal'),
  cmdList: document.getElementById('cmdList'),
  btnCloseCmd: document.getElementById('btnCloseCmd'),
  helpModal: document.getElementById('helpModal'),
  btnCloseHelp: document.getElementById('btnCloseHelp')
};

let bubbleTimer = null;
let toastTimer = null;
let lastEmberCount = 0;
let emberSurgeTimer = null;
let bannerTimer = null;
let typeTimer = null;
let typeSkipFn = null;

function stopTypewriter() {
  if (typeTimer) {
    clearTimeout(typeTimer);
    typeTimer = null;
  }
  typeSkipFn = null;
  el.overlay.onclick = null;
}

function clearStoryBg() {
  el.overlay.classList.remove('story-mode');
  el.overlay.classList.remove('dialogue-mode');
  el.overlay.classList.remove('altar-mode');
  el.overlay.classList.remove('gameover-mode');
  el.overlay.classList.remove('event-mode');
  el.overlay.classList.remove('chapter-clear-mode');
  const ccRoot = el.overlay.querySelector('.cc-root');
  if (ccRoot) ccRoot.remove();
  el.overlay.style.removeProperty('--story-bg');
  el.ovTitle.style.color = '';
  el.ovSub.innerHTML = '';
  const bgLayer = el.overlay.querySelector('.story-bg-layer');
  if (bgLayer) bgLayer.remove();
  const skipHint = el.overlay.querySelector('.story-skip-hint');
  if (skipHint) skipHint.remove();
  const dlgRoot = el.overlay.querySelector('.dlg-root');
  if (dlgRoot) dlgRoot.remove();
}

/** 觸發式極簡狀態橫幅（不常駐介面，觸發連開獎勵／三連生還／50% 命運反殺時才跳出） */
export function showStatusBanner(title, desc = '', tone = 'gold', duration = 1550) {
  if (!el.statusBanner || !title) return;
  hideEnemyBubble();
  if (el.logBar) {
    clearTimeout(toastTimer);
    el.logBar.classList.remove('show');
    el.logBar.classList.add('hidden');
  }
  // v24.2 單行極簡戰報條：只顯示精簡標題、不堆疊長篇說明文，徹底清空戰場視野
  const compactDur = Math.min(1650, Math.max(950, duration));
  el.statusBanner.className = `status-banner show tone-${tone}`;
  el.statusBanner.innerHTML = `<div class="sb-title">${title}</div>`;
  clearTimeout(bannerTimer);
  bannerTimer = setTimeout(() => {
    if (!el.statusBanner) return;
    el.statusBanner.classList.remove('show');
    el.statusBanner.classList.add('hidden');
  }, compactDur);
}

export function setLog(msg, duration = 2300) {
  if (!el.logBar || !msg || state.shotSeq) return;
  if (el.statusBanner && el.statusBanner.classList.contains('show')) {
    clearTimeout(bannerTimer);
    el.statusBanner.classList.remove('show');
    el.statusBanner.classList.add('hidden');
  }
  const bubbleShown = el.enemyBubble && !el.enemyBubble.classList.contains('hidden');
  el.logBar.classList.toggle('below-bubble', Boolean(bubbleShown));
  el.logBar.textContent = msg;
  el.logBar.classList.remove('hidden');
  el.logBar.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    el.logBar.classList.remove('show');
    el.logBar.classList.add('hidden');
  }, duration);
}

export function showEnemyBubble(text, duration = 2600) {
  if (!text) return;
  if (el.statusBanner && el.statusBanner.classList.contains('show')) return;
  el.enemyBubble.textContent = text;
  el.enemyBubble.classList.remove('hidden');
  if (el.logBar && el.logBar.classList.contains('show')) {
    el.logBar.classList.add('below-bubble');
  }
  clearTimeout(bubbleTimer);
  bubbleTimer = setTimeout(() => {
    el.enemyBubble.classList.add('hidden');
    if (el.logBar) el.logBar.classList.remove('below-bubble');
  }, duration);
}

export function hideEnemyBubble() {
  clearTimeout(bubbleTimer);
  el.enemyBubble.classList.add('hidden');
  if (el.logBar) el.logBar.classList.remove('below-bubble');
}

export function hideOverlay() {
  closeEndingCinema();
  stopTypewriter();
  clearStoryBg();
  if (el.rewardList) {
    el.rewardList.innerHTML = '';
    el.rewardList.classList.add('hidden');
  }
  el.overlay.classList.remove('show');
}

export function showCommandPicker(commands, onPick) {
  el.cmdList.innerHTML = '';
  commands.forEach(cmd => {
    const usable = cmd.canUse ? cmd.canUse() : true;
    const btn = document.createElement('button');
    btn.className = 'cmd-card';
    btn.disabled = !usable;
    btn.innerHTML = `
      <div class="cmd-card-top">
        <span class="cmd-card-title">${cmd.icon} ${cmd.name}</span>
        <span class="cmd-card-tag">${usable ? cmd.tag : '場上條件未滿足'}</span>
      </div>
      <div class="cmd-card-desc">${cmd.desc}</div>
    `;
    btn.addEventListener('click', () => {
      if (!usable) return;
      onPick(cmd);
    });
    el.cmdList.appendChild(btn);
  });
  el.cmdModal.classList.add('open');
}

export function closeCommandPicker() {
  el.cmdModal.classList.remove('open');
}

/** 統一的 AVG 選單對話式舞台引擎（v8.4）：支援主線對戲＋玩家態度選單、戰間詭異賭局事件、半身立繪聚焦與通透線框按鈕 */
function renderDialogueScene(config) {
  stopTypewriter();
  clearStoryBg();

  const {
    tag = '',
    title = '',
    bg = '',
    beats = [],
    choices = [],
    isEvent = false,
    isReplay = false,
    settlementNote = '',
    btnText = '繼續',
    onContinue = () => {},
    btn2Text = null,
    onBtn2 = null
  } = config;

  el.overlay.classList.add('dialogue-mode');
  if (bg) {
    const bgLayer = document.createElement('div');
    bgLayer.className = 'story-bg-layer dlg-bg-layer';
    bgLayer.style.backgroundImage = `url('${bg}')`;
    el.overlay.insertBefore(bgLayer, el.overlay.firstChild);
  }

  // 隱藏舊版容器元素，改由 .dlg-root 全權接管
  el.ovTag.classList.add('hidden');
  el.ovTitle.textContent = '';
  el.ovSub.innerHTML = '';
  el.rewardList.classList.add('hidden');
  el.ovBtn.classList.add('hidden');
  el.ovBtn2.classList.add('hidden');

  const root = document.createElement('div');
  root.className = 'dlg-root';

  // 頂部極簡章節標頭 ＋ 右上「略過 ›」
  const topBar = document.createElement('div');
  topBar.className = 'dlg-top';
  const headText = [tag, title].filter(Boolean).join(' · ');
  topBar.innerHTML = `<div class="dlg-chapter-line">${headText}</div>`;
  const skipBtn = document.createElement('button');
  skipBtn.className = 'dlg-skip-btn';
  skipBtn.textContent = choices.length > 0 ? '跳至選項 ›' : '略過 ›';
  topBar.appendChild(skipBtn);
  root.appendChild(topBar);

  // 上半部 60% 半身立繪舞台（左：對手/NPC，右：主角）
  const stage = document.createElement('div');
  stage.className = 'dlg-stage';
  const leftWrap = document.createElement('div');
  leftWrap.className = 'dlg-portrait left hidden';
  const leftImg = document.createElement('img');
  leftImg.alt = '';
  leftWrap.appendChild(leftImg);

  const rightWrap = document.createElement('div');
  rightWrap.className = 'dlg-portrait right hidden';
  const rightImg = document.createElement('img');
  rightImg.alt = '';
  rightWrap.appendChild(rightImg);

  stage.appendChild(leftWrap);
  stage.appendChild(rightWrap);
  root.appendChild(stage);

  // 底部無框暗角漸層對話區
  const panel = document.createElement('div');
  panel.className = 'dlg-panel';

  const fxBanner = document.createElement('div');
  fxBanner.className = 'dlg-fx-pill hidden';
  panel.appendChild(fxBanner);

  const speakerRow = document.createElement('div');
  speakerRow.className = 'dlg-speaker hidden';
  panel.appendChild(speakerRow);

  const textBox = document.createElement('div');
  textBox.className = 'dlg-text';
  panel.appendChild(textBox);

  const nextHint = document.createElement('div');
  nextHint.className = 'dlg-next-hint hidden';
  nextHint.textContent = '點擊繼續 ▾';
  panel.appendChild(nextHint);

  const choiceList = document.createElement('div');
  choiceList.className = 'dlg-choices hidden';
  panel.appendChild(choiceList);

  const settlementEl = document.createElement('div');
  settlementEl.className = 'dlg-settlement hidden';
  if (settlementNote) settlementEl.textContent = settlementNote;
  panel.appendChild(settlementEl);

  const actionRow = document.createElement('div');
  actionRow.className = 'dlg-actions hidden';
  panel.appendChild(actionRow);

  root.appendChild(panel);
  el.overlay.appendChild(root);

  let activeQueue = [...beats];
  let beatIdx = 0;
  let phase = 'BEATS'; // 'BEATS' | 'CHOICES' | 'REPLY' | 'DONE'
  let typing = false;
  let beatFinishedAt = 0;
  let fullCurrentText = '';
  let textNode = null;
  let cursorEl = null;

  const updatePortraits = (beat) => {
    const side = beat.side || 'narrator';
    if (beat.portrait) {
      if (side === 'right') {
        if (rightImg.getAttribute('src') !== beat.portrait) rightImg.src = beat.portrait;
        rightWrap.classList.remove('hidden');
      } else if (side === 'left') {
        if (leftImg.getAttribute('src') !== beat.portrait) leftImg.src = beat.portrait;
        leftWrap.classList.remove('hidden');
      }
    }
    leftWrap.classList.toggle('active', side === 'left');
    leftWrap.classList.toggle('dim', side !== 'left');
    rightWrap.classList.toggle('active', side === 'right');
    rightWrap.classList.toggle('dim', side !== 'right');
  };

  const showFinalActions = () => {
    phase = 'DONE';
    skipBtn.classList.add('hidden');
    nextHint.classList.add('hidden');
    choiceList.classList.add('hidden');
    if (settlementNote) settlementEl.classList.remove('hidden');

    actionRow.innerHTML = '';
    const mainBtn = document.createElement('button');
    mainBtn.className = 'dlg-ghost-btn primary';
    mainBtn.textContent = btnText || '繼續';
    mainBtn.onclick = (e) => {
      e.stopPropagation();
      SFX.click();
      onContinue();
    };
    actionRow.appendChild(mainBtn);

    if (btn2Text && onBtn2) {
      const subBtn = document.createElement('button');
      subBtn.className = 'dlg-ghost-btn secondary';
      subBtn.textContent = btn2Text;
      subBtn.onclick = (e) => {
        e.stopPropagation();
        SFX.click();
        onBtn2();
      };
      actionRow.appendChild(subBtn);
    }
    actionRow.classList.remove('hidden');
  };

  const showChoices = () => {
    phase = 'CHOICES';
    nextHint.classList.add('hidden');
    skipBtn.classList.add('hidden');
    choiceList.innerHTML = '';

    choices.forEach((ch) => {
      const allowed = !ch.canPick || ch.canPick();
      const btn = document.createElement('button');
      btn.className = `dlg-choice-btn ${isEvent ? 'is-event' : ''}`;
      btn.disabled = !allowed;

      if (isEvent) {
        btn.innerHTML = `
          <span class="dlg-ch-label">${ch.label}</span>
          <span class="dlg-ch-meta">
            <span class="dlg-ch-gain">✨ ${ch.gain}</span>
            <span class="dlg-ch-cost ${ch.cost === '無代價' ? 'safe' : ''}">${ch.cost === '無代價' ? '無代價' : `⚠️ ${ch.cost}`}</span>
          </span>
        `;
      } else {
        const soulSvg = `<svg class="inline-soul-ico" viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v10M9 10l3-3 3 3M9 14l3 3 3-3"/></svg>`;
        const formattedTag = ch.rewardTag ? String(ch.rewardTag).replace(/🕯️?/g, soulSvg) : '';
        const rewardHtml = (!isReplay && formattedTag)
          ? `<span class="dlg-ch-reward">${formattedTag}</span>`
          : '';
        btn.innerHTML = `
          <span class="dlg-ch-label">${ch.label}</span>
          ${rewardHtml}
        `;
      }

      btn.onclick = (e) => {
        e.stopPropagation();
        if (!allowed) return;
        SFX.cast();
        choiceList.classList.add('hidden');

        if (isEvent) {
          const hpBeforeEv = state.playerHp;
          const outcome = ch.execute ? ch.execute() : '';
          const evHealed = Math.max(0, state.playerHp - hpBeforeEv);
          if (evHealed > 0) state.lastEventHeal = (state.lastEventHeal || 0) + evHealed;
          updateUI();
          speakerRow.classList.add('hidden');
          textBox.className = 'dlg-text is-outcome';
          textBox.textContent = outcome;
          showFinalActions();
          return;
        }

        // 主線回應：發放輕量態度獎勵（回顧模式不發放）
        if (!isReplay && ch.effect) {
          const fxMsg = ch.effect();
          updateUI();
          if (fxMsg) {
            fxBanner.textContent = `✨ ${fxMsg}`;
            fxBanner.classList.remove('hidden');
          }
        }

        if (ch.reply && ch.reply.length > 0) {
          phase = 'REPLY';
          activeQueue = [...ch.reply];
          beatIdx = 0;
          playCurrentBeat();
        } else {
          showFinalActions();
        }
      };
      choiceList.appendChild(btn);
    });

    choiceList.classList.remove('hidden');
  };

  const finishTyping = () => {
    if (!typing) return;
    stopTypewriter();
    typing = false;
    beatFinishedAt = performance.now();
    if (textNode) textNode.nodeValue = fullCurrentText;
    if (cursorEl) cursorEl.remove();

    const isLast = beatIdx >= activeQueue.length - 1;
    if (phase === 'BEATS' && isLast && choices.length > 0) {
      showChoices();
    } else if ((phase === 'BEATS' || phase === 'REPLY') && isLast) {
      showFinalActions();
    } else {
      nextHint.classList.remove('hidden');
    }
  };

  const playCurrentBeat = () => {
    stopTypewriter();
    const beat = activeQueue[beatIdx];
    if (!beat) {
      if (phase === 'BEATS' && choices.length > 0) showChoices();
      else showFinalActions();
      return;
    }

    updatePortraits(beat);
    const isNarrator = !beat.speaker || beat.side === 'narrator';
    if (isNarrator) {
      speakerRow.classList.add('hidden');
    } else {
      speakerRow.textContent = beat.speaker;
      speakerRow.className = `dlg-speaker ${beat.side === 'right' ? 'right' : 'left'}`;
    }

    nextHint.classList.add('hidden');
    textBox.className = `dlg-text ${isNarrator ? 'is-narrator' : ''}`;
    fullCurrentText = beat.text || '';
    textNode = document.createTextNode('');
    cursorEl = document.createElement('span');
    cursorEl.className = 'type-cursor';
    cursorEl.textContent = '▌';
    textBox.innerHTML = '';
    textBox.appendChild(textNode);
    textBox.appendChild(cursorEl);

    typing = true;
    let charIdx = 0;
    const step = () => {
      if (charIdx >= fullCurrentText.length) {
        finishTyping();
        return;
      }
      const ch = fullCurrentText[charIdx];
      charIdx += 1;
      textNode.nodeValue = fullCurrentText.slice(0, charIdx);
      if (charIdx % 3 === 1 && ch.trim() && SFX.typeTick) SFX.typeTick();
      const isPause = '。！？…\n'.includes(ch);
      const delay = isPause ? 120 : (ch === '，' || ch === '、' || ch === '：' ? 75 : 28);
      typeTimer = setTimeout(step, delay);
    };
    typeTimer = setTimeout(step, 30);
  };

  const handleAdvance = () => {
    if (phase === 'CHOICES' || phase === 'DONE') return;
    if (typing) {
      finishTyping();
      return;
    }
    if (performance.now() - beatFinishedAt < 240) return;
    beatIdx += 1;
    if (beatIdx < activeQueue.length) {
      SFX.click();
      playCurrentBeat();
    } else if (phase === 'BEATS' && choices.length > 0) {
      showChoices();
    } else {
      showFinalActions();
    }
  };

  root.onclick = () => handleAdvance();
  skipBtn.onclick = (e) => {
    e.stopPropagation();
    SFX.click();
    stopTypewriter();
    typing = false;
    if (phase === 'BEATS' && choices.length > 0) {
      // 直接顯示最後一拍全文並展開選項
      beatIdx = Math.max(0, activeQueue.length - 1);
      const lastBeat = activeQueue[beatIdx];
      if (lastBeat) {
        updatePortraits(lastBeat);
        const isNarrator = !lastBeat.speaker || lastBeat.side === 'narrator';
        if (isNarrator) speakerRow.classList.add('hidden');
        else {
          speakerRow.textContent = lastBeat.speaker;
          speakerRow.className = `dlg-speaker ${lastBeat.side === 'right' ? 'right' : 'left'}`;
        }
        textBox.className = `dlg-text ${isNarrator ? 'is-narrator' : ''}`;
        textBox.textContent = lastBeat.text || '';
      }
      showChoices();
    } else {
      onContinue();
    }
  };

  el.overlay.classList.add('show');
  if (activeQueue.length > 0) {
    playCurrentBeat();
  } else if (choices.length > 0) {
    showChoices();
  } else {
    showFinalActions();
  }
}

export function showStoryCard(scene, onContinue, btn2Text = null, onBtn2 = null, opts = {}) {
  if (scene && scene.id === 'ch5_ending') {
    showEndingCinema(scene, onContinue, opts);
    return;
  }
  const beats = Array.isArray(scene.beats) && scene.beats.length > 0
    ? scene.beats
    : [{ side: 'narrator', text: scene.body || '' }];

  renderDialogueScene({
    tag: scene.tag || '',
    title: scene.title || '',
    bg: scene.bg || '',
    beats,
    choices: Array.isArray(scene.choices) ? scene.choices : [],
    isEvent: false,
    isReplay: Boolean(opts.isReplay),
    settlementNote: scene.settlementNote || '',
    btnText: scene.btn || '繼續',
    onContinue,
    btn2Text,
    onBtn2
  });
}

/** 戰間「2 選 1 詭異賭局事件」：共用同一套 AVG 半身立繪對話舞台 */
export function showNarrativeEvent(ev, onContinue) {
  if (!ev) { onContinue(); return; }
  const beats = Array.isArray(ev.beats) && ev.beats.length > 0
    ? ev.beats
    : [{ side: 'left', speaker: ev.speaker || ev.title, portrait: ev.portrait || '', text: ev.prompt || '' }];

  renderDialogueScene({
    tag: ev.tag || '',
    title: ev.title || '',
    bg: ev.bg || getChapter(state.chapter).eventBg,
    beats,
    choices: Array.isArray(ev.choices) ? ev.choices : [],
    isEvent: true,
    isReplay: false,
    btnText: '前往深淵祭壇',
    onContinue
  });
}

/** 戰後「祭壇恩賜」：3 張並排直立式古神塔羅卡 ＋ 透明線框輔助鈕（v8.3） */
export function showRosterUpgrade(onNextStage, rerollsLeft = null, washNotice = null, washOpen = false) {
  stopTypewriter();
  clearStoryBg();
  // 祭壇開啟時強制暫停所有戰鬥／輪盤／AI 計時，直到玩家完成選擇
  state.phase = 'REWARD';
  state.busy = false;
  state.shotSeq = null;
  state.pendingCounterShot = null;
  state.activeAnim = null;
  state.battleQueue = [];
  state.aiTimer = 0;

  let altarPicked = false;
  const finishAltar = () => {
    if (altarPicked) return;
    altarPicked = true;
    hideOverlay();
    if (onNextStage) onNextStage();
  };

  const titleBonusReroll = hasEquippedTitle(state.meta, 'loop_walker') ? 1 : 0;
  const remRerolls = rerollsLeft === null ? ((state.meta.talents.reroll_eye || 0) + titleBonusReroll) : rerollsLeft;

  el.overlay.classList.add('altar-mode');
  const bgLayer = document.createElement('div');
  bgLayer.className = 'story-bg-layer altar-bg-layer';
  bgLayer.style.backgroundImage = "url('assets/bg/altar_evolve_bg.jpg')";
  el.overlay.insertBefore(bgLayer, el.overlay.firstChild);

  el.ovTag.textContent = '';
  el.ovTag.classList.add('hidden');
  el.ovTitle.textContent = '祭 壇 恩 賜';
  el.ovTitle.style.color = '#fde68a';
  const wh = state.lastWinHeal;
  const evH = state.lastEventHeal || 0;
  const evSuffix = evH > 0 ? ` · 事件 +${evH} HP` : '';
  const healTag = wh && wh.healed > 0
    ? `<span class="altar-heal-badge">💚 勝利 +${wh.healed}${evSuffix}（現 ${state.playerHp}/${state.playerMaxHp}）</span>`
    : `<span class="altar-heal-badge">💚 ${evH > 0 ? `事件 +${evH} HP · ` : ''}勝利回復（現 ${state.playerHp}/${state.playerMaxHp}）</span>`;
  el.ovSub.innerHTML = `<div class="altar-sub-line">擊敗 ${state.stageSpec.name}${healTag}</div>`;
  el.ovBtn.classList.add('hidden');
  el.ovBtn2.classList.add('hidden');
  el.rewardList.classList.remove('hidden');
  el.rewardList.innerHTML = '';

  const tierLabels = ['第1槍', '第2槍', '第3槍'];
  const chapterMuts = getMutationsForChapter(state.chapter);
  const usedMutIds = new Set();
  let offeredCh2Mut = false;

  const tarotGrid = document.createElement('div');
  tarotGrid.className = 'tarot-grid';

  // v21.0 金框「禁忌異變」稀缺檢定（整輪最多出現一次，亮出後跳過或重骰即永久消失）
  let forbiddenSlotIdx = -1;
  let forbiddenMut = null;
  const forbBonus = hasEquippedTitle(state.meta, 'forbidden_pact') ? 0.12 : 0;
  const forbGuaranteed = (state.meta.loop || 0) >= 2;
  if (shouldOfferForbidden(state.stage, state.runForbiddenOffered, forbBonus, forbGuaranteed)) {
    const eligibleIndices = [];
    state.roster.forEach((cur, idx) => {
      const mList = cur.mutations || [];
      if (mList.length < getMaxMutationSlots(cur.star)) eligibleIndices.push(idx);
    });
    if (eligibleIndices.length > 0) {
      const pickedIdx = eligibleIndices[Math.floor(Math.random() * eligibleIndices.length)];
      const owned = state.roster[pickedIdx].mutations || [];
      const cand = drawForbiddenMutation(owned);
      if (cand) {
        forbiddenSlotIdx = pickedIdx;
        forbiddenMut = cand;
        state.runForbiddenOffered = true;
      }
    }
  }

  state.roster.forEach((cur, tIdx) => {
    const def = MONSTERS[cur.id];
    cur.mutations = cur.mutations || [];
    const maxSlots = getMaxMutationSlots(cur.star);
    const availMuts = chapterMuts.filter(m => !cur.mutations.includes(m.id) && !usedMutIds.has(m.id));
    const offerMutation = cur.mutations.length < maxSlots && availMuts.length > 0 && (cur.star >= 3 || tIdx < 2 || Math.random() < 0.65);

    // 極簡 3 顆槽位小點（已裝紫點 / 空槽空心 / 3★鎖）
    const slotDots = [];
    for (let s = 0; s < 3; s++) {
      if (s < cur.mutations.length) {
        slotDots.push('<span class="tc-dot filled" title="已裝異變"></span>');
      } else if (s < maxSlots) {
        slotDots.push('<span class="tc-dot empty" title="空異變槽"></span>');
      } else {
        slotDots.push('<span class="tc-dot locked" title="3★解鎖第3格">🔒</span>');
      }
    }
    const dotsHtml = `<div class="tc-dots">${slotDots.join('')}</div>`;

    const card = document.createElement('button');

    if (tIdx === forbiddenSlotIdx && forbiddenMut) {
      const fMut = forbiddenMut;
      card.className = 'tarot-card mut-card forbidden-card';
      card.innerHTML = `
        <div class="tc-forb-ribbon">禁忌 · 僅此一次</div>
        <div class="tc-who">
          <span class="tc-tier">${tierLabels[tIdx]}</span>
          <span class="tc-mon">${def.name}</span>
        </div>
        <div class="tc-art forbidden-art">
          <div class="tc-forb-glyph">${fMut.icon}</div>
          <img class="tc-mon-badge" src="${def.parts.head}" alt="${def.name}" onerror="this.style.display='none';" />
        </div>
        <div class="tc-title forbidden-title">${fMut.name}</div>
        <div class="tc-desc">${fMut.desc}</div>
        <div class="tc-forb-cost">${fMut.costDesc}</div>
        ${dotsHtml}
      `;
      card.addEventListener('click', () => {
        if (altarPicked) return;
        cur.mutations.push(fMut.id);
        state.runForbiddenEquipped = true;
        recordCareerMutation(fMut.id);
        if (fMut.onEquipPenalty?.maxHpDelta) {
          state.playerMaxHp = Math.max(40, state.playerMaxHp + fMut.onEquipPenalty.maxHpDelta);
          state.playerHp = Math.min(state.playerHp, state.playerMaxHp);
        }
        SFX.finisher();
        finishAltar();
      });
    } else if (offerMutation) {
      let pool = availMuts;
      if (state.chapter === 2 && !offeredCh2Mut) {
        const ch2Avail = availMuts.filter(m => m.chapterOnly === 2);
        if (ch2Avail.length > 0 && Math.random() < 0.72) {
          pool = ch2Avail;
          offeredCh2Mut = true;
        }
      }
      const mut = pool[Math.floor(Math.random() * pool.length)];
      if (mut.chapterOnly === 2) offeredCh2Mut = true;
      usedMutIds.add(mut.id);
      const isCh2Mut = mut.chapterOnly === 2;
      card.className = `tarot-card mut-card ${isCh2Mut ? 'ch2-card' : ''}`;
      card.innerHTML = `
        <div class="tc-who">
          <span class="tc-tier">${tierLabels[tIdx]}</span>
          <span class="tc-mon">${def.name}</span>
        </div>
        <div class="tc-art">
          <img class="tc-img" src="${mut.img}" alt="${mut.name}" onerror="this.style.display='none';this.nextElementSibling.style.display='flex';" />
          <div class="tc-img-fallback" style="display:none;align-items:center;justify-content:center;width:100%;height:100%;font-size:28px;background:radial-gradient(circle,#1e293b,#0b0f1c);">${mut.icon || '⚙️'}</div>
          <img class="tc-mon-badge" src="${def.parts.head}" alt="${def.name}" onerror="this.style.display='none';" />
        </div>
        <div class="tc-title">${mut.name}</div>
        <div class="tc-desc">${mut.shortDesc || mut.desc}</div>
        ${dotsHtml}
      `;
      card.addEventListener('click', () => {
        if (altarPicked) return;
        cur.mutations.push(mut.id);
        recordCareerMutation(mut.id);
        SFX.upgrade();
        finishAltar();
      });
    } else {
      const nextStar = cur.star + 1;
      const lvMult = getMonsterLevelMult(state.meta.monLevels[cur.id] || 1);
      const m = starMult(nextStar) * lvMult;
      const isCrown = nextStar === 3;
      card.className = `tarot-card star-card ${isCrown ? 'crown-card' : ''}`;
      card.innerHTML = `
        <div class="tc-who">
          <span class="tc-tier">${tierLabels[tIdx]}</span>
          <span class="tc-mon">${def.name}</span>
        </div>
        <div class="tc-art star">
          <img class="tc-img star" src="${def.parts.head}" alt="${def.name}" onerror="this.style.display='none';this.nextElementSibling.style.display='flex';" />
          <div class="tc-img-fallback" style="display:none;align-items:center;justify-content:center;width:100%;height:100%;font-size:28px;background:radial-gradient(circle,#2e1065,#0b0f1c);">${def.icon || '⭐'}</div>
          <span class="tc-star-badge">${isCrown ? '👑3★' : `★${nextStar}`}</span>
        </div>
        <div class="tc-title">${isCrown ? '古神覺醒' : `升至 ${nextStar}★`}</div>
        <div class="tc-desc">攻${Math.round(def.atk * m)} 血${Math.round(def.hp * m)}${isCrown ? ' · 開第3槽' : ''}</div>
        ${dotsHtml}
      `;
      card.addEventListener('click', () => {
        if (altarPicked) return;
        cur.star = nextStar;
        SFX.upgrade();
        finishAltar();
      });
    }
    tarotGrid.appendChild(card);
  });

  el.rewardList.appendChild(tarotGrid);

  // 底部透明細線框輔助按鈕列
  const subRow = document.createElement('div');
  subRow.className = 'altar-ghost-row';

  const healBtn = document.createElement('button');
  healBtn.className = 'altar-ghost-btn heal';
  healBtn.textContent = '❤️ 血量上限 +20 並補滿';
  healBtn.addEventListener('click', () => {
    if (altarPicked) return;
    state.playerMaxHp += 20;
    state.playerHp = state.playerMaxHp;
    SFX.upgrade();
    finishAltar();
  });
  subRow.appendChild(healBtn);

  if (remRerolls > 0) {
    const rerollBtn = document.createElement('button');
    rerollBtn.className = 'altar-ghost-btn reroll';
    rerollBtn.textContent = `🎲 重骰 (${remRerolls})`;
    rerollBtn.addEventListener('click', () => {
      SFX.click();
      showRosterUpgrade(onNextStage, remRerolls - 1);
    });
    subRow.appendChild(rerollBtn);
  }

  el.rewardList.appendChild(subRow);

  // 🧪 鎮魂幣洗器官（有已裝器官才顯示，透明細線框收合）
  const hasAnyMut = state.roster.some(r => (r.mutations || []).length > 0);
  if (hasAnyMut) {
    const WASH_REROLL_COST = 15;
    const WASH_REMOVE_COST = 10;
    const washWrap = document.createElement('div');
    washWrap.className = 'wash-wrap';

    const toggleBtn = document.createElement('button');
    toggleBtn.className = `altar-ghost-btn wash-toggle-btn ${washOpen ? 'active' : ''}`;
    toggleBtn.textContent = washOpen
      ? `▲ 收起洗器官（🕯️ ${state.meta.souls}）`
      : `🧪 鎮魂幣洗器官（🕯️ ${state.meta.souls}）`;
    washWrap.appendChild(toggleBtn);

    const panel = document.createElement('div');
    panel.className = `wash-panel ${washOpen ? '' : 'hidden'}`;

    if (washNotice) {
      const note = document.createElement('div');
      note.className = 'wash-notice';
      note.textContent = washNotice;
      panel.appendChild(note);
    }

    state.roster.forEach((cur, tIdx) => {
      const equipped = cur.mutations || [];
      if (equipped.length === 0) return;
      const def = MONSTERS[cur.id];
      equipped.forEach((mid, mIdx) => {
        const mu = MUTATIONS[mid];
        if (!mu) return;
        const candidates = chapterMuts.filter(m => !equipped.includes(m.id));
        const row = document.createElement('div');
        row.className = 'wash-row';
        row.innerHTML = `
          <div class="wash-info">
            <img class="wash-ico" src="${mu.img}" alt="${mu.name}" />
            <div>
              <div class="wash-title">${tierLabels[tIdx]} ${def.name} · ${mu.name}</div>
              <div class="wash-desc">${mu.shortDesc || mu.desc}</div>
            </div>
          </div>
          <div class="wash-btns"></div>
        `;
        const btns = row.querySelector('.wash-btns');

        const btnWash = document.createElement('button');
        btnWash.className = 'wash-act-btn reroll';
        btnWash.disabled = state.meta.souls < WASH_REROLL_COST || candidates.length === 0;
        btnWash.textContent = `🎲 🕯️${WASH_REROLL_COST}`;
        btnWash.onclick = () => {
          if (state.meta.souls < WASH_REROLL_COST || candidates.length === 0) return;
          state.meta.souls -= WASH_REROLL_COST;
          const nextMut = candidates[Math.floor(Math.random() * candidates.length)];
          cur.mutations[mIdx] = nextMut.id;
          saveMeta();
          SFX.upgrade();
          updateUI();
          showRosterUpgrade(
            onNextStage,
            remRerolls,
            `✨ 已將 ${def.name} 的「${mu.name}」重洗為「${nextMut.name}」`,
            true
          );
        };
        btns.appendChild(btnWash);

        const btnDel = document.createElement('button');
        btnDel.className = 'wash-act-btn remove';
        btnDel.disabled = state.meta.souls < WASH_REMOVE_COST;
        btnDel.textContent = `✂️ 🕯️${WASH_REMOVE_COST}`;
        btnDel.onclick = () => {
          if (state.meta.souls < WASH_REMOVE_COST) return;
          state.meta.souls -= WASH_REMOVE_COST;
          cur.mutations.splice(mIdx, 1);
          saveMeta();
          SFX.click();
          updateUI();
          showRosterUpgrade(
            onNextStage,
            remRerolls,
            `✂️ 已摘除 ${def.name} 的「${mu.name}」`,
            true
          );
        };
        btns.appendChild(btnDel);

        panel.appendChild(row);
      });
    });

    toggleBtn.onclick = () => {
      SFX.click();
      const nowHidden = panel.classList.toggle('hidden');
      toggleBtn.classList.toggle('active', !nowHidden);
      toggleBtn.textContent = !nowHidden
        ? `▲ 收起洗器官（🕯️ ${state.meta.souls}）`
        : `🧪 鎮魂幣洗器官（🕯️ ${state.meta.souls}）`;
    };

    washWrap.appendChild(panel);
    el.rewardList.appendChild(washWrap);
  }

  el.overlay.classList.add('show');
}

export function showGameOver(onRestart, onOpenSanctum = null, payout = null) {
  stopTypewriter();
  clearStoryBg();

  el.overlay.classList.add('gameover-mode');
  const bgLayer = document.createElement('div');
  bgLayer.className = 'story-bg-layer gameover-bg-layer';
  bgLayer.style.backgroundImage = "url('assets/bg/gameover_bg.jpg')";
  el.overlay.insertBefore(bgLayer, el.overlay.firstChild);

  el.ovTag.textContent = '';
  el.ovTag.classList.add('hidden');
  el.ovTitle.textContent = '召 喚 師 殞 落';

  const epitaph = getChapter(state.chapter).epitaph;

  const earnedSouls = payout ? payout.total : 0;
  const totalSouls = state.meta.souls || 0;
  const payoutCardHtml = payout
    ? `<div class="go-payout-card">
        <div class="go-payout-row">
          <span class="go-payout-lbl">本場戰利品</span>
          <span class="go-payout-val">🕯️ +${earnedSouls} 鎮魂幣</span>
        </div>
        <div class="go-payout-sub">止步 第 ${state.stage} 戰 · 目前持有 ${totalSouls} 枚</div>
        <div class="go-payout-tip">💡 可回大廳「血脈」或「召喚獸」殿堂永久強化後再戰</div>
      </div>`
    : `<div class="go-meta-line">止步 第 ${state.stage} 戰</div>`;

  el.ovSub.innerHTML = `
    <div class="go-epitaph">${epitaph}</div>
    ${payoutCardHtml}
  `;
  el.rewardList.classList.add('hidden');

  const retryLabel = `🔄 重試第 ${state.stage} 戰`;
  el.ovBtn.textContent = retryLabel;
  el.ovBtn.classList.remove('hidden');
  el.ovBtn.disabled = true;
  el.ovBtn.classList.add('go-btn-locked');
  el.ovBtn.onclick = onRestart;

  if (onOpenSanctum) {
    el.ovBtn2.textContent = '🏠 回大廳強化再戰';
    el.ovBtn2.classList.remove('hidden');
    el.ovBtn2.disabled = true;
    el.ovBtn2.classList.add('go-btn-locked');
    el.ovBtn2.onclick = onOpenSanctum;
  } else {
    el.ovBtn2.classList.add('hidden');
  }
  el.overlay.classList.add('show');
  setTimeout(() => {
    el.ovBtn.disabled = false;
    el.ovBtn.classList.remove('go-btn-locked');
    if (onOpenSanctum) {
      el.ovBtn2.disabled = false;
      el.ovBtn2.classList.remove('go-btn-locked');
    }
  }, 600);
}

export function updateUI() {
  const curChCfg = getChapter(state.chapter);
  if (el.hudBrand) {
    el.hudBrand.innerHTML = `${ICONS[curChCfg.iconKey] || ICONS.star}<span>${curChCfg.shortName}</span>`;
  }
  const phoneEl = document.querySelector('.phone');
  if (phoneEl) {
    listChapters().forEach(c => {
      if (c.themeClass) phoneEl.classList.toggle(c.themeClass, state.chapter === c.id);
    });
  }
  el.hudStage.textContent = state.stage <= 6 ? `${state.stage}/6` : `無盡${state.stage}`;
  const loopCfg = getLoopConfig(state.meta.loop || 0);
  if (el.hudLoopPill) {
    if (loopCfg.loop >= 1) {
      el.hudLoopPill.textContent = loopCfg.shortBadge;
      el.hudLoopPill.classList.remove('hidden');
      if (!el.hudLoopPill.dataset.bound) {
        el.hudLoopPill.dataset.bound = '1';
        el.hudLoopPill.onclick = () => {
          SFX.click();
          showLoopRulesModal(state.meta.loop || 0);
        };
      }
    } else {
      el.hudLoopPill.classList.add('hidden');
    }
  }
  el.hudRound.textContent = `回合 ${state.roundNum}`;
  // 鎮魂幣改於主大廳 Home 顯示，戰鬥 HUD 右上角保持乾淨 Home 圖示

  if (state.stageSpec) {
    if (state.stageSpec.avatarImg) {
      if (el.avEnemy && el.avEnemy.dataset.src !== state.stageSpec.avatarImg) {
    el.avEnemy.dataset.src = state.stageSpec.avatarImg;
    el.avEnemy.innerHTML = `<img src="${state.stageSpec.avatarImg}" alt="${state.stageSpec.name}" decoding="async" />`;
  }
    } else {
      el.avEnemy.textContent = state.stageSpec.icon;
    }
    el.enemyName.textContent = state.stageSpec.name;
  }

  const enemyPct = Math.max(0, Math.min(100, (state.enemyHp / Math.max(1, state.enemyMaxHp)) * 100));
  const playerPct = Math.max(0, Math.min(100, (state.playerHp / Math.max(1, state.playerMaxHp)) * 100));
  el.enemyHpTxt.textContent = `${Math.ceil(state.enemyHp)} / ${state.enemyMaxHp}`;
  el.enemyHpFill.style.width = `${enemyPct}%`;
  if (el.enemyHpTrail) el.enemyHpTrail.style.width = `${enemyPct}%`;
  if (el.enemyEmberBar) {
    if (loopCfg.enemyEmbers) {
      el.enemyEmberBar.classList.remove('hidden');
      const ee = Math.max(0, Math.min(3, state.enemyEmbers || 0));
      const blk = Math.max(0, state.enemyBlockCharges || 0);
      const key = `${ee}_${blk}`;
      if (el.enemyEmberBar.dataset.key !== key) {
        el.enemyEmberBar.dataset.key = key;
        const dots = [0, 1, 2].map(i => `<span class="ee-dot ${i < ee ? 'lit' : ''}"></span>`).join('');
        const blkBadge = blk > 0 ? `<span class="ee-blk">🛡️ 格擋×${blk}</span>` : '';
        el.enemyEmberBar.innerHTML = `<span class="ee-lbl">敵方灰燼</span><span class="ee-dots">${dots}</span>${blkBadge}`;
      }
    } else {
      el.enemyEmberBar.classList.add('hidden');
    }
  }
  el.playerHpTxt.textContent = `${Math.ceil(state.playerHp)} / ${state.playerMaxHp}`;
  el.playerHpFill.style.width = `${playerPct}%`;
  if (el.playerHpTrail) el.playerHpTrail.style.width = `${playerPct}%`;

  const isPreBattle = state.phase === 'PRE_BATTLE';
  const myTurn = state.phase === 'ROULETTE' && state.turn === 'mine';
  const enemyTurn = state.phase === 'ROULETTE' && state.turn === 'enemy';
  const enemyLow = state.enemyHp > 0 && enemyPct <= 35;
  const playerLow = state.playerHp > 0 && playerPct <= 35;

  if (el.avPlayer) el.avPlayer.classList.toggle('active', myTurn || isPreBattle);
  if (el.avEnemy) {
    el.avEnemy.classList.toggle('active', enemyTurn);
    el.avEnemy.classList.toggle('panic', enemyLow);
  }
  if (el.enemyHpBanner) {
    el.enemyHpBanner.classList.toggle('active-turn', enemyTurn);
    el.enemyHpBanner.classList.toggle('panic', enemyLow);
  }
  if (el.playerHpBanner) {
    el.playerHpBanner.classList.toggle('active-turn', myTurn || isPreBattle);
    el.playerHpBanner.classList.toggle('danger', playerLow);
  }

  if (state.phase === 'BATTLE') {
    el.playerSub.textContent = '怪獸正面激戰中！';
    el.enemySub.textContent = '怪獸正面激戰中！';
  } else if (isPreBattle) {
    el.playerSub.textContent = state.embers >= 3 ? '👁️ 開戰前可施放古神禁術！' : '⚔️ 調整站位或點擊確認開戰';
    el.enemySub.textContent = '敵方陣容已定案，準備交鋒！';
  } else {
    el.playerSub.textContent = myTurn ? '🟢 輪到你試膛召喚！' : '等待對手行動…';
    el.enemySub.textContent = state.turn === 'enemy' ? '😈 正在轉膛試運…' : '盯著你手上的左輪…';
  }

  const remTotal = Math.max(0, 6 - state.chamberIdx);
  const remSlice = state.chambers ? state.chambers.slice(state.chamberIdx) : [];
  const remLive = remSlice.filter(x => x === 'live').length;
  const remTide = remSlice.filter(x => x === 'tide').length;
  const remBlank = Math.max(0, remTotal - remLive - remTide);
  const curIsTide = Boolean(state.chambers && state.chambers[state.chamberIdx] === 'tide');
  const pct = remTotal > 0 ? Math.round((remLive / remTotal) * 100) : 0;
  el.oddsPill.classList.toggle('hidden', state.phase !== 'ROULETTE');
  el.ammoTxt.textContent = remTide > 0
    ? `🔱 潮彈 ${remTide} ｜ 💥 實 ${remLive} ｜ ⚪ 空 ${remBlank}`
    : `💥 實彈 ${remLive} ｜ ⚪ 空彈 ${remBlank}`;
  el.pctTxt.textContent = `實彈率 ${pct}%`;
  el.pctTxt.className = `hidden pct ${pct >= 50 ? 'high' : pct >= 25 ? 'mid' : 'low'}`;

  if (state.altarAffix && state.phase !== 'BATTLE') {
    el.affixBar.classList.remove('hidden');
    el.affixBar.removeAttribute('title');
    el.affixBar.innerHTML = `${state.altarAffix.icon} ${state.altarAffix.name} <span class="affix-info-i">ⓘ</span>`;
    const showAffixDesc = () => setLog(`【環境規則】${state.altarAffix.icon} ${state.altarAffix.name}：${state.altarAffix.desc}`, 3400);
    el.affixBar.onclick = showAffixDesc;
    el.affixBar.onmouseenter = showAffixDesc;
  } else {
    el.affixBar.classList.add('hidden');
  }

  if (el.allInIco && !el.allInIco.innerHTML) el.allInIco.innerHTML = ICONS.crosshair;

  // 方案 D：依「當下實彈率」與「本輪連開數」決定下一發空彈召喚階級
  const liveProbNow = remTotal > 0 ? remLive / remTotal : 0;
  const probTierIdx = liveProbNow >= 0.5 ? 2 : (liveProbNow >= 0.35 ? 1 : 0);
  const nextTierIdx = Math.max(probTierIdx, Math.min(2, state.myShotsThisTurn));
  const tierShortNames = ['先鋒', '菁英', '王牌'];
  el.streakTxt.textContent = `本輪已開 ${state.myShotsThisTurn} 槍`;
  el.rosterGrid.innerHTML = '';
  const tNames = ['第1槍', '第2槍', '第3槍+'];
  state.roster.forEach((r, i) => {
    const def = MONSTERS[r.id];
    const lvMult = getMonsterLevelMult(state.meta.monLevels[r.id] || 1);
    const m = starMult(r.star) * lvMult;
    const isCrown = r.star >= 3;
    const dispName = isCrown && EVOLVED_TITLES[r.id] ? EVOLVED_TITLES[r.id] : def.name;
    const thumbHtml = def.parts?.head
      ? `<img class="tier-thumb" src="${def.parts.head}" alt="${def.name}" />`
      : `<span style="font-size:22px;">${def.icon}</span>`;
    const maxSlots = getMaxMutationSlots(r.star);
    const equipped = r.mutations || [];
    const slotElems = [];
    for (let s = 0; s < 3; s++) {
      if (s < equipped.length) {
        const mu = MUTATIONS[equipped[s]];
        slotElems.push(mu ? `<img class="tier-mut-ico" src="${mu.img}" title="${mu.name}：${mu.desc}" />` : '');
      } else if (s < maxSlots) {
        slotElems.push(`<span class="tier-mut-slot empty" title="空異變槽（${equipped.length}/${maxSlots}）"></span>`);
      } else {
        slotElems.push(`<span class="tier-mut-slot locked" title="升至 3★ 古神化即可解鎖第 3 格">🔒</span>`);
      }
    }
    const mutHtml = `<div class="tier-muts">${slotElems.join('')}</div>`;

    const card = document.createElement('div');
    card.className = `tier-card ${myTurn && i === nextTierIdx ? 'next-up' : ''} ${isCrown ? 'crowned' : ''}`;
    card.title = '點擊查看已裝配異變器官';
    card.innerHTML = `
      <span class="tier-tag">${tNames[i]}</span>
      <span class="tier-star">${isCrown ? '👑' : ''}${starStr(r.star)}</span>
      <div class="tier-thumb-wrap">${thumbHtml}</div>
      <div class="tier-name">${dispName}</div>
      <div class="tier-stat">攻${Math.round(def.atk * m)} 血${Math.round(def.hp * m)}</div>
      ${mutHtml}
    `;
    card.addEventListener('click', () => {
      const mutSummary = equipped.length > 0
        ? equipped.map(mid => MUTATIONS[mid] ? `${MUTATIONS[mid].icon}${MUTATIONS[mid].name}（${MUTATIONS[mid].desc}）` : '').join('｜')
        : '尚未裝配異變器官';
      const unlockHint = maxSlots < 3 ? '（升至 3★ 解鎖第 3 格）' : '（已解鎖 3 格上限）';
      const detailMsg = `🧬 ${tNames[i]}【${dispName}】槽位 ${equipped.length}/${maxSlots}${unlockHint}：${mutSummary}`;
      if (el.rosterDetail) el.rosterDetail.textContent = detailMsg;
      setLog(detailMsg);
    });
    el.rosterGrid.appendChild(card);
  });

  const inBurst = Boolean(state.isTripleBurst || state.tripleBurstLeft > 0 || state.pendingCounterShot);
  const guardLocked = performance.now() < (state.triggerGuardUntil || 0);
  const canAct = myTurn && !state.busy && !state.shotSeq && !inBurst && !guardLocked;
  const remTotalNow = Math.max(0, 6 - state.chamberIdx);
  const remLiveNow = state.chambers ? state.chambers.slice(state.chamberIdx).filter(c => c === 'live').length : 0;
  const remBlanksNow = Math.max(0, remTotalNow - remLiveNow);
  const canShootFoe = canAct && !isPreBattle && remTotalNow > 0;
  const shootFoeHot = canShootFoe && pct >= 50;

  const emberLv = Math.max(0, Math.min(3, state.embers || 0));
  if (el.emberMiniWrap) {
    const showMiniOrb = state.phase === 'ROULETTE';
    el.emberMiniWrap.classList.toggle('hidden-in-battle', !showMiniOrb);
  }
  if (el.miniEmberOrb) {
    el.miniEmberOrb.dataset.level = String(emberLv);
    el.miniEmberOrb.classList.toggle('ember-full', emberLv >= 3);
  }
  if (emberLv > lastEmberCount) {
    clearTimeout(emberSurgeTimer);
    if (el.miniEmberOrb) el.miniEmberOrb.classList.remove('ember-surge');
    if (el.btnAllIn) el.btnAllIn.classList.remove('ember-surge');
    requestAnimationFrame(() => {
      if (el.miniEmberOrb) el.miniEmberOrb.classList.add('ember-surge');
      if (el.btnAllIn) el.btnAllIn.classList.add('ember-surge');
    });
    emberSurgeTimer = setTimeout(() => {
      if (el.miniEmberOrb) el.miniEmberOrb.classList.remove('ember-surge');
      if (el.btnAllIn) el.btnAllIn.classList.remove('ember-surge');
    }, 680);
  }
  lastEmberCount = emberLv;

  if (el.emberStatus) {
    if (emberLv >= 3) {
      el.emberStatus.textContent = '3/3';
      el.emberStatus.classList.add('full');
    } else {
      el.emberStatus.textContent = `${emberLv}/3`;
      el.emberStatus.classList.remove('full');
    }
  }

  if (state.shotSeq && el.logBar) {
    clearTimeout(toastTimer);
    el.logBar.classList.remove('show');
    el.logBar.classList.add('hidden');
  }
  const newbieFirstShotLock = (state.chapter === 1 && state.stage === 1 && state.roundNum === 1 && state.myShotsThisTurn === 0 && !state.meta?.guidedSanctum);
  el.btnAllIn.classList.remove('mode-weakpoint-ready', 'mode-tide-ready', 'mode-ember-orb', 'ember-full');
  delete el.btnAllIn.dataset.level;

  const setLeftEmberOrb = (labelTxt, allowClick) => {
    el.btnAllIn.classList.remove('active', 'ready-hot', 'mode-tide-ready');
    el.btnAllIn.classList.add('mode-ember-orb');
    el.btnAllIn.classList.toggle('ember-full', emberLv >= 3);
    el.btnAllIn.dataset.level = String(emberLv);
    el.btnAllIn.disabled = !allowClick;
    if (el.allInIco) el.allInIco.textContent = '🔥';
    if (el.allInTxt) el.allInTxt.textContent = labelTxt;
  };

  const cBtn = el.btnCenterTrigger;
  const rBtn = el.btnRightAction;
  cBtn.classList.remove('mode-pull', 'mode-danger', 'mode-allin', 'mode-command', 'mode-fight', 'mode-snipe', 'mode-snipe-cancel', 'mode-passive', 'mode-enemy-fast', 'mode-tide');
  rBtn.classList.remove('mode-keep', 'mode-block-ready', 'mode-counter-ready');

  if (state.phase === 'FINISHING') {
    setLeftEmberOrb(`${emberLv}/3`, false);
    cBtn.disabled = true;
    rBtn.disabled = true;
    cBtn.classList.add('mode-passive');
    el.centerMain.textContent = state.stageEndPending?.outcome === 'win' ? '💀 終結' : '🩸 殞落';
    el.centerSub.textContent = '結算中…';
  } else if (state.phase === 'BATTLE') {
    const snipeActive = Boolean(state.snipe?.active);
    const snipeReady = isSnipeUnlocked() && state.embers >= 1;
    const blockReady = !snipeActive && !!(state.activeAnim && state.activeAnim.blockQte && state.activeAnim.blockQte.active);
    const isCounter = !!(blockReady && state.activeAnim.blockQte.isWeakpointCounter);
    setLeftEmberOrb(emberLv >= 3 ? '滿載 3/3' : `灰燼 ${emberLv}/3`, true);
    cBtn.disabled = !snipeActive && !snipeReady;
    rBtn.disabled = !blockReady;
    if (snipeActive) {
      cBtn.classList.add('mode-snipe-cancel');
      el.centerMain.textContent = '✖ 取消狙擊';
      el.centerSub.textContent = '點擊目標開火 · 不扣灰燼';
    } else if (snipeReady) {
      cBtn.classList.add('mode-snipe');
      el.centerMain.textContent = '🎯 狙擊';
      el.centerSub.textContent = `點此瞄準 · 灰燼×${emberLv}`;
    } else {
      cBtn.classList.add('mode-passive');
      if (isCounter) {
        el.centerMain.textContent = '⚡ 破綻彈反';
        el.centerSub.textContent = '按右鈕／下半場反傷';
      } else if (blockReady) {
        el.centerMain.textContent = '按右鈕／我方';
        el.centerSub.textContent = '🛡️ 精準格擋';
      } else {
        el.centerMain.textContent = '交鋒中';
        el.centerSub.textContent = isSnipeUnlocked() ? '彈反集氣可狙擊' : '右鈕格擋 · 破綻反傷';
      }
    }
    if (blockReady) {
      rBtn.classList.add('mode-block-ready');
      if (isCounter) {
        rBtn.classList.add('mode-counter-ready');
        if (el.rightIco) el.rightIco.textContent = '⚡';
        if (el.rightTxt) el.rightTxt.textContent = '破綻彈反';
      } else {
        if (el.rightIco) el.rightIco.textContent = '🛡️';
        if (el.rightTxt) el.rightTxt.textContent = '格擋';
      }
    } else {
      if (el.rightIco) el.rightIco.textContent = '⚔️';
      if (el.rightTxt) el.rightTxt.textContent = '交鋒';
    }
  } else if (isPreBattle) {
    const hasEmbers = state.embers >= 3;
    setLeftEmberOrb(hasEmbers ? '禁術滿載' : `灰燼 ${emberLv}/3`, true);
    cBtn.disabled = false;
    if (hasEmbers) {
      cBtn.classList.add('mode-command');
      el.centerMain.textContent = '👁️ 禁術';
      el.centerSub.textContent = '3 選 1';
      rBtn.disabled = false;
      rBtn.classList.add('mode-keep');
      if (el.rightIco) el.rightIco.textContent = '⚔️';
      if (el.rightTxt) el.rightTxt.textContent = '保留開打';
    } else {
      cBtn.classList.add('mode-fight');
      el.centerMain.textContent = '⚔️ 開戰';
      el.centerSub.textContent = '開始交鋒';
      rBtn.disabled = true;
      if (el.rightIco) el.rightIco.textContent = '⚔️';
      if (el.rightTxt) el.rightTxt.textContent = '備戰';
    }
  } else {
    el.btnAllIn.disabled = !canShootFoe || newbieFirstShotLock;
    const tideShootReady = canShootFoe && curIsTide && !newbieFirstShotLock;
    el.btnAllIn.classList.toggle('active', shootFoeHot || tideShootReady);
    el.btnAllIn.classList.toggle('ready-hot', shootFoeHot && !tideShootReady);
    el.btnAllIn.classList.toggle('mode-tide-ready', tideShootReady);
    const sniperBoost = hasEquippedTitle(state.meta, 'cold_sniper') ? 1.25 : 1;
    const expShootDmg = Math.round(32 * sniperBoost);
    const expTideDmg = Math.round(42 * sniperBoost);
    if (el.allInIco) el.allInIco.innerHTML = ICONS.crosshair;
    if (el.allInTxt) {
      if (tideShootReady) {
        el.allInTxt.innerHTML = `必中-${expTideDmg}<span class="ds-sub">全敵破盾</span>`;
      } else {
        el.allInTxt.innerHTML = `射敵 ${pct}%<span class="ds-sub">-${expShootDmg}破盾</span>`;
      }
    }
    const qteReady = !!(state.shotSeq && state.shotSeq.shooter === 'mine' && !state.shotSeq.resolved && state.shotSeq.qte?.active);
    const enemyShooting = !!(state.shotSeq && state.shotSeq.shooter === 'enemy' && (!state.shotSeq.resolved || state.shotSeq.bullet === 'blank'));
    const enemyTurn = state.turn === 'enemy';
    cBtn.disabled = !canAct && !qteReady && !enemyShooting;
    if (qteReady) {
      cBtn.classList.add('mode-command');
      el.centerMain.textContent = '⚡ 壓槍';
      el.centerSub.textContent = '抓金環 +30%';
    } else if (enemyShooting) {
      cBtn.classList.add('mode-enemy-fast');
      el.centerMain.textContent = '對手開槍';
      el.centerSub.textContent = '點此加速 ⏩';
    } else if (enemyTurn) {
      cBtn.classList.add('mode-passive');
      el.centerMain.textContent = '對手回合';
      el.centerSub.textContent = '等待出槍…';
    } else if (curIsTide && canAct) {
      cBtn.classList.add('mode-tide');
      el.centerMain.textContent = '🔱 潮彈召靈';
      const livingMyCount = (state.myUnits || []).filter(u => u.hp > 0).length;
      el.centerSub.textContent = livingMyCount >= 4 ? '升星＋全盾' : '必2★＋全盾';
    } else {
      if (state.isTripleBurst) cBtn.classList.add('mode-allin');
      else if (pct >= 50 && canAct) cBtn.classList.add('mode-danger');
      else cBtn.classList.add('mode-pull');
      el.centerMain.textContent = state.isTripleBurst
        ? '賭命連開'
        : (state.myShotsThisTurn === 0 ? '扣扳機' : '再一槍');
      const livingMyCount = (state.myUnits || []).filter(u => u.hp > 0).length;
      const blankPct = Math.max(0, 100 - pct);
      if (pct >= 50) {
        el.centerSub.textContent = `⚠️ 實彈${pct}% · ${livingMyCount >= 4 ? '空彈升星' : '賭召怪'}`;
      } else if (livingMyCount >= 4) {
        el.centerSub.textContent = `空彈${blankPct}% · 升星回血`;
      } else {
        el.centerSub.textContent = `空彈${blankPct}% · 召怪獸`;
      }
    }
    rBtn.disabled = !canAct || state.myShotsThisTurn === 0;
    if (el.rightIco) el.rightIco.textContent = '✋';
    if (el.rightTxt) el.rightTxt.textContent = state.enemyPassed ? '開打' : '交槍';
  }

  // 更新中央大圓鈕外圈的 6 顆左輪彈孔狀態（僅在輪盤階段顯示，避免戰鬥中看起來像開槍按鈕）
  if (el.dockChambers) {
    const chDots = el.dockChambers.querySelectorAll('.ch-dot');
    const hideDots = state.phase !== 'ROULETTE';
    chDots.forEach((dot, idx) => {
      const fired = idx < state.chamberIdx;
      const isTideDot = !fired && state.chambers && state.chambers[idx] === 'tide' && state.phase === 'ROULETTE';
      dot.classList.toggle('fired', fired);
      dot.classList.toggle('tide-dot', isTideDot);
      dot.classList.toggle('live-hot', !fired && !isTideDot && pct >= 50 && state.phase === 'ROULETTE');
      dot.classList.toggle('hidden-dot', hideDots);
    });
  }

  if (el.btnBlindEject) {
    const remTotal = Math.max(0, 6 - (state.chamberIdx || 0));
    const showEject = state.phase === 'ROULETTE'
      && state.turn === 'mine'
      && isBlindEjectUnlocked()
      && remTotal > 0
      && !state.shotSeq
      && !state.busy;
    if (showEject) {
      el.btnBlindEject.classList.remove('hidden', 'mode-ready', 'mode-locked', 'mode-armed');
      if (curIsTide) {
        const fullNow = (state.myUnits || []).filter(u => u.hp > 0 && !u.phantom).length >= 4;
        el.btnBlindEject.classList.add('mode-armed');
        el.btnBlindEject.innerHTML = `<span>🔱 潮彈已上膛</span><span class="sl-sub">${fullNow ? '射己升星｜射敵-42' : '射己2★｜射敵-42'}</span>`;
      } else if ((state.embers || 0) >= 2) {
        el.btnBlindEject.classList.add('mode-ready');
        el.btnBlindEject.innerHTML = '<span>🔱 深淵改膛</span><span class="sl-sub">2灰燼→萬能潮彈</span>';
      } else {
        el.btnBlindEject.classList.add('mode-locked');
        el.btnBlindEject.innerHTML = '<span>🔒 深淵改膛</span><span class="sl-sub">需 2 顆灰燼</span>';
      }
    } else {
      el.btnBlindEject.classList.add('hidden');
    }
  }

  if (el.btnPeekRoster) {
    const hideRoster = state.phase === 'BATTLE' || state.phase === 'FINISHING';
    el.btnPeekRoster.classList.toggle('hidden', hideRoster);
  }

  if (el.btnOldGod) {
    const showOldGod = (state.phase === 'ROULETTE' || state.phase === 'PRE_BATTLE')
      && isOldGodUnlocked()
      && !state.shotSeq
      && !state.busy;
    if (showOldGod) {
      el.btnOldGod.classList.remove('hidden', 'mode-ready', 'mode-locked', 'mode-active');
      if (state.oldGod?.active) {
        el.btnOldGod.classList.add('mode-active');
        el.btnOldGod.innerHTML = `<span>🌟 守衡者協戰</span><span class="sl-sub">剩餘 ${state.oldGod.turnsLeft} 回合</span>`;
      } else if ((state.oldGodCharge || 0) >= 4 && state.phase === 'ROULETTE' && state.turn === 'mine') {
        el.btnOldGod.classList.add('mode-ready');
        el.btnOldGod.innerHTML = '<span>🌟 舊神降臨</span><span class="sl-sub">召喚守衡者(3回)</span>';
      } else {
        el.btnOldGod.classList.add('mode-locked');
        el.btnOldGod.innerHTML = `<span>🌟 舊神印記</span><span class="sl-sub">${state.oldGodCharge || 0} / 4 充能</span>`;
      }
    } else {
      el.btnOldGod.classList.add('hidden');
    }
  }

  if (el.btnSoulLink) {
    const livingAllies = (state.myUnits || []).filter(u => u.hp > 0);
    const showSoulLink = ((state.phase === 'ROULETTE' && state.turn === 'mine') || state.phase === 'PRE_BATTLE')
      && isSoulLinkUnlocked()
      && livingAllies.length >= 2
      && !state.shotSeq
      && !state.busy;
    if (showSoulLink) {
      el.btnSoulLink.classList.remove('hidden', 'mode-ready', 'mode-locked', 'mode-linked');
      const hasValidLink = state.soulLink && !state.soulLink.triggered
        && livingAllies.some(u => u.uid === state.soulLink.aUid)
        && livingAllies.some(u => u.uid === state.soulLink.bUid);
      if (hasValidLink) {
        el.btnSoulLink.classList.add('mode-linked');
        el.btnSoulLink.innerHTML = `<span>⚡ 合擊已結契</span><span class="sl-sub">${livingAllies.length >= 3 ? '點擊換組／拖曳' : '開戰同步觸發'}</span>`;
      } else if (isSoulLinkReady()) {
        el.btnSoulLink.classList.add('mode-ready');
        el.btnSoulLink.innerHTML = '<span>⚡ 雙魔合擊</span><span class="sl-sub">一鍵結契／拖曳</span>';
      } else {
        el.btnSoulLink.classList.add('mode-locked');
        el.btnSoulLink.innerHTML = '<span>🔒 雙魔合擊</span><span class="sl-sub">先開 1 空槍充能</span>';
      }
    } else {
      el.btnSoulLink.classList.add('hidden');
    }
  }

  const skillRail = document.getElementById('playerSkillRail');
  if (skillRail) {
    const anyVisible = [el.btnSoulLink, el.btnBlindEject, el.btnOldGod].some(b => b && !b.classList.contains('hidden'));
    skillRail.classList.toggle('rail-empty', !anyVisible);
  }

  renderTutorialHint();
}

/** 專屬單屏「章節凱旋典禮」畫面（打通 Ch1 / Ch2 / Ch3 第 6 戰後盛大結算） */
export function showChapterClearScreen({
  chapter = 1,
  payout = { total: 0 },
  primaryBtn = '進軍下一章',
  primaryAction = null,
  secondaryBtn = '返回鎮魂殿堂',
  secondaryAction = null
}) {
  stopTypewriter();
  clearStoryBg();
  el.overlay.classList.add('chapter-clear-mode');
  el.ovTag.classList.add('hidden');
  el.ovTitle.textContent = '';
  el.ovSub.innerHTML = '';
  el.rewardList.classList.add('hidden');
  el.ovBtn.classList.add('hidden');
  el.ovBtn2.classList.add('hidden');

  const chCfg = getChapter(chapter);
  const nextCh = getNextChapter(chapter);
  const baseClear = chCfg.clearScreen;
  const cfg = {
    ...baseClear,
    bg: baseClear.bg.includes('?') ? baseClear.bg : `${baseClear.bg}?v=24.4`,
    unlockTitle: (chapter >= 3 && nextCh) ? `新章節解鎖：${nextCh.label}《${nextCh.shortName}》` : baseClear.unlockTitle,
    unlockDesc: (chapter >= 3 && nextCh) ? `已解鎖${nextCh.label}《${nextCh.shortName}》 · ${nextCh.perk}` : baseClear.unlockDesc
  };

  const rosterThumbs = (state.roster || []).map(r => {
    const def = MONSTERS[r.id];
    const imgSrc = def?.parts?.head || def?.sprite || '';
    const bestStar = Math.max(r.star || 1, (state.lastWinBoardStars && state.lastWinBoardStars[r.id]) || 1);
    return `
      <div class="cc-mon-chip">
        ${imgSrc ? `<img src="${imgSrc}" alt="${def?.name || ''}" onerror="this.style.display='none';" />` : `<span>${def?.icon || ''}</span>`}
        <span class="cc-mon-star">★${bestStar}</span>
      </div>
    `;
  }).join('');

  const root = document.createElement('div');
  root.className = `cc-root cc-theme-${cfg.theme}`;
  root.innerHTML = `
    <div class="cc-hero">
      <img class="cc-hero-img" src="${cfg.bg}" alt="" />
      <div class="cc-hero-fade"></div>
      <div class="cc-sparkles" aria-hidden="true">
        <span></span><span></span><span></span><span></span><span></span><span></span>
      </div>
      <div class="cc-hero-head">
        <div class="cc-crest" aria-hidden="true">${ICONS.star}</div>
        <div class="cc-eyebrow">${cfg.eyebrow}</div>
        <h2 class="cc-title">${cfg.title}</h2>
        <div class="cc-epithet-pill">${ICONS.star}<span>稱號：${cfg.epithet}</span></div>
      </div>
    </div>

    <div class="cc-body">
      <div class="cc-stats-grid">
        <div class="cc-stat-card cc-stat-roster">
          <div class="cc-stat-lbl">凱旋王牌梯隊</div>
          <div class="cc-roster-row">${rosterThumbs}</div>
        </div>
        <div class="cc-stat-card">
          <div class="cc-stat-lbl">鎮魂幣結算</div>
          <div class="cc-stat-val gold">+${payout?.total || 0}</div>
          <div class="cc-stat-sub">持有 ${state.meta?.souls || 0} 枚</div>
        </div>
        <div class="cc-stat-card">
          <div class="cc-stat-lbl">空彈存活</div>
          <div class="cc-stat-val emerald">${state.stats?.blanks || 0} 槍</div>
          <div class="cc-stat-sub">正統左輪試煉</div>
        </div>
        <div class="cc-stat-card">
          <div class="cc-stat-lbl">指槍決鬥</div>
          <div class="cc-stat-val crimson">${state.stats?.allIns || 0} 次</div>
          <div class="cc-stat-sub">${(state.stats?.wins || 0) >= 6 ? '全勝 6/6 制霸' : '本章 6/6 制霸'}</div>
        </div>
      </div>

      <div class="cc-unlock-card">
        <div class="cc-unlock-ico">${ICONS.upgrade}</div>
        <div class="cc-unlock-copy">
          <div class="cc-unlock-title">${cfg.unlockTitle}</div>
          <div class="cc-unlock-desc">${cfg.unlockDesc}</div>
        </div>
      </div>

      <div class="cc-actions">
        <button class="primary-btn cc-btn-main" id="ccPrimaryBtn">${primaryBtn}</button>
        <button class="secondary-btn cc-btn-sub" id="ccSecondaryBtn">${secondaryBtn}</button>
      </div>
    </div>
  `;

  el.overlay.appendChild(root);
  el.overlay.classList.add('show');
  SFX.chapterVictory();

  const btn1 = root.querySelector('#ccPrimaryBtn');
  const btn2 = root.querySelector('#ccSecondaryBtn');
  if (btn1) {
    btn1.onclick = () => {
      SFX.click();
      el.overlay.classList.remove('show');
      clearStoryBg();
      el.ovBtn.classList.remove('hidden');
      if (primaryAction) primaryAction();
    };
  }
  if (btn2) {
    btn2.onclick = () => {
      SFX.click();
      el.overlay.classList.remove('show');
      clearStoryBg();
      el.ovBtn.classList.remove('hidden');
      if (secondaryAction) secondaryAction();
    };
  }
}


// ===== v21.0 稱號解鎖金色橫幅通知 =====
const titleToastQueue = [];
let titleToastBusy = false;

export function showTitleUnlockToast(titleDef) {
  if (!titleDef) return;
  titleToastQueue.push(titleDef);
  if (!titleToastBusy) flushTitleToast();
}

function flushTitleToast() {
  if (titleToastQueue.length === 0) {
    titleToastBusy = false;
    return;
  }
  titleToastBusy = true;
  const def = titleToastQueue.shift();
  const host = document.getElementById('overlay')?.parentElement || document.body;
  const toast = document.createElement('div');
  toast.className = 'title-unlock-toast';
  const extra = def.unlockMonsterLabel ? `<div class="tut-extra">🔓 解鎖 ${def.unlockMonsterLabel}</div>` : '';
  toast.innerHTML = `
    <div class="tut-ico">${def.icon || '🏅'}</div>
    <div class="tut-body">
      <div class="tut-kicker">稱號解鎖 · +${def.rewardSouls || 0} 鎮魂幣</div>
      <div class="tut-name">【${def.name}】</div>
      ${extra}
    </div>
  `;
  host.appendChild(toast);
  requestAnimationFrame(() => toast.classList.add('is-show'));
  setTimeout(() => {
    toast.classList.remove('is-show');
    setTimeout(() => {
      toast.remove();
      flushTitleToast();
    }, 320);
  }, 3200);
}

setTitleToastHandler(showTitleUnlockToast);


// ===== v22.0 輪迴法則速查彈窗（殿堂頂部與戰鬥 HUD 皆可點擊查看）=====
export function showLoopRulesModal(loop = 0) {
  const cfg = getLoopConfig(loop);
  const host = document.getElementById('overlay')?.parentElement || document.body;
  const prev = host.querySelector('.loop-rules-modal');
  if (prev) prev.remove();

  const modal = document.createElement('div');
  modal.className = 'loop-rules-modal';
  modal.innerHTML = `
    <div class="lrm-sheet">
      <div class="lrm-head">
        <div>
          <div class="lrm-kicker">NIGHTMARE REINCARNATION</div>
          <div class="lrm-title">↻ ${cfg.roundNumLabel} · ${cfg.name}</div>
        </div>
        <button type="button" class="tcm-close" aria-label="關閉">×</button>
      </div>
      <div class="lrm-body">
        <div class="lrm-stat-row">
          <span>敵方倍率 <b>${cfg.enemyScale}x</b></span>
          <span>稱號槽 <b>${cfg.titleSlots} 格</b></span>
          <span>鎮魂幣 <b>+${Math.round((cfg.soulBonusMult - 1) * 100)}%</b></span>
        </div>
        <ul class="lrm-list">
          ${(cfg.rules.length > 0 ? cfg.rules : ['目前為一周目初臨鎮魂場，打通第五章第 6 戰後即可於殿堂開啟夢魘輪迴。']).map(r => `<li>${r}</li>`).join('')}
        </ul>
      </div>
    </div>
  `;
  modal.querySelector('.tcm-close').onclick = () => { SFX.click(); modal.remove(); };
  modal.onclick = (e) => { if (e.target === modal) { SFX.click(); modal.remove(); } };
  host.appendChild(modal);
}
