// HUD 更新、對手對話氣泡、過場背景逐字劇情演出與戰後梯隊升級

import { state } from '../core/state.js';
import { MONSTERS, TIER_POOLS, starMult, starStr } from '../data/monsters.js';
import { SFX } from '../core/audio.js';

export const el = {
  hudStage: document.getElementById('hudStage'),
  hudRound: document.getElementById('hudRound'),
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
  ammoTxt: document.getElementById('ammoTxt'),
  pctTxt: document.getElementById('pctTxt'),
  rosterGrid: document.getElementById('rosterGrid'),
  streakTxt: document.getElementById('streakTxt'),
  logBar: document.getElementById('logBar'),
  btnPull: document.getElementById('btnPull'),
  pullMain: document.getElementById('pullMain'),
  pullSub: document.getElementById('pullSub'),
  btnPass: document.getElementById('btnPass'),
  passSub: document.getElementById('passSub'),
  overlay: document.getElementById('overlay'),
  ovTag: document.getElementById('ovTag'),
  ovTitle: document.getElementById('ovTitle'),
  ovSub: document.getElementById('ovSub'),
  rewardList: document.getElementById('rewardList'),
  ovBtn: document.getElementById('ovBtn'),
  ovBtn2: document.getElementById('ovBtn2'),
  helpModal: document.getElementById('helpModal'),
  btnCloseHelp: document.getElementById('btnCloseHelp')
};

let bubbleTimer = null;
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
  el.overlay.style.removeProperty('--story-bg');
  const bgLayer = el.overlay.querySelector('.story-bg-layer');
  if (bgLayer) bgLayer.remove();
  const skipHint = el.overlay.querySelector('.story-skip-hint');
  if (skipHint) skipHint.remove();
}

export function setLog(msg) {
  el.logBar.textContent = msg;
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

  // 逐字打字機浮現效果（點擊畫面可立即顯示全文）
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

    if (idx % 2 === 1 && ch.trim() && SFX.typeTick) {
      SFX.typeTick();
    }

    const isPause = '。！？…\n'.includes(ch);
    const delay = isPause ? 155 : (ch === '，' || ch === '、' || ch === '：' ? 95 : 36);
    typeTimer = setTimeout(step, delay);
  };

  el.overlay.classList.add('show');
  typeTimer = setTimeout(step, 180);
}

export function showRosterUpgrade(onNextStage) {
  stopTypewriter();
  clearStoryBg();
  el.ovTag.classList.add('hidden');
  el.ovTitle.textContent = `🏆 擊敗【${state.stageSpec.name}】！`;
  el.ovTitle.style.color = '#22c55e';
  el.ovSub.textContent = '戰後自動回復 +25 HP！選擇 1 項強化你的勇氣召喚梯隊：';
  el.ovBtn.classList.add('hidden');
  el.ovBtn2.classList.add('hidden');
  el.rewardList.classList.remove('hidden');
  el.rewardList.innerHTML = '';

  const tierLabels = ['第 1 槍先鋒', '第 2 槍菁英', '第 3 槍王牌'];
  TIER_POOLS.forEach((pool, tIdx) => {
    const cur = state.roster[tIdx];
    const offerId = Math.random() < 0.55 ? cur.id : pool[Math.floor(Math.random() * pool.length)];
    const isUpgrade = offerId === cur.id && cur.star < 3;
    const def = MONSTERS[offerId];
    const nextStar = isUpgrade ? cur.star + 1 : 1;
    const m = starMult(nextStar);

    const btn = document.createElement('button');
    btn.className = 'reward-card';
    btn.innerHTML = `
      <div style="display:flex;align-items:center;gap:10px;">
        <span style="font-size:28px;">${def.icon}</span>
        <div>
          <div style="font-size:13.5px;font-weight:900;">${tierLabels[tIdx]}：${def.name} ${starStr(nextStar)}</div>
          <div style="font-size:11px;color:#cbd5e1;margin-top:2px;">HP ${Math.round(def.hp * m)} · 攻 ${Math.round(def.atk * m)} · ${def.trait}</div>
        </div>
      </div>
      <span style="font-size:11px;font-weight:900;color:${isUpgrade ? '#fde047' : '#67e8f9'};white-space:nowrap;">${isUpgrade ? `升 ${nextStar}★` : '替換上場'}</span>
    `;
    btn.addEventListener('click', () => {
      if (isUpgrade) state.roster[tIdx].star += 1;
      else state.roster[tIdx] = { id: offerId, star: 1 };
      SFX.upgrade();
      onNextStage();
    });
    el.rewardList.appendChild(btn);
  });

  const healBtn = document.createElement('button');
  healBtn.className = 'secondary-btn';
  healBtn.textContent = '❤️ 強化體質：召喚師最大血量 +20 並補滿血！';
  healBtn.addEventListener('click', () => {
    state.playerMaxHp += 20;
    state.playerHp = state.playerMaxHp;
    SFX.upgrade();
    onNextStage();
  });
  el.rewardList.appendChild(healBtn);

  el.overlay.classList.add('show');
}

