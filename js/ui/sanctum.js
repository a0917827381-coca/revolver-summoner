// 局外永久養成「🕯️ 鎮魂培育室」：自由搭配 3 槍出戰梯隊、解鎖全部 9 隻怪獸、永久升等、4 條召喚師血脈與「📖 劇情回顧」

import { state, saveMeta, getMaxUnlockedStage, loadRunProgress, clearRunProgress, exportSaveCode, importSaveCode, resetAllSaves, hasSeenStory, resetSeenStories } from '../core/state.js?v=10.0';
import { MONSTERS, TIER_POOLS } from '../data/monsters.js?v=10.0';
import { STORY_SCENES, STORY_ORDER, STORY_SCENES_CH2, STORY_ORDER_CH2, STORY_SCENES_CH3, STORY_ORDER_CH3 } from '../data/story.js?v=10.0';
import {
  TALENTS,
  MONSTER_UNLOCK_COSTS,
  getMonsterLevelMult,
  getMonsterUpgradeCost,
  getTalentCost
} from '../data/evolution.js?v=10.0';
import { SFX } from '../core/audio.js?v=10.0';
import { showStoryCard, hideOverlay, updateUI } from './hud.js?v=10.0';

let activeTab = 'monsters'; // 'monsters' | 'talents' | 'story' | 'save'
let confirmResetArmed = false;
let onStartRunCb = null;
let onResumeCb = null;

export function openSanctum(onStartRun, onResume = null) {
  onStartRunCb = onStartRun;
  onResumeCb = onResume;
  state.phase = 'SANCTUM';
  const wrap = document.getElementById('sanctumOverlay');
  if (wrap) {
    wrap.classList.add('show');
    renderSanctum();
  }
}

export function closeSanctum() {
  const wrap = document.getElementById('sanctumOverlay');
  if (wrap) wrap.classList.remove('show');
}

export function renderSanctum() {
  const soulsEl = document.getElementById('sanctumSouls');
  const bodyEl = document.getElementById('sanctumBody');
  const tabMon = document.getElementById('tabMonsters');
  const tabTal = document.getElementById('tabTalents');
  const tabStory = document.getElementById('tabStory');
  const tabSave = document.getElementById('tabSave');
  const btnResume = document.getElementById('btnSanctumResume');
  const btnGo = document.getElementById('btnSanctumStart');

  if (!bodyEl) return;
  if (soulsEl) soulsEl.textContent = `🕯️ ${state.meta.souls}`;

  if (tabMon && tabTal) {
    tabMon.classList.toggle('active', activeTab === 'monsters');
    tabTal.classList.toggle('active', activeTab === 'talents');
    if (tabStory) tabStory.classList.toggle('active', activeTab === 'story');
    if (tabSave) tabSave.classList.toggle('active', activeTab === 'save');
    tabMon.onclick = () => { activeTab = 'monsters'; confirmResetArmed = false; SFX.click(); renderSanctum(); };
    tabTal.onclick = () => { activeTab = 'talents'; confirmResetArmed = false; SFX.click(); renderSanctum(); };
    if (tabStory) tabStory.onclick = () => { activeTab = 'story'; confirmResetArmed = false; SFX.click(); renderSanctum(); };
    if (tabSave) tabSave.onclick = () => { activeTab = 'save'; confirmResetArmed = false; SFX.click(); renderSanctum(); };
  }

  if (btnResume) {
    if (onResumeCb) {
      btnResume.classList.remove('hidden');
      btnResume.onclick = () => {
        SFX.click();
        closeSanctum();
        onResumeCb();
      };
    } else {
      btnResume.classList.add('hidden');
      btnResume.onclick = null;
    }
  }

  const maxUnlocked = getMaxUnlockedStage(state.chapter);
  state.selectedStartStage = Math.min(maxUnlocked, Math.max(1, state.selectedStartStage || 1));

  if (btnGo) {
    const stTag = state.selectedStartStage > 1 ? ` · 第 ${state.selectedStartStage} 戰` : '';
    const chName = state.chapter === 3
      ? `🔔 出征第三章${stTag}（3空3實）`
      : (state.chapter === 2
        ? `🚂 出征第二章${stTag}（4空2實）`
        : `🩸 出征第一章${stTag}（5空1實）`);
    btnGo.className = onResumeCb ? 'secondary-btn' : 'primary-btn';
    btnGo.textContent = onResumeCb ? `🔄 切換／重開：${chName}` : chName;
    btnGo.onclick = () => {
      SFX.click();
      closeSanctum();
      if (onStartRunCb) onStartRunCb(state.selectedStartStage);
    };
  }

  bodyEl.innerHTML = '';

  if (activeTab === 'monsters') {
    renderMonstersTab(bodyEl);
  } else if (activeTab === 'talents') {
    renderTalentsTab(bodyEl);
  } else if (activeTab === 'story') {
    renderStoryTab(bodyEl);
  } else {
    renderSaveTab(bodyEl);
  }
}

