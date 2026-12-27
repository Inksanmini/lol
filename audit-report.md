# HEXTEC 全庫審查報告（2026-12-27，新規則 §10 只讀掃描）

> 範圍：`data/db.json` 全部 **206 套**。本報告只出報告，**唔刪唔改**任何出裝；本 PR 對 `data/db.json` 零改動。
> 檢查口徑：`node scripts/verify_builds.js --strict`（新規則全庫）= **214 errors**；`--report-legacy` 同一清單 exit 0 供審查；`--base origin/main`（CI 口徑，只嚴查新增/修改出裝）= 0 errors。
> 完整大裝口徑：非鞋、非起始/消耗、`gold>=2000`。

## 總覽

- 總數 206：verifiedExplicitItems **195** 套，未AI核實/參考 **11** 套。
- Badge 重算（§10.4）：已Verified **179**、部分Verified **14**、未達入庫門檻 **2**（mel-fallen-greaves-hud-1226、singed-rylai-mercury-hud-1226，兩套都係 2 格含鞋、非鞋大裝只有 1 件）。
- HUD 時間窗跨度 >15s：**45 套**（§10.1 違規，見附錄 A）。
- Overlay 低於新門檻 0.80 嘅格：**27 格**（涉及 15 套，見附錄 B）。
- HUD 缺 `identityVerification` 欄位：**123 套**（舊格式未有呢個欄位；新入庫強制，舊套需補記錄或降級，唔可以靠改分數解決）。
- 無效海克斯 ID：1（jinx-crit-hud Typhoon）。裝備白名單：全庫無非法裝備 ID。
- 裝備衝突：1 套女神淚系列互斥（zyra-heal-overlay-1224：3003+2526）；無重複唯一大裝、無兩對鞋、無生命救主/最後耳語互斥。
- 反偷懶造數：無同套 score/margin 全等或全 0.05 整倍數。例外格 >1：無。score/margin null 喺非空格：無。
- Generic* 缺 `required_augments`：8/8 套（archetype 全部有填）。
- `source.videoTitle` 疑似被站內標題覆寫：28 套（title==videoTitle，見第 7 節）。

## 1. 11 套 0/6 舊估算／錯片殘留裝

全部 11 套都係 `verifiedExplicitItems` 未設定、無 `hudEvidence`，即 AI 認到 **0/6**；`items.core` 係舊估算/參考，網站以未AI核實/機制 reference 顯示。逐一交代（保留定降級/刪除要用戶決定，本 PR 唔刪）：

