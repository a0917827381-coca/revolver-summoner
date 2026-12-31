// v22.0 夢魘輪迴（NG+1 ~ NG+3+）專職規則、敵方 AI 進化與輪迴劇情模組
// 第 1 輪（loop === 0）所有輪迴開關皆為 false，確保一周目體驗 100% 不受干擾。

export function getLoopConfig(loop = 0) {
  const n = Math.max(0, Math.floor(Number(loop) || 0));
  if (n === 0) {
    return {
      loop: 0,
      roundNumLabel: '一周目',
      name: '初臨鎮魂場',
      shortBadge: '',
      enemyScale: 1.0,
      soulBonusMult: 1.0,
      titleSlots: 1,
      enemyEmbers: false,
      enemyBlock: false,
      enemyEject: false,
      enemySnipe: false,
      enemyOpeningGuard: false,
      evenRoundShield: false,
      enemyRandomMut: false,
      guaranteedForbidden: false,
      rules: []
    };
  }
  if (n === 1) {
    return {
      loop: 1,
      roundNumLabel: '二周目',
      name: '灰燼重燃',
      shortBadge: '↻2',
      enemyScale: 1.22,
      soulBonusMult: 1.15,
      titleSlots: 2,
      enemyEmbers: true,
      enemyBlock: true,
      enemyEject: false,
      enemySnipe: false,
      enemyOpeningGuard: true,
      evenRoundShield: false,
      enemyRandomMut: false,
      guaranteedForbidden: false,
      rules: [
        '敵方全體攻血與 Boss 血量提升至 1.22 倍',
        '解鎖「敵方灰燼」：對手開出空彈同樣獲得 +1 灰燼',
        '敵方解鎖【格擋架勢】：進戰消耗 1 灰燼格擋 1 次單體攻擊（減傷 50%；全場 AOE／雙魔合擊不可被格擋）',
        '各章第 3、6 戰敵方開場額外配置 1 隻先鋒護衛',
        '我方永久特權：解鎖第 2 個稱號槽，鎮魂幣收益 +15%'
      ]
    };
  }
  if (n === 2) {
    return {
      loop: 2,
      roundNumLabel: '三周目',
      name: '日蝕試煉',
      shortBadge: '↻3',
      enemyScale: 1.48,
      soulBonusMult: 1.35,
      titleSlots: 2,
      enemyEmbers: true,
      enemyBlock: true,
      enemyEject: true,
      enemySnipe: false,
      enemyOpeningGuard: true,
      evenRoundShield: true,
      enemyRandomMut: false,
      guaranteedForbidden: true,
      rules: [
        '敵方全體攻血與 Boss 血量提升至 1.48 倍',
        '承襲二周目敵方灰燼與格擋架勢（全場攻擊不可被格擋）',
        '敵方解鎖【深淵改膛】：實彈率 ≥50% 且持有 ≥2 灰燼時，會退掉膛內 1 顆實彈',
        '全章偶數回合敵方全體獲得 +16 輪迴護盾',
        '我方永久特權：每章祭壇必出至少 1 次金框禁忌異變，鎮魂幣收益 +35%'
      ]
    };
  }
  const extra = n - 3;
  return {
    loop: n,
    roundNumLabel: `${n + 1}周目`,
    name: '終焉原初',
    shortBadge: `↻${n + 1}`,
    enemyScale: Number((1.78 + extra * 0.22).toFixed(2)),
    soulBonusMult: 1.50,
    titleSlots: 3,
    enemyEmbers: true,
    enemyBlock: true,
    enemyEject: true,
    enemySnipe: true,
    enemyOpeningGuard: true,
    evenRoundShield: true,
    enemyRandomMut: true,
    guaranteedForbidden: true,
    rules: [
      `敵方全體攻血與 Boss 血量提升至 ${(1.78 + extra * 0.22).toFixed(2)} 倍`,
      '敵方完全體 AI：同時啟用灰燼、格擋架勢、深淵改膛與【精準狙擊】',
      '敵方 2★ 以上魔獸登場隨機攜帶 1 條異變詞綴（荊棘／噬魂護盾／猩紅聖杯）',
      '我方永久特權：解鎖全部 3 個稱號槽（三稱號完全體構築），鎮魂幣收益 +50%'
    ]
  };
}

export function getLoopPrologueScene(loop = 1, unlockedEndings = []) {
  const cfg = getLoopConfig(loop);
  const sawA = unlockedEndings.includes('A');
  const sawB = unlockedEndings.includes('B');
  const memoryLine = sawA && sawB
    ? '掌心同時殘留著王座崩碎的晨光與極光加冕的寒意。你已看過兩種命運，卻仍握緊了這把六膛左輪。'
    : sawB
      ? '掌心仍殘留著最高席極光大氅的餘溫。你不甘受限於單一鐵律，選擇將世界撥回起點再賭一次。'
      : '掌心仍殘留著蒼白王座崩裂時的滾燙晨光。天賦與魔獸化為灰燼重歸起點，唯獨刻進靈魂的稱號未曾消散。';

  return {
    id: `loop_${loop}_prologue`,
    tag: `${cfg.roundNumLabel} · ${cfg.name}`,
    title: '夢魘輪迴・重返灰燼邊境',
    bg: 'assets/bg/story_prologue.jpg',
    btn: `踏入${cfg.roundNumLabel}`,
    beats: [
      {
        side: 'narrator',
        text: `你再次在灰燼邊境醒來——這不是第一次扣下扳機。${memoryLine}`
      },
      {
        side: 'narrator',
        text: '這一次，七座賭城的莊家們似乎也察覺了你的歸來：他們開始積蓄灰燼、架起格擋，甚至窺見了你的改膛伎倆。'
      },
      {
        side: 'narrator',
        text: `帶著永久留存的稱號與 ${cfg.titleSlots} 格稱號槽，再度踏上通往蒼白雲城的血路——去親手改寫還沒見證的命運吧。`
      }
    ]
  };
}

export function getLoopBossIntroLine(chapter = 1, loop = 1) {
  if (!loop || loop < 1) return '';
  const lines = {
    1: '……這股灰燼味，你不是剛來的菜鳥。這次我也會用上灰燼格擋！',
    2: '凍原的風雪記得你的槍聲——輪迴者，別想再用老套路混過去！',
    3: '鐘樓的指針倒轉了？有意思，那就讓我見識你下一世的籌碼！',
    4: '深海吞噬過無數輪迴者……你的每一發空彈，我都看得一清二楚。',
    5: '你身上的灰燼氣味，不是第一次站上最高席了……這次，我可不會再讓著你。'
  };
  return lines[chapter] || lines[5];
}
