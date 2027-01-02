# HEXTEC 出裝擷取規則 (Build Extraction Rules)

呢份文件係 HEXTEC 所有出裝數據嘅入庫規則。任何人／AI 更新資料庫之前都要跟。
原則一句講晒：**只出畫面真係顯示嘅嘢，永遠唔估、唔生成。**

> **自動守門（CI Gatekeeper）**：每次開 PR 去 `main`，GitHub Actions（`.github/workflows/pr-verify.yml`）都會自動執行語法檢查、`scripts/test_extract.js` 同 `node scripts/verify_builds.js --base origin/main`。**PR 內新增或修改嘅任何出裝必須符合嚴格門檻（每格有真實 `score`、`margin`，6 格結構完整，且 `bootstrap.json` 同步）**，唔達標會自動紅燈擋住。用 Muse 做小型更新請直接複製 `MUSE_PROMPTS.md` 範本。


## Muse 防中伏心法（用戶 2026-12-16）

用 Muse 嘅 3 個防中伏心法：

1. **每次限 1–2 套裝**：唔好一次叫 Muse 掃 20 套，佢 context 一長就會開始偷懶寫 `score: null` 或漏空格。（適用於手動／小型任務，包括 legacy strict 清債每次 1–2 套；已批准嘅 YouTube 自動認裝每輪最多 8 條、分 2＋2＋2＋2 逐批認，同一精神。）
2. **用腳本捉蟲代替口頭叮囑**：永遠喺 Prompt 尾加一句「必須跑 `node scripts/verify_builds.js --strict` 並貼出結果」。（`MUSE_PROMPTS.md` 範本已包含，照抄範本就得。）
3. **只准開 PR，唔准直推 main**：PR 介面一眼就睇到 git diff 有冇 `score: null` 或亂加 6 格。（任何情況都唔直推 main；已批准嘅兩個自動流程都係先開 PR 再自動 merge，見第 5 節。）

## 0. 點樣睇呢個站（先睇呢節，唔好睇錯）

俾任何人／AI 讀數據之前：**徽章先係真相，裝備圖示唔係。** 見到 6 格裝備唔代表核實咗。

### 徽章點讀（顏色＋意思＋可唔可以信）

| 徽章 | 顏色 | 意思 | 裝備可信度 |
|---|---|---|---|
| 已Verified n/6（6/6 顯示 ✓ 已Verified 6/6） | 綠 | AI 用 1080p HUD／overlay 認到 n>=4 格達門檻，玩家行已 cross-check；n 永遠係真認到格數，未認到嘅格留空 | ✅ 顯示嗰 n 格可以信，係影片實裝；空格係未認到，唔係冇裝 |
| 部分Verified n/6 | 青 | AI 認到 1–3 格，其餘留空 | ✅ 顯示嗰 n 格可以信；空格係未認到，唔係冇裝 |
| 未AI核實 | 紫（實心） | **未經 AI 核實**：curated／參考出裝；估算／模板裝備唔顯示（hide），只顯示 AI 由該影片認到嘅資訊 | ⚠️ **唔好當實裝**，只作參考，以原片為準 |
| 無法辨認 | 橙 | AI 睇過 HUD 但分類唔到 | ❌ 冇出裝結論，唔好估 |
| 機制 reference／來源待核實／召喚峽谷參考（紅框） | 紅 | 來源片唔係呢個英雄嘅大亂鬥出裝（錯來源／機制片／SR 攻略） | ❌ 唔好當呢個英雄出裝；保留只作機制參考，唔刪 |

### 最常見睇錯（全部發生過，唔好重犯）

