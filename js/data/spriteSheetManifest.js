// v23.2 全角色高幀率透明精靈圖（Animated Sprite Sheet）登錄表
// 實戰戰場（skeleton.js）與全螢幕 3★ 鑑賞舞台（inspectShowcase.js）共用同一張精靈圖，
// 每隻召喚獸完成去背壓圖後放進 assets/spritesheets/<id>.webp 並於此登錄即可全面生效！

export const SPRITE_SHEETS = {
  wolf: {
    src: 'assets/spritesheets/wolf.webp',
    cols: 8,
    rows: 6,
    frameW: 256,
    frameH: 256,
    battleScale: 1.56,   // 補償刀光留白，讓戰場上本體高度與其他召喚獸完全一致
    inspectScale: 1.02,  // 鑑賞舞台填滿整個 330px 畫布
    footRatio: 0.72,     // 角色雙腳於單格畫面中的垂直比例（0..1），精準踩在戰場陰影上
    anims: {
      idle:   { start: 0,  end: 5,  fps: 7,  pingPong: true  },
      windup: { start: 6,  end: 11, fps: 10, pingPong: false },
      strike: { start: 12, end: 29, fps: 16, pingPong: false },
      ult:    { start: 6,  end: 47, fps: 14, pingPong: false }
    }
  }
};
