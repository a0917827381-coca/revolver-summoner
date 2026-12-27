// v11.0 一體化暗黑主大廳（Home Hub）：出征／召喚獸圖鑑與專屬簡介升級視窗／血脈／劇情回顧／存檔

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
} from '../core/state.js?v=11.0';
import { MONSTERS, TIER_POOLS } from '../data/monsters.js?v=11.0';
import {
  STORY_SCENES,
  STORY_ORDER,
  STORY_SCENES_CH2,
  STORY_ORDER_CH2,
  STORY_SCENES_CH3,
  STORY_ORDER_CH3
} from '../data/story.js?v=11.0';
import {
  TALENTS,
  MONSTER_UNLOCK_COSTS,
  getMonsterLevelMult,
  getMonsterUpgradeCost,
  getTalentCost
} from '../data/evolution.js?v=11.0';
import { SFX } from '../core/audio.js?v=11.0';
import { showStoryCard, hideOverlay, updateUI } from './hud.js?v=11.0';
import { ICONS } from './icons.js?v=11.0';

let activeTab = 'campaign'; // 'campaign' | 'monsters' | 'talents' | 'story' | 'save'
let confirmResetArmed = false;
let onStartRunCb = null;
let onResumeCb = null;
let isResumeLiveBattle = false;
let inspectingMonId = null;

const CH2_ONLY_MONSTERS = new Set(['frost_guard', 'ice_inquisitor', 'permafrost_mech']);
const CH3_ONLY_MONSTERS = new Set(['clockwork_knight', 'crimson_nun', 'fallen_seraph']);

const MONSTER_LORES = {
  golem: '誓言守衛祭壇黑鐵門的重裝騎士，手中黑金大劍曾斬落無數背棄契約的亡魂。',
  wolf: '潛伏於賭桌陰影中的狼影刺客，最擅長趁敵人空槍喘息的一瞬切斷喉脈。',
  slime: '由舊日輸家骸骨拼湊而成的盾衛，即便被炸碎也會循著執念重新立起。',
  frost_guard: '極寒列車的前哨槍兵，槍尖凝結的永凍寒氣能凍僵任何衝鋒的魔獸。',
  clockwork_knight: '猩紅鐘樓的黃銅發條聖騎，每一次撞擊都伴隨著震碎護盾的鐘擺共鳴。',
  vampire: '統御午夜血宴的猩紅貴族，越是血腥的對局，越能替召喚師汲取生機。',
  archer: '雙手持六膛烈焰銃的賞金槍手，子彈能貫穿前排直接灼傷敵方召喚師。',
  bomber: '沉迷禁忌火藥的煉金狂徒，連臨死前都不忘引爆懷中最後一瓶賢者炸藥。',
  ice_inquisitor: '極寒審判庭的執法法師，專司凍結高威脅目標並審判場上的違契者。',
  crimson_nun: '在鐘樓唱詩班低語的猩紅修女，以聖血禱詞一邊淨化隊友、一邊奪取敵魂。',
  dragon: '甦醒於深淵火山底層的古炎魔龍，雙翼展開時整座鎮魂場將化為隕石煉獄。',
  titan: '掌管蒼穹雷罰的暴風巨神，雷柱劈落之處連護盾都會在電漿中蒸發。',
  reaper: '執掌六膛死刑名單的冥界君王，血月升起之刻將以十字斬收割全場。',
  permafrost_mech: '封印於極寒列車頭節的古神冰骸機甲，啟動核心即可將整片戰場化作絕對零度。',
  fallen_seraph: '墜落於猩紅鐘樓之巔的六翼熾天使，以黑金天罰光柱對所有異端降下終審。'
};