1. **見到完整 6 格就以為 verified** — curated／未AI核實出裝都可以係完整 6 格。先睇徽章，後睇裝備。
2. **計分板揀分數最高嗰行** — 吉茵珂絲（敵隊行）、煞蜜拉（隊友行）、鏡爪（錯行）都係咁錯。必須用頭像＋KDA＋底欄確認係本人行。
3. **縮圖有裝備圖示就當實裝** — 慎縮圖有死亡之舞，但片入面核實唔到。縮圖／標題只係線索，唔係證據。
4. **合輯片當一條片一套裝** — 一條片可以有 2–4 個英雄，要按章節分段，逐段確認英雄同玩家行。
5. **符文名似就亂 map** — 「颶風」`Typhoon` 唔係「颱風」`ARAM_Typhoon`。數據庫冇就寫「未收錄／效果資料未有」。
6. **tier／技能序／召喚師當真** — OP/T1、Q>W>E 等多數係舊生成數據，網站已收起；冇證據就係未有記錄。
7. **feed 偵測英雄當肯定** — 標題冇英雄名嘅偵測（描述匹配）唔可以歸入英雄頁；別名缺失會漏偵測（紅凱、金克斯、船长等）。

### 讀數據 checklist（改數據前逐項確認）

- [ ] 呢套出裝徽章係咩？未AI核實就唔可以引用佢嘅裝備做結論。
- [ ] `hudEvidence.slots` 每格分數達唔達門檻（>=0.70，差距>=0.15；一格例外>=0.65差距>=0.25）？
- [ ] 玩家行身份：頭像、KDA、底欄三樣對唔對得上？
- [ ] 來源片係咪真係呢個英雄、呢個模式（大亂鬥唔係召喚峽谷）？
- [ ] 合輯片有冇分段？`source.segment` 記錄咗未？
- [ ] 符文有冇證據標籤（OCR／描述／標題／章節）？效果解釋係咪數據庫原文，唔係自己作？
- [ ] 改完有冇開 PR？一般 PR 要等用戶批准嗰個 PR 先 merge（每個 PR 獨立批准）；只有第 5 節兩個自動流程（YouTube 自動認裝、用戶投稿自動核實）有用戶長期批准可自動 merge。

### 一句總結

**綠（>=4/6）／青（1–3/6）= AI 核實過，顯示嗰啲格可以信；紫 = 未AI核實，參考用，估算裝備唔顯示；橙 = 睇過但唔肯定；紅 = 來源有問題。** 有懷疑就返去睇原片 HUD，唔好估。

## 1. 證據規則 (Evidence)

- 入庫前先審計現有出裝來源。Preset、archetype、前端 fallback 呢類會自動補裝備／海克斯／召喚師技能嘅 code 一律禁用——假出裝就係咁入庫嘅。
- 只發布畫面實際顯示嘅裝備。唔可以用片名、縮圖、英雄定位、或者「通常會配咩」去補齊一套出裝。
- 接受門檻（同用戶確認，2026-12-13）：
  - 每格裝備 template matching 分數 **>= 0.70**，同第二名差距 **>= 0.15**，先算認到。
  - 容許 **一格** 低至 **>= 0.65**，但差距要 **>= 0.25**。
- 一條片講幾個英雄（合輯）要**按英雄分段**，每段一個候選。用 YouTube 章節分段（`scripts/video_segments.py` → `public/data/video-segments.json`）。
- 入庫前確認玩家行／HUD 屬於邊個英雄。行身份未確認嘅候選，就算 6 格全認到都**唔入庫**（例：牙仙子 6/6 候選）。
- **計分板出裝必須 cross-check 玩家行**：用英雄頭像 + KDA（同右上角玩家 KDA 對照）+ 底欄 HUD 三樣確認嗰行係本人，先可以標 Verified。唔可以揀分數最高嗰行就當本人——2026-12-14 審核發現吉茵珂絲（敵隊行）同煞蜜拉（隊友行）兩套「verified」都係睇錯行。合輯片仲要確認係邊一場／邊段。
- 唔好靠旁白認裝備。抽樣轉錄證實：呢啲 channel 基本唔講裝備名，HUD 係主要證據。
- **字幕 verify**：有字幕／自動字幕嘅片，用 `scripts/subtitle_check.py` 下載字幕，配對裝備／海克斯名（繁簡）同時間戳，做交叉核對——確認海克斯、核對 HUD 裝備、確認分段英雄。字幕提及只係輔助證據，唔可以單靠字幕砌一套出裝；同 HUD 衝突時以畫面為準並標記待查。

## 2. 分類標籤 (Classification)