| build id | 英雄 | 來源片 | 審查結論（evidence.sourceNote 摘要） |
|---|---|---|---|
| `leesin-shield-enchanter-support` | LeeSin | 5sP3ZAEGk4A | 2026-12-14 re-verify：來源片gameplay主角係弗拉迪米爾（血之潮汐OCR+頭像），麵包三明治機制片，全片冇李星；listed裝備全部搵唔到。機制reference，core只作參考，唔好當李星出裝。 |
| `jarvan-aery-flag-support` | JarvanIV | NY_4NCSf0NM | 來源待核實：呢條片實際係 AP 狗熊，冇嘉文四世證據；core/符文只作參考，唔好當已核實出裝 |
| `katarina-third-times-the-harm` | Katarina | 9oTJye5XzBs | 2026-12-14 re-verify：合輯卡特段0:00–0:19玩家其實係納帝魯斯（頭像+聊天確認），卡特蓮娜係另一位玩家；底欄係納帝魯斯坦裝，冇計分板，卡特裝備從未可讀。得三度傷害符文證據，core只作參考；日後capture要用計分板讀卡特嗰行。 |
| `draven-spin-to-win-lethality` | Draven | 9oTJye5XzBs | 2026-12-14 re-verify：合輯達瑞文段0:31–0:51只有海克斯卡理論（一轉就贏等），gameplay底欄係齊勒斯唔係達瑞文，冇達瑞文HUD/計分板/商店畫面。無盡之刃只有字幕/overlay文字建議@40–44s，唔係已擁有裝備；其餘listed搵唔到。符文證據only，core |
| `ryze-dual-silver-1000ap-tank` | Ryze | 57O5NGKKtK0 | 2026-12-14 re-verify：通用海克斯大亂鬥模式教學，冇雷茲gameplay/出裝/計分板；裝備文字係通用例子，死亡之帽只出現喺任務海克斯描述入面。listed裝備全部冇雷茲證據，core只作模式參考。 |
| `malphite-double-ult-ap-nuke` | Malphite | a8Gqukwqsyg | 2026-12-14 re-verify：終極革新機制/改版片，冇墨菲特、冇裝備欄HUD；listed裝備全部搵唔到。機制reference，core只作參考。 |
| `volibear-infinite-shield-ap-bruiser` | Volibear | s_3ZTwRwTBY | 2026-12-14 re-verify：734×720低清，底欄HUD 0格達標，冇計分板。文字證據只有商店OCR時光之杖@18s、字幕計劃出蘭頓+振奮@109s（計劃唔係已擁有）、祕術拳擊OCR；listed core全部冇HUD證據，只作參考。 |
| `lucian-double-tap-kraken` | Lucian | U5FM3x12ZIA | 只有符文證據（標題）；裝備 HUD 0 格達門檻，core 只作參考 |
| `jhin-multiplier-5000ad-c44` | Jhin | YDxIABmTMWo | 2026-12-14 re-verify（OCR文字證據，唔升級HUD partial）：@32s tooltip認到蒐集者、多明尼克的問候0.95，另有暴風之劍組件／保衛者戰鎚起手；AD464有顯示，5000AD冇顯示；底欄template 0格達標。海克斯光學C44／輕靈之靴／無盡之刃／衝擊火炮 |
| `samira-back-to-basics-ranged` | Samira | 21smHih3gxs | 機制 reference：冇裝備證據，core 只作參考 |
| `tahmkench-phase-dusk-bees` | TahmKench | 1sBNepolH2U | 2026-12-14 re-verify：召喚峽谷攻略（相位衝擊符文），唔係海克斯大亂鬥，HUD 0格達標。OCR文字：出裝順序暮夜與黎明→泰坦九頭蛇→峽谷製造者，之後轉肉裝（@50s）；納什之牙／輕靈之靴／振奮盔甲／無盡絕望搵唔到，泰坦九頭蛇係文字提及未列入core。保留作召喚峽谷參考，唔刪。 |

建議（待用戶批准先做）：維持機制 reference 標籤，或者逐套重新認圖；唔好將 core 當實裝引用。

## 2. 證據矛盾／手抄偏差／異常時間戳

- **ezreal-tapdancer-tank-hud**：標示 6/6（slots 分數 [0.722, 0.817, 0.873, 0.684, 0.755, 0.855]，含例外格 3065=0.684），但 `evidence.sourceNote` 寫「fresh template 3/6 達門檻，其餘 tooltip/遮擋」——證據文字同 6/6 標示矛盾。slots 無逐格 timestampSec。按 §10.3 唔可以人手改分；需要重跑認圖確認邊 3 格真達標，再決定降級定補證據。
- **ekko-duskdawn-shadowflame-hud**：5 格非空，timestampSec = [146, 158, 0, 0, 0, 0]，多格 `timestampSec: 0`（異常），非零跨度 146–158s 亦 >15s。時間戳記錄不可信，需重跑寫入真實 anchor window。
- **jinx-crit-hud**：slot 3143 分數寫 **0.683**（例外格），審查指出 note 曾寫 0.696，手抄偏差；以 slot 數值為準仍屬例外格（margin 需 >=0.25）。海克斯含無效 ID `"Typhoon"`（name 颶風）——新別名表「颶風→ARAM_Typhoon」已建立，但本 PR 唔改 db.json，修正 ID 要用戶批准嘅後續 PR。命定槽留空正確。

## 3. 大幅跨時間窗拼湊（§10.1）