const CH2_ONLY_MONSTERS = new Set(['frost_guard', 'ice_inquisitor', 'permafrost_mech']);
const CH3_ONLY_MONSTERS = new Set(['clockwork_knight', 'crimson_nun', 'fallen_seraph']);

function renderMonstersTab(container) {
  if (state.chapter === 3 && !state.meta.unlockedCh3) state.chapter = state.meta.unlockedCh2 ? 2 : 1;
  if (state.chapter === 2 && !state.meta.unlockedCh2) state.chapter = 1;
  const chBar = document.createElement('div');
  chBar.className = 'sanctum-ch-switch ch-3-grid';
  const b1 = document.createElement('button');
  b1.className = `ch-pill-btn ${state.chapter === 1 ? 'active' : ''}`;
  b1.textContent = '🔫 第一章 (5空1實)';
  b1.onclick = () => { state.chapter = 1; SFX.click(); renderSanctum(); };
  const b2 = document.createElement('button');
  if (state.meta.unlockedCh2) {
    b2.className = `ch-pill-btn ch2 ${state.chapter === 2 ? 'active' : ''}`;
    b2.textContent = '🚂 第二章 (4空2實)';
    b2.onclick = () => { state.chapter = 2; SFX.click(); renderSanctum(); };
  } else {
    b2.className = 'ch-pill-btn locked';
    b2.disabled = true;
    b2.textContent = '🔒 第二章';
  }
  const b3 = document.createElement('button');
  if (state.meta.unlockedCh3) {
    b3.className = `ch-pill-btn ch3 ${state.chapter === 3 ? 'active' : ''}`;
    b3.textContent = '🔔 第三章 (3空3實)';
    b3.onclick = () => { state.chapter = 3; SFX.click(); renderSanctum(); };
  } else {
    b3.className = 'ch-pill-btn locked';
    b3.disabled = true;
    b3.textContent = '🔒 第三章';
  }
  chBar.appendChild(b1);
  chBar.appendChild(b2);
  chBar.appendChild(b3);
  container.appendChild(chBar);

  // 嚴格「打過才可選關」：6 戰圓點選擇器（未抵達關卡鎖定，絕不提供空降跳關）
  const maxSt = getMaxUnlockedStage(state.chapter);
  state.selectedStartStage = Math.min(maxSt, Math.max(1, state.selectedStartStage || 1));
  const stagePicker = document.createElement('div');
  stagePicker.className = 'sanctum-stage-picker';
  const spLabel = document.createElement('div');
  spLabel.className = 'sp-label';
  spLabel.textContent = `起點關卡（已解鎖至第 ${maxSt}/6 戰）`;
  stagePicker.appendChild(spLabel);

  const dotRow = document.createElement('div');
  dotRow.className = 'stage-dot-row';
  for (let s = 1; s <= 6; s++) {
    const unlockedSt = s <= maxSt;
    const btn = document.createElement('button');
    btn.className = `stage-dot-btn ${state.selectedStartStage === s ? 'active' : ''} ${!unlockedSt ? 'locked' : ''}`;
    btn.disabled = !unlockedSt;
    btn.textContent = unlockedSt ? `${s}` : '🔒';
    btn.title = unlockedSt ? `從第 ${s} 戰開始` : `通關第 ${s - 1} 戰後解鎖`;
    if (unlockedSt) {
      btn.onclick = () => {
        state.selectedStartStage = s;
        SFX.click();
        renderSanctum();
      };
    }
    dotRow.appendChild(btn);
  }
  stagePicker.appendChild(dotRow);
  container.appendChild(stagePicker);

  const preview = document.createElement('div');
  preview.className = 'sanctum-loadout';
  const tierTags = ['第 1 槍先鋒', '第 2 槍菁英', '第 3 槍王牌'];
  state.meta.loadout.forEach((monId, idx) => {
    const def = MONSTERS[monId];
    const lv = state.meta.monLevels[monId] || 1;
    const item = document.createElement('div');
    item.className = 'loadout-slot';
    item.innerHTML = `
      <span class="ls-tier">${tierTags[idx]}</span>
      <img class="ls-img" src="${def.parts.head}" alt="${def.name}" />
      <div class="ls-name">${def.name}</div>
      <div class="ls-lv">Lv.${lv}</div>
    `;
    preview.appendChild(item);
  });
  container.appendChild(preview);

  TIER_POOLS.forEach((pool, tierIdx) => {
    const secTitle = document.createElement('div');
    secTitle.className = 'sanctum-sec-title';
    secTitle.textContent = `── ${tierTags[tierIdx]}候選怪獸 ──`;
    container.appendChild(secTitle);

    pool.forEach(monId => {
      if (CH2_ONLY_MONSTERS.has(monId) && !state.meta.unlockedCh2) return;
      if (CH3_ONLY_MONSTERS.has(monId) && !state.meta.unlockedCh3) return;
      const def = MONSTERS[monId];
      const unlocked = state.meta.unlocked.includes(monId);
      const equipped = state.meta.loadout[tierIdx] === monId;
      const lv = state.meta.monLevels[monId] || 1;
      const mult = getMonsterLevelMult(lv);
      const unlockCost = MONSTER_UNLOCK_COSTS[monId] || 0;
      const upCost = lv < 5 ? getMonsterUpgradeCost(lv) : null;

      const card = document.createElement('div');
      card.className = `sanctum-card ${equipped ? 'equipped' : ''} ${!unlocked ? 'locked' : ''}`;
      card.innerHTML = `
        <div class="sc-left">
          <div class="sc-thumb-box">
            <img src="${def.parts.head}" alt="${def.name}" />
          </div>
          <div class="sc-info">
            <div class="sc-title">${def.name} ${unlocked ? `<span class="sc-lv">Lv.${lv}</span>` : '<span class="sc-lock">未解鎖</span>'}</div>
            <div class="sc-stats">攻 ${Math.round(def.atk * mult)} · 血 ${Math.round(def.hp * mult)} · ${def.trait}</div>
          </div>
        </div>
        <div class="sc-actions"></div>
      `;

      const actBox = card.querySelector('.sc-actions');
      if (!unlocked) {
        const btnUnlock = document.createElement('button');
        btnUnlock.className = 'sc-btn gold';
        btnUnlock.disabled = state.meta.souls < unlockCost;
        btnUnlock.textContent = `🔓 解鎖 🕯️${unlockCost}`;
        btnUnlock.onclick = () => {
          if (state.meta.souls < unlockCost) return;
          state.meta.souls -= unlockCost;
          state.meta.unlocked.push(monId);
          state.meta.monLevels[monId] = 1;
          saveMeta();
          SFX.upgrade();
          updateUI();
          renderSanctum();
        };
        actBox.appendChild(btnUnlock);
      } else {
        const btnEq = document.createElement('button');
        btnEq.className = `sc-btn ${equipped ? 'active' : 'equip'}`;
        btnEq.disabled = equipped;
        btnEq.textContent = equipped ? '✓ 出戰中' : '設為出戰';
        btnEq.onclick = () => {
          state.meta.loadout[tierIdx] = monId;
          saveMeta();
          SFX.click();
          renderSanctum();
        };
        actBox.appendChild(btnEq);

        const btnUp = document.createElement('button');
        btnUp.className = 'sc-btn up';
        if (upCost !== null) {
          btnUp.disabled = state.meta.souls < upCost;
          btnUp.textContent = `⬆ 升等 🕯️${upCost}`;
          btnUp.onclick = () => {
            if (state.meta.souls < upCost) return;
            state.meta.souls -= upCost;
            state.meta.monLevels[monId] = lv + 1;
            saveMeta();
            SFX.upgrade();
            updateUI();
            renderSanctum();
          };
        } else {
          btnUp.disabled = true;
          btnUp.textContent = '👑 MAX';
        }
        actBox.appendChild(btnUp);
      }

      container.appendChild(card);
    });
  });
}

