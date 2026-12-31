// v24.0 全角色高幀率透明精靈圖（Animated Sprite Sheet）登錄表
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
  },
  golem: {
    src: 'assets/spritesheets/golem.webp',
    cols: 8,
    rows: 6,
    frameW: 256,
    frameH: 256,
    battleScale: 1.48,
    inspectScale: 1.02,
    footRatio: 0.78,
    anims: {
      idle:   { start: 0,  end: 4,  fps: 6,  pingPong: true  },
      windup: { start: 5,  end: 11, fps: 10, pingPong: false },
      strike: { start: 12, end: 29, fps: 15, pingPong: false },
      ult:    { start: 5,  end: 45, fps: 14, pingPong: false }
    }
  },
  archer: {
    src: 'assets/spritesheets/archer.webp',
    cols: 8,
    rows: 6,
    frameW: 256,
    frameH: 256,
    battleScale: 1.52,
    inspectScale: 1.02,
    footRatio: 0.78,
    anims: {
      idle:   { start: 0,  end: 3,  fps: 6,  pingPong: true  },
      windup: { start: 4,  end: 10, fps: 11, pingPong: false },
      strike: { start: 11, end: 32, fps: 16, pingPong: false },
      ult:    { start: 4,  end: 46, fps: 14, pingPong: false }
    }
  },
  dragon: {
    src: 'assets/spritesheets/dragon.webp',
    cols: 8,
    rows: 6,
    frameW: 256,
    frameH: 256,
    battleScale: 1.82,
    inspectScale: 1.04,
    footRatio: 0.72,
    anims: {
      idle:   { start: 0,  end: 4,  fps: 6,  pingPong: true  },
      windup: { start: 5,  end: 13, fps: 10, pingPong: false },
      strike: { start: 14, end: 34, fps: 15, pingPong: false },
      ult:    { start: 5,  end: 46, fps: 14, pingPong: false }
    }
  },
  slime: {
    src: 'assets/spritesheets/slime.webp',
    cols: 8,
    rows: 6,
    frameW: 256,
    frameH: 256,
    battleScale: 1.80,
    inspectScale: 1.04,
    footRatio: 0.73,
    anims: {
      idle:   { start: 0,  end: 4,  fps: 6,  pingPong: true  },
      windup: { start: 5,  end: 12, fps: 10, pingPong: false },
      strike: { start: 13, end: 35, fps: 15, pingPong: false },
      ult:    { start: 5,  end: 45, fps: 14, pingPong: false }
    }
  },
  vampire: {
    src: 'assets/spritesheets/vampire.webp',
    cols: 8,
    rows: 6,
    frameW: 256,
    frameH: 256,
    battleScale: 1.80,
    inspectScale: 1.04,
    footRatio: 0.73,
    anims: {
      idle:   { start: 0,  end: 4,  fps: 6,  pingPong: true  },
      windup: { start: 5,  end: 12, fps: 10, pingPong: false },
      strike: { start: 13, end: 35, fps: 15, pingPong: false },
      ult:    { start: 5,  end: 45, fps: 14, pingPong: false }
    }
  },
  fallen_seraph: {
    src: 'assets/spritesheets/fallen_seraph.webp',
    cols: 8,
    rows: 6,
    frameW: 256,
    frameH: 256,
    battleScale: 1.82,
    inspectScale: 1.04,
    footRatio: 0.73,
    idleFlipX: true,     // 待機原圖朝左、攻擊動作朝右，實戰待機時自動鏡像面向敵陣
    anims: {
      idle:   { start: 0,  end: 4,  fps: 6,  pingPong: true  },
      windup: { start: 5,  end: 13, fps: 10, pingPong: false },
      strike: { start: 14, end: 35, fps: 15, pingPong: false },
      ult:    { start: 5,  end: 45, fps: 14, pingPong: false }
    }
  },
  ash_hound: {
    src: 'assets/spritesheets/ash_hound.webp',
    cols: 8,
    rows: 6,
    frameW: 256,
    frameH: 256,
    battleScale: 1.80,
    inspectScale: 1.04,
    footRatio: 0.73,
    anims: {
      idle:   { start: 0,  end: 4,  fps: 6,  pingPong: true  },
      windup: { start: 5,  end: 13, fps: 11, pingPong: false },
      strike: { start: 14, end: 35, fps: 16, pingPong: false },
      ult:    { start: 5,  end: 45, fps: 14, pingPong: false }
    }
  },
  eclipse_automaton: {
    src: 'assets/spritesheets/eclipse_automaton.webp',
    cols: 8,
    rows: 6,
    frameW: 256,
    frameH: 256,
    battleScale: 1.82,
    inspectScale: 1.04,
    footRatio: 0.73,
    anims: {
      idle:   { start: 0,  end: 4,  fps: 6,  pingPong: true  },
      windup: { start: 5,  end: 13, fps: 11, pingPong: false },
      strike: { start: 14, end: 36, fps: 15, pingPong: false },
      ult:    { start: 5,  end: 45, fps: 14, pingPong: false }
    }
  },
  pale_arbiter: {
    src: 'assets/spritesheets/pale_arbiter.webp',
    cols: 8,
    rows: 6,
    frameW: 256,
    frameH: 256,
    battleScale: 1.82,
    inspectScale: 1.04,
    footRatio: 0.73,
    idleFlipX: true,     // 待機原圖朝左、攻擊動作朝右，實戰待機時自動鏡像面向敵陣
    anims: {
      idle:   { start: 0,  end: 4,  fps: 6,  pingPong: true  },
      windup: { start: 5,  end: 13, fps: 10, pingPong: false },
      strike: { start: 14, end: 36, fps: 15, pingPong: false },
      ult:    { start: 5,  end: 45, fps: 14, pingPong: false }
    }
  },
  titan: {
    src: 'assets/spritesheets/titan.webp',
    cols: 8,
    rows: 6,
    frameW: 256,
    frameH: 256,
    battleScale: 1.80,
    inspectScale: 1.04,
    footRatio: 0.73,
    anims: {
      idle:   { start: 0,  end: 4,  fps: 6,  pingPong: true  },
      windup: { start: 5,  end: 13, fps: 10, pingPong: false },
      strike: { start: 14, end: 36, fps: 15, pingPong: false },
      ult:    { start: 5,  end: 45, fps: 14, pingPong: false }
    }
  },
  reaper: {
    src: 'assets/spritesheets/reaper.webp',
    cols: 8,
    rows: 6,
    frameW: 256,
    frameH: 256,
    battleScale: 1.80,
    inspectScale: 1.04,
    footRatio: 0.73,
    anims: {
      idle:   { start: 0,  end: 4,  fps: 6,  pingPong: true  },
      windup: { start: 5,  end: 13, fps: 10, pingPong: false },
      strike: { start: 14, end: 36, fps: 15, pingPong: false },
      ult:    { start: 5,  end: 45, fps: 14, pingPong: false }
    }
  },
  leviathan: {
    src: 'assets/spritesheets/leviathan.webp',
    cols: 8,
    rows: 6,
    frameW: 256,
    frameH: 256,
    battleScale: 1.84,
    inspectScale: 1.04,
    footRatio: 0.73,
    anims: {
      idle:   { start: 0,  end: 4,  fps: 6,  pingPong: true  },
      windup: { start: 5,  end: 13, fps: 10, pingPong: false },
      strike: { start: 14, end: 36, fps: 15, pingPong: false },
      ult:    { start: 5,  end: 45, fps: 14, pingPong: false }
    }
  },
  permafrost_mech: {
    src: 'assets/spritesheets/permafrost_mech.webp',
    cols: 8,
    rows: 6,
    frameW: 256,
    frameH: 256,
    battleScale: 1.80,
    inspectScale: 1.04,
    footRatio: 0.73,
    anims: {
      idle:   { start: 0,  end: 4,  fps: 6,  pingPong: true  },
      windup: { start: 5,  end: 13, fps: 10, pingPong: false },
      strike: { start: 14, end: 36, fps: 15, pingPong: false },
      ult:    { start: 5,  end: 45, fps: 14, pingPong: false }
    }
  },
  frost_guard: {
    src: 'assets/spritesheets/frost_guard.webp',
    cols: 8,
    rows: 6,
    frameW: 256,
    frameH: 256,
    battleScale: 1.80,
    inspectScale: 1.04,
    footRatio: 0.73,
    anims: {
      idle:   { start: 0,  end: 4,  fps: 6,  pingPong: true  },
      windup: { start: 5,  end: 13, fps: 10, pingPong: false },
      strike: { start: 14, end: 36, fps: 15, pingPong: false },
      ult:    { start: 5,  end: 45, fps: 14, pingPong: false }
    }
  },
  ice_inquisitor: {
    src: 'assets/spritesheets/ice_inquisitor.webp',
    cols: 8,
    rows: 6,
    frameW: 256,
    frameH: 256,
    battleScale: 1.80,
    inspectScale: 1.04,
    footRatio: 0.73,
    anims: {
      idle:   { start: 0,  end: 4,  fps: 6,  pingPong: true  },
      windup: { start: 5,  end: 13, fps: 10, pingPong: false },
      strike: { start: 14, end: 36, fps: 15, pingPong: false },
      ult:    { start: 5,  end: 45, fps: 14, pingPong: false }
    }
  },
  clockwork_knight: {
    src: 'assets/spritesheets/clockwork_knight.webp',
    cols: 8,
    rows: 6,
    frameW: 256,
    frameH: 256,
    battleScale: 1.80,
    inspectScale: 1.04,
    footRatio: 0.73,
    anims: {
      idle:   { start: 0,  end: 4,  fps: 6,  pingPong: true  },
      windup: { start: 5,  end: 13, fps: 10, pingPong: false },
      strike: { start: 14, end: 36, fps: 15, pingPong: false },
      ult:    { start: 5,  end: 45, fps: 14, pingPong: false }
    }
  },
  abyss_anchor: {
    src: 'assets/spritesheets/abyss_anchor.webp',
    cols: 8,
    rows: 6,
    frameW: 256,
    frameH: 256,
    battleScale: 1.82,
    inspectScale: 1.04,
    footRatio: 0.73,
    anims: {
      idle:   { start: 0,  end: 4,  fps: 6,  pingPong: true  },
      windup: { start: 5,  end: 13, fps: 10, pingPong: false },
      strike: { start: 14, end: 36, fps: 15, pingPong: false },
      ult:    { start: 5,  end: 45, fps: 14, pingPong: false }
    }
  },
  abyss_jelly: {
    src: 'assets/spritesheets/abyss_jelly.webp',
    cols: 8,
    rows: 6,
    frameW: 256,
    frameH: 256,
    battleScale: 1.82,
    inspectScale: 1.04,
    footRatio: 0.73,
    anims: {
      idle:   { start: 0,  end: 4,  fps: 6,  pingPong: true  },
      windup: { start: 5,  end: 13, fps: 10, pingPong: false },
      strike: { start: 14, end: 36, fps: 15, pingPong: false },
      ult:    { start: 5,  end: 45, fps: 14, pingPong: false }
    }
  },
  bomber: {
    src: 'assets/spritesheets/bomber.webp',
    cols: 8,
    rows: 6,
    frameW: 256,
    frameH: 256,
    battleScale: 1.82,
    inspectScale: 1.04,
    footRatio: 0.73,
    anims: {
      idle:   { start: 0,  end: 4,  fps: 6,  pingPong: true  },
      windup: { start: 5,  end: 12, fps: 10, pingPong: false },
      strike: { start: 13, end: 35, fps: 15, pingPong: false },
      ult:    { start: 5,  end: 44, fps: 14, pingPong: false }
    }
  },
  crimson_nun: {
    src: 'assets/spritesheets/crimson_nun.webp',
    cols: 8,
    rows: 6,
    frameW: 256,
    frameH: 256,
    battleScale: 1.82,
    inspectScale: 1.04,
    footRatio: 0.73,
    anims: {
      idle:   { start: 0,  end: 4,  fps: 6,  pingPong: true  },
      windup: { start: 5,  end: 13, fps: 10, pingPong: false },
      strike: { start: 14, end: 36, fps: 15, pingPong: false },
      ult:    { start: 5,  end: 45, fps: 14, pingPong: false }
    }
  }
};