const TIER_META = [
  { tier: 1, title: '第 1 槍先鋒', badge: '先鋒前排', poolIdx: 0 },
  { tier: 2, title: '第 2 槍菁英', badge: '菁英核心', poolIdx: 1 },
  { tier: 3, title: '第 3 槍王牌', badge: '王牌全場', poolIdx: 2 }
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
    // 在「召喚獸」與「血脈」頁特別高亮鎮魂幣，其餘頁保持低調精緻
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

function renderCampaignTab(container) {
  const ch = getEffectiveChapter();
  const maxStage = getMaxUnlockedStage(ch);
  if (!state.selectedStartStage || state.selectedStartStage > maxStage || state.selectedStartStage < 1) {
    state.selectedStartStage = maxStage;
  }

  // 1. 暗黑哥德主視覺 Hero 橫幅（使用專屬繪製 home_emblem.png，徹底取代水槍 Emoji）
  const hero = document.createElement('div');
  hero.className = `home-hero ch-${ch}`;
  const subTxt = ch === 3
    ? '第三章・3空3實・雙魔合擊終審'
    : (ch === 2 ? '第二章・4空2實・子彈時間狙擊' : '第一章・5空1實・古神契約對決');
  hero.innerHTML = `
    <div class="home-hero-glow"></div>
    <img src="assets/ui/home_emblem.png" class="home-hero-emblem" alt="六膛鎮魂場" />
    <div class="home-hero-text">
      <div class="home-hero-title">六膛鎮魂場</div>
      <div class="home-hero-sub">${subTxt}</div>
    </div>
  `;
  container.appendChild(hero);

  // 2. 繼續目前對局 / 續關卡片（若存在進度）
  if (onResumeCb) {
    const savedRun = loadRunProgress();
    let resumeLabel = '返回目前對局';
    let resumeSub = '回到剛才暫停的戰場繼續作戰';
    if (!isResumeLiveBattle && savedRun) {
      const chTag = savedRun.chapter === 3 ? '第三章' : (savedRun.chapter === 2 ? '第二章' : '第一章');
      const stTag = savedRun.stage <= 6 ? `第 ${savedRun.stage}/6 戰` : `無盡第 ${savedRun.stage} 戰`;
      resumeLabel = `繼續上次對局`;
      resumeSub = `${chTag} · ${stTag}（HP ${savedRun.playerHp}/${savedRun.playerMaxHp}）`;
    }
    const resumeBtn = document.createElement('button');
    resumeBtn.className = 'home-resume-card';
    resumeBtn.innerHTML = `
      <span class="hrc-ico">${isResumeLiveBattle ? ICONS.back : ICONS.play}</span>
      <span class="hrc-info">
        <span class="hrc-title">${resumeLabel}</span>
        <span class="hrc-sub">${resumeSub}</span>
      </span>
    `;
    resumeBtn.onclick = () => {
      SFX.click();
      closeSanctum();
      onResumeCb();
    };
    container.appendChild(resumeBtn);
  }

  // 3. 章節選擇卡片（三章自繪向量圖示＋特色機制標籤）
  const chList = document.createElement('div');
  chList.className = 'home-chapter-list';
  const chapters = [
    { num: 1, title: '第一章：六膛鎮魂場', ammo: '5空 1實', perk: '心跳 QTE・精準格擋', icon: ICONS.ch1, unlocked: true, lockHint: '' },
    { num: 2, title: '第二章：極寒列車', ammo: '4空 2實', perk: '子彈時間・拖曳狙擊', icon: ICONS.ch2, unlocked: !!state.meta.unlockedCh2, lockHint: '通關第一章第 6 戰解鎖' },
    { num: 3, title: '第三章：猩紅鐘樓', ammo: '3空 3實', perk: '空槍充能・雙魔合擊', icon: ICONS.ch3, unlocked: !!state.meta.unlockedCh3, lockHint: '通關第二章第 6 戰解鎖' }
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
  container.appendChild(chList);

  // 4. 起點關卡 1–6 點陣列（嚴格通關解鎖）
  const stageRow = document.createElement('div');
  stageRow.className = 'sanctum-stage-row home-stage-row';
  const stageLbl = document.createElement('div');
  stageLbl.className = 'ssr-label';
  stageLbl.textContent = `起點關卡（已解鎖至第 ${maxStage}/6 戰）`;
  const dotsWrap = document.createElement('div');
  dotsWrap.className = 'ssr-dots';
  for (let st = 1; st <= 6; st++) {
    const b = document.createElement('button');
    const unlocked = st <= maxStage;
    b.className = `ssr-dot${state.selectedStartStage === st ? ' active' : ''}${unlocked ? '' : ' locked'}`;
    b.disabled = !unlocked;
    b.textContent = unlocked ? `${st}` : '';
    if (!unlocked) b.innerHTML = ICONS.lock;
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
  container.appendChild(stageRow);

  // 5. 目前出戰梯隊速覽（點擊任一隻直接開精美簡介視窗）
  const squadStrip = document.createElement('div');
  squadStrip.className = 'home-squad-strip';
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
    const item = document.createElement('button');
    item.className = 'hsq-slot';
    item.style.setProperty('--mon-col', m.color || '#f59e0b');
    item.innerHTML = `
      <span class="hsq-role">${tm.title}</span>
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
  container.appendChild(squadStrip);

  // 6. 出征主按鈕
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
  container.appendChild(goBtn);
}

function renderMonstersTab(container) {
  // 頂部目前 3 槍出戰梯隊速覽（點擊同樣開簡介視窗）
  const squadBar = document.createElement('div');
  squadBar.className = 'squad-preview';
  TIER_META.forEach(tm => {
    const id = state.meta.loadout[tm.poolIdx];
    const m = MONSTERS[id];
    const lv = state.meta.monLevels[id] || 1;
    const slot = document.createElement('button');
    slot.className = 'squad-slot clickable';
    slot.style.setProperty('--mon-col', m.color || '#f59e0b');
    slot.innerHTML = `
      <div class="sq-tier">${tm.title}</div>
      <div class="sq-ico"><img src="${m.sprite}" alt="${m.name}" /></div>
      <div class="sq-name">${m.name}</div>
      <div class="sq-lv">Lv.${lv}</div>
    `;
    slot.onclick = () => {
      SFX.click();
      openMonsterDetail(id, tm.poolIdx);
    };
    squadBar.appendChild(slot);
  });
  container.appendChild(squadBar);

  const hint = document.createElement('div');
  hint.className = 'sanctum-hint';
  hint.textContent = '點擊任一召喚獸卡片，開啟專屬簡介視窗查看技能並強化升級。';
  container.appendChild(hint);

  // 依先鋒／菁英／王牌分區顯示 3 欄精美卡片網格
  TIER_META.forEach(tm => {
    const secHead = document.createElement('div');
    secHead.className = 'sc-sec-head';
    secHead.textContent = `${tm.title} · ${tm.badge}`;
    container.appendChild(secHead);

    const grid = document.createElement('div');
    grid.className = 'mon-gallery-grid';
    const pool = TIER_POOLS[tm.poolIdx];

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

      const card = document.createElement('button');
      card.className = `mon-tile${equipped ? ' equipped' : ''}${unlocked ? '' : ' locked'}`;
      card.style.setProperty('--mon-col', m.color || '#f59e0b');
      card.innerHTML = `
        ${equipped ? `<span class="mt-badge active">${ICONS.check} 出戰</span>` : ''}
        ${!unlocked ? `<span class="mt-badge lock">${ICONS.lock}</span>` : `<span class="mt-lv">Lv.${lv}</span>`}
        ${canAfford && unlocked ? '<span class="mt-up-dot" title="可強化升級"></span>' : ''}
        <div class="mt-art-wrap">
          <div class="mt-glow"></div>
          <img src="${m.sprite}" alt="${m.name}" class="mt-art" />
        </div>
        <div class="mt-name">${m.name}</div>
        <div class="mt-sub">${unlocked ? (m.isAoe ? '全場終極 AOE' : tm.badge) : (needCh3 ? '第三章解鎖' : (needCh2 ? '第二章解鎖' : `${unlockCost} 鎮魂幣`))}</div>
      `;
      card.onclick = () => {
        SFX.click();
        openMonsterDetail(id, tm.poolIdx);
      };
      grid.appendChild(card);
    });
    container.appendChild(grid);
  });
}

// ===== 專屬召喚獸精美簡介＆強化視窗 =====
function openMonsterDetail(monId, tierIdx) {
  inspectingMonId = monId;
  const modal = document.getElementById('monsterDetailModal');
  if (!modal) return;
  renderMonsterDetail(monId, tierIdx, false);
  modal.classList.add('open');
}

function closeMonsterDetail() {
  inspectingMonId = null;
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
      const dist = 54 + (i % 3) * 24;
      sp.style.setProperty('--dx', `${Math.cos(ang) * dist}px`);
      sp.style.setProperty('--dy', `${Math.sin(ang) * dist}px`);
      sp.style.setProperty('--delay', `${(i % 4) * 25}ms`);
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
  const loreEl = document.getElementById('mdLore');
  const statsEl = document.getElementById('mdStatsGrid');
  const skillsEl = document.getElementById('mdSkillsBox');
  const actionsEl = document.getElementById('mdActions');

  if (cardEl) cardEl.style.setProperty('--mon-col', m.color || '#f59e0b');
  if (auraEl) auraEl.style.background = `radial-gradient(circle, ${m.color || '#f59e0b'}55 0%, transparent 70%)`;
  if (badgeEl) badgeEl.textContent = `${tm.title} · ${m.isAoe ? '全場 AOE 王牌' : tm.badge}`;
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
  if (loreEl) loreEl.textContent = MONSTER_LORES[monId] || m.trait;

  if (statsEl) {
    statsEl.innerHTML = `
      <div class="md-stat-card">
        <div class="mds-lbl">${ICONS.atk} 基礎攻擊</div>
        <div class="mds-val">
          <span class="mds-cur">${curAtk}</span>
          ${unlocked ? `<span class="mds-arrow">→</span><span class="mds-next">${nextAtk}</span>` : ''}
        </div>
      </div>
      <div class="md-stat-card">
        <div class="mds-lbl">${ICONS.hp} 基礎生命</div>
        <div class="mds-val">
          <span class="mds-cur">${curHp}</span>
          ${unlocked ? `<span class="mds-arrow">→</span><span class="mds-next">${nextHp}</span>` : ''}
        </div>
      </div>
    `;
  }

  if (skillsEl) {
    const skills = m.skills || [];
    skillsEl.innerHTML = `
      <div class="md-skills-title">升星技能進化軌跡</div>
      ${skills.map((sk, idx) => `
        <div class="md-skill-row star-${idx + 1}">
          <span class="md-sk-stars">${'★'.repeat(idx + 1)}</span>
          <div class="md-sk-body">
            <div class="md-sk-name">${sk.name}</div>
            <div class="md-sk-desc">${sk.desc}</div>
          </div>
        </div>
      `).join('')}
    `;
  }

  if (actionsEl) {
    actionsEl.innerHTML = '';
    if (!unlocked) {
      const btnUnlock = document.createElement('button');
      btnUnlock.className = 'primary-btn md-btn-full';
      if (needCh3) {
        btnUnlock.disabled = true;
        btnUnlock.innerHTML = `${ICONS.lock}<span>通關第二章解鎖第三章後開放</span>`;
      } else if (needCh2) {
        btnUnlock.disabled = true;
        btnUnlock.innerHTML = `${ICONS.lock}<span>通關第一章解鎖第二章後開放</span>`;
      } else {
        btnUnlock.disabled = state.meta.souls < unlockCost;
        btnUnlock.innerHTML = `${ICONS.soul}<span>解鎖召喚獸（${unlockCost} 鎮魂幣）</span>`;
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
        ? `${ICONS.check}<span>已設為出戰</span>`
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
        <span class="mdu-top">${ICONS.upgrade}<span>強化至 Lv.${lv + 1}</span></span>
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
  hint.textContent = '召喚師血脈為跨章節永久加成，所有章節與對局皆自動生效。';
  container.appendChild(hint);

  TALENTS.forEach(t => {
    const lv = state.meta.talents[t.id] || 0;
    const isMax = lv >= t.maxLv;
    const cost = getTalentCost(t, lv);

    const card = document.createElement('div');
    card.className = 'talent-card';
    card.innerHTML = `
      <div class="tc-ico">${ICONS.bloodline}</div>
      <div class="tc-info">
        <div class="tc-name">${t.name} <span class="tc-lv">Lv.${lv}/${t.maxLv}</span></div>
        <div class="tc-desc">${t.desc(lv)}</div>
      </div>
      <div class="tc-act"></div>
    `;
    const act = card.querySelector('.tc-act');
    const btn = document.createElement('button');
    btn.className = `sc-btn ${isMax ? 'maxed' : 'gold'}`;
    if (isMax) {
      btn.disabled = true;
      btn.innerHTML = `${ICONS.check} 已滿級`;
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
    ? `已收錄 ${seenCount} 段解鎖劇情。點擊「重看」立即全螢幕重溫 AVG 演出。`
    : '尚未解鎖任何劇情。推進主線並擊敗關卡頭目後，看過的章節將自動收錄於此。';
  container.appendChild(hint);

  if (seenCount === 0) {
    const emptyBox = document.createElement('div');
    emptyBox.className = 'story-empty-box';
    emptyBox.innerHTML = `<div class="empty-ico">${ICONS.story}</div><div>踏入鎮魂場推進主線，親眼見證的章節才會出現在這裡。</div>`;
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
        <div class="story-card-hint">立即進入全螢幕插畫與對話回顧</div>
      </div>
      <div></div>
    `;
    const btnWrap = card.lastElementChild;
    const btnPlay = document.createElement('button');
    btnPlay.className = 'sc-btn gold story-play-btn';
    btnPlay.innerHTML = `${ICONS.play}<span>重看</span>`;
    btnPlay.onclick = () => {
      SFX.click();
      // 劇情層 z-index 已高於大廳，點下立刻全螢幕呈現；結束後關閉 overlay 回到原本劇情頁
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
    btnReset.textContent = '重置劇情已讀紀錄（下次推進重新自動播放）';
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
    <div class="save-card-title">${ICONS.save}<span>本機自動存檔狀態</span></div>
    <div class="save-stat-row"><span>永久鎮魂幣</span><strong>${state.meta.souls}</strong></div>
    <div class="save-stat-row"><span>已解鎖召喚獸</span><strong>${state.meta.unlocked.length} 隻</strong></div>
    <div class="save-stat-row"><span>章節解鎖</span><strong>${state.meta.unlockedCh3 ? '第一章 ＋ 第二章 ＋ 第三章' : (state.meta.unlockedCh2 ? '第一章 ＋ 第二章' : '第一章')}</strong></div>
    <div class="save-stat-row"><span>續關暫存檔</span><strong>${runLine}</strong></div>
  `;
  container.appendChild(statusCard);

  const codeCard = document.createElement('div');
  codeCard.className = 'save-panel-card';
  codeCard.innerHTML = `
    <div class="save-card-title">${ICONS.story}<span>跨裝置存檔碼（備份／還原）</span></div>
    <div class="save-hint">換手機或清快取前，可複製存檔碼備份，或貼上他人／舊裝置存檔碼還原全部進度。</div>
    <textarea class="save-code-box" id="saveCodeInput" rows="3" placeholder="點擊「匯出存檔碼」產生備份字串，或貼上既有存檔碼後點「匯入」…"></textarea>
    <div class="save-btn-row">
      <button class="sc-btn gold" id="btnExportSave">匯出並複製</button>
      <button class="sc-btn" id="btnImportSave">匯入還原</button>
    </div>
    <div class="save-msg" id="saveMsg"></div>
  `;
  container.appendChild(codeCard);

  const dangerCard = document.createElement('div');
  dangerCard.className = 'save-panel-card danger';
  dangerCard.innerHTML = `
    <div class="save-card-title">${ICONS.lock}<span>危險操作</span></div>
    <div class="save-hint">清空本機全部永久養成、章節解鎖、劇情紀錄與進行中對局（無法復原）。</div>
    <div class="save-btn-row">
      <button class="sc-btn danger-btn" id="btnClearRun" ${savedRun ? '' : 'disabled'}>放棄目前續關檔</button>
      <button class="sc-btn danger-btn" id="btnResetAll">${confirmResetArmed ? '再點一次確認清空' : '重置全部存檔'}</button>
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
        msgEl.textContent = '已產生並複製存檔碼至剪貼簿。';
        msgEl.className = 'save-msg ok';
      }).catch(() => {
        msgEl.textContent = '已產生存檔碼，請手動全選複製。';
        msgEl.className = 'save-msg ok';
      });
    } else {
      msgEl.textContent = '已產生存檔碼，請手動全選複製。';
      msgEl.className = 'save-msg ok';
    }
  };

  codeCard.querySelector('#btnImportSave').onclick = () => {
    SFX.click();
    const res = importSaveCode(boxEl.value);
    if (res.ok) {
      SFX.upgrade();
      msgEl.textContent = '存檔還原成功！所有章節、召喚獸與血脈已更新。';
      msgEl.className = 'save-msg ok';
      renderSanctum();
      updateUI();
    } else {
      msgEl.textContent = res.msg || '匯入失敗，請確認存檔碼完整。';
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
