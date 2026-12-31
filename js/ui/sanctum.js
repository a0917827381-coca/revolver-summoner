// v11.1 一體化單屏零捲軸主大廳（Home Hub）：出征／3分頁召喚獸牆＋器官簡介強化彈窗／血脈／劇情回顧／存檔

import {
  state,
  saveMeta,
  toggleEquipTitle,
  checkCollectionTitles,
  isCh4AwakeningActive,
  canEnterReincarnation,
  performReincarnation,
  getMaxUnlockedStage,
  loadRunProgress,
  clearRunProgress,
  isChapterUnlocked,
  getHighestUnlockedChapter,
  exportSaveCode,
  importSaveCode,
  resetAllSaves,
  hasSeenStory,
  resetSeenStories,
  syncLoadoutSlotToActiveRun
} from '../core/state.js?v=24.3';
import { MONSTERS, TIER_POOLS, getMonsterSkill } from '../data/monsters.js?v=24.3';
import { startInspectShowcase } from './inspectShowcase.js?v=24.3';
import { preloadSpriteSheet, preloadAllSpriteSheets } from './spriteSheetEngine.js?v=24.3';
import {
  getChapter,
  listChapters,
  getAllStoryOrder,
  getAllStoryScenes
} from '../data/chapters/index.js?v=24.3';
import {
  TALENTS,
  MUTATIONS,
  MONSTER_UNLOCK_COSTS,
  getMonsterLevelMult,
  getMonsterUpgradeCost,
  getTalentCost,
  getMaxMutationSlots
} from '../data/evolution.js?v=24.3';
import { SFX } from '../core/audio.js?v=24.3';
import { showStoryCard, hideOverlay, updateUI, showLoopRulesModal } from './hud.js?v=24.3';
import { getLoopConfig } from '../data/reincarnation.js?v=24.3';
import { ICONS } from './icons.js?v=24.3';
import { TITLES, TITLE_CATEGORIES, TITLE_MAP, getTitleSlotLimit, getEquippedTitleIds, getMonsterUnlockTitle } from '../data/titles.js?v=24.3';

let activeTab = 'campaign';
let activeTalentsSubTab = 'talents';

const CAT_CREST_MAP = {
  gamble: 'assets/icons/cats/gamble.jpg',
  combat: 'assets/icons/cats/combat.jpg',
  explore: 'assets/icons/cats/explore.jpg',
  endgame: 'assets/icons/cats/endgame.jpg'
};

function getCustomSkillIcon(monId, idx) {
  if (idx === 3) {
    return monId === 'pale_arbiter' ? 'assets/icons/skills/aurora.jpg' : 'assets/icons/skills/awake.jpg';
  }
  if (idx === 2) {
    if (monId === 'pale_arbiter') return 'assets/icons/skills/aurora.jpg';
    if (monId === 'leviathan' || monId === 'permafrost_mech' || monId === 'frost_guard') return 'assets/icons/skills/frost.jpg';
    if (monId === 'reaper' || monId === 'vampire' || monId === 'blood') return 'assets/icons/skills/blood.jpg';
    return 'assets/icons/skills/ult.jpg';
  }
  if (monId === 'pale_arbiter') return 'assets/icons/skills/aurora.jpg';
  if (['archer', 'ash_hound', 'eclipse_automaton'].includes(monId)) return 'assets/icons/skills/gun.jpg';
  if (['frost_guard', 'ice_inquisitor', 'permafrost_mech', 'abyss_jelly', 'leviathan'].includes(monId)) return 'assets/icons/skills/frost.jpg';
  if (['vampire', 'reaper', 'crimson_nun', 'blood'].includes(monId)) return 'assets/icons/skills/blood.jpg';
  if (['golem', 'slime', 'titan', 'clockwork_knight', 'abyss_anchor'].includes(monId)) {
    return idx === 0 ? 'assets/icons/skills/strike.jpg' : 'assets/icons/skills/shield.jpg';
  }
  return idx === 0 ? 'assets/icons/skills/strike.jpg' : 'assets/icons/skills/ult.jpg';
}
 // 'campaign' | 'monsters' | 'talents' | 'story' | 'save'
let activeMonsterTier = 0; // 0: 先鋒, 1: 菁英, 2: 王牌
let confirmResetArmed = false;
let onStartRunCb = null;
let onResumeCb = null;
let isResumeLiveBattle = false;
let showFirstVisitGuide = false;
let chapterPickerOpen = false;

const CH2_ONLY_MONSTERS = new Set(['frost_guard', 'ice_inquisitor', 'permafrost_mech']);
const CH3_ONLY_MONSTERS = new Set(['clockwork_knight', 'crimson_nun', 'fallen_seraph']);
const CH4_ONLY_MONSTERS = new Set(['abyss_anchor', 'abyss_jelly', 'leviathan']);

const TIER_META = [
  { tier: 1, title: '第 1 槍先鋒', short: '先鋒', badge: '前排先鋒', poolIdx: 0 },
  { tier: 2, title: '第 2 槍菁英', short: '菁英', badge: '核心菁英', poolIdx: 1 },
  { tier: 3, title: '第 3 槍王牌', short: '王牌', badge: '全場王牌', poolIdx: 2 }
];

const NAV_DEFS = [
  { id: 'tabCampaign', key: 'campaign', label: '殿堂', icon: ICONS.campaign, title: '鎮魂殿堂' },
  { id: 'tabMonsters', key: 'monsters', label: '召喚獸', icon: ICONS.monsters, title: '召喚獸殿堂' },
  { id: 'tabTalents', key: 'talents', label: '血脈', icon: ICONS.bloodline, title: '召喚師血脈' },
  { id: 'tabStory', key: 'story', label: '紀事', icon: ICONS.story, title: '鎮魂紀事錄' },
  { id: 'tabSave', key: 'save', label: '存檔', icon: ICONS.save, title: '契約存檔庫' }
];

