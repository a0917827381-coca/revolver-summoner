// v11.1 一體化單屏零捲軸主大廳（Home Hub）：出征／3分頁召喚獸牆＋器官簡介強化彈窗／血脈／劇情回顧／存檔

import {
  state,
  saveMeta,
  getMaxUnlockedStage,
  loadRunProgress,
  clearRunProgress,
  exportSaveCode,
  importSaveCode,
  resetAllSaves,
  hasSeenStory,
  resetSeenStories
} from '../core/state.js?v=14.2';
import { MONSTERS, TIER_POOLS } from '../data/monsters.js?v=14.2';
import {
  STORY_SCENES,
  STORY_ORDER,
  STORY_SCENES_CH2,
  STORY_ORDER_CH2,
  STORY_SCENES_CH3,
  STORY_ORDER_CH3
} from '../data/story.js?v=14.2';
import {
  TALENTS,
  MUTATIONS,
  MONSTER_UNLOCK_COSTS,
  getMonsterLevelMult,
  getMonsterUpgradeCost,
  getTalentCost,
  getMaxMutationSlots
} from '../data/evolution.js?v=14.2';
import { SFX } from '../core/audio.js?v=14.2';
import { showStoryCard, hideOverlay, updateUI } from './hud.js?v=14.2';
import { ICONS } from './icons.js?v=14.2';

let activeTab = 'campaign'; // 'campaign' | 'monsters' | 'talents' | 'story' | 'save'
let activeMonsterTier = 0; // 0: 先鋒, 1: 菁英, 2: 王牌
let confirmResetArmed = false;
let onStartRunCb = null;
let onResumeCb = null;
let isResumeLiveBattle = false;

const CH2_ONLY_MONSTERS = new Set(['frost_guard', 'ice_inquisitor', 'permafrost_mech']);
const CH3_ONLY_MONSTERS = new Set(['clockwork_knight', 'crimson_nun', 'fallen_seraph']);

const TIER_META = [
  { tier: 1, title: '第 1 槍先鋒', short: '先鋒', badge: '前排先鋒', poolIdx: 0 },
  { tier: 2, title: '第 2 槍菁英', short: '菁英', badge: '核心菁英', poolIdx: 1 },
  { tier: 3, title: '第 3 槍王牌', short: '王牌', badge: '全場王牌', poolIdx: 2 }
];

const NAV_DEFS = [
  { id: 'tabCampaign', key: 'campaign', label: '出征', icon: ICONS.campaign, title: '六膛鎮魂場' },
  { id: 'tabMonsters', key: 'monsters', label: '召喚獸', icon: ICONS.monsters, title: '召喚獸殿堂' },
  { id: 'tabTalents', key: 'talents', label: '血脈', icon: ICONS.bloodline, title: '召喚師血脈' },
  { id: 'tabStory', key: 'story', label: '劇情', icon: ICONS.story, title: '鎮魂紀事錄' },
  { id: 'tabSave', key: 'save', label: '存檔', icon: ICONS.save, title: '契約存檔庫' }
];

export function openSanctum(onStartRun, onResume = null, opts = {}) {
  onStartRunCb = onStartRun;
  onResumeCb = onResume;
  isResumeLiveBattle = !!opts.isLiveResume;
  if (opts.tab) activeTab = opts.tab;
  else activeTab = 'campaign';

  state.phase = 'SANCTUM';
  const wrap = document.getElementById('sanctumOverlay');
  if (wrap) {
    wrap.classList.add('show');
    wireMonsterDetailClose();
    renderSanctum();
  }
}

export function closeSanctum() {
  closeMonsterDetail();
  const wrap = document.getElementById('sanctumOverlay');
  if (wrap) wrap.classList.remove('show');
}

function wireMonsterDetailClose() {
  const modal = document.getElementById('monsterDetailModal');
  const btnClose = document.getElementById('btnCloseMonsterDetail');
  if (btnClose && !btnClose.dataset.wired) {
    btnClose.dataset.wired = '1';
    btnClose.innerHTML = ICONS.close;
    btnClose.onclick = () => {
      SFX.click();
      closeMonsterDetail();
    };
  }
  if (modal && !modal.dataset.wired) {
    modal.dataset.wired = '1';
    modal.addEventListener('click', e => {
      if (e.target === modal) {
        SFX.click();
        closeMonsterDetail();
      }
    });
  }
}

