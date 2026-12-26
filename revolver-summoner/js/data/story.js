// 〈第一卷：六膛鎮魂場〉完整 7 段劇情節點（每段僅於首次解鎖自動播放，並可於培育室「📖 劇情回顧」重看）

export const STORY_ORDER = [
  'prologue',
  'stage1_clear',
  'stage2_clear',
  'midAct',
  'stage4_clear',
  'stage5_clear',
  'ending'
];

export const STORY_SCENES = {
  prologue: {
    id: 'prologue',
    unlockHint: '開局自動解鎖',
    tag: '序幕 · 大枯竭後的第 50 年',
    title: '六膛鎮魂場',
    bg: 'assets/bg/story_prologue.jpg',
    body: '自然魔力早已乾涸，法杖化為廢鐵。\n唯有直面死亡時迸發的「瀕死餘燼」，才能撕開異界召喚裂縫。\n\n為了贖回被黃金大莊家典當的名字與自由，\n你握緊這把 5 空 1 實的魔導左輪——絕不出老千，一路正面連贏 6 戰！',
    btn: '🔫 坐上第一張賭桌'
  },
  stage1_clear: {
    id: 'stage1_clear',
    unlockHint: '擊敗第 1 戰【鐵膽牛仔・阿傑】解鎖',
    tag: '第一章 · 門檻之外',
    title: '染血的籌碼',
    bg: 'assets/bg/story_prologue.jpg',
    body: '阿傑鬆開顫抖的手指，左輪摔在黑曜石桌面上發出沉悶回響。\n「你居然真敢對自己連扣板機……下一個對手『老黑』可不會只靠運氣。」\n\n他從大衣裡拋出一枚微溫的鎮魂幣，低聲提醒你：\n「記住，這座賭場裡活下來的從來不是最聰明的人，而是最瘋的。」',
    btn: '🕯️ 踏入深淵培育祭壇'
  },
  stage2_clear: {
    id: 'stage2_clear',
    unlockHint: '擊敗第 2 戰【鋼鐵馴獸師・老黑】解鎖',
    tag: '第二章 · 獸籠低語',
    title: '馴獸師的警告',
    bg: 'assets/bg/story_prologue.jpg',
    body: '老黑的異界戰獸化為黑霧散去，鎖鏈叮噹墜地。\n他擦去嘴角血跡，目光卻死死盯著你左輪槍膛裡尚未熄滅的火光：\n\n「奇怪……你的餘燼沒有流回祭壇，反而被你召喚出的古神吞掉了？\n前面內環的『猩紅獵手』已經聞到味道了，小心別成為他的祭品。」',
    btn: '🕯️ 繼續深入內環賭桌'
  },
  midAct: {
    id: 'midAct',
    unlockHint: '擊敗第 3 戰【猩紅獵手・凱恩】解鎖',
    tag: '中幕轉折 · 內環密檔',
    title: '祭壇的真相',
    bg: 'assets/bg/story_midAct.jpg',
    body: '擊倒猩紅獵手後，你在黑市帳本裡看見令人背脊發涼的紀錄：\n黃金大莊家根本不在乎金幣。\n\n每一次賭徒把左輪對準自己扣下板機，散逸出的「瀕死餘燼」都在被主桌底下的古老法陣吸收——整個六膛鎮魂場，其實是一座用來餵養沉睡舊神的活祭熔爐。',
    btn: '🔥 繼續殺往頂層主桌'
  },
  stage4_clear: {
    id: 'stage4_clear',
    unlockHint: '擊敗第 4 戰【狂沙戰將・巴魯】解鎖',
    tag: '第四章 · 沙塵與舊神',
    title: '沉睡的底座',
    bg: 'assets/bg/story_midAct.jpg',
    body: '狂沙止息，巴魯單膝跪在碎裂的石磚上，仰頭大笑。\n「好久沒聞到這麼濃的硝煙味了！你以為大莊家躲在頂層是在怕你嗎？」\n\n腳底的黑曜石突然傳來一陣如心臟般的低頻搏動——\n樓梯盡頭，煉獄召喚師維恩正提著蒼白提燈，靜靜守在最後一道門前。',
    btn: '⚡ 迎戰頂層守門人'
  },
  stage5_clear: {
    id: 'stage5_clear',
    unlockHint: '擊敗第 5 戰【煉獄召喚師・維恩】解鎖',
    tag: '終幕前夕 · 頂層黑門',
    title: '最後的守門人',
    bg: 'assets/bg/story_midAct.jpg',
    body: '維恩手中的提燈熄滅，頂層厚重的青銅黑門緩緩向兩側敞開。\n刺眼的金光從門縫傾瀉而出，一張鑲滿人骨與金幣的巨大輪盤賭桌映入眼簾。\n\n黃金大莊家輕輕轉動著手中的純金左輪，笑意冰冷：\n「歡迎來到主桌。來吧，看看是你的命硬，還是我的規矩硬。」',
    btn: '👑 挑戰最終 Boss・黃金大莊家'
  },
  ending: {
    id: 'ending',
    unlockHint: '擊敗最終 Boss【黃金大莊家】解鎖',
    tag: '第一卷完結 · 鎮魂場崩塌',
    title: '👑 正面對決全破！',
    bg: 'assets/bg/story_ending.jpg',
    body: '黃金大莊家倒在自己的主桌前，你親手撕毀了典當契約，奪回自由。\n\n然而他臨倒前卻笑著吐出一句話：\n「別得意太早……全大陸有七座這樣的賭城，你只是掀翻了最小的一張桌子。」\n\n（伏筆：下一站——〈極寒列車・雙彈清算〉）'
  }
};