| build id | 跨度 | 說明 |
|---|---|---|
| `swain-heartsteel-giant-hud` | 1270s | 6 格唔係同一 ≤15s anchor window，屬跨階段拼湊；按新規則唔可以當一套同時存在嘅出裝，需重認單一時間窗或降級。 |
| `tahmkench-heartsteel-ap-hud` | 842s | 6 格唔係同一 ≤15s anchor window，屬跨階段拼湊；按新規則唔可以當一套同時存在嘅出裝，需重認單一時間窗或降級。 |
| `jax-ap-lichbane-oneshot` | 672s | 6 格唔係同一 ≤15s anchor window，屬跨階段拼湊；按新規則唔可以當一套同時存在嘅出裝，需重認單一時間窗或降級。 |
| `karthus-fated-voidstaff-hud` | 330s | 6 格唔係同一 ≤15s anchor window，屬跨階段拼湊；按新規則唔可以當一套同時存在嘅出裝，需重認單一時間窗或降級。 |
| `missfortune-fullcrit-ult-hud` | 280s | 6 格唔係同一 ≤15s anchor window，屬跨階段拼湊；按新規則唔可以當一套同時存在嘅出裝，需重認單一時間窗或降級。 |
| `ashe-ap-ult-hud` | 220s | 6 格唔係同一 ≤15s anchor window，屬跨階段拼湊；按新規則唔可以當一套同時存在嘅出裝，需重認單一時間窗或降級。 |
| `karthus-lich-blackfire-hud` | 210s | 6 格唔係同一 ≤15s anchor window，屬跨階段拼湊；按新規則唔可以當一套同時存在嘅出裝，需重認單一時間窗或降級。 |
| `yone-arcane-blade-hud` | 188s | 6 格唔係同一 ≤15s anchor window，屬跨階段拼湊；按新規則唔可以當一套同時存在嘅出裝，需重認單一時間窗或降級。 |

全庫共 45 套跨度 >15s，完整清單見附錄 A（包括 rengar-hubris-crit-hud 660s、aatrox-deathdance-sterak-hud 309s 等 12-19 至 12-26 期間新捉到嘅）。

## 4. Overlay 異常低分（新門檻 >=0.80）

- **udyr-ap-overlay**：3089 得 0.664，但 mechanics 寫「0.72–0.99」——文案分數範圍同 slot 唔符（§10.3 手抄偏差）。按新 overlay 門檻呢啲格唔達標；唔改分數，要重認或將該格留空降級（後續 PR 用戶批准）。
- **udyr-ad-overlay**：6699 得 0.703，另 3036=0.766、3031=0.765 同樣 <0.80。按新 overlay 門檻呢啲格唔達標；唔改分數，要重認或將該格留空降級（後續 PR 用戶批准）。
- **taliyah-archmage-150cd-overlay**：3137 得 0.659，另 2503=0.761、4628=0.746 <0.80。按新 overlay 門檻呢啲格唔達標；唔改分數，要重認或將該格留空降級（後續 PR 用戶批准）。
- **sona-singlered-flash-overlay**：3020 得 0.715 <0.80。按新 overlay 門檻呢啲格唔達標；唔改分數，要重認或將該格留空降級（後續 PR 用戶批准）。

全庫 overlay <0.80 共 27 格，完整清單見附錄 B。

## 5. 文案裝備屬性錯誤（§10.5）

- **ashe-ap-ult-hud**：mechanics 寫「凱尼克欺瞞者堆法強」——2504 凱尼克欺瞞者 description 係「400 生命 80 魔法防禦 100% 基礎生命回復，法師殺手：未受魔法傷害時獲得魔法護盾」，**冇法強**。文案錯誤，需改 mechanics（後續 PR）。
- **gangplank-jeweled-teeth-hud**：mechanics 寫「公理弧刃+惡意堆暴擊」——6696 公理弧刃係物攻/致命/技能加速+大絕返還，3118 惡意係法強/魔力/技能加速+大絕燃燒降魔抗，**兩件都冇暴擊率**（暴擊嚟自 3031 無盡之刃同珠光護手令技能可暴擊）。文案錯誤，需改 mechanics（後續 PR）。

## 6. 鞋計入 4/6 及 12-24 至 12-26 後半段覆核

以下 7 套都係 core 4 格含 1 對鞋、非鞋完整大裝 3 件——按 §10.4「>=4 格且 >=3 件非鞋大裝」**仍然係已Verified**，鞋冇令佢哋跌出綠色；但時間窗多數違規：

