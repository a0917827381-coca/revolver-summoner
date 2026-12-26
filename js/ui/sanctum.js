// 局外永久養成「🕯️ 鎮魂培育室」：自由搭配 3 槍出戰梯隊、解鎖全部 9 隻怪獸、永久升等、4 條召喚師血脈與「📖 劇情回顧」

import { state, saveMeta, hasSeenStory, resetSeenStories } from '../core/state.js';
import { MONSTERS, TIER_POOLS } from '../data/monsters.js';
import { STORY_SCENES, STORY_ORDER, STORY_SCENES_CH2, STORY_ORDER_CH2 } from '../data/story.js';
import {
  TALENTS,
  MONSTER_UNLOCK_COSTS,
  getMonsterLevelMult,
  getMonsterUpgradeCost,
  getTalentCost
} from '../data/evolution.js';
import { SFX } from '../core/audio.js';
import { showStoryCard, hideOverlay, updateUI } from './hud.js';

let activeTab = 'monsters'; // 'monsters' | 'talents' | 'story'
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
  const btnResume = document.getElementById('btnSanctumResume');
  const btnGo = document.getElementById('btnSanctumStart');

  if (!bodyEl) return;
  if (soulsEl) soulsEl.textContent = `🕯️ ${state.meta.souls}`;

  if (tabMon && tabTal) {
    tabMon.classList.toggle('active', activeTab === 'monsters');
    tabTal.classList.toggle('active', activeTab === 'talents');
    if (tabStory) tabStory.classList.toggle('active', activeTab === 'story');
    tabMon.onclick = () => { activeTab = 'monsters'; SFX.click(); renderSanctum(); };
    tabTal.onclick = () => { activeTab = 'talents'; SFX.click(); renderSanctum(); };
    if (tabStory) tabStory.onclick = () => { activeTab = 'story'; SFX.click(); renderSanctum(); };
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

  if (btnGo) {
    const chName = state.chapter === 2 ? '🚂 出征第二章：極寒列車（4空2實）' : '🩸 出征第一章：六膛鎮魂場（5空1實）';
    btnGo.className = onResumeCb ? 'secondary-btn' : 'primary-btn';
    btnGo.textContent = onResumeCb ? `🔄 切換／重開：${chName}` : chName;
    btnGo.onclick = () => {
      SFX.click();
      closeSanctum();
      if (onStartRunCb) onStartRunCb();
    };
  }

  bodyEl.innerHTML = '';

  if (activeTab === 'monsters') {
    renderMonstersTab(bodyEl);
  } else if (activeTab === 'talents') {
    renderTalentsTab(bodyEl);
  } else {
    renderStoryTab(bodyEl);
  }
}

const CH2_ONLY_MONSTERS = new Set(['frost_guard', 'ice_inquisitor', 'permafrost_mech']);

function renderMonstersTab(container) {
  if (!state.meta.unlockedCh2) {
    state.chapter = 1;
  } else {
    const chBar = document.createElement('div');
    chBar.className = 'sanctum-ch-switch';
    const b1 = document.createElement('button');
    b1.className = `ch-pill-btn ${state.chapter === 1 ? 'active' : ''}`;
    b1.textContent = '🔫 第一章：鎮魂場 (5空1實)';
    b1.onclick = () => { state.chapter = 1; SFX.click(); renderSanctum(); };
    const b2 = document.createElement('button');
    b2.className = `ch-pill-btn ch2 ${state.chapter === 2 ? 'active' : ''}`;
    b2.textContent = '🚂 第二章：極寒列車 (4空2實)';
    b2.onclick = () => { state.chapter = 2; SFX.click(); renderSanctum(); };
    chBar.appendChild(b1);
    chBar.appendChild(b2);
    container.appendChild(chBar);
  }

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
  const allOrder = state.meta.unlockedCh2 ? [...STORY_ORDER, ...STORY_ORDER_CH2] : [...STORY_ORDER];
  const allScenes = { ...STORY_SCENES, ...STORY_SCENES_CH2 };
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
