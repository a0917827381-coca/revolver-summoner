// HUD 更新、怪獸實圖＋異變微章、深淵培育祭壇（3 選 1 異變／升星＋免費重骰）、鎮魂幣結算

import { state, saveMeta } from '../core/state.js';
import { MONSTERS, starMult, starStr } from '../data/monsters.js';
import { MUTATIONS, EVOLVED_TITLES, getMonsterLevelMult, getMutationsForChapter, getMaxMutationSlots } from '../data/evolution.js';
import { SFX } from '../core/audio.js';

export const el = {
  hudBrand: document.getElementById('hudBrand'),
  hudStage: document.getElementById('hudStage'),
  hudRound: document.getElementById('hudRound'),
  hudSouls: document.getElementById('hudSouls'),
  btnSound: document.getElementById('btnSound'),
  btnHelp: document.getElementById('btnHelp'),
  avEnemy: document.getElementById('avEnemy'),
  enemyName: document.getElementById('enemyName'),
  enemySub: document.getElementById('enemySub'),
  enemyHpTxt: document.getElementById('enemyHpTxt'),
  enemyHpFill: document.getElementById('enemyHpFill'),
  enemyBubble: document.getElementById('enemyBubble'),
  avPlayer: document.getElementById('avPlayer'),
  playerSub: document.getElementById('playerSub'),
  playerHpTxt: document.getElementById('playerHpTxt'),
  playerHpFill: document.getElementById('playerHpFill'),
  stageWrap: document.getElementById('stageWrap'),
  canvas: document.getElementById('gameCanvas'),
  oddsPill: document.getElementById('oddsPill'),
  affixBar: document.getElementById('affixBar'),
  ammoTxt: document.getElementById('ammoTxt'),
  pctTxt: document.getElementById('pctTxt'),
  rosterGrid: document.getElementById('rosterGrid'),
  streakTxt: document.getElementById('streakTxt'),
  rosterModal: document.getElementById('rosterModal'),
  btnPeekRoster: document.getElementById('btnPeekRoster'),
  btnCloseRoster: document.getElementById('btnCloseRoster'),
  rosterDetail: document.getElementById('rosterDetail'),
  emberDots: document.getElementById('emberDots'),
  emberStatus: document.getElementById('emberStatus'),
  btnAllIn: document.getElementById('btnAllIn'),
  allInTxt: document.getElementById('allInTxt'),
  logBar: document.getElementById('logBar'),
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
  el.overlay.classList.remove('altar-mode');
  el.overlay.classList.remove('gameover-mode');
  el.overlay.classList.remove('event-mode');
  el.overlay.style.removeProperty('--story-bg');
  el.ovTitle.style.color = '';
  el.ovSub.innerHTML = '';
  const bgLayer = el.overlay.querySelector('.story-bg-layer');
  if (bgLayer) bgLayer.remove();
  const skipHint = el.overlay.querySelector('.story-skip-hint');
  if (skipHint) skipHint.remove();
}

export function setLog(msg, duration = 2300) {
  if (!el.logBar || !msg) return;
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
  el.enemyBubble.textContent = text;
  el.enemyBubble.classList.remove('hidden');
  clearTimeout(bubbleTimer);
  bubbleTimer = setTimeout(() => el.enemyBubble.classList.add('hidden'), duration);
}

export function hideEnemyBubble() {
  clearTimeout(bubbleTimer);
  el.enemyBubble.classList.add('hidden');
}