export function renderSanctum() {
  const bodyEl = document.getElementById('sanctumBody');
  const soulsEl = document.getElementById('sanctumSouls');
  const titleEl = document.getElementById('homeHeaderTitle');
  if (!bodyEl) return;

  if (soulsEl) {
    soulsEl.innerHTML = `${ICONS.soul}<span>${state.meta.souls}</span>`;
    soulsEl.classList.toggle('highlight', activeTab === 'monsters' || activeTab === 'talents');
  }

  const activeNav = NAV_DEFS.find(n => n.key === activeTab) || NAV_DEFS[0];
  if (titleEl) titleEl.textContent = activeNav.title;

  NAV_DEFS.forEach(n => {
    const btn = document.getElementById(n.id);
    if (!btn) return;
    btn.classList.toggle('active', activeTab === n.key);
    if (!btn.dataset.rendered) {
      btn.dataset.rendered = '1';
      btn.innerHTML = `<span class="hnav-ico">${n.icon}</span><span class="hnav-lbl">${n.label}</span>`;
    }
    btn.onclick = () => {
      if (activeTab === n.key) return;
      activeTab = n.key;
      confirmResetArmed = false;
      SFX.click();
      renderSanctum();
    };
  });

  bodyEl.innerHTML = '';
  bodyEl.className = `sanctum-body home-body tab-${activeTab}`;
  bodyEl.scrollTop = 0;

  if (activeTab === 'campaign') {
    renderCampaignTab(bodyEl);
  } else if (activeTab === 'monsters') {
    renderMonstersTab(bodyEl);
  } else if (activeTab === 'talents') {
    renderTalentsTab(bodyEl);
  } else if (activeTab === 'story') {
    renderStoryTab(bodyEl);
  } else {
    renderSaveTab(bodyEl);
  }
}

function getEffectiveChapter() {
  if (state.chapter === 3 && !state.meta.unlockedCh3) state.chapter = state.meta.unlockedCh2 ? 2 : 1;
  if (state.chapter === 2 && !state.meta.unlockedCh2) state.chapter = 1;
  return state.chapter;
}

/** 取得目前對局（或續關存檔）中某隻召喚獸身上已裝配的異變器官 ID 陣列 */
function getEquippedMutationsForMonster(monId) {
  if (Array.isArray(state.roster) && state.roster.length > 0) {
    const entry = state.roster.find(r => r.id === monId);
    if (entry && Array.isArray(entry.mutations)) return entry.mutations;
  }
  const saved = loadRunProgress();
  if (saved && Array.isArray(saved.roster)) {
    const entry = saved.roster.find(r => r.id === monId);
    if (entry && Array.isArray(entry.mutations)) return entry.mutations;
  }
  return [];
}

