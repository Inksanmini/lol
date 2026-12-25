#!/usr/bin/env node
/*
 * Build the Cloudflare public edition of HEXTEC.
 *
 * Owner decision (2026-12-23): the GitHub repo / GitHub Pages edition keeps
 * full provenance (YouTube creators, video links, Hexdata attribution) for
 * verification and automation. The Cloudflare public edition
 * (hextec.pages.dev) must not show any of those sources: no creator names,
 * no video/channel links or thumbnails, no Hexdata name/links, and the
 * served data files must not carry those fields either.
 * Owner decision (2026-12-23 17:12): also no GitHub submission button or
 * any github/Inksanmini reference, and no overlay info at all (labels,
 * evidence wording, or the overlay builds' X/6 count). Overlay builds and
 * their items stay; their badge shows 已Verified/部分Verified with no count.
 * The GitHub/main edition keeps everything.
 *
 * Usage: node scripts/build_cloudflare_public.js [srcDir=public] [outDir=dist-cloudflare]
 * The transform is deterministic and fails loudly if a forbidden source
 * string survives, so a future data change cannot silently leak sources.
 */
"use strict";
const fs = require("fs");
const path = require("path");

const srcDir = path.resolve(process.argv[2] || "public");
const outDir = path.resolve(process.argv[3] || "dist-cloudflare");

if (!fs.existsSync(path.join(srcDir, "index.html"))) {
  console.error(`No index.html under ${srcDir}`);
  process.exit(1);
}
fs.rmSync(outDir, { recursive: true, force: true });
fs.cpSync(srcDir, outDir, { recursive: true });

const readJson = (p) => JSON.parse(fs.readFileSync(p, "utf8"));
const writeJson = (p, v) => fs.writeFileSync(p, JSON.stringify(v));

// ---- collect source names that must not survive (from the unstripped data)
const bootstrapPath = path.join(outDir, "data", "bootstrap.json");
const bootstrap = readJson(bootstrapPath);
const creatorNames = new Set();
for (const b of bootstrap.builds || []) {
  if (b.source?.creator) creatorNames.add(b.source.creator);
}
for (const c of bootstrap.channels || []) {
  if (c.name) creatorNames.add(c.name);
  if (c.handle) creatorNames.add(c.handle.replace(/^@/, ""));
}
creatorNames.delete("用戶提供");

// ---- generic text scrubbing for data strings
function scrubText(s) {
  if (typeof s !== "string") return s;
  let out = s;
  for (const name of creatorNames) out = out.split(name).join("玩家");
  out = out
    .replace(/https?:\/\/[^\s"'<>]*(?:youtube\.com|youtu\.be|ytimg\.com|hexdata\.com\.cn|github\.com|githubusercontent\.com)[^\s"'<>]*/gi, "")
    .replace(/（[^）]*overlay[^）]*）/gi, "")
    .replace(/\([^)]*overlay[^)]*\)/gi, "")
    .replace(/[^。；\n]*overlay[^。；\n]*[。；]?/gi, "")
    .replace(/github[^，。；\s]*/gi, "")
    .replace(/YouTuber\s*實戰/g, "實戰")
    .replace(/YouTuber\s*邪道/g, "邪道")
    .replace(/YouTube\s*自動/g, "自動")
    .replace(/YouTube|YouTuber|youtu\.be|ytimg/gi, "")
    .replace(/Hexdata\s*hero-augment-items[^)]*\)/gi, "實戰逐件統計")
    .replace(/Hexdata/gi, "真實數據")
    .replace(/HexScore/g, "綜合評分")
    .replace(/外部實戰數據/g, "實戰數據")
    .replace(/外部主流/g, "主流")
    .replace(/外部數據/g, "真實數據")
    .replace(/來源片/g, "實戰畫面")
    .replace(/來源備註/g, "證據備註")
    .replace(/來源：/g, "")
    .replace(/來源/g, "依據")
    .replace(/原片/g, "實戰畫面")
    .replace(/頻道片/g, "實戰")
    .replace(/頻道/g, "本站")
    .replace(/創作者/g, "本站收錄")
    .replace(/影片證據欄/g, "證據欄")
    .replace(/影片套路/g, "套路")
    .replace(/影片明確提及/g, "明確提及")
    .replace(/影片內嵌出裝表/g, "內嵌出裝表")
    .replace(/影片冇提/g, "未有記錄")
    .replace(/影片/g, "實戰畫面")
    .replace(/\s{2,}/g, " ")
    .trim();
  return out;
}
function scrubDeep(v) {
  if (typeof v === "string") return scrubText(v);
  if (Array.isArray(v)) return v.map(scrubDeep);
  if (v && typeof v === "object") {
    const o = {};
    for (const [k, val] of Object.entries(v)) o[k] = scrubDeep(val);
    return o;
  }
  return v;
}