每條片／每段只可以係以下其中一個狀態，標籤要同證據相符：

| 狀態 | 徽章 | 意思 |
|---|---|---|
| Verified 6/6 | ✓ 已Verified 6/6（綠） | 6 格全部達門檻，顯示 6 格，`completeness=full` |
| Verified 4–5/6 | 已Verified n/6（綠） | 認到 n>=4 格（用戶 2026-12-14 新徽章規則）；顯示 n 格，未認到留空唔估，`completeness` 仍然係 `partial`，唔可以扮 6/6 |
| Partial 1–3/6 | 部分Verified n/6（青） | 認到 1–3 格就顯示 n 格，未認到留空，唔補齊 |
| Reference only | 未AI核實（紫） | 英雄肯定、出裝唔肯定：唔顯示估算裝備（類型模板／同英雄出裝估算一律 hide），只顯示 AI 由該影片認到嘅資訊（符文等），remark「未AI核實」，附 YouTube 連結 |
| Unclassifiable | 無法辨認（橙） | 已睇過 HUD 但分類唔到（`public/data/hud-checked.json`） |
| Unchecked | 未AI核實（紫） | 未處理 |
| Blocklisted | — | 奇怪／模糊／錯英雄／用戶指定刪除：入 `rejectedVideoIds`，由 feed 刪除，sync 唔再抓 |

- 徽章規則（2026-12-14）：**認到 >=4 格 = 已Verified n/6（綠），1–3 格 = 部分Verified n/6（青），6/6 = ✓ 已Verified 6/6**。n 永遠係真認到格數；4/6、5/6 唔等於完整六神裝，數據 `completeness=partial`、`explicitItemIds` 只放認到嘅裝備，未認到 slot 喺 `hudEvidence.slots` 記 `id=null`（連分數／原因）。組件／起手裝認到但唔計入 core 時，要喺 slot note 講明。
- 列表排序：**已Verified（>=4/6）> 部分Verified（1–3/6）> 未AI核實**，同級再按認到格數／影片日期（新到舊）。英雄格、build tabs、header、tier list、featured、影片徽章全部跟同一規則。
- 冇計分板或者出裝唔齊，唔等於要刪片；可以留喺 feed 做參考，唔入出裝庫。
- 已刪除來源，永遠唔再抓：Body Those Fools、亂鬥博士、不專業褪色者-阿青、所有直播 VOD。刪除記錄入 `db.tombstones{channelNames,channelIds,buildIds,videoIds}`，seed re-add 同 RSS sync 都唔可以復活已刪頻道／出裝／影片。
- 未AI核實 出裝頁必須有「未AI核實／參考」remark；估算／模板裝備（類型估算等未經 AI 認圖嘅裝備）一律唔顯示（hide），只顯示 AI 由該影片認到嘅資訊；錯來源出裝（李星／嘉文輔助／墨菲特／雷茲）標「機制 reference／來源待核實」，貪啃奇召喚峽谷攻略標「召喚峽谷參考」保留唔刪。
- `rejectedVideoIds` 唔可以包含 verified 出裝嘅來源片（2026-12-14 移除 `zgtaeLIIqNE`：佢係 verified 路西恩來源，之前同時喺 blocklist 係矛盾）。
- 符文未收錄入數據庫（例：吉茵珂絲「颶風」`Typhoon`，唔係「颱風」`ARAM_Typhoon`，唔可以亂 map）要顯示「未收錄／效果資料未有」，唔可以作稀有度。

## 3. 認裝方法 (Recognition) — A+B

