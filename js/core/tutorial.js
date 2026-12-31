// 輕量「邊玩邊教」每章第 1 關新手引導（非阻塞浮動提示條、每章僅觸發一次、可隨時略過或重播）

import { state, isSnipeUnlocked, isSoulLinkUnlocked, isSoulLinkReady } from './state.js?v=24.3';

const TUT_KEY = 'rs_tut_done_v1';

function loadTutSet() {
  try {
    const raw = localStorage.getItem(TUT_KEY);
    const arr = raw ? JSON.parse(raw) : [];
    return new Set(Array.isArray(arr) ? arr : []);
  } catch {
    return new Set();
  }
}

let doneSet = loadTutSet();

function saveTutSet() {
  try {
    localStorage.setItem(TUT_KEY, JSON.stringify(Array.from(doneSet)));
  } catch { /* ignore */ }
}

export function isChapterTutSkipped(ch) {
  return doneSet.has(`skip_ch${ch}`);
}

export function markTutStepDone(stepId) {
  if (!stepId || doneSet.has(stepId)) return;
  doneSet.add(stepId);
  saveTutSet();
}

export function skipChapterTutorial(ch = state.chapter) {
  doneSet.add(`skip_ch${ch}`);
  saveTutSet();
  renderTutorialHint();
}

export function resetAllTutorials() {
  doneSet = new Set();
  saveTutSet();
  renderTutorialHint();
}

/** 依當前章節第 1 關與即時戰況，決定要顯示哪一條輕量引導（無需顯示時回傳 null） */
export function getActiveTutorialTip() {
  if (state.stage !== 1) return null;
  if (state.phase === 'LOADING' || state.phase === 'SANCTUM' || state.phase === 'PROLOGUE' || state.phase === 'STORY' || state.phase === 'REWARD' || state.phase === 'GAMEOVER' || state.phase === 'FINISHING') {
    return null;
  }
  const ch = state.chapter || 1;
  if (isChapterTutSkipped(ch)) return null;

  // 第一章・第 1 戰：核心循環（扣扳機 → 交槍／續槍 → 戰鬥右格擋破綻彈反 → 滿灰燼放禁術）
  if (ch === 1) {
    if (state.phase === 'ROULETTE' && state.turn === 'mine' && !state.shotSeq && !state.busy) {
      if (state.myShotsThisTurn === 0 && !doneSet.has('ch1_shot1')) {
        return {
          id: 'ch1_shot1',
          badge: '新手引導 1/3',
          text: '俄羅斯輪盤規則：按【扣扳機】對自己試運！空彈＝免費召怪，實彈＝自己扣血',
          targetBtn: 'center',
          arrowLabel: '點這裡對己試運！'
        };
      }
      if (state.myShotsThisTurn >= 1 && !doneSet.has('ch1_shot2')) {
        markTutStepDone('ch1_shot1');
        return {
          id: 'ch1_shot2',
          badge: '新手引導 2/3',
          text: '召怪成功！可【再一槍】賭高階怪，或按右鈕【交槍】讓對手賭',
          targetBtn: 'center',
          arrowLabel: '再一槍 或 右鈕交槍'
        };
      }
    }
    if (state.phase === 'PRE_BATTLE' && state.embers >= 3 && !doneSet.has('ch1_embers')) {
      return {
        id: 'ch1_embers',
        badge: '禁術提示',
        text: '灰燼集滿 3 格！按中央【👁️ 禁術】可 3 選 1 施放逆轉大招',
        targetBtn: 'center',
        arrowLabel: '點這裡放禁術！'
      };
    }
    if (state.phase === 'PRE_BATTLE' && !doneSet.has('ch1_shot2')) {
      return {
        id: 'ch1_prebattle',
        badge: '準備開戰',
        text: '雙方已就位！按下方【開戰】開始怪獸交鋒',
        targetBtn: 'center',
        arrowLabel: '點這裡開戰！'
      };
    }
    if (state.phase === 'BATTLE' && !doneSet.has('ch1_battle_qte')) {
      markTutStepDone('ch1_shot2');
      const hasBlock = !!(state.activeAnim && state.activeAnim.blockQte && state.activeAnim.blockQte.active);
      const isCounter = !!(hasBlock && state.activeAnim.blockQte.isWeakpointCounter);
      if (isCounter) {
        return {
          id: 'ch1_battle_qte',
          badge: '新手引導 3/3',
          text: '破綻敵怪出招了！快按【右下破綻彈反】減傷 75% 並直接反傷！',
          targetBtn: 'right',
          arrowLabel: '破綻彈反！'
        };
      }
      if (hasBlock) {
        return {
          id: 'ch1_battle_qte',
          badge: '新手引導 3/3',
          text: '格擋圈出現！快按【右下格擋】或點下半場減傷護盾',
          targetBtn: 'right',
          arrowLabel: '快點格擋！'
        };
      }
      return {
        id: 'ch1_battle_qte',
        badge: '新手引導 3/3',
        text: '戰鬥中留意敵怪蓄力：按【右鈕格擋】減傷；帶「⚡破綻」的怪出招時格擋直接反傷＋集灰燼！'
      };
    }
    return null;
  }

  // 第二章・第 1 戰：雙彈溫控 + 子彈時間狙擊
  if (ch === 2) {
    if (state.phase === 'ROULETTE' && state.turn === 'mine' && !state.shotSeq && state.myShotsThisTurn === 0 && !doneSet.has('ch2_intro')) {
      return {
        id: 'ch2_intro',
        badge: '第二章新機制',
        text: '雙彈局只開 1 槍會失溫 -25% 攻，連開 2 槍以上觸發灼熱過載！'
      };
    }
    if (state.phase === 'ROULETTE' && state.myShotsThisTurn >= 1) {
      markTutStepDone('ch2_intro');
    }
    if (state.phase === 'BATTLE' && isSnipeUnlocked() && state.embers >= 1 && !doneSet.has('ch2_snipe')) {
      if (state.snipe?.active) {
        return {
          id: 'ch2_snipe_aim',
          badge: '狙擊教學 2/2',
          text: '時間已暫停！直接點擊發光的【敵怪】（無視護盾／蓄力打斷 1.5×）或右上角 Boss 開槍！'
        };
      }
      return {
        id: 'ch2_snipe',
        badge: '狙擊教學 1/2',
        text: '敵方架起厚冰盾！點下方【🎯 狙擊】進入子彈時間，無視護盾直接貫穿！',
        targetBtn: 'center',
        arrowLabel: '點這裡開狙擊！'
      };
    }
    return null;
  }

  // 第三章・第 1 戰：一筆劃雙魔合擊
  if (ch === 3) {
    if ((state.phase === 'ROULETTE' || state.phase === 'PRE_BATTLE') && isSoulLinkUnlocked() && isSoulLinkReady() && state.myUnits.length >= 2 && !state.soulLink && !doneSet.has('ch3_soullink')) {
      markTutStepDone('ch3_intro');
      return {
        id: 'ch3_soullink',
        badge: '新操作：雙魔合擊',
        text: '點血條上方【⚡ 雙魔合擊】或在兩隻我方怪之間畫線，開戰觸發【血契降神】！'
      };
    }
    if (state.soulLink) {
      markTutStepDone('ch3_soullink');
    }
    if (state.phase === 'ROULETTE' && state.turn === 'mine' && !state.shotSeq && state.myShotsThisTurn === 0 && !doneSet.has('ch3_intro')) {
      return {
        id: 'ch3_intro',
        badge: '第三章新機制',
        text: '三空三實終審！開過 1 發空彈且場上有 2 隻我方怪，即可畫線發動雙魔合擊'
      };
    }
    return null;
  }

  return null;
}