function renderTalentsTab(container) {
  const hint = document.createElement('div');
  hint.className = 'sanctum-hint';
  hint.textContent = '永久加成，每局自動生效。';
  container.appendChild(hint);

  TALENTS.forEach(tal => {
    const lv = state.meta.talents[tal.id] || 0;
    const cost = getTalentCost(tal, lv);
    const card = document.createElement('div');
    card.className = 'sanctum-card talent-card';
    card.innerHTML = `
      <div class="sc-left">
        <div class="sc-thumb-box talent-img-box">
          <img src="${tal.img}" alt="${tal.name}" />
        </div>
        <div class="sc-info">
          <div class="sc-title">${tal.icon} ${tal.name} <span class="sc-lv">Lv.${lv}/${tal.maxLv}</span></div>
          <div class="sc-stats">${typeof tal.desc === 'function' ? tal.desc(lv) : tal.desc}</div>
        </div>
      </div>
      <div class="sc-actions"></div>
    `;

    const actBox = card.querySelector('.sc-actions');
    const btnUp = document.createElement('button');
    btnUp.className = 'sc-btn gold';
    if (cost !== null) {
      btnUp.disabled = state.meta.souls < cost;
      btnUp.textContent = `覺醒 🕯️${cost}`;
      btnUp.onclick = () => {
        if (state.meta.souls < cost) return;
        state.meta.souls -= cost;
        state.meta.talents[tal.id] = lv + 1;
        if (tal.id === 'vitality' && onResumeCb) {
          state.playerMaxHp += 15;
          state.playerHp = Math.min(state.playerMaxHp, state.playerHp + 15);
        }
        saveMeta();
        SFX.upgrade();
        updateUI();
        renderSanctum();
      };
    } else {
      btnUp.disabled = true;
      btnUp.textContent = '👑 已滿級';
    }
    actBox.appendChild(btnUp);
    container.appendChild(card);
  });
}