export function openSanctum(onStartRun, onResume = null, opts = {}) {
  onStartRunCb = onStartRun;
  onResumeCb = onResume;
  isResumeLiveBattle = !!opts.isLiveResume;
  showFirstVisitGuide = !!opts.showFirstVisitGuide;
  chapterPickerOpen = false;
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
  preloadAllSpriteSheets(state.meta?.loadout || []);
  const overlayEl = document.getElementById('sanctumOverlay');
  const bodyEl = document.getElementById('sanctumBody');
  const soulsEl = document.getElementById('sanctumSouls');
  const titleEl = document.getElementById('homeHeaderTitle');
  if (!bodyEl) return;
  if (overlayEl) {
    overlayEl.classList.toggle('mode-hall', activeTab === 'campaign');
  }

  if (soulsEl) {
    soulsEl.innerHTML = `${ICONS.soul}<span>${state.meta.souls}</span>`;
    soulsEl.classList.toggle('highlight', activeTab === 'monsters' || activeTab === 'talents');
  }

  const activeNav = NAV_DEFS.find(n => n.key === activeTab) || NAV_DEFS[0];
  if (titleEl) {
    const lCfg = getLoopConfig(state.meta.loop || 0);
    if (lCfg.loop >= 1) {
      titleEl.innerHTML = `${activeNav.title} <button type="button" class="hdr-loop-chip" id="btnHdrLoop">↻ ${lCfg.roundNumLabel}</button>`;
      const bLoop = document.getElementById('btnHdrLoop');
      if (bLoop) bLoop.onclick = () => { SFX.click(); showLoopRulesModal(lCfg.loop); };
    } else {
      titleEl.textContent = activeNav.title;
    }
  }

  NAV_DEFS.forEach(n => {
    const btn = document.getElementById(n.id);
    if (!btn) return;
    btn.classList.toggle('active', activeTab === n.key);
    btn.classList.toggle('guide-pulse', showFirstVisitGuide && (n.key === 'monsters' || n.key === 'talents'));
    if (!btn.dataset.rendered) {
      btn.dataset.rendered = '1';
      btn.innerHTML = `<span class="hnav-ico">${n.icon}</span><span class="hnav-lbl">${n.label}</span>`;
    }
    btn.onclick = () => {
      if (activeTab === n.key) return;
      activeTab = n.key;
      chapterPickerOpen = false;
      if (n.key === 'monsters' || n.key === 'talents') showFirstVisitGuide = false;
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
  if (!isChapterUnlocked(state.chapter)) state.chapter = getHighestUnlockedChapter();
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


function openReincarnationModal() {
  const host = document.getElementById('sanctumOverlay') || document.body;
  const prev = host.querySelector('.reinc-modal');
  if (prev) prev.remove();

  const nextLoop = (state.meta.loop || 0) + 1;
  const nextCfg = getLoopConfig(nextLoop);
  const modal = document.createElement('div');
  modal.className = 'reinc-modal';
  modal.innerHTML = `
    <div class="rm-sheet">
      <div class="rm-head">
        <div class="rm-head-left">
          <img class="tcm-crest" src="assets/icons/cats/endgame.jpg" alt="" />
          <div>
            <div class="rm-kicker">夢魘輪迴祭壇 · NG+${nextLoop}</div>
            <div class="rm-title">踏入${nextCfg.roundNumLabel}：${nextCfg.name}</div>
          </div>
        </div>
        <button type="button" class="tcm-close" aria-label="關閉">×</button>
      </div>
      <div class="rm-body">
        <div class="rm-grid">
          <div class="rm-col reset">
            <div class="rm-col-h">歸零重置</div>
            <ul>
              <li>魔獸等級重歸 Lv.1</li>
              <li>4 項基礎天賦歸零</li>
              <li>章節重回第 1 章第 1 戰</li>
              <li>鎮魂幣重置為 45 枚</li>
            </ul>
          </div>
          <div class="rm-col keep">
            <div class="rm-col-h">永久保留</div>
            <ul>
              <li>全部 18 枚稱號與能力</li>
              <li>已解鎖魔獸（含稱號限定）</li>
              <li>真結局與異變生涯圖鑑</li>
              <li><b>稱號槽擴充至 ${nextCfg.titleSlots} 格</b></li>
            </ul>
          </div>
        </div>
        <div class="rm-rules-box">
          <div class="rm-rb-title">本輪敵方進化與法則</div>
          <ul>${nextCfg.rules.map(r => `<li>${r}</li>`).join('')}</ul>
        </div>
        <div class="rm-backup-note">🛡️ 安全保護：點擊確認後系統會先自動備份你輪迴前的 RS1 存檔碼（可於「存檔」頁隨時複製還原）。</div>
        <div class="rm-actions">
          <button type="button" class="rm-btn-cancel">先留在本輪</button>
          <button type="button" class="rm-btn-go">↻ 確認開啟${nextCfg.roundNumLabel}</button>
        </div>
      </div>
    </div>
  `;
  const close = () => { SFX.click(); modal.remove(); };
  modal.querySelector('.tcm-close').onclick = close;
  modal.querySelector('.rm-btn-cancel').onclick = close;
  modal.onclick = (e) => { if (e.target === modal) close(); };
  modal.querySelector('.rm-btn-go').onclick = () => {
    SFX.finisher();
    const res = performReincarnation();
    modal.remove();
    activeTab = 'campaign';
    renderSanctum();
    updateUI();
    showLoopRulesModal(res.loop);
  };
  host.appendChild(modal);
}

function renderCampaignTab(container) {
  // v21.0 執槍者稱號名牌（單行極簡，點擊直達稱號頁）
  const eqIds = getEquippedTitleIds(state.meta);
  const unlockedCount = (state.meta.unlockedTitles || []).length;
  const nameplate = document.createElement('button');
  nameplate.type = 'button';
  nameplate.className = 'campaign-title-bar';
  if (eqIds.length > 0) {
    const mainT = TITLE_MAP[eqIds[0]];
    const extraTag = eqIds.length > 1 ? `<span class="ctb-extra">+${eqIds.length - 1}</span>` : '';
    nameplate.innerHTML = `
      <span class="ctb-left"><span class="ctb-ico">${mainT.icon || '🏅'}</span><span class="ctb-name">【${mainT.name}】</span>${extraTag}</span>
      <span class="ctb-right">稱號 ${unlockedCount}/18 ▸</span>
    `;
  } else {
    nameplate.innerHTML = `
      <span class="ctb-left"><span class="ctb-ico">🏅</span><span class="ctb-empty">尚未裝備稱號</span></span>
      <span class="ctb-right">稱號 ${unlockedCount}/18 ▸</span>
    `;
  }
  nameplate.onclick = () => {
    SFX.click();
    activeTab = 'talents';
    activeTalentsSubTab = 'titles';
    renderSanctum();
  };
  container.appendChild(nameplate);

  // v22.0 夢魘輪迴祭壇入口（打通第五章後於出征頁顯眼解鎖）
  if (canEnterReincarnation()) {
    const nextLoop = (state.meta.loop || 0) + 1;
    const nextCfg = getLoopConfig(nextLoop);
    const reincCard = document.createElement('button');
    reincCard.type = 'button';
    reincCard.className = 'reinc-entry-card';
    reincCard.innerHTML = `
      <div class="rec-left">
        <img class="rec-crest" src="assets/icons/cats/endgame.jpg" alt="" />
        <div class="rec-info">
          <div class="rec-kicker">NIGHTMARE REINCARNATION</div>
          <div class="rec-title">↻ 開啟${nextCfg.roundNumLabel} · ${nextCfg.name}</div>
          <div class="rec-sub">敵方進化 ${nextCfg.enemyScale}x ＋ 解鎖 ${nextCfg.titleSlots} 格稱號槽 · 保留稱號與限定魔獸</div>
        </div>
      </div>
      <span class="rec-arrow">▸</span>
    `;
    reincCard.onclick = () => {
      SFX.click();
      openReincarnationModal();
    };
    container.appendChild(reincCard);
  }
  const ch = getEffectiveChapter();
  const chCfg = getChapter(ch);
  const maxStage = getMaxUnlockedStage(ch);
  if (!state.selectedStartStage || state.selectedStartStage > maxStage || state.selectedStartStage < 1) {
    state.selectedStartStage = maxStage;
  }

  const wrap = document.createElement('div');
  wrap.className = 'hall-stage-wrap';

  // 飄浮燭火微塵層（增加殿堂生命感）
  const embersLayer = document.createElement('div');
  embersLayer.className = 'hall-embers';
  embersLayer.setAttribute('aria-hidden', 'true');
  embersLayer.innerHTML = '<span></span><span></span><span></span><span></span><span></span><span></span><span></span><span></span>';
  wrap.appendChild(embersLayer);

  // 1. 頂部哥德式石刻章節橫幅（取代佔版面的表格清單，點擊展開章節與關卡抽屜）
  const topZone = document.createElement('div');
  topZone.className = 'hall-top-zone';

  const plaque = document.createElement('button');
  plaque.type = 'button';
  plaque.className = `hall-chapter-plaque ch-${ch}${chapterPickerOpen ? ' open' : ''}`;
  const chIco = ICONS[chCfg.iconKey] || ICONS.star;
  plaque.innerHTML = `
    <span class="hcp-ico">${chIco}</span>
    <span class="hcp-copy">
      <span class="hcp-title">${chCfg.title}</span>
      <span class="hcp-sub">${chCfg.chambers.compactLabel} · 可選起點：第 ${state.selectedStartStage} 戰（共 6 戰）</span>
    </span>
    <span class="hcp-caret">${chapterPickerOpen ? '▲' : '切換 ▾'}</span>
  `;
  plaque.onclick = () => {
    SFX.click();
    chapterPickerOpen = !chapterPickerOpen;
    renderSanctum();
  };
  topZone.appendChild(plaque);

  // 首次打完第 1 戰的新手殿堂歡迎指引（一次性、不擋畫面）
  if (showFirstVisitGuide) {
    const guideCard = document.createElement('div');
    guideCard.className = 'hall-first-guide';
    guideCard.innerHTML = `
      <div class="hfg-body">
        <div class="hfg-title"><span class="hfg-soul-ico">${ICONS.soul}</span> 鎮魂殿堂已為你敞開！</div>
        <div class="hfg-desc">持有 <strong>${state.meta.souls} 鎮魂幣</strong>：點法陣怪獸或「血脈」強化，準備好點「繼續第 2 戰」！</div>
      </div>
      <button class="hfg-close" type="button" aria-label="關閉提示">&times;</button>
    `;
    guideCard.querySelector('.hfg-close').onclick = () => {
      SFX.click();
      showFirstVisitGuide = false;
      renderSanctum();
    };
    topZone.appendChild(guideCard);
  }
  wrap.appendChild(topZone);

  // 2. 中央滿版「六膛召喚石台」：讓 3 隻出戰怪獸直接站在法陣上呼吸！
  const dais = document.createElement('div');
  dais.className = 'hall-dais-stage';

  const daisOrder = [
    { tm: TIER_META[0], posClass: 'pos-left' },
    { tm: TIER_META[2], posClass: 'pos-center' },
    { tm: TIER_META[1], posClass: 'pos-right' }
  ];

  daisOrder.forEach(({ tm, posClass }) => {
    const id = state.meta.loadout[tm.poolIdx];
    const m = MONSTERS[id];
    if (!m) return;
    const lv = state.meta.monLevels[id] || 1;
    const mutCount = getEquippedMutationsForMonster(id).length;
    const upCost = getMonsterUpgradeCost(lv);
    const canUpgrade = lv < 5 && state.meta.souls >= upCost;

    const unitBtn = document.createElement('button');
    unitBtn.type = 'button';
    unitBtn.className = `hall-dais-unit ${posClass}`;
    unitBtn.style.setProperty('--mon-col', m.color || '#f59e0b');
    unitBtn.innerHTML = `
      ${canUpgrade ? '<span class="hdu-up-dot" title="可消耗鎮魂幣強化">▲</span>' : ''}
      <img src="${m.sprite}" alt="${m.name}" class="hdu-sprite" />
      <span class="hdu-shadow" aria-hidden="true"></span>
      <span class="hdu-plate">
        <span class="hdu-name">${m.name}</span>
        <span class="hdu-meta">Lv.${lv}${mutCount > 0 ? ` · ${mutCount}器` : ''}</span>
      </span>
    `;
    unitBtn.onclick = () => {
      SFX.click();
      showFirstVisitGuide = false;
      openMonsterDetail(id, tm.poolIdx);
    };
    dais.appendChild(unitBtn);
  });

  const daisHint = document.createElement('div');
  daisHint.className = 'hall-dais-hint';
  daisHint.textContent = '點擊法陣上的召喚獸即可強化或換陣';
  dais.appendChild(daisHint);
  wrap.appendChild(dais);

  // 3. 底部哥德式出征／續戰石階主按鈕區
  const footerZone = document.createElement('div');
  footerZone.className = 'hall-footer-zone';

  const savedRun = loadRunProgress();
  if (onResumeCb) {
    let resumeMain = '返回目前對局';
    let resumeSub = '無縫接續剛才的戰況';
    if (!isResumeLiveBattle && savedRun) {
      const rCh = getChapter(savedRun.chapter);
      const stTag = savedRun.stage <= 6 ? `第 ${savedRun.stage}/6 戰` : `無盡第 ${savedRun.stage} 戰`;
      resumeMain = `繼續對局 · ${rCh.label} ${stTag}`;
      resumeSub = `HP ${savedRun.playerHp}/${savedRun.playerMaxHp} · 保留現有梯隊與異變`;
    }
    const resumeBtn = document.createElement('button');
    resumeBtn.type = 'button';
    resumeBtn.className = 'primary-btn hall-cta-btn is-resume';
    resumeBtn.innerHTML = `
      <span class="hcta-ico">${isResumeLiveBattle ? ICONS.back : ICONS.play}</span>
      <span class="hcta-copy">
        <span class="hcta-main">${resumeMain}</span>
        <span class="hcta-sub">${resumeSub}</span>
      </span>
    `;
    resumeBtn.onclick = () => {
      SFX.click();
      showFirstVisitGuide = false;
      closeSanctum();
      onResumeCb();
    };
    footerZone.appendChild(resumeBtn);

    const freshBtn = document.createElement('button');
    freshBtn.type = 'button';
    freshBtn.className = 'hall-secondary-link';
    freshBtn.textContent = `改開新征途（${chCfg.label} · 第 ${state.selectedStartStage} 戰）`;
    freshBtn.onclick = () => {
      SFX.click();
      showFirstVisitGuide = false;
      closeSanctum();
      if (onStartRunCb) onStartRunCb(state.selectedStartStage);
    };
    footerZone.appendChild(freshBtn);
  } else {
    const goBtn = document.createElement('button');
    goBtn.type = 'button';
    goBtn.className = `primary-btn hall-cta-btn ch-${ch}`;
    goBtn.innerHTML = `
      <span class="hcta-ico">${chIco}</span>
      <span class="hcta-copy">
        <span class="hcta-main">踏入${chCfg.shortName}</span>
        <span class="hcta-sub">${chCfg.label} · 第 ${state.selectedStartStage} 戰（${chCfg.chambers.compactLabel}）</span>
      </span>
    `;
    goBtn.onclick = () => {
      SFX.click();
      showFirstVisitGuide = false;
      closeSanctum();
      if (onStartRunCb) onStartRunCb(state.selectedStartStage);
    };
    footerZone.appendChild(goBtn);
  }
  wrap.appendChild(footerZone);

  // 4. 章節與起點關卡浮層抽屜（點擊頂部石牌時展開，不佔用主畫面空間）
  if (chapterPickerOpen) {
    const backdrop = document.createElement('div');
    backdrop.className = 'hall-picker-backdrop';
    backdrop.onclick = e => {
      if (e.target === backdrop) {
        SFX.click();
        chapterPickerOpen = false;
        renderSanctum();
      }
    };

    const sheet = document.createElement('div');
    sheet.className = 'hall-picker-sheet';
    sheet.innerHTML = `
      <div class="hps-head">
        <span>選擇章節與起點關卡</span>
        <button class="hps-close" type="button" aria-label="關閉">&times;</button>
      </div>
    `;
    sheet.querySelector('.hps-close').onclick = () => {
      SFX.click();
      chapterPickerOpen = false;
      renderSanctum();
    };

    const chList = document.createElement('div');
    chList.className = 'home-chapter-list compact has-many';
    listChapters().forEach(c => {
      const unlocked = isChapterUnlocked(c.id);
      const card = document.createElement('button');
      card.type = 'button';
      card.className = `home-ch-card ch-${c.id}${ch === c.id ? ' active' : ''}${unlocked ? '' : ' locked'}`;
      card.disabled = !unlocked;
      card.innerHTML = `
        <span class="hch-ico">${unlocked ? (ICONS[c.iconKey] || ICONS.star) : ICONS.lock}</span>
        <span class="hch-body">
          <span class="hch-title">${c.title}</span>
          <span class="hch-sub">${unlocked ? c.perk : c.lockHint}</span>
        </span>
        <span class="hch-ammo">${c.chambers.compactLabel}</span>
      `;
      if (unlocked) {
        card.onclick = () => {
          SFX.click();
          state.chapter = c.id;
          state.selectedStartStage = getMaxUnlockedStage(c.id);
          renderSanctum();
          updateUI();
        };
      }
      chList.appendChild(card);
    });
    sheet.appendChild(chList);

    const stageRow = document.createElement('div');
    stageRow.className = 'home-stage-box';
    const stageLbl = document.createElement('div');
    stageLbl.className = 'hsb-label';
    stageLbl.textContent = `起點關卡（${maxStage}/6）`;
    const dotsWrap = document.createElement('div');
    dotsWrap.className = 'hsb-dots';
    for (let st = 1; st <= 6; st++) {
      const b = document.createElement('button');
      b.type = 'button';
      const unlocked = st <= maxStage;
      b.className = `hsb-dot${state.selectedStartStage === st ? ' active' : ''}${unlocked ? '' : ' locked'}`;
      b.disabled = !unlocked;
      if (unlocked) b.textContent = `${st}`;
      else b.innerHTML = ICONS.lock;
      if (unlocked) {
        b.onclick = () => {
          SFX.click();
          state.selectedStartStage = st;
          chapterPickerOpen = false;
          renderSanctum();
        };
      }
      dotsWrap.appendChild(b);
    }
    stageRow.appendChild(stageLbl);
    stageRow.appendChild(dotsWrap);
    sheet.appendChild(stageRow);

    backdrop.appendChild(sheet);
    wrap.appendChild(backdrop);
  }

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
    const needCh4 = CH4_ONLY_MONSTERS.has(id) && !state.meta.unlockedCh4;
    const unlockCost = MONSTER_UNLOCK_COSTS[id] || 50;
    const upCost = getMonsterUpgradeCost(lv);
    const canAfford = unlocked ? state.meta.souls >= upCost : (!needCh2 && !needCh3 && !needCh4 && state.meta.souls >= unlockCost);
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
      <div class="mt-sub">${unlocked ? (mutCount > 0 ? `已裝 ${mutCount} 器官` : (m.titleExclusive ? '🏅 稱號限定' : (m.isAoe ? '全場 AOE' : tm.badge))) : (m.titleExclusive ? '🏅 稱號解鎖' : (needCh4 ? '第四章解鎖' : (needCh3 ? '第三章解鎖' : (needCh2 ? '第二章解鎖' : `${unlockCost} 鎮魂幣`))))}</div>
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
  const needCh4 = CH4_ONLY_MONSTERS.has(monId) && !state.meta.unlockedCh4;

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
  preloadSpriteSheet(monId);
  if (spriteEl) {
    spriteEl.src = m.sprite;
    spriteEl.alt = m.name;
    spriteEl.classList.toggle('locked-sil', !unlocked);
  }
  const spriteWrapEl = document.getElementById('mdSpriteWrap');
  if (spriteWrapEl) {
    spriteWrapEl.classList.add('inspectable');
    const triggerInspect = (ev) => {
      if (ev) ev.stopPropagation();
      SFX.click();
      openMonsterInspectLightbox(m, tm, unlocked, lv);
    };
    let hintEl = spriteWrapEl.querySelector('.md-zoom-hint');
    if (!hintEl) {
      hintEl = document.createElement('button');
      hintEl.type = 'button';
      hintEl.className = 'md-zoom-hint';
      hintEl.textContent = '點擊鑑賞';
      spriteWrapEl.appendChild(hintEl);
    }
    hintEl.onclick = triggerInspect;
    spriteWrapEl.onclick = triggerInspect;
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

  // v21.1 精品收藏圖示化技能列（點擊自訂哥德技能圖示才彈出詳細說明）
  if (skillsEl) {
    const skills = m.skills || [];
    const awActive = isCh4AwakeningActive();
    const skillItems = skills.map((sk, idx) => ({
      key: `sk_${idx}`,
      badge: '★'.repeat(idx + 1),
      label: idx === 2 ? '3★ 大招' : `${idx + 1}★ 技能`,
      name: sk.name.replace(/^[^\u4e00-\u9fffA-Za-z0-9【]+/, '').trim(),
      desc: sk.desc,
      statusTag: '',
      icon: getCustomSkillIcon(monId, idx),
      isAwake: false
    }));
    if (m.awakening) {
      skillItems.push({
        key: 'awake',
        badge: '覺醒',
        label: '2★ 覺醒被動',
        name: m.awakening.name,
        desc: m.awakening.desc.replace(/^第四章 2★ 覺醒：/, ''),
        statusTag: awActive
          ? '已啟用 · 戰鬥中達 2★ 即生效（全章通用）'
          : '未解鎖 · 通關第三章後開啟，場上達 2★ 生效',
        icon: getCustomSkillIcon(monId, 3),
        isAwake: true,
        awActive
      });
    }

    skillsEl.innerHTML = `
      <div class="md-skill-bar">
        ${skillItems.map((it, idx) => `
          <button type="button" class="md-sk-medallion ${it.isAwake ? (it.awActive ? 'is-awake active-aw' : 'is-awake locked-aw') : ''}" data-sk-idx="${idx}">
            <div class="md-sk-frame">
              <img src="${it.icon}" alt="${it.name}" decoding="async" />
              <span class="md-sk-tag">${it.badge}</span>
            </div>
            <span class="md-sk-cap">${it.name.slice(0, 5)}</span>
          </button>
        `).join('')}
      </div>
      <div class="md-sk-hint" id="mdSkillHint">點擊上方技能圖示查看詳細效果</div>
      <div class="md-sk-popover hidden" id="mdSkillPopover"></div>
    `;

    const popEl = skillsEl.querySelector('#mdSkillPopover');
    const hintEl = skillsEl.querySelector('#mdSkillHint');
    let openIdx = -1;
    skillsEl.querySelectorAll('.md-sk-medallion').forEach(btn => {
      btn.onclick = () => {
        SFX.click();
        const idx = Number(btn.dataset.skIdx);
        if (openIdx === idx) {
          openIdx = -1;
          btn.classList.remove('selected');
          popEl.classList.add('hidden');
          hintEl.classList.remove('hidden');
          return;
        }
        openIdx = idx;
        skillsEl.querySelectorAll('.md-sk-medallion').forEach(b => b.classList.remove('selected'));
        btn.classList.add('selected');
        const it = skillItems[idx];
        popEl.innerHTML = `
          <div class="md-sp-head">
            <img class="md-sp-ico" src="${it.icon}" alt="" />
            <div class="md-sp-meta">
              <div class="md-sp-label">${it.label}</div>
              <div class="md-sp-name">${it.name}</div>
            </div>
          </div>
          ${it.statusTag ? `<div class="md-sp-status ${it.awActive ? 'on' : 'off'}">${it.statusTag}</div>` : ''}
          <div class="md-sp-desc">${it.desc}</div>
        `;
        hintEl.classList.add('hidden');
        popEl.classList.remove('hidden');
      };
    });
  }

  if (actionsEl) {
    actionsEl.innerHTML = '';
    if (!unlocked) {
      const btnUnlock = document.createElement('button');
      btnUnlock.className = 'primary-btn md-btn-full';
      if (needCh4) {
        btnUnlock.disabled = true;
        btnUnlock.innerHTML = `${ICONS.lock}<span>通關第三章後解鎖</span>`;
      } else if (needCh3) {
        btnUnlock.disabled = true;
        btnUnlock.innerHTML = `${ICONS.lock}<span>通關第二章後解鎖</span>`;
      } else if (needCh2) {
        btnUnlock.disabled = true;
        btnUnlock.innerHTML = `${ICONS.lock}<span>通關第一章後解鎖</span>`;
      } else if (m.titleExclusive) {
        const reqT = getMonsterUnlockTitle(monId);
        btnUnlock.disabled = true;
        btnUnlock.innerHTML = `${ICONS.lock}<span>達成稱號【${reqT ? reqT.name : '限定勳章'}】解鎖</span>`;
      } else {
        btnUnlock.disabled = state.meta.souls < unlockCost;
        btnUnlock.innerHTML = `${ICONS.soul}<span>解鎖召喚獸（${unlockCost}）</span>`;
        btnUnlock.onclick = () => {
          if (state.meta.souls < unlockCost) return;
          state.meta.souls -= unlockCost;
          state.meta.unlocked.push(monId);
          state.meta.monLevels[monId] = 1;
          saveMeta();
          checkCollectionTitles();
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
        syncLoadoutSlotToActiveRun(tIdx, monId);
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
  const unlockedCount = (state.meta.unlockedTitles || []).length;
  const subBar = document.createElement('div');
  subBar.className = 'talents-subbar';
  subBar.innerHTML = `
    <button type="button" class="tsb-btn ${activeTalentsSubTab === 'talents' ? 'active' : ''}" data-sub="talents">基礎天賦</button>
    <button type="button" class="tsb-btn ${activeTalentsSubTab === 'titles' ? 'active' : ''}" data-sub="titles">稱號勳章 (${unlockedCount}/18)</button>
  `;
  subBar.querySelectorAll('.tsb-btn').forEach(b => {
    b.onclick = () => {
      SFX.click();
      activeTalentsSubTab = b.dataset.sub;
      renderSanctum();
    };
  });
  container.appendChild(subBar);

  if (activeTalentsSubTab === 'titles') {
    renderTitlesSubTab(container);
    return;
  }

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



function openTitleCategoryModal(catId) {
  const cat = TITLE_CATEGORIES.find(c => c.id === catId);
  if (!cat) return;
  const host = document.querySelector('.phone') || document.body;
  const prev = host.querySelector('.title-cat-modal');
  if (prev) prev.remove();

  const modal = document.createElement('div');
  modal.className = 'title-cat-modal';

  const renderModalBody = () => {
    const eqIds = getEquippedTitleIds(state.meta);
    const unlockedSet = new Set(state.meta.unlockedTitles || []);
    const list = TITLES.filter(t => t.cat === catId);
    const doneCount = list.filter(t => unlockedSet.has(t.id)).length;
    const crest = CAT_CREST_MAP[catId] || CAT_CREST_MAP.gamble;

    modal.innerHTML = `
      <div class="tcm-sheet">
        <div class="tcm-head">
          <div class="tcm-head-left">
            <img class="tcm-crest" src="${crest}" alt="${cat.label}" />
            <div>
              <div class="tcm-title">${cat.label}</div>
              <div class="tcm-sub">已解鎖 ${doneCount} / ${list.length} 枚稱號</div>
            </div>
          </div>
          <button type="button" class="tcm-close" aria-label="關閉">×</button>
        </div>
        <div class="tcm-list"></div>
      </div>
    `;
    modal.querySelector('.tcm-close').onclick = () => {
      SFX.click();
      modal.remove();
      renderSanctum();
    };
    modal.onclick = (e) => {
      if (e.target === modal) {
        SFX.click();
        modal.remove();
        renderSanctum();
      }
    };

    const listEl = modal.querySelector('.tcm-list');
    list.forEach(t => {
      const unlocked = unlockedSet.has(t.id);
      const equipped = eqIds.includes(t.id);
      const prog = t.progress ? t.progress(state.meta, state) : { cur: unlocked ? 1 : 0, max: 1, text: '' };
      const pct = unlocked ? 100 : Math.min(100, Math.round((prog.cur / Math.max(1, prog.max)) * 100));

      const card = document.createElement('div');
      card.className = `title-card ${unlocked ? 'unlocked' : 'locked'} ${equipped ? 'equipped' : ''}`;
      card.innerHTML = `
        <div class="tlc-top">
          <div class="tlc-name-wrap">
            <span class="tlc-name">${t.name}</span>
          </div>
          <div class="tlc-act"></div>
        </div>
        <div class="tlc-passive">${t.passive}</div>
        <div class="tlc-cond">${t.cond} · 獎勵 +${t.rewardSouls} 鎮魂幣</div>
        ${t.unlockMonsterLabel ? `<div class="tlc-mon-unlock">解鎖限定魔獸：${t.unlockMonsterLabel}</div>` : ''}
        ${!unlocked ? `
          <div class="tlc-prog-row">
            <div class="tlc-prog-bar"><div class="tlc-prog-fill" style="width:${pct}%"></div></div>
            <span class="tlc-prog-txt">${prog.text}</span>
          </div>
        ` : ''}
      `;
      const actEl = card.querySelector('.tlc-act');
      if (unlocked) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `sc-btn tlc-eq-btn ${equipped ? 'maxed' : 'gold'}`;
        btn.textContent = equipped ? '已裝備' : '裝備';
        btn.onclick = () => {
          SFX.click();
          const res = toggleEquipTitle(t.id);
          if (!res.ok && res.reason === 'full') {
            btn.textContent = `槽滿(${res.limit})`;
            setTimeout(() => { btn.textContent = '裝備'; }, 900);
            return;
          }
          renderModalBody();
        };
        actEl.appendChild(btn);
      } else {
        const tag = document.createElement('span');
        tag.className = 'tlc-lock-pill';
        tag.textContent = '未解鎖';
        actEl.appendChild(tag);
      }
      listEl.appendChild(card);
    });
  };

  renderModalBody();
  host.appendChild(modal);
}

function renderTitlesSubTab(container) {
  const slotLimit = getTitleSlotLimit(state.meta);
  const eqIds = getEquippedTitleIds(state.meta);
  const unlockedSet = new Set(state.meta.unlockedTitles || []);
  const career = state.meta.career || {};

  // 1. 稱號裝備槽（1~3 格，預告輪迴解鎖）
  const slotsWrap = document.createElement('div');
  slotsWrap.className = 'title-slots-box';
  const slotHints = ['主稱號槽', 'NG+1 解鎖', 'NG+3 解鎖'];
  let slotsHtml = '<div class="tsb-head">出戰稱號槽（輪迴永久保留）</div><div class="title-slots-row">';
  for (let i = 0; i < 3; i++) {
    const locked = i >= slotLimit;
    const eqId = !locked ? eqIds[i] : null;
    const def = eqId ? TITLE_MAP[eqId] : null;
    if (locked) {
      slotsHtml += `<div class="title-slot locked"><span class="ts-lbl">${slotHints[i]}</span></div>`;
    } else if (def) {
      const crest = CAT_CREST_MAP[def.cat] || CAT_CREST_MAP.gamble;
      slotsHtml += `<button type="button" class="title-slot filled" data-unequip="${def.id}" title="點擊卸下"><img class="ts-crest" src="${crest}" alt="" /><span class="ts-name">${def.name}</span></button>`;
    } else {
      slotsHtml += `<div class="title-slot empty"><span class="ts-ico">＋</span><span class="ts-lbl">空槽位</span></div>`;
    }
  }
  slotsHtml += '</div>';
  slotsWrap.innerHTML = slotsHtml;
  slotsWrap.querySelectorAll('[data-unequip]').forEach(btn => {
    btn.onclick = () => {
      SFX.click();
      toggleEquipTitle(btn.dataset.unequip);
      renderSanctum();
    };
  });
  container.appendChild(slotsWrap);

  // 2. 生涯圖鑑精簡條
  const codexStrip = document.createElement('div');
  codexStrip.className = 'career-codex-strip';
  const mutSeen = (career.seenMutations || []).length;
  const evSeen = (career.seenEvents || []).length;
  const endSeen = (state.meta.unlockedEndings || []).length;
  codexStrip.innerHTML = `
    <span>異變圖鑑 <b>${mutSeen}/16</b></span>
    <span>詭異事件 <b>${evSeen}/12</b></span>
    <span>真結局 <b>${endSeen}/2</b></span>
  `;
  container.appendChild(codexStrip);

  // 3. 2x2 哥德徽章分類卡片（點擊彈出該類型稱號視窗，零冗長捲動）
  const catGrid = document.createElement('div');
  catGrid.className = 'title-cat-grid';
  const catDescs = {
    gamble: '空彈、射敵與改膛技巧',
    combat: '彈反、破盾與極限反殺',
    explore: '禁忌異變與魔獸收藏',
    endgame: '雙真結局與夢魘輪迴'
  };
  TITLE_CATEGORIES.forEach(cat => {
    const list = TITLES.filter(t => t.cat === cat.id);
    const done = list.filter(t => unlockedSet.has(t.id)).length;
    const pct = Math.round((done / Math.max(1, list.length)) * 100);
    const crest = CAT_CREST_MAP[cat.id] || CAT_CREST_MAP.gamble;

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `title-cat-card ${done === list.length ? 'is-complete' : ''}`;
    btn.innerHTML = `
      <div class="tcc-crest-wrap">
        <img class="tcc-crest" src="${crest}" alt="${cat.label}" decoding="async" />
        <span class="tcc-count">${done}/${list.length}</span>
      </div>
      <div class="tcc-name">${cat.label}</div>
      <div class="tcc-desc">${catDescs[cat.id] || ''}</div>
      <div class="tcc-bar"><div class="tcc-fill" style="width:${pct}%"></div></div>
    `;
    btn.onclick = () => {
      SFX.click();
      openTitleCategoryModal(cat.id);
    };
    catGrid.appendChild(btn);
  });
  container.appendChild(catGrid);
}

function renderStoryTab(container) {
  const allOrder = getAllStoryOrder();
  const allScenes = getAllStoryScenes();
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
  const curLoop = state.meta.loop || 0;
  const loopCfg = getLoopConfig(curLoop);
  const loopBox = document.createElement('div');
  loopBox.className = 'save-loop-card';
  loopBox.innerHTML = `
    <div class="slc-top">
      <span>目前進度：<b>${loopCfg.roundNumLabel} · ${loopCfg.name}</b></span>
      <span>稱號槽 ${loopCfg.titleSlots} 格</span>
    </div>
    ${state.meta.lastLoopBackupCode ? '<button type="button" class="sc-btn gold slc-copy-btn">📋 複製輪迴前自動備份存檔碼</button>' : ''}
  `;
  const copyBk = loopBox.querySelector('.slc-copy-btn');
  if (copyBk) {
    copyBk.onclick = () => {
      SFX.click();
      navigator.clipboard?.writeText(state.meta.lastLoopBackupCode).catch(() => {});
      copyBk.textContent = '✅ 已複製輪迴前備份存檔碼！';
      setTimeout(() => { copyBk.textContent = '📋 複製輪迴前自動備份存檔碼'; }, 2000);
    };
  }
  container.appendChild(loopBox);
  const savedRun = loadRunProgress();
  const statusCard = document.createElement('div');
  statusCard.className = 'save-panel-card';

  const runLine = savedRun
    ? `${getChapter(savedRun.chapter).label} 第 ${savedRun.stage} 戰`
    : '無進行中對局';
  const unlockedList = Array.isArray(state.meta.unlockedChapters) && state.meta.unlockedChapters.length > 0
    ? state.meta.unlockedChapters
    : [1];
  const chSummary = unlockedList.length === 1 ? '第 1 章' : `${unlockedList.join(' / ')} 章`;

  statusCard.innerHTML = `
    <div class="save-card-title">${ICONS.save}<span>本機自動存檔</span></div>
    <div class="save-stat-row"><span>鎮魂幣</span><strong>${state.meta.souls}</strong></div>
    <div class="save-stat-row"><span>已解鎖召喚獸</span><strong>${state.meta.unlocked.length} 隻</strong></div>
    <div class="save-stat-row"><span>章節</span><strong>${chSummary}</strong></div>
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

// v22.4 召喚獸全螢幕 3★ 滿星奧義無限輪播鑑賞燈箱（放完大招停頓 1 秒，無限循環）
function openMonsterInspectLightbox(m, tm, unlocked, lv) {
  const host = document.body;
  const prev = host.querySelector('.md-inspect-modal');
  if (prev) {
    if (typeof prev._stopShowcase === 'function') prev._stopShowcase();
    prev.remove();
  }

  const ultSkill = getMonsterSkill(m.id, 3) || (Array.isArray(m.skills) && m.skills[2]) || { name: '滿星終焉奧義', desc: '' };

  const modal = document.createElement('div');
  modal.className = 'md-inspect-modal';
  modal.style.setProperty('--mon-col', m.color || '#f59e0b');
  modal.innerHTML = `
    <div class="mdi-stage">
      <button type="button" class="mdi-close" aria-label="關閉">×</button>
      <div class="mdi-kicker">${tm.title} · ${m.isAoe ? '全場 AOE' : tm.badge}</div>
      <div class="mdi-art-box">
        <canvas class="mdi-canvas"></canvas>
      </div>
      <div class="mdi-ult-banner">
        <span class="mdi-ult-stars">★★★</span>
        <span class="mdi-ult-name">${ultSkill.name || '滿星奧義'}</span>
      </div>
      <div class="mdi-name-row">
        <span class="mdi-name">${m.name}</span>
        <span class="mdi-lv ${unlocked ? '' : 'locked'}">${unlocked ? `Lv.${lv}` : '未解鎖'}</span>
      </div>
      ${m.lore ? `<p class="mdi-lore">${m.lore}</p>` : ''}
      <div class="mdi-tip">滿星 3★ 奧義輪播鑑賞中 · 點擊任意處返回</div>
    </div>
  `;

  host.appendChild(modal);

  const canvas = modal.querySelector('.mdi-canvas');
  const ultBanner = modal.querySelector('.mdi-ult-banner');
  const stopShowcase = startInspectShowcase(canvas, m, {
    unlocked,
    onUltTrigger: () => {
      if (!ultBanner) return;
      ultBanner.classList.remove('pulse');
      void ultBanner.offsetWidth;
      ultBanner.classList.add('pulse');
    }
  });
  modal._stopShowcase = stopShowcase;

  const close = (ev) => {
    if (ev) ev.stopPropagation();
    if (typeof modal._stopShowcase === 'function') modal._stopShowcase();
    SFX.click();
    modal.remove();
  };
  modal.onclick = close;
}