| build id | core | 非鞋大裝 | 時間跨度 | 結論 |
|---|---|---|---|---|
| `tahmkench-ap-oneshot` | 4645,4633,3135,3111 | 3 | 無逐格時間戳s | badge 維持已Verified；缺逐格 timestampSec，無法驗證時間窗 |
| `galio-decimation-ap-hud` | 3083,4633,3111,2502 | 3 | 94s | badge 維持已Verified；時間窗 >15s 違規，需重認單一窗 |
| `ambessa-toothfairy-overload-hud` | 126697,2517,6333,3008 | 3 | 100s | badge 維持已Verified；時間窗 >15s 違規，需重認單一窗 |
| `xinzhao-g2-duskdawn-hud` | 2510,3087,3111,6333 | 3 | 30s | badge 維持已Verified；時間窗 >15s 違規，需重認單一窗 |
| `jinx-doublecrit-missile-hud` | 6676,3006,6696,3031 | 3 | 66s | badge 維持已Verified；時間窗 >15s 違規，需重認單一窗 |
| `belveth-bork-deathdance-crit-hud` | 6333,3302,3153,3008 | 3 | 2s | badge 維持已Verified；時間窗合格 |
| `zed-onehitwonder-q-hud` | 126697,6696,3033,3008 | 3 | 7s | badge 維持已Verified；時間窗合格 |

12-24 至 12-26 影片覆核：

- `TOWICmmFEv0` → `samira-malmortius-deathdance-hud-1224`：core 3156,6333,2517（3 格，非鞋大裝 3，重算 badge 部分Verified，時間跨度 3s）。
- `En0hPf6bsTM` → `volibear-spiritvisage-navori-riftmaker-hud-1224`：core 3065,6675,4633,3008（4 格，非鞋大裝 3，重算 badge 已Verified，時間跨度 0s）。
- `FSfp7IxwNOA` → `alistar-despair-spiritvisage-hud-1225`：core 2502,3065,3137,3158（4 格，非鞋大裝 3，重算 badge 已Verified，時間跨度 8s）。
- `OzsZwhI8GaE` → `mel-fallen-greaves-hud-1226`：core 123430,3008（2 格，非鞋大裝 1，重算 badge 未達入庫門檻，時間跨度 4s）。未達 §10.4 入庫門檻（部分Verified 需 >=2 件非鞋大裝），建議降級/移除待用戶決定。
- `NI0y9h2McTQ` → `singed-rylai-mercury-hud-1226`：core 3116,3111（2 格，非鞋大裝 1，重算 badge 未達入庫門檻，時間跨度 7s）。未達 §10.4 入庫門檻（部分Verified 需 >=2 件非鞋大裝），建議降級/移除待用戶決定。
- `CQOy1ysRgBY` → `generic-ad-toothfairy-overlay-1226`：core 6699,6696,3036,2517,6333,3008（6 格，非鞋大裝 5，重算 badge 已Verified，時間跨度 0s）。Generic 缺 required_augments。
- `CQOy1ysRgBY` → `generic-mage-toothfairy-overlay-1226`：core 4645,4646,3135,3089,3020（5 格，非鞋大裝 4，重算 badge 已Verified，時間跨度 0s）。Generic 缺 required_augments。
- `CQOy1ysRgBY` → `generic-marksman-toothfairy-overlay-1226`：core 6676,3036,3031,6696,2517,3008（6 格，非鞋大裝 5，重算 badge 已Verified，時間跨度 0s）。Generic 缺 required_augments。

## 7. `source.videoTitle` 被覆寫成站內標題

共 **28 套** `title == source.videoTitle`，且標題係站內格式（含「overlay n/6」等），唔係原始 YouTube 標題，違反 §10.6。泡泡老兔 overlay 佔 27 套：