function renderStoryTab(container) {
  const allOrder = [
    ...STORY_ORDER,
    ...(state.meta.unlockedCh2 ? STORY_ORDER_CH2 : []),
    ...(state.meta.unlockedCh3 ? STORY_ORDER_CH3 : [])
  ];
  const allScenes = { ...STORY_SCENES, ...STORY_SCENES_CH2, ...STORY_SCENES_CH3 };
  const unlockedIds = allOrder.filter(id => hasSeenStory(id));
  const seenCount = unlockedIds.length;

  const hint = document.createElement('div');
  hint.className = 'sanctum-hint';
  hint.textContent = seenCount > 0
    ? `已收錄 ${seenCount} 段解鎖劇情。每段僅在首次推進時自動播放一次，隨時可在此重溫。`
    : '尚未解鎖任何劇情。推進主線並擊敗關卡頭目後，看過的章節將自動收錄於此。';
  container.appendChild(hint);

  if (seenCount === 0) {
    const emptyBox = document.createElement('div');
    emptyBox.className = 'story-empty-box';
    emptyBox.innerHTML = '<div style="font-size:28px;margin-bottom:6px;">📜</div><div>踏入鎮魂場推進主線，親眼見證的章節才會出現在這裡。</div>';
    container.appendChild(emptyBox);
  }

  unlockedIds.forEach(id => {
    const scene = allScenes[id];
    if (!scene) return;
    const card = document.createElement('div');
    card.className = 'story-card-item';
    card.innerHTML = `
      <div>
        <div class="story-card-tag">${scene.tag}</div>
        <div class="story-card-title">${scene.title}</div>
        <div class="story-card-hint">點擊右側按鈕即可重溫過場插畫與劇情</div>
      </div>
      <div></div>
    `;
    const btnWrap = card.lastElementChild;
    const btnPlay = document.createElement('button');
    btnPlay.className = 'sc-btn gold';
    btnPlay.textContent = '▶ 重看';
    btnPlay.onclick = () => {
      SFX.click();
      showStoryCard(
        { ...scene, btn: '返回劇情回顧' },
        () => {
          hideOverlay();
          renderSanctum();
        },
        null,
        null,
        { isReplay: true }
      );
    };
    btnWrap.appendChild(btnPlay);
    container.appendChild(card);
  });

  if (seenCount > 0) {
    const resetWrap = document.createElement('div');
    resetWrap.className = 'story-reset-wrap';
    const btnReset = document.createElement('button');
    btnReset.className = 'sc-btn';
    btnReset.textContent = '🔄 重置劇情已讀紀錄（下次推進重新自動播放）';
    btnReset.onclick = () => {
      SFX.click();
      resetSeenStories();
      renderSanctum();
    };
    resetWrap.appendChild(btnReset);
    container.appendChild(resetWrap);
  }
}