- 下載 **1080p**，每 **2 秒**抽一幀。720p 圖示太細，認唔準。
- **計分板**：用已知格位幾何做 template matching，按畫面大小縮放。真計分板平均分約 0.78–0.83，遊戲畫面誤判約 0.55–0.64，計分板幀門檻 **>= 0.72**。
- **底欄裝備格**：第二來源，多幀投票；單幀可能係 overlay／商店／其他玩家，多幀一致先可信。
- **OCR**（`scripts/hud_ocr.py`）：讀畫面裝備／海克斯名做交叉核對，信心 **>= 0.7** 先保留。OCR 係輔助，唔取代圖示匹配。
- 每套出裝保存 **每格分數**（`hudEvidence.slots`）。冇分數就冇得喺門檻改變時重新分類；改門檻應該重判已存結果，唔使重下載。
- 影片有咩資訊就開一欄表示，即使唔齊：裝備／推薦符文（連效果解釋＋證據來源）／屬性數字／玩法重點／來源備註逐欄記錄（`evidence{class,stats,gameplay,sourceNote}`、符文 `evidence` 標籤）；冇證據嘅欄留空，唔作。冇裝備證據但有符文證據（B 類）要突出顯示符文欄。
- 入庫記錄格式：`verifiedExplicitItems=true`、`explicitItemIds=core`、`completeness=full|partial`、`hudEvidence{method,timestampSec,slots}`；召喚師技能／技能點法／起始裝冇記錄就留空，`tier=null`。
- 合輯分段出裝要記錄 `source.segment{start,end,label}`。

## 4. Batch 運行 (Batch operation)

- 先建可恢復 queue 先好下載。每條片同時只處於一個狀態（queued / deferred / verified / partial / reference / unclassifiable / blocklisted），結果逐行 append JSONL，重啟自動續跑。
- 長片照分析（用戶 2026-12-13 解除 >10 分鐘 deferred 限制）。
- 下載失敗要保留錯誤文字。冇錯誤記錄就分唔到係限流定其他問題，處理方法完全唔同。
- 平行下載會被限流：由 **2 workers** 起步，失敗率低先加，失敗急升就減返。
- 同一時間只跑一組 batch worker，結果按 videoId 去重。重疊程序會產生重複行，要清。
- 環境注意：呢部機 venv 入面 yt-dlp 同 certifi 一齊用會出 self-signed certificate 錯誤；移除 certifi 用系統證書先正常。重裝 certifi 前要再驗證。
- 自動流程批次上限（用戶 2026-12-16 定）：YouTube 自動認裝每 6 小時一輪，每輪最多 8 條片，分 2＋2＋2＋2 四批逐批認（main 頻道防御塔质检员優先）；用戶投稿自動核實每小時一輪，每輪最多 3 個投稿。超出上限嘅排隊下一輪，唔漏。
- 主動報告進度，唔好等用戶問：已檢查條數、新 verified／partial、邊度塞住同原因、每條片用幾耐、token／每週限額百分比。

## 5. 發布 (Publishing)

- 每個改動先開 PR 俾用戶睇，**用戶批准嗰個 PR 先 merge**。上一個 PR 嘅批准唔自動延伸到下一個。
- **兩個自動流程例外（用戶長期批准，2026-12-16 確認）**：(a) YouTube 自動認裝（`hextec-youtube-auto`）：每 6 小時 check 9 個追蹤頻道，每輪最多 8 條、分 2＋2＋2＋2 逐批認，認到 >=4/6（已Verified）或 1–3/6（部分Verified）自動開 PR merge 上 live，0/6 標無法辨認唔入庫；(b) 用戶投稿自動核實（`hextec-submission-auto`）：每小時 check 投稿隊列，每輪最多 3 個，認到 >=4/6 或 1–3/6 自動 merge 上 live，認唔到／錯來源就喺 issue 留言講明原因、唔入庫。除呢兩個流程外，所有 PR 仍然要用戶逐個批准先 merge。
- 上述兩個自動流程已獲用戶明確批准：可 checkout／執行本 repo code（fetch 最新 main、新 worktree、跑 `verify_builds.js --strict` 同 sync script、push branch、開 PR、自動 merge、驗證 live），唔使每輪再問。
- **防舊版覆蓋（stale-base guard）**：整合必須以整合當刻最新 `origin/main` 為 base，唔可以用舊 snapshot；merge 前對照出裝總數，PR 只可以加出裝（或標 hud-checked），唔可以令總數減少或跌走已有出裝記錄。認裝期間 main 有推進就 rebase／重新套用到最新 main 再 verify。（2026-12-16 教訓：舊 base PR 覆蓋咗 7 套出裝，77→70，後由 PR #69 還原。）
- Yield 低要講明數字同瓶頸，提出方法改進俾用戶揀。唔好為咗數字好睇降低門檻或者補假裝——信任冇咗就冇。
- 提升 yield 先改善認裝（高解像、多幀投票、OCR），後先考慮門檻。
- 新方法先用細樣本（已知答案）測試，報告 yield 同每條片時間，先至跑成個 queue。