// ---- bootstrap.json: drop channels/feed and every build's source object
bootstrap.channels = [];
bootstrap.channelFeed = [];
for (const b of bootstrap.builds || []) {
  if (b.source?.publishedAt) b.publishedAt = b.source.publishedAt;
  delete b.source;
  if (typeof b.id === "string") b.id = b.id.replace(/-overlay(?=-|$)/g, "-table");
  if (b.hudEvidence?.method) {
    b.hudEvidence.method = String(b.hudEvidence.method).replace(/overlay/gi, "table");
  }
  if (String(b.hudEvidence?.method || "").includes("table")) {
    // overlay builds: no X/6 count anywhere in their served text either
    const stripCount = (v) => {
      if (typeof v === "string") {
        return v
          .replace(/（[^）]*\d\/6[^）]*）/g, "")
          .replace(/\([^)]*\d\/6[^)]*\)/g, "")
          .replace(/\d\/6/g, "");
      }
      if (Array.isArray(v)) return v.map(stripCount);
      if (v && typeof v === "object") {
        const o = {};
        for (const [k, val] of Object.entries(v)) o[k] = stripCount(val);
        return o;
      }
      return v;
    };
    for (const k of ["title", "archetype", "mechanics", "evidence", "tags"]) {
      if (b[k] !== undefined) b[k] = stripCount(b[k]);
    }
    if (b.hudEvidence?.note) b.hudEvidence.note = stripCount(b.hudEvidence.note);
  }
  if (Array.isArray(b.tags)) {
    b.tags = b.tags.filter(
      (t) => t && !creatorNames.has(t) && !/youtube|overlay|github/i.test(t)
    );
  }
  if (b.evidence?.sourceNote) {
    b.evidence.note = b.evidence.sourceNote;
    delete b.evidence.sourceNote;
  }
}
bootstrap.builds = scrubDeep(bootstrap.builds);
bootstrap.augments = scrubDeep(bootstrap.augments);
writeJson(bootstrapPath, bootstrap);

// ---- hexdata-augments.json -> realdata-augments.json, attribution removed
const hexPath = path.join(outDir, "data", "hexdata-augments.json");
if (fs.existsSync(hexPath)) {
  const real = readJson(hexPath);
  delete real.source;
  delete real.sourceUrl;
  delete real.fetchedAt;
  const renameRating = (v) => {
    if (Array.isArray(v)) return v.map(renameRating);
    if (v && typeof v === "object") {
      const o = {};
      for (const [k, val] of Object.entries(v)) {
        if (k === "url" || k === "augmentUrl" || k === "source") continue;
        const nk =
          k === "hexdataId" ? "dataId"
          : k === "augmentHexdataId" ? "augmentDataId"
          : k === "hexScore" ? "rating"
          : k;
        o[nk] = renameRating(val);
      }
      return o;
    }
    return v;
  };
  const cleaned = scrubDeep(renameRating(real));
  writeJson(path.join(outDir, "data", "realdata-augments.json"), cleaned);
  fs.rmSync(hexPath);
}

// ---- small data files carrying video identifiers / source labels
const hudPath = path.join(outDir, "data", "hud-checked.json");
if (fs.existsSync(hudPath)) {
  const hud = readJson(hudPath);
  writeJson(hudPath, { updatedAt: hud.updatedAt || "", checkedIds: [] });
}
const segPath = path.join(outDir, "data", "video-segments.json");
if (fs.existsSync(segPath)) writeJson(segPath, { videos: {}, gaps: {} });
const patchPath = path.join(outDir, "data", "patch-changes.json");
if (fs.existsSync(patchPath)) {
  const patch = readJson(patchPath);
  delete patch.source;
  writeJson(patchPath, scrubDeep(patch));
}

// ---- index.html / app.js / styles.css text transforms
function replaceAll(text, pairs) {
  let out = text;
  for (const [from, to] of pairs) {
    out = typeof from === "string" ? out.split(from).join(to) : out.replace(from, to);
  }
  return out;
}