- `udyr-ap-overlay`（泡泡老兔）：「AP實戰順序通用（overlay 5/6）」
- `udyr-ad-overlay`（泡泡老兔）：「AD實戰順序（overlay 6/6）」
- `masteryi-burst-overlay`（泡泡老兔）：「計算爆發對脆皮（overlay 5/6）」
- `masteryi-practical-overlay`（泡泡老兔）：「實戰建議（overlay 6/6）」
- `masteryi-dps-overlay`（泡泡老兔）：「計算DPS對戰坦（overlay 6/6）」
- `masteryi-general-overlay`（泡泡老兔）：「泛用出裝（overlay 5/6）」
- `kayle-aram-overlay`（泡泡老兔）：「大亂鬥核心羊刀破敗界弓（overlay 3/6）」
- `aurelionsol-theory-overlay`（泡泡老兔）：「理論極限（overlay 6/6）」
- `aurelionsol-practical-overlay`（泡泡老兔）：「考慮實戰（overlay 6/6）」
- `brand-calc-overlay`（泡泡老兔）：「計算順序（overlay 5/6）」
- `brand-practical-overlay`（泡泡老兔）：「實戰公式（overlay 4/6）」
- `belveth-damage-overlay`（泡泡老兔）：「傷害最高（overlay 6/6）」
- `belveth-kraken-overlay`（泡泡老兔）：「海妖首發最高傷（overlay 5/6）」
- `belveth-bruiser-overlay`（泡泡老兔）：「半肉戰士打坦（overlay 5/6）」
- `veigar-normal-overlay`（泡泡老兔）：「正常（overlay 5/6）」
- `veigar-jeweled-overlay`（泡泡老兔）：「珠光（overlay 5/6）」
- `veigar-adap-overlay`（泡泡老兔）：「物轉法（overlay 5/6）」
- `jhin-antitank-overlay`（泡泡老兔）：「打丟子穿甲技能流（overlay 4/6）」
- `vladimir-burst-overlay`（泡泡老兔）：「爆發最高全技能（overlay 6/6）」
- `vladimir-dps-overlay`（泡泡老兔）：「DPS最高QE（overlay 6/6）」
- `vladimir-bruiser-overlay`（泡泡老兔）：「公式法戰副T（overlay 6/6）」
- `smolder-crit-overlay`（泡泡老兔）：「暴擊流核心（overlay 3/6）」
- `smolder-lethality-overlay`（泡泡老兔）：「穿甲流對丟子（overlay 6/6）」
- `smolder-triforce-overlay`（泡泡老兔）：「三項技能流（overlay 6/6）」
- `chogath-damage-overlay`（泡泡老兔）：「最高傷害裝（overlay 6/6）」
- `chogath-ap-overlay`（泡泡老兔）：「實戰AP對丟子（overlay 6/6）」
- `chogath-tank-overlay`（泡泡老兔）：「實戰肉裝（overlay 5/6）」
- `urgot-bladewaltz-hud`（好狠的綠光）：「劍舞亮劍・華爾茲烏爾加特」

修正要返原片拎原始標題寫入（後續 PR），本 PR 唔改 db.json。

## 附錄 A：HUD 時間窗跨度 >15s 全部清單

- `swain-heartsteel-giant-hud`：1270s
- `tahmkench-heartsteel-ap-hud`：842s
- `jax-ap-lichbane-oneshot`：672s
- `rengar-hubris-crit-hud`：660s
- `karthus-fated-voidstaff-hud`：330s
- `aatrox-deathdance-sterak-hud`：309s
- `missfortune-fullcrit-ult-hud`：280s
- `ashe-ap-ult-hud`：220s
- `karthus-lich-blackfire-hud`：210s
- `trundle-randuin-despair-deathcap-hud`：201s
- `yone-arcane-blade-hud`：188s
- `rammus-protein-tank-hud`：180s
- `ekko-duskdawn-shadowflame-hud`：158s
- `kayn-red-hubris-haste-hud`：150s
- `pyke-hunger-imperial-hud-1226`：126s
- `ambessa-toothfairy-overload-hud`：100s
- `belveth-third-times-as-hud`：96s
- `galio-decimation-ap-hud`：94s
- `leblanc-luden-blackfire-hud`：80s
- `nasus-bouncingbees-crit-hud`：76s
- `jarvaniv-hubris-divebomb-hud`：68s
- `gragas-ap-assassin-hud`：68s
- `jinx-doublecrit-missile-hud`：66s
- `xinzhao-g3-tickle-hud`：60s
- `leesin-hubris-deathdance-hud`：56s
- `graves-hubris-tripleult-hud`：52s
- `rengar-ap-tank-heal-hud`：48s
- `nasus-qstack-hud`：44s
- `kassadin-rod-deathcap-compilation-hud`：44s
- `shen-hp-dualattack-hud`：40s
- `xinzhao-g1-duskdawn-hud`：36s
- `veigar-singlered-q-hud`：36s
- `vladimir-bloodmail-riftmaker-hud`：34s
- `ashe-ap-er-hud`：32s
- `xinzhao-g2-duskdawn-hud`：30s
- `wukong-nashor-deathcap-hud`：28s
- `tahmkench-spirit-despair-tank-hud`：28s
- `zyra-stormsurge-rylai-hud-1225`：26s
- `yone-yuntal-infinity-hud-1225`：25s
- `jayce-hubris-serylda-cannon-hud`：25s
- `ashe-ap-axiom-malignance-hud`：24s
- `wukong-hybrid-crit-hud`：21s
- `ahri-ap-hud-1223`：20s
- `smolder-bigshot-vuln-hud`：18s
- `pantheon-infinity-essence-hud`：18s