## 6. 現行參數速查

- 門檻：0.70（差距 0.15）；一格例外 0.65（差距 0.25）
- 計分板幀：平均 >= 0.72；OCR 信心 >= 0.7
- 下載：1080p，每 2 秒一幀；長片照分析（用戶 2026-12-13「包括長片」，冇 >600 秒 deferred 限制）
- Channel（9 個）：防御塔质检员 @FYTZJY（main 分析頻道，優先）、寧靜的小貓咪、蟲蟲小祥、好狠的綠光、大亂鬥錄像廳、海鬥爽局錄像、不死斬劍聖、Hextech Lab、泡泡老兔
- 工具：`scripts/hud_extract.py`（計分板＋底欄）、`scripts/hud_ocr.py`、`scripts/video_segments.py`、`scripts/hud_checked.py`、`scripts/subtitle_check.py`

## 7. Sync 安全 (Sync safety)

- **禁止文字自動入庫**：sync 只更新 feed 參考，唔可以由標題／描述提及裝備自動生成出裝。新出裝必須經 HUD/OCR batch 核實，帶 `hudEvidence` + `evidence` 先入庫。`autoImportBuilds` 已停用。
- `data/db.json` 係出裝／頻道唯一來源；缺失或損壞時 sync/server **大聲失敗**，唔可以 reseed 舊 seed 出裝（`INITIAL_BUILDS` 已清空）。
- 每次 sync 重新 prune `public/data/hud-checked.json`（移除出裝來源／rejected／已離開 feed 嘅片）同 `video-segments.json`（移除已離開 feed／rejected 嘅片）；合輯章節分段由 `scripts/video_segments.py` 補，缺口記錄喺 segments 檔 `gaps`。
- 首頁 featured 排序：已Verified（>=4/6）> 部分Verified（1–3/6）> 其他；unverified curated 唔可以 featured。
- 技能點法冇證據就顯示「未有記錄」，唔可以生成 Q>W>E 矩陣，唔可以出現 `undefined`。
- 連續 merge 時 Pages 部署可能相撞失敗；live 未更新先查 Actions 最新 run，失敗就推 retrigger commit 重新部署，唔好齋等。


## 8. 排序、overlay 證據、追蹤頻道（2026-12-14 用戶規則）

- **排序全站統一**：已Verified（>=4/6，格數多先）置頂 > 部分Verified（1–3/6）> 未AI核實／未肯定排最後（次選）> 無記錄。適用英雄牆、build tabs、tier list、featured、feed、filter 結果、分類卡樣本。
- **overlay 出裝表證據**：數據教學片嘅大圖示 overlay 出裝表可作證據，template matching 門檻同 HUD 一樣（>=0.70、margin>=0.15），但證據標籤必須寫明「overlay 出裝表」，唔可以扮實戰 HUD；出裝係作者推薦配置。
- **追蹤頻道新增泡泡老兔**（UCs3uyp_kFapuagJkM7jCfTA，數據流教學、overlay 出裝表）。其後再加防御塔质检员，現共 9 個頻道（見下）。
- **主分析頻道：防御塔质检员 @FYTZJY**（UCZUcBH8A0cEhHGPfr3ZWnlA，用戶 2026-12-16 指定，豌豆射手），海克斯大亂鬥 Shorts 黑科技套路；認裝隊列優先處理呢個頻道新片，6 小時 YouTube 自動檢查包含佢並以佢為先。現共 9 個追蹤頻道。

## 9. 用戶投稿 (Submissions)

