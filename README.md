# HEX.GG 海克斯邪道圖鑑｜海克斯大亂鬥 YouTuber & Reels 出裝網

參考 OP.GG 介面設計的《英雄聯盟》海克斯大亂鬥（ARAM: Mayhem）邪道／YouTuber／Shorts／IG Reels 出裝網。

## 核心功能
- **173 位全英雄中英文搜尋**：支援中文名稱、英文名稱、俗稱（例如 `貪啃奇`、`Tahm Kench`、`弗力貝爾`、`Volibear`、`Wukong`）。
- **AD / AP / 坦克 / 輔助 四流派分配儀表板**：包含核心六神裝順序、海克斯強化契合度、1–15 級技能點法表與站內原片播放。
- **每 12 小時自動追蹤頻道最新動態**：自動透過 YouTube RSS 抓取「寧靜的小貓咪」、「蟲蟲小祥」、「好狠的綠光」等追蹤頻道最新影片與 Shorts，自動識別英雄、裝備與海克斯並分類入庫。
- **多層圖片載入保障**：Node 伺服器內建同源圖片快取代理（`/api/img`），並具備直接 CDN、`wsrv.nl` 全球鏡像與 SVG 圖章共 3 層自動 Fallback，杜絕破圖。

---

## 方式一：使用 GitHub Pages 免費開啟（推薦・支援每 12 小時自動更新）

本專案已內建靜態模式（`public/data/bootstrap.json`）與 GitHub Actions 自動排程（`.github/workflows/pages-sync-12h.yml`，每 12 小時執行一次）：

1. 將本專案推送至你的 GitHub Repository（分支 `main`）。
2. 進入 GitHub Repo → **Settings** → **Pages** → **Build and deployment** → **Source** 選擇 **`GitHub Actions`**。
3. 進入 **Actions** 分頁，點選 `Sync YouTube Channels (12h) & Deploy GitHub Pages` 按一次 **Run workflow**。
4. 完成後即可透過 `https://<你的帳號>.github.io/<repo名稱>/` 直接開啟，之後系統會**每 12 小時自動上網抓取追蹤頻道最新動態並更新網站**！

---

## 方式二：在 Google Sites 開啟／嵌入

- **方案 A（最推薦：搭配 GitHub Pages 網址嵌入，保留每 12 小時自動更新）**：
  1. 先依上方步驟發佈至 GitHub Pages。
  2. 打開 Google Sites 編輯器 → 右側選單按 **「嵌入 (Embed)」** → **「透過網址 (By URL)」** → 貼上你的 GitHub Pages 網址 → 拉大區塊即可完整互動並自動同步最新動態。
- **方案 B（免 GitHub：直接貼上單一 HTML 程式碼）**：
  1. 執行 `npm run build-google-sites` 產生單檔版 `dist/google-sites-embed.html`。
  2. 打開 Google Sites → **「嵌入 (Embed)」** → **「嵌入程式碼 (Embed code)」** → 將 `dist/google-sites-embed.html` 全文複製貼上即可（註：純靜態貼碼不會自動每 12 小時爬新片，需重新執行指令更新）。

---

## 方式三：本機或雲端 Node.js 伺服器執行

```bash
npm install
npm start
```
預設開啟 `http://localhost:3000`，後端每 12 小時自動同步一次頻道 RSS，並提供本地磁碟圖片快取（`data/imgcache/`）。