export function hideOverlay() {
  stopTypewriter();
  clearStoryBg();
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

export function showStoryCard(scene, onContinue, btn2Text = null, onBtn2 = null) {
  stopTypewriter();
  clearStoryBg();

  if (scene.bg) {
    el.overlay.classList.add('story-mode');
    const bgLayer = document.createElement('div');
    bgLayer.className = 'story-bg-layer';
    bgLayer.style.backgroundImage = `url('${scene.bg}')`;
    el.overlay.insertBefore(bgLayer, el.overlay.firstChild);
  }

  el.ovTag.textContent = scene.tag || '';
  el.ovTag.classList.toggle('hidden', !scene.tag);
  el.ovTitle.textContent = scene.title;
  el.ovTitle.style.color = '#fde68a';
  el.rewardList.classList.add('hidden');

  el.ovBtn.textContent = scene.btn || '繼續';
  el.ovBtn.classList.add('hidden');
  el.ovBtn.onclick = e => { e.stopPropagation(); onContinue(); };

  el.ovBtn2.classList.add('hidden');
  if (btn2Text && onBtn2) {
    el.ovBtn2.textContent = btn2Text;
    el.ovBtn2.onclick = e => { e.stopPropagation(); onBtn2(); };
  }

  const fullText = scene.body || '';
  const textNode = document.createTextNode('');
  const cursor = document.createElement('span');
  cursor.className = 'type-cursor';
  cursor.textContent = '▌';
  el.ovSub.innerHTML = '';
  el.ovSub.appendChild(textNode);
  el.ovSub.appendChild(cursor);

  const hint = document.createElement('div');
  hint.className = 'story-skip-hint';
  hint.textContent = '點擊畫面可加速顯示全文';
  el.overlay.appendChild(hint);

  let idx = 0;
  const finishTyping = () => {
    stopTypewriter();
    textNode.nodeValue = fullText;
    cursor.remove();
    hint.remove();
    el.ovBtn.classList.remove('hidden');
    if (btn2Text && onBtn2) el.ovBtn2.classList.remove('hidden');
  };

  typeSkipFn = finishTyping;
  el.overlay.onclick = () => {
    if (typeSkipFn) typeSkipFn();
  };

  const step = () => {
    if (idx >= fullText.length) {
      finishTyping();
      return;
    }
    const ch = fullText[idx];
    idx += 1;
    textNode.nodeValue = fullText.slice(0, idx);
    if (idx % 2 === 1 && ch.trim() && SFX.typeTick) SFX.typeTick();
    const isPause = '。！？…\n'.includes(ch);
    const delay = isPause ? 155 : (ch === '，' || ch === '、' || ch === '：' ? 95 : 36);
    typeTimer = setTimeout(step, delay);
  };

  el.overlay.classList.add('show');
  typeTimer = setTimeout(step, 180);
}


/** 戰間「2 選 1 詭異賭局事件」：把劇情直接做成帶代價與回報的短抉擇 */
export function showNarrativeEvent(ev, onContinue) {
  stopTypewriter();
  clearStoryBg();
  if (!ev) { onContinue(); return; }

  el.overlay.classList.add('event-mode');
  const bgLayer = document.createElement('div');
  bgLayer.className = 'story-bg-layer';
  bgLayer.style.backgroundImage = state.chapter === 2
    ? "url('assets/bg/story_ch2_mid.jpg')"
    : "url('assets/bg/altar_evolve_bg.jpg')";
  el.overlay.insertBefore(bgLayer, el.overlay.firstChild);

  el.ovTag.textContent = ev.tag;
  el.ovTag.classList.remove('hidden');
  el.ovTitle.textContent = ev.title;
  el.ovTitle.style.color = '#fde68a';
  el.ovSub.innerHTML = `<div class="ev-prompt">${ev.prompt.replace(/\n/g, '<br/>')}</div>`;
  el.ovBtn.classList.add('hidden');
  el.ovBtn2.classList.add('hidden');
  el.rewardList.classList.remove('hidden');
  el.rewardList.innerHTML = '';

  ev.choices.forEach(ch => {
    const allowed = !ch.canPick || ch.canPick();
    const btn = document.createElement('button');
    btn.className = 'ev-choice-card';
    btn.disabled = !allowed;
    btn.innerHTML = `
      <div class="ev-ch-title">${ch.label}</div>
      <div class="ev-ch-tags">
        <span class="ev-gain">✨ ${ch.gain}</span>
        <span class="ev-cost ${ch.cost === '無代價' ? 'safe' : ''}">⚠️ ${ch.cost}</span>
      </div>
    `;
    btn.onclick = () => {
      if (!allowed) return;
      SFX.cast();
      const outcome = ch.execute();
      updateUI();
      el.rewardList.classList.add('hidden');
      el.ovSub.innerHTML = `<div class="ev-outcome">${outcome}</div>`;
      el.ovBtn.textContent = '▶ 繼續前往深淵培育祭壇';
      el.ovBtn.classList.remove('hidden');
      el.ovBtn.onclick = () => {
        SFX.click();
        onContinue();
      };
    };
    el.rewardList.appendChild(btn);
  });

  el.overlay.classList.add('show');
}

/** 戰後「🧬 深淵培育祭壇」：3 選 1 古神異變器官裝配 ＋ 共鳴進化升星（直衝 3★ 古神化）＋ 免費重骰 */
export function showRosterUpgrade(onNextStage, rerollsLeft = null, washNotice = null, washOpen = false) {
  stopTypewriter();
  clearStoryBg();
  const remRerolls = rerollsLeft === null ? (state.meta.talents.reroll_eye || 0) : rerollsLeft;

  el.overlay.classList.add('altar-mode');
  const bgLayer = document.createElement('div');
  bgLayer.className = 'story-bg-layer';
  bgLayer.style.backgroundImage = "url('assets/bg/altar_evolve_bg.jpg')";
  el.overlay.insertBefore(bgLayer, el.overlay.firstChild);

  el.ovTag.textContent = '🧬 深淵培育祭壇 · 戰後回復 +25 HP';
  el.ovTag.classList.remove('hidden');
  el.ovTitle.textContent = `🏆 擊敗【${state.stageSpec.name}】`;
  el.ovTitle.style.color = '#fde68a';
  el.ovSub.textContent = '選擇 1 項古神異變或升階，塑造你的專屬王牌梯隊：';
  el.ovBtn.classList.add('hidden');
  el.ovBtn2.classList.add('hidden');
  el.rewardList.classList.remove('hidden');
  el.rewardList.innerHTML = '';

  const tierLabels = ['第 1 槍', '第 2 槍', '第 3 槍'];

  // 依序為 3 個梯隊各生成 1 個養成選項（預設 2 格異變槽；升至 3★ 古神化自動解鎖第 3 格！）
  const chapterMuts = getMutationsForChapter(state.chapter);
  const usedMutIds = new Set();
  let offeredCh2Mut = false;
  state.roster.forEach((cur, tIdx) => {
    const def = MONSTERS[cur.id];
    cur.mutations = cur.mutations || [];
    const maxSlots = getMaxMutationSlots(cur.star);
    const availMuts = chapterMuts.filter(m => !cur.mutations.includes(m.id) && !usedMutIds.has(m.id));
    const offerMutation = cur.mutations.length < maxSlots && availMuts.length > 0 && (cur.star >= 3 || tIdx < 2 || Math.random() < 0.65);

    // 建立目前槽位狀態列（顯示已裝器官＋空槽＋3★解鎖鎖頭）
    const slotChips = [];
    for (let s = 0; s < 3; s++) {
      if (s < cur.mutations.length) {
        const mu = MUTATIONS[cur.mutations[s]];
        slotChips.push(`<span class="rc-slot-chip filled">${mu ? `${mu.icon} ${mu.name}` : '已裝'}</span>`);
      } else if (s < maxSlots) {
        slotChips.push(`<span class="rc-slot-chip empty">空槽</span>`);
      } else {
        slotChips.push(`<span class="rc-slot-chip locked">🔒 3★解鎖</span>`);
      }
    }
    const slotsHtml = `<div class="rc-slots"><span class="rc-slot-count">槽位 ${cur.mutations.length}/${maxSlots}</span>${slotChips.join('')}</div>`;

    const btn = document.createElement('button');
    btn.className = `reward-card ${offerMutation ? 'mut-offer' : 'star-offer'}`;

    if (offerMutation) {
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
      btn.innerHTML = `
        <div class="rc-left">
          <div class="rc-icon-stack">
            <img class="rc-mut-img" src="${mut.img}" alt="${mut.name}" />
            <img class="rc-mon-mini" src="${def.parts.head}" alt="${def.name}" />
          </div>
          <div>
            <div class="rc-title">🧬 ${tierLabels[tIdx]}【${def.name}】裝配「${mut.name}」</div>
            <div class="rc-desc">${mut.desc}</div>
            ${slotsHtml}
          </div>
        </div>
        <span class="rc-badge mut ${isCh2Mut ? 'ch2-mut' : ''}">${isCh2Mut ? `❄️ ${mut.tag}` : mut.tag}</span>
      `;
      btn.addEventListener('click', () => {
        cur.mutations.push(mut.id);
        SFX.upgrade();
        onNextStage();
      });
    } else {
      const nextStar = cur.star + 1;
      const lvMult = getMonsterLevelMult(state.meta.monLevels[cur.id] || 1);
      const m = starMult(nextStar) * lvMult;
      const isCrown = nextStar === 3;
      const nextName = isCrown && EVOLVED_TITLES[cur.id] ? EVOLVED_TITLES[cur.id] : def.name;
      btn.innerHTML = `
        <div class="rc-left">
          <img class="reward-thumb" src="${def.parts.head}" alt="${def.name}" />
          <div>
            <div class="rc-title">${isCrown ? '👑 古神化！' : '★ 升階！'}${tierLabels[tIdx]} ${nextName} ${starStr(nextStar)}</div>
            <div class="rc-desc">攻 ${Math.round(def.atk * m)} · 血 ${Math.round(def.hp * m)}${isCrown ? ' · 解鎖第 3 異變槽、古神金環與強化斬擊！' : ` · ${def.trait}`}</div>
            ${slotsHtml}
          </div>
        </div>
        <span class="rc-badge star">${isCrown ? '古神化+開槽' : `升 ${nextStar}★`}</span>
      `;
      btn.addEventListener('click', () => {
        cur.star = nextStar;
        SFX.upgrade();
        onNextStage();
      });
    }
    el.rewardList.appendChild(btn);
  });

  // 底部輔助選項：補血＋最大血量、以及「👁️ 深淵凝視」免費重骰
  const subRow = document.createElement('div');
  subRow.className = 'reward-sub-row';

  const healBtn = document.createElement('button');
  healBtn.className = 'secondary-btn';
  healBtn.textContent = '❤️ 最大血量 +20 並補滿血';
  healBtn.addEventListener('click', () => {
    state.playerMaxHp += 20;
    state.playerHp = state.playerMaxHp;
    SFX.upgrade();
    onNextStage();
  });
  subRow.appendChild(healBtn);

  if (remRerolls > 0) {
    const rerollBtn = document.createElement('button');
    rerollBtn.className = 'secondary-btn reroll-btn';
    rerollBtn.textContent = `🎲 重骰選項 (${remRerolls})`;
    rerollBtn.addEventListener('click', () => {
      SFX.click();
      showRosterUpgrade(onNextStage, remRerolls - 1);
    });
    subRow.appendChild(rerollBtn);
  }

  el.rewardList.appendChild(subRow);

  // 🧪 鎮魂幣洗器官面板（只要任一梯隊已有裝配器官即可開啟：重洗 🕯️15 ／ 摘除騰槽 🕯️10）
  const hasAnyMut = state.roster.some(r => (r.mutations || []).length > 0);
  if (hasAnyMut) {
    const WASH_REROLL_COST = 15;
    const WASH_REMOVE_COST = 10;
    const washWrap = document.createElement('div');
    washWrap.className = 'wash-wrap';

    const toggleBtn = document.createElement('button');
    toggleBtn.className = `secondary-btn wash-toggle-btn ${washOpen ? 'active' : ''}`;
    toggleBtn.textContent = washOpen
      ? `▲ 收起鎮魂幣洗器官（持有 🕯️ ${state.meta.souls}）`
      : `🧪 鎮魂幣洗器官（持有 🕯️ ${state.meta.souls} · 重洗 15 / 摘除 10）`;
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
              <div class="wash-title">${tierLabels[tIdx]}【${def.name}】· ${mu.icon} ${mu.name}</div>
              <div class="wash-desc">${mu.desc}</div>
            </div>
          </div>
          <div class="wash-btns"></div>
        `;
        const btns = row.querySelector('.wash-btns');

        const btnWash = document.createElement('button');
        btnWash.className = 'wash-act-btn reroll';
        btnWash.disabled = state.meta.souls < WASH_REROLL_COST || candidates.length === 0;
        btnWash.textContent = `🎲 重洗 🕯️${WASH_REROLL_COST}`;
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
            `✨ 已花費 🕯️${WASH_REROLL_COST} 將【${def.name}】的「${mu.name}」洗成「${nextMut.icon} ${nextMut.name}」！`,
            true
          );
        };
        btns.appendChild(btnWash);

        const btnDel = document.createElement('button');
        btnDel.className = 'wash-act-btn remove';
        btnDel.disabled = state.meta.souls < WASH_REMOVE_COST;
        btnDel.textContent = `✂️ 摘除 🕯️${WASH_REMOVE_COST}`;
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
            `✂️ 已花費 🕯️${WASH_REMOVE_COST} 摘除【${def.name}】的「${mu.name}」，空出 1 格異變槽！`,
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
        ? `▲ 收起鎮魂幣洗器官（持有 🕯️ ${state.meta.souls}）`
        : `🧪 鎮魂幣洗器官（持有 🕯️ ${state.meta.souls} · 重洗 15 / 摘除 10）`;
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

  el.ovTag.textContent = state.chapter === 2 ? '💀 鎮魂清算 · 凍結於極寒列車' : '💀 鎮魂清算 · 命懸六膛';
  el.ovTag.classList.remove('hidden');
  el.ovTitle.textContent = '召 喚 師 殞 落';

  const epitaph = state.chapter === 2
    ? '「極寒列車的汽笛漸遠，你的意識永遠留在了結霜的車廂裡…」'
    : '「左輪的硝煙尚未散去，你的意識已被深淵徹底吞沒…」';

  const payoutHtml = payout ? `
    <div class="go-payout">
      <div class="go-payout-top">
        <span class="go-payout-label">🕯️ 鎮魂結算</span>
        <span class="go-payout-gain">+${payout.total} 枚</span>
        <span class="go-payout-total">持有 🕯️ ${state.meta.souls}</span>
      </div>
      <div class="go-payout-detail">勝場 +${payout.fromWins} · 空槍 +${payout.fromBlanks} · 孤注一擲 +${payout.fromAllIns}</div>
    </div>
  ` : '';

  el.ovSub.innerHTML = `
    <div class="go-epitaph">${epitaph}</div>
    <div class="go-card">
      <div class="go-stats">
        <div class="go-stat">
          <div class="go-stat-lbl">止步關卡</div>
          <div class="go-stat-val">第 ${state.stage} 戰</div>
          <div class="go-stat-sub">最高 第 ${state.bestStage} 戰</div>
        </div>
        <div class="go-stat">
          <div class="go-stat-lbl">本局勝場</div>
          <div class="go-stat-val">${state.stats.wins} 勝</div>
          <div class="go-stat-sub">${state.chapter === 2 ? '極寒列車' : '六膛鎮魂場'}</div>
        </div>
        <div class="go-stat">
          <div class="go-stat-lbl">勇氣空槍</div>
          <div class="go-stat-val">${state.stats.blanks} 次</div>
          <div class="go-stat-sub">孤注 ${state.stats.allIns || 0} 次</div>
        </div>
      </div>
      ${payoutHtml}
    </div>
  `;
  el.rewardList.classList.add('hidden');

  if (onOpenSanctum) {
    el.ovBtn.textContent = '🕯️ 前往鎮魂培育室（強化血脈＆怪獸）';
    el.ovBtn.classList.remove('hidden');
    el.ovBtn.onclick = onOpenSanctum;
    el.ovBtn2.textContent = '🔄 擦乾血跡・再戰一局';
    el.ovBtn2.classList.remove('hidden');
    el.ovBtn2.onclick = onRestart;
  } else {
    el.ovBtn.textContent = '🔄 重新開局';
    el.ovBtn.classList.remove('hidden');
    el.ovBtn.onclick = onRestart;
    el.ovBtn2.classList.add('hidden');
  }
  el.overlay.classList.add('show');
}

export function updateUI() {
  if (el.hudBrand) el.hudBrand.textContent = state.chapter === 2 ? '🚂 極寒列車' : '🔫 六膛鎮魂場';
  const phoneEl = document.querySelector('.phone');
  if (phoneEl) phoneEl.classList.toggle('chapter-2', state.chapter === 2);
  el.hudStage.textContent = state.stage <= 6 ? `${state.stage}/6` : `無盡${state.stage}`;
  el.hudRound.textContent = `回合 ${state.roundNum}`;
  if (el.hudSouls) el.hudSouls.textContent = `🕯️ ${state.meta.souls} ▾`;

  if (state.stageSpec) {
    if (state.stageSpec.avatarImg) {
      el.avEnemy.innerHTML = `<img src="${state.stageSpec.avatarImg}" alt="${state.stageSpec.name}" />`;
    } else {
      el.avEnemy.textContent = state.stageSpec.icon;
    }
    el.enemyName.textContent = state.stageSpec.name;
  }

  el.enemyHpTxt.textContent = `${Math.ceil(state.enemyHp)}/${state.enemyMaxHp}`;
  el.enemyHpFill.style.width = `${Math.max(0, Math.min(100, (state.enemyHp / state.enemyMaxHp) * 100))}%`;
  el.playerHpTxt.textContent = `${Math.ceil(state.playerHp)}/${state.playerMaxHp}`;
  el.playerHpFill.style.width = `${Math.max(0, Math.min(100, (state.playerHp / state.playerMaxHp) * 100))}%`;

  const isPreBattle = state.phase === 'PRE_BATTLE';
  const myTurn = state.phase === 'ROULETTE' && state.turn === 'mine';

  el.avPlayer.classList.toggle('active', myTurn || isPreBattle);
  el.avEnemy.classList.toggle('active', state.phase === 'ROULETTE' && state.turn === 'enemy');
  el.avEnemy.classList.toggle('panic', state.enemyHp > 0 && state.enemyHp / Math.max(1, state.enemyMaxHp) <= 0.35);

  if (state.phase === 'BATTLE') {
    el.playerSub.textContent = '怪獸正面激戰中！';
    el.enemySub.textContent = '怪獸正面激戰中！';
  } else if (isPreBattle) {
    el.playerSub.textContent = state.embers >= 3 ? '👁️ 開戰前可施放古神禁術！' : '⚔️ 調整站位或點擊確認開戰';
    el.enemySub.textContent = '敵方陣容已定案，準備交鋒！';
  } else {
    el.playerSub.textContent = myTurn ? '🟢 輪到你對自己開槍！' : '等待對手開槍…';
    el.enemySub.textContent = state.turn === 'enemy' ? '😈 正在對自己扣板機…' : '盯著你手上的左輪…';
  }

  const remTotal = Math.max(0, 6 - state.chamberIdx);
  const remLive = state.chambers.slice(state.chamberIdx).filter(x => x === 'live').length;
  const pct = remTotal > 0 ? Math.round((remLive / remTotal) * 100) : 0;
  el.oddsPill.classList.toggle('hidden', state.phase !== 'ROULETTE');
  el.ammoTxt.textContent = `💥 實彈 ${remLive} ｜ ⚪ 空彈 ${remTotal - remLive}`;
  el.pctTxt.textContent = `實彈率 ${pct}%`;
  el.pctTxt.className = `pct ${pct >= 50 ? 'high' : pct >= 25 ? 'mid' : 'low'}`;

  if (state.altarAffix && state.phase !== 'BATTLE') {
    el.affixBar.classList.remove('hidden');
    el.affixBar.textContent = `${state.altarAffix.icon} ${state.altarAffix.name}`;
    el.affixBar.onclick = () => setLog(`${state.altarAffix.icon} ${state.altarAffix.name}：${state.altarAffix.desc}`, 3400);
  } else {
    el.affixBar.classList.add('hidden');
  }

  // 勇氣召喚梯隊（顯示真實頭像＋永久等級加成＋已裝配的異變微章＋3★古神加冕）
  const nextTierIdx = Math.min(2, state.myShotsThisTurn);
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

  const canAct = myTurn && !state.busy && !state.shotSeq;
  const dots = el.emberDots.querySelectorAll('.ember-dot');
  dots.forEach((d, idx) => d.classList.toggle('lit', idx < state.embers));
  if (state.embers >= 3) {
    el.emberStatus.textContent = isPreBattle ? '✨滿載' : '✨3/3';
    el.emberStatus.classList.add('full');
  } else {
    el.emberStatus.textContent = `${state.embers}/3`;
    el.emberStatus.classList.remove('full');
  }

  el.btnAllIn.disabled = !canAct || isPreBattle;
  el.btnAllIn.classList.toggle('active', !!state.allIn && !isPreBattle);
  if (el.allInTxt) el.allInTxt.textContent = state.allIn ? '賭命中' : '孤注';

  const cBtn = el.btnCenterTrigger;
  const rBtn = el.btnRightAction;
  cBtn.classList.remove('mode-pull', 'mode-danger', 'mode-allin', 'mode-command', 'mode-fight');
  rBtn.classList.remove('mode-keep');

  if (isPreBattle) {
    const hasEmbers = state.embers >= 3;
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
    cBtn.disabled = !canAct;
    if (state.allIn && canAct) cBtn.classList.add('mode-allin');
    else if (pct >= 50 && canAct) cBtn.classList.add('mode-danger');
    else cBtn.classList.add('mode-pull');
    el.centerMain.textContent = state.myShotsThisTurn === 0 ? '扣板機' : '再一槍';
    el.centerSub.textContent = state.allIn ? '🔥 +1★' : `實彈 ${pct}%`;
  }

  // 更新中央大圓鈕外圈的 6 顆左輪彈孔狀態（已開暗灰、未開亮金／高危轉紅）
  if (el.dockChambers) {
    const chDots = el.dockChambers.querySelectorAll('.ch-dot');
    chDots.forEach((dot, idx) => {
      const fired = idx < state.chamberIdx;
      dot.classList.toggle('fired', fired);
      dot.classList.toggle('live-hot', !fired && pct >= 50 && state.phase === 'ROULETTE');
      dot.classList.toggle('hidden-dot', state.phase === 'PRE_BATTLE');
    });
  }
  if (false) {

    rBtn.disabled = !canAct || state.myShotsThisTurn === 0;
    if (el.rightIco) el.rightIco.textContent = '✋';
    if (el.rightTxt) el.rightTxt.textContent = state.enemyPassed ? '開打' : '交槍';
  }
}