function renderCampaignTab(container) {
  const ch = getEffectiveChapter();
  const maxStage = getMaxUnlockedStage(ch);
  if (!state.selectedStartStage || state.selectedStartStage > maxStage || state.selectedStartStage < 1) {
    state.selectedStartStage = maxStage;
  }

  const wrap = document.createElement('div');
  wrap.className = 'camp-fit-wrap';

  // 1. 繼續對局單行橫幅（有進度才出現）
  if (onResumeCb) {
    const savedRun = loadRunProgress();
    let resumeText = '返回目前對局';
    if (!isResumeLiveBattle && savedRun) {
      const chTag = savedRun.chapter === 3 ? '第三章' : (savedRun.chapter === 2 ? '第二章' : '第一章');
      const stTag = savedRun.stage <= 6 ? `第 ${savedRun.stage}/6 戰` : `無盡第 ${savedRun.stage} 戰`;
      resumeText = `繼續對局 · ${chTag} ${stTag}（HP ${savedRun.playerHp}/${savedRun.playerMaxHp}）`;
    }
    const resumeBtn = document.createElement('button');
    resumeBtn.className = 'home-resume-card compact';
    resumeBtn.innerHTML = `
      <span class="hrc-ico">${isResumeLiveBattle ? ICONS.back : ICONS.play}</span>
      <span class="hrc-title">${resumeText}</span>
    `;
    resumeBtn.onclick = () => {
      SFX.click();
      closeSanctum();
      onResumeCb();
    };
    wrap.appendChild(resumeBtn);
  }

  // 2. 三章選擇卡片（緊湊單屏）
  const chList = document.createElement('div');
  chList.className = 'home-chapter-list compact';
  const chapters = [
    { num: 1, title: '第一章 · 六膛鎮魂場', ammo: '5空1實', perk: '心跳 QTE・精準格擋', icon: ICONS.ch1, unlocked: true, lockHint: '解鎖中' },
    { num: 2, title: '第二章 · 極寒列車', ammo: '4空2實', perk: '子彈時間・拖曳狙擊', icon: ICONS.ch2, unlocked: !!state.meta.unlockedCh2, lockHint: '通關第一章第 6 戰開啟' },
    { num: 3, title: '第三章 · 猩紅鐘樓', ammo: '3空3實', perk: '空槍充能・雙魔合擊', icon: ICONS.ch3, unlocked: !!state.meta.unlockedCh3, lockHint: '通關第二章第 6 戰開啟' }
  ];

  chapters.forEach(item => {
    const card = document.createElement('button');
    card.className = `home-ch-card ch-${item.num}${ch === item.num ? ' active' : ''}${item.unlocked ? '' : ' locked'}`;
    card.disabled = !item.unlocked;
    card.innerHTML = `
      <span class="hch-ico">${item.unlocked ? item.icon : ICONS.lock}</span>
      <span class="hch-body">
        <span class="hch-title">${item.title}</span>
        <span class="hch-sub">${item.unlocked ? item.perk : item.lockHint}</span>
      </span>
      <span class="hch-ammo">${item.ammo}</span>
    `;
    if (item.unlocked) {
      card.onclick = () => {
        SFX.click();
        state.chapter = item.num;
        state.selectedStartStage = getMaxUnlockedStage(item.num);
        renderSanctum();
        updateUI();
      };
    }
    chList.appendChild(card);
  });
  wrap.appendChild(chList);

  // 3. 精修 1–6 起點關卡圓點條
  const stageRow = document.createElement('div');
  stageRow.className = 'home-stage-box';
  const stageLbl = document.createElement('div');
  stageLbl.className = 'hsb-label';
  stageLbl.textContent = `起點關卡（${maxStage}/6）`;
  const dotsWrap = document.createElement('div');
  dotsWrap.className = 'hsb-dots';
  for (let st = 1; st <= 6; st++) {
    const b = document.createElement('button');
    const unlocked = st <= maxStage;
    b.className = `hsb-dot${state.selectedStartStage === st ? ' active' : ''}${unlocked ? '' : ' locked'}`;
    b.disabled = !unlocked;
    if (unlocked) b.textContent = `${st}`;
    else b.innerHTML = ICONS.lock;
    if (unlocked) {
      b.onclick = () => {
        SFX.click();
        state.selectedStartStage = st;
        renderSanctum();
      };
    }
    dotsWrap.appendChild(b);
  }
  stageRow.appendChild(stageLbl);
  stageRow.appendChild(dotsWrap);
  wrap.appendChild(stageRow);

  // 4. 目前出戰梯隊 3 格速覽（點擊直接開簡介視窗）
  const squadStrip = document.createElement('div');
  squadStrip.className = 'home-squad-strip compact';
  const sqHead = document.createElement('div');
  sqHead.className = 'hsq-head';
  sqHead.innerHTML = `<span>出戰梯隊</span><button class="hsq-edit-btn" type="button">更換 / 強化 ›</button>`;
  sqHead.querySelector('.hsq-edit-btn').onclick = () => {
    SFX.click();
    activeTab = 'monsters';
    renderSanctum();
  };
  squadStrip.appendChild(sqHead);

  const sqGrid = document.createElement('div');
  sqGrid.className = 'hsq-grid';
  TIER_META.forEach(tm => {
    const id = state.meta.loadout[tm.poolIdx];
    const m = MONSTERS[id];
    const lv = state.meta.monLevels[id] || 1;
    const mutCount = getEquippedMutationsForMonster(id).length;
    const item = document.createElement('button');
    item.className = 'hsq-slot';
    item.style.setProperty('--mon-col', m.color || '#f59e0b');
    item.innerHTML = `
      <span class="hsq-role">${tm.short}${mutCount > 0 ? ` · ${mutCount}器` : ''}</span>
      <img src="${m.sprite}" alt="${m.name}" class="hsq-img" />
      <span class="hsq-name">${m.name}</span>
      <span class="hsq-lv">Lv.${lv}</span>
    `;
    item.onclick = () => {
      SFX.click();
      openMonsterDetail(id, tm.poolIdx);
    };
    sqGrid.appendChild(item);
  });
  squadStrip.appendChild(sqGrid);
  wrap.appendChild(squadStrip);

  // 5. 底部出征主按鈕（一屏內直接可見）
  const chName = ch === 3 ? '第三章' : (ch === 2 ? '第二章' : '第一章');
  const chIco = ch === 3 ? ICONS.ch3 : (ch === 2 ? ICONS.ch2 : ICONS.ch1);
  const goBtn = document.createElement('button');
  goBtn.className = `primary-btn home-launch-btn ch-${ch}`;
  goBtn.innerHTML = `${chIco}<span>出征${chName} · 第 ${state.selectedStartStage} 戰</span>`;
  goBtn.onclick = () => {
    SFX.click();
    closeSanctum();
    if (onStartRunCb) onStartRunCb(state.selectedStartStage);
  };
  wrap.appendChild(goBtn);

  container.appendChild(wrap);
}