## 附錄 B：Overlay 格 score <0.80 全部清單

- `anivia-normal-overlay-1223` slot 6657（時光之杖）：0.7885
- `aurelionsol-practical-overlay` slot 6653（黎安卓的折磨）：0.75
- `aurelionsol-theory-overlay` slot 4628（視界專注）：0.723
- `aurelionsol-theory-overlay` slot 6653（黎安卓的折磨）：0.782
- `belveth-damage-overlay` slot 3036（多明尼克的問候）：0.788
- `belveth-kraken-overlay` slot 3036（多明尼克的問候）：0.791
- `chogath-tank-overlay` slot 3143（蘭頓之兆）：0.755
- `gragas-chain-variant-overlay` slot 3137（死墓之花）：0.7378
- `heimerdinger-malice-nashor-overlay-1225` slot 3115（納什之牙）：0.774
- `heimerdinger-malice-nashor-overlay-1225` slot 3118（惡意）：0.7463
- `heimerdinger-rod-blackfire-overlay-1225` slot 2503（黑焰火炬）：0.7915
- `heimerdinger-rod-blackfire-overlay-1225` slot 6653（黎安卓的折磨）：0.7545
- `heimerdinger-rod-blackfire-overlay-1225` slot 6657（時光之杖）：0.7279
- `sivir-hunter-infinity-overlay` slot 123430（殞落之祭）：0.7024
- `sivir-hunter-infinity-overlay` slot 2512（獵魔弩箭）：0.7495
- `sivir-hunter-infinity-overlay` slot 3031（無盡之刃）：0.7692
- `sivir-hunter-infinity-overlay` slot 3036（多明尼克的問候）：0.7447
- `sona-singlered-flash-overlay` slot 3020（法師之靴）：0.715
- `taliyah-archmage-150cd-overlay` slot 2503（黑焰火炬）：0.761
- `taliyah-archmage-150cd-overlay` slot 3137（死墓之花）：0.659
- `taliyah-archmage-150cd-overlay` slot 4628（視界專注）：0.746
- `taliyah-archmage-warlock-100cd-overlay` slot 3089（死亡之帽）：0.795
- `taliyah-archmage-warlock-100cd-overlay` slot 3137（死墓之花）：0.719
- `udyr-ad-overlay` slot 3031（無盡之刃）：0.765
- `udyr-ad-overlay` slot 3036（多明尼克的問候）：0.766
- `udyr-ad-overlay` slot 6699（電流旋風劍）：0.703
- `udyr-ap-overlay` slot 3089（死亡之帽）：0.664

## 附錄 C：其他新檢查結果

- timestampSec===0：ekko-duskdawn-shadowflame-hud、kayn-hubris-crit-hud、trundle-yuntal-infinity-crit-hud、ahri-ap-hud-1223、zed-onehitwonder-q-hud（空槽）。
- 女神淚互斥：zyra-heal-overlay-1224（3003 大天使之杖 + 2526 低語之環，同屬魔力之流系列）。
- Generic 缺 required_augments：generic-support-butterfly-a1/a2、generic-support-faith-b1/b2、generic-support-soulbomb-c、generic-ad/mage/marksman-toothfairy-overlay-1226（共 8 套）。
- HUD 缺 identityVerification：123 套（全部舊 HUD 格式；新規則強制，新入庫必須填）。
- 基礎資料已修（本 PR）：Urgot 別名厄薩斯→厄加特；Belveth 分類 AP→AD；簡中→台服海克斯別名表 6 條；3008/3073/3118/3137/4005 plaintext 錯配留空。