export const STORY_ORDER_CH2 = [
  'ch2_prologue',
  'ch2_stage1_clear',
  'ch2_stage2_clear',
  'ch2_midAct',
  'ch2_stage4_clear',
  'ch2_stage5_clear',
  'ch2_ending'
];

export const STORY_SCENES_CH2 = {
  ch2_prologue: {
    id: 'ch2_prologue',
    unlockHint: '進入第二章〈極寒列車〉自動解鎖',
    tag: '第二卷序幕 · 永夜冰原',
    title: '極寒列車・雙彈清算',
    bg: 'assets/bg/story_ch2_intro.jpg',
    body: '掀翻六膛鎮魂場後，你追著黑市帳本上的座標，在暴風雪夜裡躍上了這列永不停靠的哥德黑鐵列車。\n\n這裡的規矩更殘酷——槍膛改裝為「4 空 2 實」的雙彈清算！\n而且車廂極寒刺骨：只敢開 1 槍就收手會遭❄️凍傷，唯有連開 2 槍以上才能點燃🔥灼熱過載！',
    btn: '🚂 闖入末節貨廂'
  },
  ch2_stage1_clear: {
    id: 'ch2_stage1_clear',
    unlockHint: '擊敗第二章第 1 戰【凍傷檢票員・哈克】解鎖',
    tag: '第二卷第一章 · 末節貨廂',
    title: '無票者的代價',
    bg: 'assets/bg/story_ch2_intro.jpg',
    body: '哈克手中的結冰銅鉗斷成兩截，掉在積雪的鐵板上。\n你從他口袋裡搜出一把刻著齒輪紋路的車廂鑰匙——\n「前面三等客廂裡關著的不是乘客……全是被各座賭城淘汰的瘋子。」',
    btn: '🕯️ 強化梯隊並前往客廂'
  },
  ch2_stage2_clear: {
    id: 'ch2_stage2_clear',
    unlockHint: '擊敗第二章第 2 戰【霜刃流浪漢・艾琳】解鎖',
    tag: '第二卷第二章 · 三等客廂',
    title: '槍火即體溫',
    bg: 'assets/bg/story_ch2_intro.jpg',
    body: '艾琳呼出一口白霧，收起冒煙的左輪朝你點了點頭。\n「你比我想的更能扛。前面就是餐車和冷凍庫——如果你真想停下這班車，就去看看主廚在冰庫裡藏了什麼吧。」',
    btn: '🕯️ 推開餐車鐵門'
  },
  ch2_midAct: {
    id: 'ch2_midAct',
    unlockHint: '擊敗第二章第 3 戰【血宴主廚・莫里斯】解鎖',
    tag: '第二卷中幕轉折 · 冷凍貨庫',
    title: '冰封的古神心臟',
    bg: 'assets/bg/story_ch2_mid.jpg',
    body: '撞開結滿冰柱的冷凍庫重門，眼前的景象令你屏住呼吸——\n數百個裝滿橘紅「瀕死餘燼」的玻璃罐整齊排滿鐵架，粗大的黑鐵導管將它們全部輸往車頭深處那顆跳動的巨型冰封心臟。\n\n大枯竭從來不是天災，而是七座賭城與這列列車，正在把全大陸的生命火種抽乾！',
    btn: '🔥 殺向鍋爐車廂'
  },
  ch2_stage4_clear: {
    id: 'ch2_stage4_clear',
    unlockHint: '擊敗第二章第 4 戰【焦炭火夫・巴爾】解鎖',
    tag: '第二卷第四章 · 鍋爐車廂',
    title: '沸騰的餘燼',
    bg: 'assets/bg/story_ch2_mid.jpg',
    body: '巴爾胸口的鐵爐熄滅，整節鍋爐車廂的壓力錶爆裂噴出灼熱白煙。\n穿過灼熱走廊，前方厚重的絲絨拉門後傳來清脆的懷錶滴答聲——貴賓臥廂的蒼白伯爵夫人正等著為你進行「雙彈審判」。',
    btn: '❄️ 踏入貴賓臥廂'
  },
  ch2_stage5_clear: {
    id: 'ch2_stage5_clear',
    unlockHint: '擊敗第二章第 5 戰【蒼白伯爵夫人・薇拉】解鎖',
    tag: '第二卷終幕前夕 · 車頭駕駛室',
    title: '時針與永凍',
    bg: 'assets/bg/story_ch2_mid.jpg',
    body: '薇拉的冰晶面紗化為漫天碎雪。她臨退前冷笑著按下車頭聯動閥：\n「列車長已經醒了。在克羅諾斯的雙彈時鐘面前，沒有人能活著走下駕駛室。」\n\n暴風雪從破碎的車頂灌入，車頭正中央的青銅巨輪緩緩轉動起來……',
    btn: '👑 決戰冰棺列車長・克羅諾斯'
  },
  ch2_ending: {
    id: 'ch2_ending',
    unlockHint: '擊敗第二章最終 Boss【冰棺列車長・克羅諾斯】解鎖',
    tag: '第二卷完結 · 冰牆崩裂',
    title: '🚂 極寒列車全破！',
    bg: 'assets/bg/story_ch2_end.jpg',
    body: '隨著克羅諾斯的冰晶骷髏碎裂，失控的永動列車噴吐著烈焰，狠狠撞碎前方千丈冰牆！\n\n漫天冰屑散去後，你在懸崖邊的濃霧與碧綠雷光中，望見了一座從漆黑深海緩緩升起的哥德大教堂賭城……\n\n（伏筆：第三卷——〈深海沉城・潮汐籌碼〉）'
  }
};