/** 召喚獸殿堂：零捲軸 3 分頁（先鋒 / 菁英 / 王牌），每頁 5 隻一屏置中呈現 */
function renderMonstersTab(container) {
  const wrap = document.createElement('div');
  wrap.className = 'mon-fit-wrap';

  // 頂部 3 分類切換列
  const segBar = document.createElement('div');
  segBar.className = 'mon-tier-tabs';
  TIER_META.forEach(tm => {
    const eqId = state.meta.loadout[tm.poolIdx];
    const eqName = MONSTERS[eqId]?.name || '';
    const btn = document.createElement('button');
    btn.className = `mtt-btn${activeMonsterTier === tm.poolIdx ? ' active' : ''}`;
    btn.innerHTML = `<span class="mtt-main">${tm.title}</span><span class="mtt-sub">${eqName}</span>`;
    btn.onclick = () => {
      if (activeMonsterTier === tm.poolIdx) return;
      activeMonsterTier = tm.poolIdx;
      SFX.click();
      renderSanctum();
    };
    segBar.appendChild(btn);
  });
  wrap.appendChild(segBar);

  // 中央 5 隻召喚獸置中卡片牆（上 3 下 2，完全免滑動）
  const tm = TIER_META[activeMonsterTier] || TIER_META[0];
  const pool = TIER_POOLS[tm.poolIdx];
  const stageArea = document.createElement('div');
  stageArea.className = 'mon-five-stage';

  pool.forEach(id => {
    const m = MONSTERS[id];
    const unlocked = state.meta.unlocked.includes(id);
    const equipped = state.meta.loadout[tm.poolIdx] === id;
    const lv = state.meta.monLevels[id] || 1;
    const needCh2 = CH2_ONLY_MONSTERS.has(id) && !state.meta.unlockedCh2;
    const needCh3 = CH3_ONLY_MONSTERS.has(id) && !state.meta.unlockedCh3;
    const unlockCost = MONSTER_UNLOCK_COSTS[id] || 50;
    const upCost = getMonsterUpgradeCost(lv);
    const canAfford = unlocked ? state.meta.souls >= upCost : (!needCh2 && !needCh3 && state.meta.souls >= unlockCost);
    const mutCount = getEquippedMutationsForMonster(id).length;

    const card = document.createElement('button');
    card.className = `mon-tile five-card${equipped ? ' equipped' : ''}${unlocked ? '' : ' locked'}`;
    card.style.setProperty('--mon-col', m.color || '#f59e0b');
    card.innerHTML = `
      ${equipped ? `<span class="mt-badge active">${ICONS.check} 出戰</span>` : ''}
      ${!unlocked ? `<span class="mt-badge lock">${ICONS.lock}</span>` : `<span class="mt-lv">Lv.${lv}</span>`}
      ${canAfford && unlocked ? '<span class="mt-up-dot" title="可強化"></span>' : ''}
      <div class="mt-art-wrap">
        <div class="mt-glow"></div>
        <img src="${m.sprite}" alt="${m.name}" class="mt-art" />
      </div>
      <div class="mt-name">${m.name}</div>
      <div class="mt-sub">${unlocked ? (mutCount > 0 ? `已裝 ${mutCount} 器官` : (m.isAoe ? '全場 AOE' : tm.badge)) : (needCh3 ? '第三章解鎖' : (needCh2 ? '第二章解鎖' : `${unlockCost} 鎮魂幣`))}</div>
    `;
    card.onclick = () => {
      SFX.click();
      openMonsterDetail(id, tm.poolIdx);
    };
    stageArea.appendChild(card);
  });
  wrap.appendChild(stageArea);

  const footTip = document.createElement('div');
  footTip.className = 'mon-foot-tip';
  footTip.textContent = '點擊召喚獸開啟簡介視窗，查看器官、技能並強化升等';
  wrap.appendChild(footTip);

  container.appendChild(wrap);
}