const indexPath = path.join(outDir, "index.html");
let index = fs.readFileSync(indexPath, "utf8");
index = replaceAll(index, [
  // hide source-only UI (kept in DOM so app.js element refs stay valid)
  ['<button id="btn-open-channels" class="btn btn-sm" type="button">',
   '<button id="btn-open-channels" class="btn btn-sm" type="button" style="display:none" aria-hidden="true" tabindex="-1">'],
  ['<button id="tab-mode-feed" class="subnav-tab" type="button">',
   '<button id="tab-mode-feed" class="subnav-tab" type="button" style="display:none" aria-hidden="true" tabindex="-1">'],
  ['<label class="video-only-toggle">',
   '<label class="video-only-toggle" style="display:none" aria-hidden="true">'],
  ['<div id="modal-channels" class="modal-backdrop hidden"',
   '<div id="modal-channels" class="modal-backdrop hidden" style="display:none" aria-hidden="true"'],
  // title / meta / legend
  ["戰士 / 法師 / 刺客 / 射手 / 坦克 / 輔助 YouTuber 出裝網",
   "戰士 / 法師 / 刺客 / 射手 / 坦克 / 輔助出裝網"],
  ["非主流出裝與海克斯強化影片圖鑑。支援全 173 位英雄中英文搜尋、戰士 / 法師 / 刺客 / 射手 / 坦克 / 輔助六大類，並持續從寧靜的小貓咪等 YouTuber 與 Reels 自動更新套路。",
   "非主流出裝與海克斯強化圖鑑。支援全 173 位英雄中英文搜尋、戰士 / 法師 / 刺客 / 射手 / 坦克 / 輔助六大類，套路持續更新。"],
  ['title="立即從追蹤頻道抓取最新影片與套路"', 'title="重新載入最新套路資料"'],
  ["<span>追蹤頻道 (<span id=\"channels-count\">10</span>)</span>",
   "<span>更新 (<span id=\"channels-count\">0</span>)</span>"],
  ["<span>YouTuber 頻道動態</span>", "<span>最新動態</span>"],
  [/[ \t]*<li><span class="overlay-badge">[\s\S]*?<\/li>\n/, ""],
  ["未經 AI 認裝，只作參考，排最後，要撳原片自己確認", "未經 AI 認裝，只作參考，排最後"],
  ["完整 6 格 ≠ 已核實，睇徽章先；符文欄冇寫即係影片冇提，唔好估；合輯片有分段時間，撳連結跳去嗰段。英雄頁嘅「稜彩 / 黃金 / 白銀海克斯」欄為外部 Hexdata 實戰真實數據。",
   "完整 6 格 ≠ 已核實，睇徽章先；符文欄冇寫即係未有記錄，唔好估。英雄頁嘅「稜彩 / 黃金 / 白銀海克斯」欄為實戰真實數據。"],
  ["<span>僅顯示 YouTuber 影片套路</span>", "<span>僅顯示收錄套路</span>"],
  // augments / fated sections
  ["收錄全部 235 個海克斯真實數據（來源：Hexdata Patch 16.24），按實戰出場率與 HexScore 整理通用出裝、本站已核實示範與推薦英雄；未有數據不估算。",
   "收錄全部 235 個海克斯真實數據（Patch 16.24），按實戰出場率與綜合評分整理通用出裝、本站已核實示範與推薦英雄；未有數據不估算。"],
  ["下面係外部數據主流（有來源標明），唔係本站 AI 核實出裝；本站證據另外列。",
   "下面係主流數據，唔係本站 AI 核實出裝；本站證據另外列。"],
  ["<strong>最夾英雄（外部數據）：</strong>", "<strong>最夾英雄（真實數據）：</strong>"],
  ["頻道片標題證據：命定＋牙仙子女槍、命定＋牙仙子劍聖、命定 AP 諾手（未入庫核實，喺英雄頁未肯定影片睇原片）。",
   "其他命定套路未入庫核實。"],
  [/[ \t]*<p class="fated-src">[\s\S]*?<\/p>\n/, ""],
  // feed section (hidden) + channels modal (hidden): generic wording
  ["<!-- Secondary View: Live Synced YouTuber / Shorts / Reels Feed -->", "<!-- Secondary View -->"],
  ['aria-label="追蹤頻道最新海克斯大亂鬥影片動態"', 'aria-label="最新動態"'],
  ["<h2>網上追蹤頻道最新動態（YouTube / Shorts）</h2>", "<h2>最新動態</h2>"],
  ["系統每 12 小時自動從網上追蹤頻道（如「寧靜的小貓咪」、「蟲蟲小祥」、「好狠的綠光」等）抓取最新海克斯大亂鬥影片與 Shorts，並按英雄定位分類至戰士 / 法師 / 刺客 / 射手 / 坦克 / 輔助。",
   "套路資料持續更新，按英雄定位分類至戰士 / 法師 / 刺客 / 射手 / 坦克 / 輔助。"],
  ["+ 新增追蹤頻道", "+ 新增"],
  ['aria-label="追蹤頻道篩選與狀態"', 'aria-label="篩選與狀態"'],
  ["<!-- Modal 2: Tracked YouTube Channels Manager -->", "<!-- Modal 2 -->"],
  ["網上持續更新（每 12 小時）・追蹤頻道管理", "持續更新"],
  ["系統每 12 小時自動透過 YouTube RSS 追蹤以下頻道的新上傳影片與 Shorts 動態，自動辨識中英文英雄、裝備與海克斯強化並按英雄定位分配至戰士 / 法師 / 刺客 / 射手 / 坦克 / 輔助（亦支援 GitHub Actions 每 12 小時自動同步）。",
   "套路資料持續更新，按英雄定位分配至戰士 / 法師 / 刺客 / 射手 / 坦克 / 輔助。"],
  ["新增追蹤 YouTube 頻道（輸入頻道網址或 @Handle）", "新增"],
  ['placeholder="例如：https://www.youtube.com/@寧靜的小貓咪 或 @頻道名稱"', 'placeholder=""'],
  // no GitHub submission / repo links; Copy-to-Discord stays
  [/[ \t]*<button id="submit-github"[\s\S]*?<\/button>\n/, ""],
  ["冇 GitHub 帳號可以用 copy 去 Discord 投稿。", "用 Copy 去 Discord 投稿就得。"],
  [/[ \t]*<div><b>步驟 1：<\/b>[\s\S]*?<\/div>\n/, ""],
  // submission modal: generic link wording
  ["用戶投稿：YouTube / Shorts / IG Reels 非主流出裝", "用戶投稿：非主流出裝"],
  ['placeholder="貼影片 link（youtube.com / youtu.be / instagram.com）"',
   'placeholder="貼出裝 link"'],
  // footer attribution
  ["<span>外部數據來源：Hexdata（真實對戰統計）</span>\n        <span>·</span>\n        <span>裝備與頭像來自 Riot Data Dragon</span>",
   "<span>真實對戰統計 · ARAM: Mayhem</span>"],
]);

