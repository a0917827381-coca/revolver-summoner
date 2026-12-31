// v23.1 正統 2D 骨骼動畫（DragonBones 5.5 JSON + Texture Atlas）角色登錄表
// 使用方式：
// 1. 在 DragonBones Pro 匯出格式選擇「DragonBones JSON（5.5）」＋「紋理集（Texture Atlas）」
// 2. 將匯出的 3 個檔案放進 assets/dragonbones/<monId>/ ：
//      <monId>_ske.json  （骨架與動作）
//      <monId>_tex.json  （紋理集座標）
//      <monId>_tex.png   （透明分件大圖）
// 3. 在下方 DRAGONBONES_RIGS 加上一行即可同時於「實戰戰場」與「全螢幕鑑賞舞台」啟用真 20+ 關節骨骼動畫！
//
// 範例（完成影狼刺客龍骨後取消註解即可）：
//   wolf: {
//     dir: 'assets/dragonbones/wolf',
//     prefix: 'wolf',        // 對應 wolf_ske.json / wolf_tex.json / wolf_tex.png
//     armature: '',          // 留空自動取第一個骨架
//     baseHeight: 420,       // 骨架在 DragonBones 內的設計高度（像素），用於自動縮放對齊戰場尺寸
//     offsetY: 0.42          // 腳底原點位置比例（DragonBones 原點若在腳底請設 0.42，若在中心請設 0）
//   }

export const DRAGONBONES_RIGS = {
  // 待匯入 DragonBones 檔案後於此登錄，例如：wolf: { dir: 'assets/dragonbones/wolf', prefix: 'wolf', baseHeight: 420, offsetY: 0.42 }
};