// ===== 專屬召喚獸精美簡介＆強化視窗（精簡無冗字＋異變器官欄） =====
function clearMonsterDetailFx() {
  const lvFloat = document.getElementById('mdLvFloat');
  const burstLayer = document.getElementById('mdBurstLayer');
  const spriteWrap = document.getElementById('mdSpriteWrap');
  if (lvFloat) {
    lvFloat.classList.remove('show');
    lvFloat.textContent = '';
  }
  if (burstLayer) burstLayer.innerHTML = '';
  if (spriteWrap) spriteWrap.classList.remove('levelup-pop');
}

function openMonsterDetail(monId, tierIdx) {
  const modal = document.getElementById('monsterDetailModal');
  if (!modal) return;
  clearMonsterDetailFx();
  renderMonsterDetail(monId, tierIdx, false);
  modal.classList.add('open');
}

function closeMonsterDetail() {
  clearMonsterDetailFx();
  const modal = document.getElementById('monsterDetailModal');
  if (modal) modal.classList.remove('open');
}

function triggerUpgradeJuicyFx(newLv) {
  const spriteWrap = document.getElementById('mdSpriteWrap');
  const burstLayer = document.getElementById('mdBurstLayer');
  const lvFloat = document.getElementById('mdLvFloat');
  const statsGrid = document.getElementById('mdStatsGrid');

  if (spriteWrap) {
    spriteWrap.classList.remove('levelup-pop');
    void spriteWrap.offsetWidth;
    spriteWrap.classList.add('levelup-pop');
  }
  if (statsGrid) {
    statsGrid.classList.remove('stat-flash');
    void statsGrid.offsetWidth;
    statsGrid.classList.add('stat-flash');
  }
  if (lvFloat) {
    lvFloat.textContent = `LEVEL UP · Lv.${newLv}!`;
    lvFloat.classList.remove('show');
    void lvFloat.offsetWidth;
    lvFloat.classList.add('show');
  }
  if (burstLayer) {
    burstLayer.innerHTML = '';
    const ring = document.createElement('div');
    ring.className = 'md-shock-ring';
    burstLayer.appendChild(ring);
    for (let i = 0; i < 16; i++) {
      const sp = document.createElement('span');
      sp.className = 'md-spark';
      const ang = (i / 16) * Math.PI * 2;
      const dist = 48 + (i % 3) * 22;
      sp.style.setProperty('--dx', `${Math.cos(ang) * dist}px`);
      sp.style.setProperty('--dy', `${Math.sin(ang) * dist}px`);
      sp.style.setProperty('--delay', `${(i % 4) * 22}ms`);
      burstLayer.appendChild(sp);
    }
  }
}

