// 養成系統核心資料：6 種古神異變器官、3★ 古神化稱號、4 條召喚師血脈天賦、怪獸解鎖與永久升級表

export const MUTATIONS = {
  thorns: {
    id: 'thorns',
    icon: '🌵',
    img: 'assets/mutations/thorns.jpg',
    name: '荊棘外殼',
    tag: '反傷坦',
    desc: '挨打時將 40% 傷害直接反彈給攻擊者'
  },
  aegis: {
    id: 'aegis',
    icon: '🛡️',
    img: 'assets/mutations/aegis.jpg',
    name: '噬魂護盾',
    tag: '全隊盾',
    desc: '開戰瞬間為我方全體附加 +12 護盾'
  },
  double_strike: {
    id: 'double_strike',
    icon: '⚡',
    img: 'assets/mutations/double_strike.jpg',
    name: '雙重殘影',
    tag: '連擊輸出',
    desc: '每回合攻擊 2 次！（第 2 擊造成 75% 傷害）'
  },
  frenzy: {
    id: 'frenzy',
    icon: '🩸',
    img: 'assets/mutations/frenzy.jpg',
    name: '斬殺狂潮',
    tag: '連殺追擊',
    desc: '擊殺敵怪後立刻再追擊 1 次（每回合最多連斬 2 次）'
  },
  soul_bomb: {
    id: 'soul_bomb',
    icon: '💀',
    img: 'assets/mutations/soul_bomb.jpg',
    name: '怨魂自爆',
    tag: '亡語爆破',
    desc: '陣亡時化作怨魂，直擊敵方召喚師 100% 攻擊力傷害'
  },
  gambler_pact: {
    id: 'gambler_pact',
    icon: '🔥',
    img: 'assets/mutations/gambler_pact.jpg',
    name: '賭徒血契',
    tag: '孤注一擲連動',
    desc: '本輪只要開過「孤注一擲」，登場攻血額外 +35%'
  }
};

export const MUTATION_LIST = Object.values(MUTATIONS);

/** 3★ 古神化專屬加冕稱號 */
export const EVOLVED_TITLES = {
  golem: '👑 滅世石魔',
  slime: '👑 腐化古神',
  wolf: '👑 裂隙魔狼',
  archer: '👑 冥界骨王',
  bomber: '👑 煉獄災星',
  vampire: '👑 猩紅始祖',
  dragon: '👑 終焉古龍',
  titan: '👑 星穹主宰',
  reaper: '👑 血月死神',
  blood: '👑 血祭邪神'
};

/** 4 條召喚師永久血脈天賦 */
export const TALENTS = [
  {
    id: 'vitality',
    icon: '❤️',
    img: 'assets/talents/vitality.jpg',
    name: '不滅血脈',
    maxLv: 5,
    costs: [25, 45, 70, 100, 140],
    desc: lv => `開局最大血量 +${lv * 15}（下級 +${(lv + 1) * 15}）`
  },
  {
    id: 'ember_soul',
    icon: '🔥',
    img: 'assets/talents/ember_soul.jpg',
    name: '餘燼之瞳',
    maxLv: 2,
    costs: [50, 110],
    desc: lv => `每戰開局自帶 +${lv} 格瀕死餘燼（下級 +${lv + 1}）`
  },
  {
    id: 'blood_lord',
    icon: '🩸',
    img: 'assets/talents/blood_lord.jpg',
    name: '血靈契約',
    maxLv: 4,
    costs: [30, 55, 85, 120],
    desc: lv => `對手爆頭反噬為你凝出的狂暴血靈攻血 +${lv * 25}%（下級 +${(lv + 1) * 25}%）`
  },
  {
    id: 'reroll_eye',
    icon: '👁️',
    img: 'assets/talents/reroll_eye.jpg',
    name: '深淵凝視',
    maxLv: 3,
    costs: [35, 65, 100],
    desc: lv => `戰後進化祭壇可免費重骰 ${lv} 次（下級 ${lv + 1} 次）`
  }
];

/** 9 隻可出戰怪獸的解鎖費用（0 = 初始解鎖）與所屬梯隊 */
export const MONSTER_UNLOCK_COSTS = {
  golem: 0,
  slime: 35,
  wolf: 45,
  archer: 0,
  bomber: 55,
  vampire: 65,
  dragon: 0,
  titan: 80,
  reaper: 90
};

export function getMonsterLevelMult(lv = 1) {
  return 1 + Math.max(0, lv - 1) * 0.12;
}

export function getMonsterUpgradeCost(curLv = 1) {
  return 20 + (curLv - 1) * 25; // Lv1->2: 20, Lv2->3: 45, Lv3->4: 70, Lv4->5: 95
}

export function getTalentCost(talent, curLv) {
  if (curLv >= talent.maxLv) return null;
  return talent.costs[curLv];
}
