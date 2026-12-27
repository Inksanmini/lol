# Muse 小型更新專用 Prompt 範本（HEXTEC / Inksanmini/lol）

> **點解要用呢啲範本？**  
> Muse 屬於較輕量嘅模型，如果一次過畀太長指示或者叫佢「自己睇 `BUILD_RULES.md` 自由發揮」，好容易漏寫 `score`、`margin`、未認到嘅 `id: null` 格，或者將 `overlay 出裝表` 寫成 `HUD`。  
> **秘訣：每次只叫 Muse 做 1 件細任務 + 強制佢交 PR 前必須跑 `npm run verify-builds -- --strict`！**

---

## 範本 1：入庫 1 套新出裝（HUD 實戰 / Overlay 出裝表）

```text
任務：只新增 1 套出裝到 data/db.json（唔好改其他檔案）。
來源影片：<貼上 YouTube URL>
英雄：<中英文名，例：史矛德 Smolder>
證據類型：<揀一個：實戰HUD / overlay出裝表>

硬性規則（違反任何一條都唔准交 PR）：
1. 只可以寫入畫面真正認到嘅裝備；未認到嘅格留空，唔准估、唔准補齊 6 格。
2. 門檻：每格 score >= 0.70 且 margin >= 0.15（最多容許 1 格 score >= 0.65 且 margin >= 0.25）。未達門檻嘅格唔可以放入 items.core。
3. hudEvidence.slots 必須固定 6 個元素：認到寫 {"id":"xxxx","score":0.82,"margin":0.31,"timestampSec":123}，未認到寫 {"id":null,"score":null,"margin":null,"note":"未認到"}。嚴禁 score: null 喺已認到格！
4. completeness：6/6 先寫 "full"，1–5/6 一律寫 "partial"；explicitItemIds 必須完全等於 items.core。
5. 清空舊欄位：tier 寫 null，starter/situational/summoners/skillPriority 一律留空 []。
6. 如係 overlay 出裝表：method 必須用 "overlay-build-table-template-match"，evidence.items 寫 "overlay出裝表 n/6"。

完成後必須執行以下指令並貼出完整輸出，全部 0 errors 先可以開 PR（唔准直接 push main）：
node scripts/verify_builds.js --strict
node scripts/sync_static.js
```

---

## 範本 2：幫舊出裝補返缺失嘅 `score` / `margin`（清債專用）

```text
任務：只處理 data/db.json 入面「<填寫 1–2 個 build id，例：udyr-ap-overlay, udyr-ad-overlay>」，重新對原片跑 template matching，補齊 hudEvidence.slots 每格真實數值 score 同 margin。

硬性規則：
1. 唔准自己作數字！必須由認裝腳本實際輸出填入。
2. 如果重跑後有邊格低過 0.70（或超出 1 格 0.65 例外），直接從 items.core 同 explicitItemIds 移除該格，並喺 hudEvidence.slots 改為 {"id":null,"score":<實際分>,"note":"未達門檻留空"}，同步更新 completeness（<6 格改為 "partial"）。
3. 改完必須執行 `node scripts/verify_builds.js` 同 `node scripts/sync_static.js`，貼出前後分數對照表再開 PR。
```

---

## 範本 3：清理錯片 / 加入封鎖名單（Blocklist）

```text
任務：將影片 <videoId>（原因：<例如：錯英雄 / 召喚峽谷 / 直播VOD>）加入 data/db.json 嘅 rejectedVideoIds 同 tombstones.videoIds，並由 channelFeed 移除（如有對應錯出裝，同步移除並將 buildId 加入 tombstones.buildIds）。

要求：
1. 唔好改動任何程式碼。
2. 確認冇同任何 verified 出裝來源矛盾。
3. 執行 `node scripts/verify_builds.js` 同 `node scripts/sync_static.js`，確認 0 errors 後開 PR。
```

---

## 範本 4：小型 UI / 排序 / 文字修改（唔掂出裝數據）

```text
任務：只修改 <檔案路徑，例：public/app.js 或 public/styles.css>，完成以下 1 個小改動：
<用 1–2 句講清楚改咩>

限制：
1. 唔准改動 data/db.json 或任何出裝分數。
2. 唔准自動補齊未驗證裝備／技能點法／召喚師技能。
3. 改完執行 `node --check public/app.js` 確認冇語法錯誤，列出 git diff 摘要再開 PR 等我批准。
```

---

## 用 Muse 嘅 3 個防中伏心法
1. **每次限 1–2 套裝**：唔好一次叫 Muse 掃 20 套，佢 context 一長就會開始偷懶寫 `score: null` 或漏空格。
2. **用腳本捉蟲代替口頭叮囑**：永遠喺 Prompt 尾加一句「必須跑 `node scripts/verify_builds.js --strict` 並貼出結果」。
3. **只准開 PR，唔准直推 `main`**：PR 介面一眼就睇到 `git diff` 有冇 `score: null` 或亂加 6 格。

---

## 2026-12-27 認圖邏輯收緊（所有範本共同前置規則）

入庫任何出裝前，先跟 `BUILD_RULES.md` 第 10 節，重點：

1. **單一時間窗**：6 格來自同一 Anchor Timestamp ≤15 秒視窗，禁止跨階段／跨場拼湊；單格要多幀共識。HUD 必須寫 `hudEvidence.anchorTimestampSec` + `identityVerification`（頭像＋KDA＋底欄）。
2. **零文字污染**：OCR／字幕／標題／章節喺逐格裝備識別權重 0%，只准前置篩選（排除峽谷片、搵候選英雄、拆合輯）。
3. **禁止人手轉錄**：`item_id`／`score`／`margin` 由 Python 結構化 JSON 直接寫入，唔准手抄或微調。
4. **門檻**：HUD >=0.70／margin>=0.15；overlay >=0.80／margin>=0.15；例外格 0.65–0.70＋margin>=0.25 每套最多 1 格＋多幀共識。
5. **Badge**：已Verified 要 >=4 格且 >=3 件非鞋完整大裝；部分Verified 要 >=2 件非鞋完整大裝；禁止 1/6 公開入庫。
6. **文案**：`mechanics` 屬性必須對應 `items[id].description`，唔准腦補。
7. **來源**：`source.videoTitle` 保留原始 YouTube 標題；`Generic*` 必須有細分 `archetype` + `required_augments`，唔綁單一英雄。
8. 交 PR 前跑 `node scripts/verify_builds.js --strict` 貼結果；只開 PR，唔直推 main，唔 auto-merge（除已批准自動流程）。

## 2026-12-27 出裝說明 Template（所有範本共同規則）

入庫／重寫任何出裝說明，`mechanics` 點玩段跟 `BUILD_RULES.md` 第 11 節五段格式：
【流派】【核心機制】【點打】【強弱】【注意】，250–450 字，**冇可靠資料嘅段落直接唔寫**，唔湊字。
數字／屬性只准引用 `items[id].description` 同已確認 augment 效果；寫完跑
`node scripts/check_description_numbers.js <build-id...>` 核對，唔合格嗰句刪走。
範例：【流派】攻速特效流：唔靠暴擊爆發，靠高攻速普攻特效快速疊 W 三環打持續傷害，專剋坦克。
【核心機制】三相＋殞落拉高普攻頻率同黏人，鬼索滿層每三下附加兩次命中效果，疊環再快一截。
【點打】團戰等對面交咗控制先喺側邊普攻疊環。【強弱】打坦最強；全套冇保命裝，驚被集火。