function renderMonsterDetail(monId, tierIdx, justUpgraded = false) {
  const m = MONSTERS[monId];
  if (!m) return;
  const tIdx = typeof tierIdx === 'number' ? tierIdx : Math.max(0, (m.tier || 1) - 1);
  const tm = TIER_META[tIdx] || TIER_META[0];
  const unlocked = state.meta.unlocked.includes(monId);
  const equipped = state.meta.loadout[tIdx] === monId;
  const lv = state.meta.monLevels[monId] || 1;
  const curMult = getMonsterLevelMult(lv);
  const nextMult = getMonsterLevelMult(lv + 1);
  const curAtk = Math.round(m.atk * curMult);
  const curHp = Math.round(m.hp * curMult);
  const nextAtk = Math.round(m.atk * nextMult);
  const nextHp = Math.round(m.hp * nextMult);
  const unlockCost = MONSTER_UNLOCK_COSTS[monId] || 50;
  const upCost = getMonsterUpgradeCost(lv);
  const needCh2 = CH2_ONLY_MONSTERS.has(monId) && !state.meta.unlockedCh2;
  const needCh3 = CH3_ONLY_MONSTERS.has(monId) && !state.meta.unlockedCh3;

  const cardEl = document.getElementById('mdCard');
  const auraEl = document.getElementById('mdAura');
  const badgeEl = document.getElementById('mdTierBadge');
  const spriteEl = document.getElementById('mdSprite');
  const nameEl = document.getElementById('mdName');
  const lvPillEl = document.getElementById('mdLvPill');
  const statsEl = document.getElementById('mdStatsGrid');
  const mutsEl = document.getElementById('mdMutationsBox');
  const skillsEl = document.getElementById('mdSkillsBox');
  const actionsEl = document.getElementById('mdActions');

  if (cardEl) cardEl.style.setProperty('--mon-col', m.color || '#f59e0b');
  if (auraEl) auraEl.style.background = `radial-gradient(circle, ${m.color || '#f59e0b'}55 0%, transparent 70%)`;
  if (badgeEl) badgeEl.textContent = `${tm.title} · ${m.isAoe ? '全場 AOE' : tm.badge}`;
  if (spriteEl) {
    spriteEl.src = m.sprite;
    spriteEl.alt = m.name;
    spriteEl.classList.toggle('locked-sil', !unlocked);
  }
  if (nameEl) nameEl.textContent = m.name;
  if (lvPillEl) {
    lvPillEl.textContent = unlocked ? `Lv.${lv}` : '未解鎖';
    lvPillEl.classList.toggle('locked', !unlocked);
  }

  if (statsEl) {
    statsEl.innerHTML = `
      <div class="md-stat-card">
        <span class="mds-lbl">${ICONS.atk} 攻</span>
        <span class="mds-val">
          <span class="mds-cur">${curAtk}</span>
          ${unlocked ? `<span class="mds-arrow">→</span><span class="mds-next">${nextAtk}</span>` : ''}
        </span>
      </div>
      <div class="md-stat-card">
        <span class="mds-lbl">${ICONS.hp} 血</span>
        <span class="mds-val">
          <span class="mds-cur">${curHp}</span>
          ${unlocked ? `<span class="mds-arrow">→</span><span class="mds-next">${nextHp}</span>` : ''}
        </span>
      </div>
    `;
  }

  // 異變器官區塊（顯示目前對局已裝配器官與空槽位）
  if (mutsEl) {
    const maxSlots = getMaxMutationSlots();
    const mutIds = getEquippedMutationsForMonster(monId);
    const chips = [];
    for (let i = 0; i < maxSlots; i++) {
      const mid = mutIds[i];
      const def = mid ? MUTATIONS[mid] : null;
      if (def) {
        chips.push(`<span class="md-mut-chip filled" title="${def.desc || ''}"><strong>${def.name}</strong></span>`);
      } else {
        chips.push(`<span class="md-mut-chip empty">空槽位</span>`);
      }
    }
    const detailLine = mutIds.length > 0
      ? mutIds.map(id => MUTATIONS[id] ? `${MUTATIONS[id].name}：${MUTATIONS[id].shortDesc || MUTATIONS[id].desc}` : '').filter(Boolean).join(' ／ ')
      : '戰勝祭壇可裝配局內異變器官';
    mutsEl.innerHTML = `
      <div class="md-mut-head">
        <span>異變器官（${mutIds.length}/${maxSlots}）</span>
        <div class="md-mut-chips">${chips.join('')}</div>
      </div>
      <div class="md-mut-desc">${detailLine}</div>
    `;
  }

  // 極簡 3 段升星技能
  if (skillsEl) {
    const skills = m.skills || [];
    skillsEl.innerHTML = skills.map((sk, idx) => `
      <div class="md-skill-row star-${idx + 1}">
        <span class="md-sk-stars">${'★'.repeat(idx + 1)}</span>
        <div class="md-sk-inline"><strong>${sk.name}</strong> · ${sk.desc}</div>
      </div>
    `).join('');
  }

  if (actionsEl) {
    actionsEl.innerHTML = '';
    if (!unlocked) {
      const btnUnlock = document.createElement('button');
      btnUnlock.className = 'primary-btn md-btn-full';
      if (needCh3) {
        btnUnlock.disabled = true;
        btnUnlock.innerHTML = `${ICONS.lock}<span>通關第二章後解鎖</span>`;
      } else if (needCh2) {
        btnUnlock.disabled = true;
        btnUnlock.innerHTML = `${ICONS.lock}<span>通關第一章後解鎖</span>`;
      } else {
        btnUnlock.disabled = state.meta.souls < unlockCost;
        btnUnlock.innerHTML = `${ICONS.soul}<span>解鎖召喚獸（${unlockCost}）</span>`;
        btnUnlock.onclick = () => {
          if (state.meta.souls < unlockCost) return;
          state.meta.souls -= unlockCost;
          state.meta.unlocked.push(monId);
          state.meta.monLevels[monId] = 1;
          saveMeta();
          SFX.upgrade();
          renderSanctum();
          renderMonsterDetail(monId, tIdx, true);
          updateUI();
        };
      }
      actionsEl.appendChild(btnUnlock);
    } else {
      const btnEquip = document.createElement('button');
      btnEquip.className = `md-btn-equip${equipped ? ' active' : ''}`;
      btnEquip.innerHTML = equipped
        ? `${ICONS.check}<span>已出戰</span>`
        : `${ICONS.campaign}<span>設為出戰</span>`;
      btnEquip.disabled = equipped;
      btnEquip.onclick = () => {
        state.meta.loadout[tIdx] = monId;
        saveMeta();
        SFX.click();
        renderSanctum();
        renderMonsterDetail(monId, tIdx, false);
      };

      const btnUp = document.createElement('button');
      btnUp.className = 'md-btn-upgrade';
      btnUp.disabled = state.meta.souls < upCost;
      btnUp.innerHTML = `
        <span class="mdu-top">${ICONS.upgrade}<span>強化 Lv.${lv + 1}</span></span>
        <span class="mdu-cost">${ICONS.soul} ${upCost}</span>
      `;
      btnUp.onclick = () => {
        if (state.meta.souls < upCost) return;
        state.meta.souls -= upCost;
        state.meta.monLevels[monId] = lv + 1;
        saveMeta();
        SFX.upgrade();
        renderSanctum();
        renderMonsterDetail(monId, tIdx, true);
        updateUI();
      };

      actionsEl.appendChild(btnEquip);
      actionsEl.appendChild(btnUp);
    }
  }

  if (justUpgraded) {
    triggerUpgradeJuicyFx(state.meta.monLevels[monId] || 1);
  }
}