- 網站投稿表單（貼 YouTube/Shorts/IG Reels link，英雄/備註可選）產生預填 GitHub Issue（template `build-submission.yml`，label「投稿待核實」）；冇 GitHub 帳號可 copy 文字去 Discord 投稿。
- 只接受 youtube.com / youtu.be / instagram.com，其他 host 前端拒絕。
- 投稿入待核實隊列，唔即時上網站：跟返本手冊 AI 核實（HUD/overlay 證據、門檻、玩家行 cross-check）。投稿自動核實屬第 5 節長期批准例外：每小時一輪、每輪最多 3 個，認到 >=4/6 或 1–3/6 自動 merge 上 live 並喺 issue 回覆結果；假出裝、錯英雄、模糊來源／認唔到唔入，issue 留言標明原因後關閉。
- 出裝加玩法 description 寫入 `mechanics`（證據句 + 點玩，字幕優先，冇字幕用標題/裝備/海克斯，唔估機制）；每次更新出裝內容要 set `updatedAt`（YYYY-MM-DD），UI 喺機制解析欄顯示「更新：日期」。

- **主流區 vs 本站 build 界線（2026-12-16 用戶規則）**：真實數據／唔洗認圖只適用主流區（外部數據，標來源）；本站本身 build 一定跟本手冊 rule 做（HUD/overlay 認圖、score/margin、唔估、未認到留空）。

## 10. 認圖邏輯收緊（2026-12-27 用戶正式規則，永久）

本節優先於上文任何較寬鬆嘅舊寫法；舊出裝唔符合本節嘅，喺審查報告標記，唔准為咗過檢查改寫既有 `item_id`／`score`／`margin`。

### 10.1 單一時間窗鎖定
- 每套 Live HUD 出裝 6 格必須來自同一個 Anchor Timestamp 嘅 ≤15 秒穩定視窗（`hudEvidence.anchorTimestampSec` + 每格 `timestampSec`，跨度 ≤15s）。
- 禁止跨階段、跨場、跨數分鐘拼湊 6 格（例：t=60s 拼 t=1330s）。唔同時間點見到嘅裝備只可以分開記錄／留空，唔可以砌成一套。
- 單格必須多幀共識（同一視窗內 ≥2 幀一致）先算有效；例外格（見 10.4）尤其禁止單幀放行。
- HUD 出裝必須記錄身份驗證方式（`hudEvidence.identityVerification`：頭像＋KDA＋底欄 cross-check 結果）同時間窗欄位，缺一唔入庫。

### 10.2 零文字污染
- OCR、字幕、標題、章節喺「逐格裝備識別」階段權重為 **0%**，禁止傳入裝備識別判斷。
- 文字只准用於前置篩選：排除召喚峽谷片、搵候選英雄、拆合輯段落。海克斯名稱對照可用簡中→台服別名表（`augmentAliases`），但裝備格必須由圖示匹配決定。

### 10.3 禁止 AI 人手轉錄分數
- 所有 `item_id`、`score`、`margin`、`timestampSec` 必須由 Python 認裝腳本輸出結構化 JSON 直接寫入，禁止人手抄寫、微調、四捨五入迎合門檻。
- note／mechanics 入面引用嘅分數必須同 slot 數值一致；唔一致即審查異常。

### 10.4 統一門檻同 Badge 定義
- Live HUD：`score >= 0.70` 且 `margin >= 0.15`。
- Overlay 出裝表：收緊至 `score >= 0.80` 且 `margin >= 0.15`。
- 例外格：`0.65 <= score < 0.70` 且 `margin >= 0.25`，每套最多 1 格，且必須多幀共識。Overlay 唔適用例外格放寬（overlay 一律 >=0.80）。
- 綠色「已Verified」：認到 >=4 格，**且至少含 3 件非鞋類完整大裝**（起始裝、組件、鞋唔計入呢個分子）。
- 禁止 `1/6` 公開入庫；青色「部分Verified」至少含 **>=2 件非鞋類完整大裝**。單片同合輯標準統一。
- 完整大裝定義（verify 腳本口徑）：非鞋類、非起始／消耗品、`gold >= 2000`。

### 10.5 文案屬性嚴格對照
- 寫 `mechanics`（「點玩」）時，所有裝備效果與屬性描述必須嚴格對應 `bootstrap.json` 內 `items[id].description`，禁止腦補屬性（嚴禁「凱尼克欺瞞者堆法強」「公理弧刃+惡意堆暴擊」類幻覺）。`plaintext` 錯配嘅裝備（3008/3073/3118/3137/4005）plaintext 已留空，只准引用 `description`。

