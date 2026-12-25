# 🔫 左輪召喚師：六膛鎮魂場（Revolver Summoner）

直立手機版正統左輪 × 怪獸正面對決網頁遊戲。採用原生 **ES Modules** 與 **純 JS 2D 骨骼動畫引擎**，無需任何打包工具，直接上傳 GitHub Pages 即可開玩！

## 🚀 如何部署到 GitHub Pages
1. 在 GitHub 建立新倉庫（例如 `revolver-summoner`）。
2. 將本資料夾內的所有檔案（`index.html`、`css/`、`js/`、`assets/`）上傳至倉庫根目錄。
3. 進入倉庫 **Settings → Pages → Build and deployment**，選擇 `Deploy from a branch`，分支選 `main`、資料夾選 `/ (root)` 後按 Save。
4. 等待約 1 分鐘，打開網址即可用手機或電腦直立遊玩！

> **本機測試提示**：因瀏覽器安全政策（CORS），ES Modules 需透過本機伺服器開啟（例如在資料夾內執行 `python3 -m http.server 8000` 後開啟 `http://localhost:8000`），不要直接雙擊 `index.html`。

## 🦴 如何替換成你自己的 2D 骨骼零件圖
本專案內建 `js/ui/skeleton.js` 純 JS 2D 骨骼動畫引擎，預設使用多關節向量骨架讓每隻怪獸呼吸、舉手蓄力、揮擊與受擊後仰。
當你畫好正式零件圖時，只需把透明底 PNG 丟進 `assets/monsters/`，並在 `js/data/monsters.js` 對應怪獸的 `parts` 填入路徑即可無縫切換：
- `body`：軀幹（建議 128×128 透明 PNG）
- `head`：頭部（建議 96×96 透明 PNG）
- `armL` / `armR`：左右手臂或翅膀（建議 64×64 透明 PNG）
- `weapon`：武器或特效（建議 64×64 透明 PNG）

## 📂 專案結構
- `index.html`：直立手機外殼與介面容器
- `css/style.css`：版面、對話氣泡、劇情插卡與按鈕動畫
- `js/data/monsters.js`：3 階勇氣召喚怪獸數值、技能與骨骼參數
- `js/data/stages.js`：6 戰對手設定、AI 貪心度與即時嗆聲台詞
- `js/data/story.js`：〈第一卷：六膛鎮魂場〉開場序幕、中幕轉折與通關結局
- `js/core/state.js`：全域狀態與 `localStorage` 戰績存檔
- `js/core/audio.js`：離線 Web Audio 槍聲與音效合成器
- `js/core/roulette.js`：5 空 1 實彈正統左輪邏輯、血祭召喚與 AI 決策
- `js/core/battle.js`：怪獸正面衝刺對決與特殊技能結算
- `js/ui/skeleton.js`：純 JS 2D 骨骼關節動畫引擎
- `js/ui/canvas.js`：戰場與 6 格左輪繪製
- `js/ui/hud.js`：介面更新、氣泡台詞、劇情插卡與戰後升級
- `js/main.js`：主迴圈與事件入口