function renderTalentsTab(container) {
  const hint = document.createElement('div');
  hint.className = 'sanctum-hint';
  hint.textContent = '跨章節永久加成，所有對局自動生效。';
  container.appendChild(hint);

  const TALENT_ICONS = {
    vitality: ICONS.talentVitality,
    ember_soul: ICONS.talentEmber,
    blood_lord: ICONS.talentBlood,
    reroll_eye: ICONS.talentEye
  };

  TALENTS.forEach(t => {
    const lv = state.meta.talents[t.id] || 0;
    const isMax = lv >= t.maxLv;
    const cost = getTalentCost(t, lv);
    const tIcon = TALENT_ICONS[t.id] || ICONS.bloodline;

    const card = document.createElement('div');
    card.className = 'talent-card';
    card.innerHTML = `
      <div class="tc-ico">${tIcon}</div>
      <div class="tc-info">
        <div class="tc-name">${t.name} <span class="tc-lv">Lv.${lv}/${t.maxLv}</span></div>
        <div class="tc-desc">${t.desc(lv)}</div>
        <div class="tc-pips">${Array.from({ length: t.maxLv }, (_, idx) => `<span class="tc-pip${idx < lv ? ' lit' : ''}"></span>`).join('')}</div>
      </div>
      <div class="tc-act"></div>
    `;
    const act = card.querySelector('.tc-act');
    const btn = document.createElement('button');
    btn.className = `sc-btn ${isMax ? 'maxed' : 'gold'}`;
    if (isMax) {
      btn.disabled = true;
      btn.innerHTML = `${ICONS.check} 滿級`;
    } else {
      btn.disabled = state.meta.souls < cost;
      btn.innerHTML = `${ICONS.upgrade} ${cost}`;
      btn.onclick = () => {
        if (state.meta.souls < cost) return;
        state.meta.souls -= cost;
        state.meta.talents[t.id] = lv + 1;
        saveMeta();
        SFX.upgrade();
        renderSanctum();
        updateUI();
      };
    }
    act.appendChild(btn);
    container.appendChild(card);
  });
}