// 2026-12-25 copy refresh: legend/augments/submit wording changed upstream,
// so the exact-match pairs above no longer hit; cover the new wording.
index = replaceAll(index, [
  ["已從原片遊戲畫面辨識出 n 件裝備（≥4 件），數字越大越完整", "已從實戰遊戲畫面辨識出 n 件裝備（≥4 件），數字越大越完整"],
  ["已辨識出 1–3 件核心裝備，其餘欄位請參考原片", "已辨識出 1–3 件核心裝備"],
  ["尚未經畫面裝備核實，建議點擊原片確認細節", "尚未經畫面裝備核實"],
  ["原片畫面過於模糊或遮擋，暫無法自動讀取裝備", "畫面過於模糊或遮擋，暫無法自動讀取裝備"],
  ["合輯影片附有分段時間，點擊連結可直接跳轉；英雄頁的「稜彩 / 黃金 / 白銀海克斯」為 Hexdata 實戰統計數據。",
   "英雄頁的「稜彩 / 黃金 / 白銀海克斯」為實戰統計數據。"],
  ["收錄全部 235 個海克斯真實數據（來源：Hexdata Patch 16.24），按實戰出場率與 HexScore 整理通用出裝、本站示範與推薦英雄。",
   "收錄全部 235 個海克斯真實數據（Patch 16.24），按實戰出場率與綜合評分整理通用出裝、本站示範與推薦英雄。"],
  ["沒有 GitHub 帳號也可直接複製格式到 Discord 投稿。", "也可直接複製格式到 Discord 投稿。"],
]);
fs.writeFileSync(indexPath, index);

