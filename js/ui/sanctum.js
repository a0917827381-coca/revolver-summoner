// 局外永久養成「🕯️ 鎮魂培育室」：自由搭配 3 槍出戰梯隊、解鎖全部 9 隻怪獸、永久升等與 4 條召喚師血脈天賦

import { state, saveMeta } from '../core/state.js';
import { MONSTERS, TIER_POOLS } from '../data/monsters.js';
import {
  TALENTS,
  MONSTER_UNLOCK_COSTS,
  getMonsterLevelMult,
  getMonsterUpgradeCost,
  getTalentCost
} from '../data/evolution.js';
import { SFX } from '../core/audio.js';

let activeTab = 'monsters'; // 'monsters' | 'talents'
let onStartRunCb = null;

export function openSanctum(onStartRun) {
  onStartRunCb = onStartRun;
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
  const btnGo = document.getElementById('btnSanctumStart');

  if (!bodyEl) return;
  if (soulsEl) soulsEl.textContent = `🕯️ ${state.meta.souls}`;

  if (tabMon && tabTal) {
    tabMon.classList.toggle('active', activeTab === 'monsters');
    tabTal.classList.toggle('active', activeTab === 'talents');
    tabMon.onclick = () => { activeTab = 'monsters'; SFX.click(); renderSanctum(); };
    tabTal.onclick = () => { activeTab = 'talents'; SFX.click(); renderSanctum(); };
  }

  if (btnGo) {
    btnGo.onclick = () => {
      SFX.click();
      closeSanctum();
      if (onStartRunCb) onStartRunCb();
    };
  }

  bodyEl.innerHTML = '';

  if (activeTab === 'monsters') {
    renderMonstersTab(bodyEl);
  } else {
    renderTalentsTab(bodyEl);
  }
}

function renderMonstersTab(container) {
  // 1. 目前出戰梯隊預覽列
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

  // 2. 分階展示全部 9 隻怪獸（解鎖 / 設為出戰 / 永久升級）
  TIER_POOLS.forEach((pool, tierIdx) => {
    const secTitle = document.createElement('div');
    secTitle.className = 'sanctum-sec-title';
    secTitle.textContent = `── ${tierTags[tierIdx]}候選怪獸 ──`;
    container.appendChild(secTitle);

    pool.forEach(monId => {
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
        btnUnlock.textContent = `🔓 🕯️${unlockCost}`;
        btnUnlock.onclick = () => {
          if (state.meta.souls < unlockCost) return;
          state.meta.souls -= unlockCost;
          state.meta.unlocked.push(monId);
          state.meta.monLevels[monId] = 1;
          state.meta.loadout[tierIdx] = monId;
          saveMeta();
          SFX.upgrade();
          renderSanctum();
        };
        actBox.appendChild(btnUnlock);
      } else {
        const btnEquip = document.createElement('button');
        btnEquip.className = `sc-btn ${equipped ? 'active' : ''}`;
        btnEquip.textContent = equipped ? '✔ 出戰中' : '設為出戰';
        btnEquip.disabled = equipped;
        btnEquip.onclick = () => {
          state.meta.loadout[tierIdx] = monId;
          saveMeta();
          SFX.click();
          renderSanctum();
        };
        actBox.appendChild(btnEquip);

        const btnUp = document.createElement('button');
        btnUp.className = 'sc-btn gold';
        if (upCost === null) {
          btnUp.textContent = 'MAX';
          btnUp.disabled = true;
        } else {
          btnUp.textContent = `⬆ 🕯️${upCost}`;
          btnUp.disabled = state.meta.souls < upCost;
          btnUp.onclick = () => {
            if (state.meta.souls < upCost) return;
            state.meta.souls -= upCost;
            state.meta.monLevels[monId] = lv + 1;
            saveMeta();
            SFX.upgrade();
            renderSanctum();
          };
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
  hint.textContent = '消耗「🕯️ 鎮魂幣」永久覺醒召喚師血脈，每局都會生效！';
  container.appendChild(hint);

  TALENTS.forEach(tal => {
    const lv = state.meta.talents[tal.id] || 0;
    const cost = getTalentCost(tal, lv);
    const pips = Array.from({ length: tal.maxLv }, (_, i) =>
      `<span class="tal-pip ${i < lv ? 'lit' : ''}"></span>`
    ).join('');

    const card = document.createElement('div');
    card.className = 'sanctum-card talent';
    card.innerHTML = `
      <div class="sc-left">
        <div class="sc-thumb-box talent-icon">
          <img src="${tal.img}" alt="${tal.name}" />
        </div>
        <div class="sc-info">
          <div class="sc-title">${tal.name} <span class="sc-lv">Lv.${lv}/${tal.maxLv}</span></div>
          <div class="tal-pips">${pips}</div>
          <div class="sc-stats">${tal.desc(lv)}</div>
        </div>
      </div>
      <div class="sc-actions"></div>
    `;

    const actBox = card.querySelector('.sc-actions');
    const btn = document.createElement('button');
    btn.className = 'sc-btn gold';
    if (cost === null) {
      btn.textContent = '已滿級';
      btn.disabled = true;
    } else {
      btn.textContent = `覺醒 🕯️${cost}`;
      btn.disabled = state.meta.souls < cost;
      btn.onclick = () => {
        if (state.meta.souls < cost) return;
        state.meta.souls -= cost;
        state.meta.talents[tal.id] = lv + 1;
        saveMeta();
        SFX.upgrade();
        renderSanctum();
      };
    }
    actBox.appendChild(btn);
    container.appendChild(card);
  });
}
