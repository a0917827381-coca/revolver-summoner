// v21.0 金框「禁忌異變」專職資料表
// 規則：整輪遠征（第 2~5 戰祭壇）最多出現 1 次；一旦亮出後跳過或重骰，本輪永久消失。

export const FORBIDDEN_MUTATIONS = {
  seventh_chamber: {
    id: 'seventh_chamber',
    icon: '🜂',
    name: '第七膛・命運悖論',
    tag: '禁忌 · 僅此一次',
    isForbidden: true,
    color: '#fbbf24',
    desc: '登場立刻免費追擊 1 次；本輪只要開出過實彈（含射敵），攻 +60%',
    costDesc: '代價：裝備瞬間召喚師上限 HP -12',
    onEquipPenalty: { maxHpDelta: -12 }
  },
  eclipse_fang: {
    id: 'eclipse_fang',
    icon: '🩸',
    name: '原初噬血・日蝕之牙',
    tag: '禁忌 · 僅此一次',
    isForbidden: true,
    color: '#f43f5e',
    desc: '攻擊無視護盾且 50% 轉為召喚師吸血；每擊殺 1 敵永久 +15% 攻',
    costDesc: '代價：每場開戰獻祭召喚師 10 HP',
    onEquipPenalty: null
  },
  ember_overdrive: {
    id: 'ember_overdrive',
    icon: '🔥',
    name: '灰燼超載・終焉連彈',
    tag: '禁忌 · 僅此一次',
    isForbidden: true,
    color: '#f97316',
    desc: '每次攻擊免費亂射 2 枚 35% 攻真實流彈（持有 ≥2 灰燼變 3 枚，不可被格擋）',
    costDesc: '代價：該魔獸永久無法獲得護盾',
    onEquipPenalty: null
  },
  mirror_echo: {
    id: 'mirror_echo',
    icon: '🪞',
    name: '鏡界殘響・雙生倒影',
    tag: '禁忌 · 僅此一次',
    isForbidden: true,
    color: '#38bdf8',
    desc: '開戰瞬間額外召喚 1 隻 55% 數值的幻影分身並肩作戰',
    costDesc: '代價：本體與分身承受傷害 +20%',
    onEquipPenalty: null
  }
};

export const FORBIDDEN_LIST = Object.values(FORBIDDEN_MUTATIONS);

export function isForbiddenMutation(mutId) {
  return Boolean(mutId && FORBIDDEN_MUTATIONS[mutId]);
}

/**
 * 判斷本次祭壇是否亮出金框「禁忌異變」
 * @param {number} stage 剛通關的關卡（1~5，僅 2~5 戰祭壇有機會）
 * @param {boolean} offeredThisRun 本輪是否已亮出過（跳過／重骰亦算已亮出）
 * @param {number} bonusChance 稱號或輪迴額外機率（例如禁忌契約者 +0.12）
 * @param {boolean} guaranteedOnStage5 NG+2 以上第 5 戰保底
 */
export function shouldOfferForbidden(stage, offeredThisRun, bonusChance = 0, guaranteedOnStage5 = false) {
  if (offeredThisRun) return false;
  if (stage < 2 || stage > 5) return false;
  if (guaranteedOnStage5 && stage === 5) return true;
  const base = stage >= 4 ? 0.28 : 0.18;
  return Math.random() < Math.min(0.65, base + (bonusChance || 0));
}

export function drawForbiddenMutation(excludeIds = []) {
  const pool = FORBIDDEN_LIST.filter(m => !excludeIds.includes(m.id));
  if (pool.length === 0) return null;
  return pool[Math.floor(Math.random() * pool.length)];
}
