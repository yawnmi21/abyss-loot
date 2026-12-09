# 深淵刷寶

PoE／暗黑風格的刷寶無限增量掛機遊戲。直接用瀏覽器開啟 `index.html` 即可遊玩（手機版面優先）。

- 倖存者式 2D 戰場、7 種怪物＋精英＋輪替守衛
- 10 格裝備、底材、T5～T1 前後綴、7 組套裝、6 種通貨洗裝、強化 +N
- 攻擊／防禦戰力、裝備評分、元素抗性
- 深淵轉生與天賦、離線結算
- 7 位英雄（各有 4 層分支與專屬傳奇）、深淵鑰石、腐化、太古裝備、精髓與工藝台、傳奇萃取、英雄外觀收集
- 技能寶石：主動、輔助、英雄寶石，從鑰石取得、升到 20 級

目前版本：**v1.84「技能寶石」**（v1.1、v1.2：戰鬥特效改版；v1.3：背包排序擴充；v1.4：裝備頁鎖定；v1.5：大數字單位；v1.6：打造改版；v1.7：介面統一；v1.71、v1.72：裝備方案預覽與改名；v1.73：工藝台修正；v1.8：技能寶石與鑰石改版；v1.81：主動寶石等級詞綴；v1.82：孔位圓圈；v1.83：範圍改算面積、環繞火球貼身；v1.84：寶石升級拉慢）（版本紀錄見 [ROADMAP.md](ROADMAP.md)）。

開發說明見 `CLAUDE.md`；平衡模擬與截圖工具在 `tools/`。

## iOS 版（免費方案）

**線上玩／安裝：https://yawnmi21.github.io/abyss-loot/** （推送到 `main` 會自動更新）

**主要方式：網頁 App（PWA），完全免費、不需要 Mac 和 Apple 開發者帳號。**

1. `npm run www` 產生 `www/`（遊戲＋圖示＋離線用的 `sw.js`）。
2. 把 `www/` 裡的檔案放上任何免費 HTTPS 靜態主機（GitHub Pages、Cloudflare Pages、Netlify）。
3. iPhone 用 Safari 開網址 → 分享 → 「加入主畫面」。之後像 App 一樣全螢幕開啟，斷網也能玩，存檔留在手機上。

**備用：原生 App（`ios/`，Capacitor）。** 需要一台 Mac；用免費 Apple ID 在 Xcode 簽署可裝到自己的 iPhone，但每 7 天要重新安裝一次，也不能上架。要上架 App Store 必須付費加入 Apple Developer Program。
Mac 上：`npm install` → `npm run ios:sync` → `npm run ios:open`。