const appPath = path.join(outDir, "app.js");
let app = fs.readFileSync(appPath, "utf8");
app = replaceAll(app, [
  // overlay info hidden: badge/remark show no overlay label and no X/6 count
  ['if (method.includes("overlay")) return "overlay";',
   'if (method.includes("table")) return "table";'],
  [`    const prefix = kind === "overlay" ? "overlay出裝表" : kind === "screenshot" ? "截圖" : "HUD";
    const cls = kind === "overlay" ? "overlay-badge" : "partial-badge";
    const label = kind === "overlay" ? \`overlay部分 \${n}/6\` : \`部分Verified \${n}/6\`;
    return \`<span class="\${cls} \${extraClass}" title="\${prefix} 認到 \${n}/6 格裝備，未齊，未認到嘅格留空唔估">\${label}</span>\`;`,
   `    const prefix = kind === "screenshot" ? "截圖" : "HUD";
    const cls = kind === "table" ? "table-badge" : "partial-badge";
    const label = kind === "table" ? "部分Verified" : \`部分Verified \${n}/6\`;
    const title = kind === "table" ? "部分Verified：未齊，未認到嘅格留空唔估" : \`\${prefix} 認到 \${n}/6 格裝備，未齊，未認到嘅格留空唔估\`;
    return \`<span class="\${cls} \${extraClass}" title="\${title}">\${label}</span>\`;`],
  [`    if (kind === "overlay") {
      const label = n >= 6 ? "✓ overlay出裝表 6/6" : \`overlay出裝表 \${n}/6\`;
      const title =
        n >= 6
          ? "overlay 出裝表證據（非實戰 HUD）：作者推薦配置 6/6 格"
          : \`overlay 出裝表證據（非實戰 HUD）：認到 \${n}/6 格，未認到嘅格留空唔估\`;
      return \`<span class="overlay-badge \${extraClass}" title="\${title}">\${label}</span>\`;
    }`,
   `    if (kind === "table") {
      return \`<span class="table-badge \${extraClass}" title="已Verified：推薦配置，未認到嘅格留空唔估">✓ 已Verified</span>\`;
    }`],
  [`    const n = recognizedSlotCount(build);
    if (n < 6) {
      const label = n >= 4 ? \`已Verified \${n}/6\` : \`部分Verified \${n}/6\`;`,
   `    const n = recognizedSlotCount(build);
    if (evidenceSourceKind(build) === "table") {
      if (n < 6) return \`<div class="estimate-box"><div class="estimate-head"><span class="estimate-badge">\${n >= 4 ? "已Verified" : "部分Verified"}</span><span>下面只顯示認到嘅裝備；未認到嘅格留空唔估，唔係完整六神裝。</span></div></div>\`;
      return "";
    }
    if (n < 6) {
      const label = n >= 4 ? \`已Verified \${n}/6\` : \`部分Verified \${n}/6\`;`],
  ["opgg-header-overlay", "opgg-header-shade"],
  ["video-play-overlay", "video-play-shade"],
  ["generic support overlay builds", "generic support builds"],
  // no GitHub submission handler / references; Copy-to-Discord stays
  [/[ \t]*document\.getElementById\("submit-github"\)\.addEventListener\("click", \(\) => \{[\s\S]*?\n    \}\);\n/, ""],
  ["hosted on GitHub Pages / Google Sites without Express API", "hosted statically without Express API"],
  ["Static GitHub Pages", "Static hosting"],
  ["for GitHub Pages / Google Sites static hosting", "for static hosting"],
  ["建議使用 GitHub Pages 部署", "建議使用靜態部署"],
  ["skip noisy 404 probe on GitHub Pages", "skip noisy 404 probe on static hosting"],
  ["Prefilled GitHub Issue\n  // (label 投稿待核實) or copy text for Discord.", "Copy text for Discord."],
  ['const isKnownStaticHost = /\\.github\\.io$/i.test(window.location.hostname) || window.location.protocol === "file:";',
   'const isKnownStaticHost = window.location.protocol === "file:" || !/^(localhost|127\\.0\\.0\\.1)$/.test(window.location.hostname);'],
  // identifiers / data paths
  ["./data/hexdata-augments.json", "./data/realdata-augments.json"],
  ["state.hexdata", "state.realData"],
  ["hexdata: null, // external Hexdata augment stats", "realData: null, // real-match augment stats"],
  [".hexdataId", ".dataId"],
  ["augmentHexdataId", "augmentDataId"],
  ["hexScore", "rating"],
  ["HexScore", "綜合評分"],
  ["checkedVideoIds", "checkedIds"],
  ["evidenceSourceKind", "evidenceKind"],
  ["WRONG_SOURCE_BUILDS", "WRONG_REF_BUILDS"],
  ["wrong-source-box", "wrong-ref-box"],
  ["source-video-card", "build-media-card"],
  ["source-video-meta", "build-media-meta"],
  ["sourceMeta", "draftMeta"],
  ["ev.sourceNote", "ev.note"],
  [".source?.publishedAt", ".publishedAt"],
  [".source?.videoId", ".videoId"],
  [".source.videoId", ".videoId"],
  [".source?.creator", ".creator"],
  [".source?.platform", ".platform"],
  ["const src = activeBuild.source || {};", "const src = activeBuild || {};"],
  ["d.source", "d.meta"],
  // badge / remark wording
  ["只作 YouTube 參考", "只作參考"],
  ["機制 reference：來源片主角係弗拉迪米爾，唔係李星", "機制 reference：主角係弗拉迪米爾，唔係李星"],
  ["來源待核實：來源片係 AP 狗熊，冇嘉文四世輔助證據", "待核實：係 AP 狗熊，冇嘉文四世輔助證據"],
  ["機制 reference：來源片冇墨菲特", "機制 reference：冇墨菲特證據"],
  ["機制 reference：來源係通用模式教學，冇雷茲出裝證據", "機制 reference：通用模式教學，冇雷茲出裝證據"],
  ["召喚峽谷參考：來源係召喚峽谷攻略，唔係海克斯大亂鬥", "召喚峽谷參考：召喚峽谷攻略，唔係海克斯大亂鬥"],
  ["唔係影片確認實裝，請以原片為準", "唔係已確認實裝"],
  // champion grid / search / counters
  ["${catBuilds.length} 影片套路", "${catBuilds.length} 套路"],
  ["`${vCount} 套影片記錄`", "`${vCount} 套記錄`"],
  ["${vCount} 影片套路", "${vCount} 套路"],
  // uncertain-video cards (feed is empty in this edition; wording generic anyway)
  ["未肯定出裝影片（", "未肯定出裝（"],
  ["部）</span>", "套）</span>"],
  ["只顯示認到嘅資訊，請 refer YouTube 原片", "只顯示認到嘅資訊"],
  ["請 refer 原片", "唔顯示估算裝備"],
  ["Refer YouTube 原片", "查看"],
  ["來自 @${escapeHtml(video.channelName)} 實戰片", "實戰記錄"],
  ["睇原片 ↗", "查看 ↗"],
  ["僅顯示影片明確提及之海克斯強化", "僅顯示明確提及之海克斯強化"],
  // empty-champion panel: no external video search
  [/const ytSearchUrl = `https:\/\/www\.youtube\.com[^`]*`;\n/, ""],
  ["下方已列出追蹤頻道抓取到的實戰影片，可直接觀看原片參考！", "下方已列出相關記錄，可作參考。"],
  ["你可以直接去 YouTube 搜尋最新實戰影片，或貼上連結手動整理收錄！", "歡迎投稿你嘅套路，核實後收錄。"],
  [/[ \t]*<a class="btn btn-sm" href="\$\{escapeHtml\(ytSearchUrl\)\}"[\s\S]*?<\/a>\n/, ""],
  ["+ 貼上影片連結新增", "+ 投稿新增"],
  ["+ 匯入 ${escapeHtml(champ.name)} 新影片套路", "+ 投稿 ${escapeHtml(champ.name)} 新套路"],
  // build tabs / stage source card
  ['<span>${b.isTemplate ? "通用推薦" : `@${escapeHtml(b.creator || "YouTuber")}`}</span>',
   '<span>${b.isTemplate ? "通用推薦" : "本站套路"}</span>'],
  ["影片證據欄", "證據欄"],
  ["來源備註", "證據備註"],
  ["原片未提及", "未有記錄"],
  ["已按常規出裝邏輯排序（原片裝備格次序可能不同）· ", "已按常規出裝邏輯排序 · "],
  ["邪道套路機制解析 &amp; 實戰影片來源", "邪道套路機制解析"],
  ["Mechanics &amp; Creator Reel", "Mechanics"],
  ['<span>創作者：<a href="${escapeHtml(safeExternalUrl(src.creatorUrl || src.videoUrl))}" target="_blank" rel="noopener noreferrer">@${escapeHtml(src.creator || "YouTuber")}</a> ${buildBadgeHtml(activeBuild)}</span>',
   '<span>本站收錄 ${buildBadgeHtml(activeBuild)}</span>'],
  ['aria-label="播放原片"', 'aria-label="播放"'],
  ["▶ 站內播放原片", "▶ 播放"],
  ['${activeBuild.isTemplate ? "於 YouTube 搜尋此英雄套路 ↗" : `前往 ${escapeHtml(src.platform || "YouTube")} 觀看 ↗`}',
   "查看 ↗"],
  [/src="https:\/\/www\.youtube-nocookie\.com\/embed\/\$\{escapeHtml\(videoId\)\}\?autoplay=1&rel=0"/,
   'src=""'],
  // tier list
  ['<div style="font-size: 0.72rem; color: var(--text-muted);">@${escapeHtml(b.creator || "YouTuber")} · ${escapeHtml(b.platform || "YouTube")}</div>',
   '<div style="font-size: 0.72rem; color: var(--text-muted);">${escapeHtml(b.archetype || b.category || "")}</div>'],
  ["<th>YouTuber / Reels 邪道流派</th>", "<th>邪道流派</th>"],
  // feed view (empty here)
  ["正在同步 YouTube 頻道最新海克斯大亂鬥影片...", "暫無最新動態。"],
  ["此篩選條件下暫無最新影片動態", "此篩選條件下暫無最新動態"],
  ["點擊下方投稿此片，或前往觀看原片。", "點擊下方投稿。"],
  ["觀看原片 ↗", "查看 ↗"],
  ["投稿此片", "投稿"],
  // real-data (formerly Hexdata) labels and links
  [/[ \t]*<a href="\$\{escapeHtml\(hex\.url\)\}"[^>]*>Hexdata ↗<\/a>\n/, ""],
  ["外部實戰數據（Hexdata Patch", "實戰真實數據（Patch"],
  ["，按 綜合評分 排序。", "，按綜合評分排序。"],
  ["Hexdata評分", "評分"],
  [/ · <a href="\$\{escapeHtml\(hex\.url\)\}"[^>]*>Hexdata原頁 ↗<\/a>/g, ""],
  ["上面係本站AI認圖核實出裝；呢度係外部主流實戰統計。來源：Hexdata Patch",
   "上面係本站AI認圖核實出裝；呢度係主流實戰統計（Patch"],
  ["（Hexdata Patch", "（Patch"],
  [/ · <a href="\$\{escapeHtml\(b\.augmentUrl\)\}"[^>]*>Hexdata原頁 ↗<\/a>/g, ""],
  ["未有真實數據出裝（來源俾唔到最少3件），唔估。", "未有真實數據出裝（數據不足最少3件），唔估。"],
  ["未有真實數據出裝（來源俾唔到最少3件），唔估、唔AI砌。", "未有真實數據出裝（數據不足最少3件），唔估、唔AI砌。"],
  ["。來源：Hexdata Patch", "（Patch"],
  ["。來源：Hexdata 實戰數據 Patch", "（Patch"],
  ["推薦英雄（外部數據：Hexdata）", "推薦英雄（真實數據）"],
  ["Hexdata 評分", "評分"],
  [/\$\{hex \? `<div class="aug-best-note">外部數據：<a href="\$\{escapeHtml\(hex\.url\)\}"[^`]*` : ""\}/,
   '${hex ? `<div class="aug-best-note">真實數據（Patch ${escapeHtml(state.realData.patch||"")} · ${escapeHtml(state.realData.dataDate||"")}）：評分／勝率／推薦英雄</div>` : ""}'],
  ["載入外部數據中…", "載入真實數據中…"],
  ["未有已核實出裝 — 只有影片提及，唔估裝備，撳下面原片自己睇。",
   "未有已核實出裝，唔估裝備。"],
  ["其他夾呢個海克斯嘅出裝／影片", "其他夾呢個海克斯嘅出裝"],
  ["只影片提及，未入庫核實", "未入庫核實"],
  ["只影片提及。", "未入庫核實。"],
  ["badge: `@${v.channelName} 實戰片`", 'badge: "實戰記錄"'],
  // import / parse / save (dead UI paths kept generic)
  ["請從下方手動點擊影片實際出裝（最多 6 件）", "請從下方手動點擊實際出裝（最多 6 件）"],
  ["請從下方點擊加入影片實際使用的海克斯強化（最多 4 個）", "請從下方點擊加入實際使用的海克斯強化（最多 4 個）"],
  [/[ \t]*url\.match\(\/youtu\\\.be\\\/\(\[a-zA-Z0-9_-\]\{11\}\)\/\) \|\|\n/, ""],
  [/let platform = \/instagram\\\.com\/i\.test\(url\)[\s\S]*?: "YouTube";/,
   'let platform = "投稿";'],
  ['let creator = "社群創作者";', 'let creator = "投稿者";'],
  ['let thumbnail = videoId ? `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg` : "";',
   'let thumbnail = "";'],
  ['archetype: "實戰影片套路（請核對下方裝備）"', 'archetype: "實戰套路（請核對下方裝備）"'],
  ["mechanics: (extraNotes || videoTitle || `來自 ${creator} 的海克斯大亂鬥套路`).trim(),",
   "mechanics: (extraNotes || videoTitle || `海克斯大亂鬥套路`).trim(),"],
  ["      source: {\n        platform,", "      meta: {\n        platform,"],
  ['showToast("請先貼上 YouTube / Shorts / IG Reels 影片連結")', 'showToast("請先貼上出裝連結")'],
  ['const creator = els.importCreatorInput.value.trim() || state.draft.draftMeta?.creator || "社群創作者";',
   'const creator = els.importCreatorInput.value.trim() || state.draft.draftMeta?.creator || "投稿者";'],
  ['tags: [creator, `${category}${champ ? champ.name : ""}`, state.draft.draftMeta?.platform || "YouTube/Reels"].filter(Boolean),',
   'tags: [`${category}${champ ? champ.name : ""}`].filter(Boolean),'],
  ["      source: {\n        ...(state.draft.draftMeta || {}),", "      meta: {\n        ...(state.draft.draftMeta || {}),"],
  // channels manager / sync toasts
  ["尚未追蹤任何頻道。", "暫無記錄。"],
  ["每12小時 RSS 追蹤中", "持續更新中"],
  ["GitHub Actions 每12小時同步", "持續更新"],
  ["自動匯入新套路", "自動匯入"],
  ['els.syncStatusLabel.textContent = "正在同步 YouTube 最新套路...";',
   'els.syncStatusLabel.textContent = "正在載入最新套路...";'],
  ["showToast(`已載入最新雲端資料（共 ${state.channelFeed.length} 部頻道影片，GitHub Actions 每 12 小時自動更新）`);",
   "showToast(`已載入最新資料（共 ${state.builds.length} 套套路）`);"],
  ["showToast(`網上同步完成！共追蹤 ${state.channelFeed.length} 部最新影片${extra}`);",
   "showToast(`同步完成！共 ${state.builds.length} 套套路${extra}`);"],
  ['showToast("請輸入 YouTube 頻道網址或 @Handle");', 'showToast("請輸入網址");'],
  ['showToast("靜態網頁模式下，請於專案 server/seedData.js 加入頻道，GitHub Actions 會每 12 小時自動追蹤！");',
   'showToast("靜態網頁模式下唔支援呢個操作。");'],
  ["showToast(`已追蹤頻道【${data.channel.name}】並完成同步！`);",
   "showToast(`已完成同步！`);"],
  ['showToast(`無法新增頻道：${err.message}`);', 'showToast(`無法新增：${err.message}`);'],
  // copy-build text: no source line
  [/\\n來源：@[^`]*?(?=`;)/, ""],
  // submission validation: any http(s) link, no named platforms
  ['const ALLOWED = ["youtube.com", "youtu.be", "instagram.com"];\n', ""],
  ['if (!raw) { msgEl.textContent = "請先貼影片 link。"; return null; }',
   'if (!raw) { msgEl.textContent = "請先貼出裝 link。"; return null; }'],
  ["const host = u.hostname.replace(/^www\\./, \"\").replace(/^m\\./, \"\");\n      if (!ALLOWED.includes(host)) {",
   'if (!["http:", "https:"].includes(u.protocol)) {'],
  ['msgEl.textContent = "只接受 YouTube / Shorts / IG Reels link（youtube.com、youtu.be、instagram.com）。";',
   'msgEl.textContent = "只接受 http / https link。";'],
  ['"## 影片 link"', '"## 出裝 link"'],
  ["`[HEXTEC 投稿待核實]\\n影片：${v.url}", "`[HEXTEC 投稿待核實]\\n連結：${v.url}"],
  [/[ \t]*\.replace\(\/\^https:[^\n]*ytimg[^\n]*\n/, ";\n"],
  [/const ytSearchUrl = [^;]+;\n/, ""],
  ["Creator Feed View (網上追蹤頻道最新動態 — 每 12 小時自動更新)", "Feed View"],
  ['"新增頻道失敗"', '"新增失敗"'],
  ['showToast("已移除追蹤頻道");', 'showToast("已移除");'],
  // comments mentioning the stripped sources
  [/\/\/[^\n]*(?:YouTube|Hexdata)[^\n]*\n/g, ""],
  [/\/\*[^*]*(?:YouTube|Hexdata)[\s\S]*?\*\//g, ""],
]);

// 2026-12-25 copy refresh: badge/remark wording changed upstream.
app = replaceAll(app, [
  [`    const prefix = kind === "overlay" ? "overlay出裝表" : kind === "screenshot" ? "截圖" : "HUD";
    const cls = kind === "overlay" ? "overlay-badge" : "partial-badge";
    const label = kind === "overlay" ? \`overlay部分 \${n}/6\` : \`部分Verified \${n}/6\`;
    return \`<span class="\${cls} \${extraClass}" title="\${prefix} 已辨識 \${n}/6 件裝備，其餘欄位請參考原片">\${label}</span>\`;`,
   `    const prefix = kind === "screenshot" ? "截圖" : "HUD";
    const cls = kind === "table" ? "table-badge" : "partial-badge";
    const label = kind === "table" ? "部分Verified" : \`部分Verified \${n}/6\`;
    const title = kind === "table" ? "部分Verified：未齊，未認到嘅格留空唔估" : \`\${prefix} 已辨識 \${n}/6 件裝備，未齊，未認到嘅格留空唔估\`;
    return \`<span class="\${cls} \${extraClass}" title="\${title}">\${label}</span>\`;`],
  [`    if (kind === "overlay") {
      const label = n >= 6 ? "✓ overlay出裝表 6/6" : \`overlay出裝表 \${n}/6\`;
      const title =
        n >= 6
          ? "創作者於影片中附上的推薦出裝表（6/6 件）"
          : \`創作者出裝表已辨識 \${n}/6 件裝備，其餘欄位請參考原片\`;
      return \`<span class="overlay-badge \${extraClass}" title="\${title}">\${label}</span>\`;
    }`,
   `    if (kind === "table") {
      return \`<span class="table-badge \${extraClass}" title="已Verified：推薦配置，未認到嘅格留空唔估">✓ 已Verified</span>\`;
    }`],
  ["其餘欄位請參考原片", ""],
  ["尚未經遊戲畫面核實裝備，建議點擊原片確認", "尚未經遊戲畫面核實裝備"],
  ["機制參考：來源片主角為弗拉迪米爾", "機制參考：主角為弗拉迪米爾"],
  ["來源待核實：來源片為 AP 弗力貝爾", "待核實：為 AP 弗力貝爾"],
  ["機制參考：來源片未包含墨菲特", "機制參考：未包含墨菲特"],
  ["機制參考：來源為通用模式教學", "機制參考：通用模式教學"],
  ["召喚峽谷參考：來源為召喚峽谷攻略，非海克斯大亂鬥", "召喚峽谷參考：召喚峽谷攻略，非海克斯大亂鬥"],
  ["，下方配置僅供參考，請以原片為準。", "，下方配置僅供參考。"],
  ["完整六神裝請參考原片。", "未認到嘅格留空唔估。"],
  ["原片畫面模糊或遮擋，暫無法自動讀取裝備", "畫面模糊或遮擋，暫無法自動讀取裝備"],
  ["· 來源：Hexdata Patch", "· 真實數據 Patch"],
  ["詳見原片", "詳見實戰畫面"],
  [`              if (kind === "overlay") {
                badgeText = nSlots >= 6 ? "✓ overlay出裝表 6/6" : \`overlay出裝表 \${nSlots}/6\`;`,
   `              if (kind === "table") {
                badgeText = isVer ? "✓ 已Verified" : "部分Verified";`],
  ['const creatorStr = b.creator ? `創作者：@${b.source.creator}` : "HEXTEC 出裝圖鑑";',
   'const creatorStr = "HEXTEC 出裝圖鑑";'],
]);
fs.writeFileSync(appPath, app);

const stylesPath = path.join(outDir, "styles.css");
if (fs.existsSync(stylesPath)) {
  let styles = fs.readFileSync(stylesPath, "utf8");
  styles = replaceAll(styles, [
    ["opgg-header-overlay", "opgg-header-shade"],
    ["video-play-overlay", "video-play-shade"],
    ["overlay-badge", "table-badge"],
    ["Static GitHub Pages mode", "Static hosting mode"],
    ["Distinct visual badge for Overlay Build Table evidence (non-HUD)", "Distinct visual badge for build-table evidence"],
    ["wrong-source-box", "wrong-ref-box"],
    ["source-video-card", "build-media-card"],
    ["source-video-meta", "build-media-meta"],
    [/\/\*[^*]*(?:YouTube|Hexdata)[\s\S]*?\*\//g, ""],
  ]);
  fs.writeFileSync(stylesPath, styles);
}

// ---- verification: nothing source-identifying may survive
const forbidden = [
  /youtube/i, /youtu\.be/i, /ytimg/i, /hexdata/i,
  /github/i, /insanmini/i, /overlay/i,
  /來源/, /原片/, /頻道/, /創作者/,
  /aramgg/i, /lazyelo/i, /weaponofdestinygame/i,
  ...[...creatorNames].map(
    (n) => new RegExp(n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
  ),
];
const failures = [];
(function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(p);
    else if (/\.(html|js|css|json)$/.test(entry.name)) {
      const text = fs.readFileSync(p, "utf8");
      for (const re of forbidden) {
        const m = text.match(re);
        if (m) failures.push(`${path.relative(outDir, p)}: ${re} -> ${m[0]}`);
      }
    }
  }
})(outDir);
{
  const distBootstrap = readJson(bootstrapPath);
  for (const b of distBootstrap.builds || []) {
    if (!String(b.hudEvidence?.method || "").includes("table")) continue;
    const text = [b.title, b.archetype, b.mechanics, b.hudEvidence?.note]
      .filter(Boolean).join(" ");
    if (/\d\/6/.test(text)) failures.push(`bootstrap.json: table build ${b.id} still shows X/6`);
  }
}
if (failures.length) {
  console.error("Cloudflare public build FAILED source check:");
  for (const f of failures) console.error("  " + f);
  process.exit(1);
}
console.log(
  `Cloudflare public build OK -> ${outDir} ` +
  `(${(bootstrap.builds || []).length} builds, sources/github/overlay stripped)`
);