/** 將即時新手提示渲染到 #tutBanner 與按鈕指向黃金箭頭 #tutArrow（完全非阻塞） */
export function renderTutorialHint() {
  const box = document.getElementById('tutBanner');
  const arrow = document.getElementById('tutArrow');
  const btnMap = {
    center: document.getElementById('btnCenterTrigger'),
    left: document.getElementById('btnAllIn'),
    right: document.getElementById('btnRightAction')
  };
  Object.values(btnMap).forEach(b => b && b.classList.remove('tut-pulse-target'));

  const tip = getActiveTutorialTip();
  if (!tip) {
    if (box) box.classList.add('hidden');
    if (arrow) arrow.classList.add('hidden');
    return;
  }
  if (box) {
    const badgeEl = box.querySelector('.tut-badge');
    const txtEl = box.querySelector('.tut-text');
    if (badgeEl) badgeEl.textContent = tip.badge;
    if (txtEl) txtEl.textContent = tip.text;
    box.dataset.stepId = tip.id;
    box.classList.remove('hidden');
  }
  if (arrow && tip.targetBtn && btnMap[tip.targetBtn]) {
    btnMap[tip.targetBtn].classList.add('tut-pulse-target');
    const lbl = arrow.querySelector('.tut-arrow-lbl');
    if (lbl) lbl.textContent = tip.arrowLabel || '點這裡！';
    arrow.className = `tut-arrow pos-${tip.targetBtn}`;
  } else if (arrow) {
    arrow.classList.add('hidden');
  }
}