### 10.6 原始片名與通用區邊界
- `source.videoTitle` 必須保留原始 YouTube 標題，禁止覆寫成站內標題（站內標題放 `title`／`archetype`）。
- `Generic*` 通用套路必須強制填寫細分 `archetype` 同 `required_augments`，且不得綁定單一英雄 ID（`championId` 只准 `GenericSupport`／`GenericAD`／`GenericMage`／`GenericMarksman` 等通用區）。

### 10.7 驗證
- 交 PR 前必須跑 `node scripts/verify_builds.js --strict` 並貼出結果；查舊庫用 `--report-legacy` 出清單唔中斷審查。
- 新檢查包括：合法 ID 白名單（裝備＋海克斯，攔截 `"Typhoon"` 類無效 ID；簡中「颶風」要 map 做 `ARAM_Typhoon`）、裝備衝突（重複唯一大裝／兩對鞋／兩件女神淚系列／互斥被動）、分數時間窗合理性、反偷懶造數（同套分數全等或全 0.05 整倍數）、badge/core 數自動重算、強制欄位。

## 11. 出裝說明 Template（2026-12-27 用戶規則，永久）

新入庫出裝同舊庫重寫批次，`mechanics` 嘅「點玩」段一律跟以下五段格式；證據句保留喺「點玩：」之前（UI 只顯示點玩段）。

```
點玩：
【流派】一句話講明呢套係咩打法、靠咩贏。
【核心機制】海克斯＋裝備點樣互相放大（只准引用 items[id].description 同已確認 augment 效果，數字必須同 description 一致）。
【打法】前期點做、團戰站位／入場時機、技能點用（只寫字幕／標題／裝備效果推得正嘅）。
【強弱】幾時係強勢期、驚咩（只寫有根據嘅，例如全套冇保命裝驚集火——由裝備表本身可見）。
【注意】未認齊格數／overlay 推薦表唔係實戰／通用套路唔綁英雄等誠實標註。
```

- **冇可靠資料嘅段落直接唔寫**，唔湊字、唔估、唔填廢話；總長目標 250–450 字，資料唔夠可以短過。
- 所有數字／屬性必須喺 `bootstrap.json` 對應 item description／augment 效果搵得返；搵唔返就刪嗰句，唔准改數就範。寫完跑 `node scripts/check_description_numbers.js` 核對（可加 build id 參數只查指定套）。
- 說明入面提及嘅裝備名必須係該套真有嘅裝；英雄技能講法只准來自字幕／標題／既有證據，通用套路唔寫英雄專屬技能段。
- 重寫舊說明只准改 `mechanics` 文字＋`updatedAt`；`item_id`／`score`／`margin`／`source`／badge 一律唔郁。0/6 舊參考裝冇可靠機制資料嘅，唔寫點玩段，只保留誠實標註。
- overlay 套【注意】必須寫明係攻略推薦表唔係實戰；`Generic*` 必須寫明唔綁單一英雄；未認齊必須寫明唔好當全套照抄。

## 12. Fingerprint 去重 + 版本過期標籤（2027-01-02 用戶批准）

- 入庫去重唔止靠 video ID：build fingerprint = `championId` + 正規化 `archetype` + `required_augments` + 完整非鞋 core 裝備。`verify_builds.js` 自動檢查：fingerprint 完全相同 = 重複；同英雄 core 裝備 Jaccard ≥ 0.80 = 近似重複。舊庫既有配對只出 warning 報告、唔自動刪；新入庫（`--base` 有改動）撞到即 error，唔准入。
- 每套必須有 `patch`（核實版本）同 `last_verified`（最後辨認核實日期 YYYY-MM-DD，新入庫填入庫日）。`patch` 同現行 `seasonPatch` 唔同嘅套，UI 自動標「待覆核 <patch>」，唔刪、唔降 badge；喺新版本重新核實後先更新 `patch` + `last_verified` 除標。