export function showGameOver(onRestart) {
  stopTypewriter();
  clearStoryBg();
  el.ovTag.classList.add('hidden');
  el.ovTitle.textContent = '💀 召喚師落敗…';
  el.ovTitle.style.color = '#ef4444';
  el.ovSub.textContent = `止步第 ${state.stage} 戰（歷史最高第 ${state.bestStage} 戰）\n累計勝場 ${state.stats.wins} · 勇氣空槍 ${state.stats.blanks} 次`;
  el.rewardList.classList.add('hidden');
  el.ovBtn.textContent = '🔄 重新開局';
  el.ovBtn.classList.remove('hidden');
  el.ovBtn.onclick = onRestart;
  el.ovBtn2.classList.add('hidden');
  el.overlay.classList.add('show');
}

export function updateUI() {
  el.hudStage.textContent = state.stage <= 6 ? `第 ${state.stage}/6 戰` : `無盡 第 ${state.stage} 戰`;
  el.hudRound.textContent = `回合 ${state.roundNum}`;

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

  const myTurn = state.phase === 'ROULETTE' && state.turn === 'mine';
  el.avPlayer.classList.toggle('active', myTurn);
  el.avEnemy.classList.toggle('active', state.phase === 'ROULETTE' && state.turn === 'enemy');
  el.playerSub.textContent = state.phase === 'BATTLE' ? '怪獸正面激戰中！' : (myTurn ? '🟢 輪到你對自己開槍！' : '等待對手開槍…');
  el.enemySub.textContent = state.phase === 'BATTLE' ? '怪獸正面激戰中！' : (state.turn === 'enemy' ? '😈 正在對自己扣板機…' : '盯著你手上的左輪…');

  const remTotal = Math.max(0, 6 - state.chamberIdx);
  const remLive = state.chambers.slice(state.chamberIdx).filter(x => x === 'live').length;
  const pct = remTotal > 0 ? Math.round((remLive / remTotal) * 100) : 0;
  el.oddsPill.classList.toggle('hidden', state.phase === 'BATTLE');
  el.ammoTxt.textContent = `💥 實彈 ${remLive} ｜ ⚪ 空彈 ${remTotal - remLive}`;
  el.pctTxt.textContent = `實彈率 ${pct}%`;
  el.pctTxt.className = `pct ${pct >= 50 ? 'high' : pct >= 25 ? 'mid' : 'low'}`;

  const nextTierIdx = Math.min(2, state.myShotsThisTurn);
  el.streakTxt.textContent = `本輪已開 ${state.myShotsThisTurn} 槍`;
  el.rosterGrid.innerHTML = '';
  const tNames = ['第1槍', '第2槍', '第3槍+'];
  state.roster.forEach((r, i) => {
    const def = MONSTERS[r.id];
    const m = starMult(r.star);
    const card = document.createElement('div');
    card.className = `tier-card ${myTurn && i === nextTierIdx ? 'next-up' : ''}`;
    card.innerHTML = `
      <span class="tier-tag">${tNames[i]}</span>
      <span class="tier-star">${starStr(r.star)}</span>
      <div class="tier-ico">${def.icon}</div>
      <div class="tier-name">${def.name}</div>
      <div class="tier-stat">攻${Math.round(def.atk * m)} 血${Math.round(def.hp * m)}</div>
    `;
    el.rosterGrid.appendChild(card);
  });

  const canAct = myTurn && !state.busy;
  el.btnPull.disabled = !canAct;
  el.btnPull.classList.toggle('glow', canAct && state.myShotsThisTurn === 0);
  if (state.roster[nextTierIdx]) {
    const nextMon = MONSTERS[state.roster[nextTierIdx].id];
    el.pullMain.textContent = state.myShotsThisTurn === 0 ? '🔫 對自己扣板機！' : `🔫 再賭一槍（實彈率 ${pct}%）`;
    el.pullSub.textContent = `空彈召喚 ${nextMon.icon}${nextMon.name}｜中實彈血祭開打`;
  }
  el.btnPass.disabled = !canAct || state.myShotsThisTurn === 0;
  el.passSub.textContent = state.myShotsThisTurn === 0 ? '至少先對自己開 1 槍' : (state.enemyPassed ? '收手並立刻開打！' : '見好就收，換對手賭命');
}