function renderStoryTab(container) {
  const allOrder = [...STORY_ORDER, ...STORY_ORDER_CH2, ...STORY_ORDER_CH3];
  const allScenes = { ...STORY_SCENES, ...STORY_SCENES_CH2, ...STORY_SCENES_CH3 };
  const unlockedIds = allOrder.filter(id => hasSeenStory(id));
  const seenCount = unlockedIds.length;

  const hint = document.createElement('div');
  hint.className = 'sanctum-hint';
  hint.textContent = seenCount > 0
    ? `已收錄 ${seenCount} 段劇情，點「重看」立即全螢幕播放。`
    : '推進主線擊敗頭目後，看過的劇情將收錄於此。';
  container.appendChild(hint);

  if (seenCount === 0) {
    const emptyBox = document.createElement('div');
    emptyBox.className = 'story-empty-box';
    emptyBox.innerHTML = `<div class="empty-ico">${ICONS.story}</div><div>尚無已解鎖劇情</div>`;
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
      </div>
      <div></div>
    `;
    const btnWrap = card.lastElementChild;
    const btnPlay = document.createElement('button');
    btnPlay.className = 'sc-btn gold story-play-btn';
    btnPlay.innerHTML = `${ICONS.play}<span>重看</span>`;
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
    btnReset.textContent = '重置劇情已讀紀錄';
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
    ? `${savedRun.chapter === 3 ? '第三章' : (savedRun.chapter === 2 ? '第二章' : '第一章')} 第 ${savedRun.stage} 戰`
    : '無進行中對局';

  statusCard.innerHTML = `
    <div class="save-card-title">${ICONS.save}<span>本機自動存檔</span></div>
    <div class="save-stat-row"><span>鎮魂幣</span><strong>${state.meta.souls}</strong></div>
    <div class="save-stat-row"><span>已解鎖召喚獸</span><strong>${state.meta.unlocked.length} 隻</strong></div>
    <div class="save-stat-row"><span>章節</span><strong>${state.meta.unlockedCh3 ? '1 / 2 / 3 章' : (state.meta.unlockedCh2 ? '1 / 2 章' : '第 1 章')}</strong></div>
    <div class="save-stat-row"><span>續關檔</span><strong>${runLine}</strong></div>
  `;
  container.appendChild(statusCard);

  const codeCard = document.createElement('div');
  codeCard.className = 'save-panel-card';
  codeCard.innerHTML = `
    <div class="save-card-title">${ICONS.story}<span>跨裝置存檔碼</span></div>
    <textarea class="save-code-box" id="saveCodeInput" rows="2" placeholder="點「匯出」產生備份碼，或貼上存檔碼點「匯入」"></textarea>
    <div class="save-btn-row">
      <button class="sc-btn gold" id="btnExportSave">匯出複製</button>
      <button class="sc-btn" id="btnImportSave">匯入還原</button>
    </div>
    <div class="save-msg" id="saveMsg"></div>
  `;
  container.appendChild(codeCard);

  const dangerCard = document.createElement('div');
  dangerCard.className = 'save-panel-card danger';
  dangerCard.innerHTML = `
    <div class="save-btn-row">
      <button class="sc-btn danger-btn" id="btnClearRun" ${savedRun ? '' : 'disabled'}>放棄續關檔</button>
      <button class="sc-btn danger-btn" id="btnResetAll">${confirmResetArmed ? '再點確認清空' : '重置全部存檔'}</button>
    </div>
  `;
  container.appendChild(dangerCard);

  const msgEl = codeCard.querySelector('#saveMsg');
  const boxEl = codeCard.querySelector('#saveCodeInput');

  codeCard.querySelector('#btnExportSave').onclick = () => {
    SFX.click();
    const code = exportSaveCode();
    boxEl.value = code;
    boxEl.select();
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(code).then(() => {
        msgEl.textContent = '已複製存檔碼至剪貼簿。';
        msgEl.className = 'save-msg ok';
      }).catch(() => {
        msgEl.textContent = '已產生存檔碼，請手動複製。';
        msgEl.className = 'save-msg ok';
      });
    } else {
      msgEl.textContent = '已產生存檔碼，請手動複製。';
      msgEl.className = 'save-msg ok';
    }
  };

  codeCard.querySelector('#btnImportSave').onclick = () => {
    SFX.click();
    const res = importSaveCode(boxEl.value);
    if (res.ok) {
      SFX.upgrade();
      msgEl.textContent = '存檔還原成功！';
      msgEl.className = 'save-msg ok';
      renderSanctum();
      updateUI();
    } else {
      msgEl.textContent = res.msg || '匯入失敗。';
      msgEl.className = 'save-msg err';
    }
  };

  dangerCard.querySelector('#btnClearRun').onclick = () => {
    SFX.click();
    clearRunProgress();
    onResumeCb = null;
    renderSanctum();
  };

  dangerCard.querySelector('#btnResetAll').onclick = () => {
    SFX.click();
    if (!confirmResetArmed) {
      confirmResetArmed = true;
      renderSanctum();
      return;
    }
    confirmResetArmed = false;
    resetAllSaves();
    onResumeCb = null;
    renderSanctum();
    updateUI();
  };
}