function renderSaveTab(container) {
  const savedRun = loadRunProgress();
  const statusCard = document.createElement('div');
  statusCard.className = 'save-panel-card';

  const runLine = savedRun
    ? `${savedRun.chapter === 3 ? '第三章' : (savedRun.chapter === 2 ? '第二章' : '第一章')} · 第 ${savedRun.stage} 戰（HP ${savedRun.playerHp}/${savedRun.playerMaxHp}）`
    : '目前無進行中對局';

  statusCard.innerHTML = `
    <div class="save-card-title">💾 本機自動存檔狀態</div>
    <div class="save-stat-row"><span>永久鎮魂幣</span><strong>🕯️ ${state.meta.souls}</strong></div>
    <div class="save-stat-row"><span>已解鎖怪獸</span><strong>${state.meta.unlocked.length} 隻</strong></div>
    <div class="save-stat-row"><span>章節解鎖</span><strong>${state.meta.unlockedCh3 ? '第一章 ＋ 第二章 ＋ 第三章' : (state.meta.unlockedCh2 ? '第一章 ＋ 第二章' : '第一章（通關第 6 戰解鎖第二章）')}</strong></div>
    <div class="save-stat-row"><span>局內自動續關</span><strong>${runLine}</strong></div>
    <div class="save-tip">每進入新關卡時會自動儲存對局起點，重整網頁可直接續玩；陣亡後清除當局進度。</div>
  `;
  container.appendChild(statusCard);

  if (savedRun) {
    const abandonBtn = document.createElement('button');
    abandonBtn.className = 'save-ghost-btn';
    abandonBtn.textContent = '🧹 清除目前局內續關檔（保留所有永久養成）';
    abandonBtn.onclick = () => {
      SFX.click();
      clearRunProgress();
      onResumeCb = null;
      renderSanctum();
    };
    container.appendChild(abandonBtn);
  }

  const transferCard = document.createElement('div');
  transferCard.className = 'save-panel-card';
  transferCard.innerHTML = `
    <div class="save-card-title">🔄 存檔碼備份／跨裝置轉移</div>
    <div class="save-tip">複製存檔碼可備份到記事本或貼到其他瀏覽器還原完整進度。</div>
  `;
  const msgEl = document.createElement('div');
  msgEl.className = 'save-msg hidden';

  const btnRow = document.createElement('div');
  btnRow.className = 'save-btn-row';

  const btnCopy = document.createElement('button');
  btnCopy.className = 'save-ghost-btn primary';
  btnCopy.textContent = '📋 複製存檔碼';
  btnCopy.onclick = () => {
    SFX.click();
    const code = exportSaveCode();
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(code).then(() => {
        msgEl.textContent = '✅ 已複製存檔碼到剪貼簿！';
        msgEl.className = 'save-msg ok';
      }).catch(() => {
        window.prompt('請長按全選複製存檔碼：', code);
      });
    } else {
      window.prompt('請長按全選複製存檔碼：', code);
    }
  };

  const btnImport = document.createElement('button');
  btnImport.className = 'save-ghost-btn';
  btnImport.textContent = '📥 貼上還原';
  btnImport.onclick = () => {
    SFX.click();
    const input = window.prompt('請貼上以 RS1: 開頭的存檔碼：');
    if (!input) return;
    const res = importSaveCode(input);
    msgEl.textContent = res.msg;
    msgEl.className = `save-msg ${res.ok ? 'ok' : 'err'}`;
    if (res.ok) {
      updateUI();
      setTimeout(() => renderSanctum(), 700);
    }
  };

  btnRow.appendChild(btnCopy);
  btnRow.appendChild(btnImport);
  transferCard.appendChild(btnRow);
  transferCard.appendChild(msgEl);
  container.appendChild(transferCard);

  const resetBtn = document.createElement('button');
  resetBtn.className = `save-ghost-btn danger ${confirmResetArmed ? 'armed' : ''}`;
  resetBtn.textContent = confirmResetArmed
    ? '⚠️ 再次點擊確認：將清空所有鎮魂幣、天賦與進度！'
    : '🗑️ 重置全部存檔';
  resetBtn.onclick = () => {
    SFX.click();
    if (!confirmResetArmed) {
      confirmResetArmed = true;
      renderSanctum();
      return;
    }
    confirmResetArmed = false;
    resetAllSaves();
    onResumeCb = null;
    updateUI();
    renderSanctum();
  };
  container.appendChild(resetBtn);
}
