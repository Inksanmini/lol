#!/usr/bin/env node
/*
 * Build the Cloudflare public edition of HEXTEC.
 *
 * Owner decision (2026-12-23): the GitHub repo / GitHub Pages edition keeps
 * full provenance (video creators, video links, external stats attribution)
 * for verification and automation. The Cloudflare public edition
 * (hextec.pages.dev) must not show any of those sources: no creator names,
 * no video/channel links or thumbnails, no external-stats name/links, no
 * GitHub submission button or reference, and no "overlay" term or X/6 count
 * for recommendation-table builds. The GitHub/main edition keeps everything.
 *
 * Evidence is labelled neutrally instead of hidden: builds recognised from
 * gameplay screenshots are 「實戰截圖」, builds recognised from a
 * recommendation table are 「攻略推薦表」 (no X/6 count), and builds with
 * no recognition evidence are 「未核實參考」.
 *
 * Data files are transformed by schema allowlist: each object type lists
 * the fields that may be served, everything else (source, channels,
 * creator, urls, and any future unknown field) is dropped by default, so
 * new upstream fields/copy cannot break the deploy. Allowed text passes
 * through except a small safety net (forbidden-domain URLs, creator names,
 * and the bare youtube/github/hexdata/overlay tokens). index.html / app.js /
 * styles.css keep their targeted transforms; a transform that no longer
 * matches is a no-op, and final verification fails only on true source
 * leaks, not on generic words （來源/原片/頻道/創作者/影片…) in neutral copy.
 *
 * Usage: node scripts/build_cloudflare_public.js [srcDir=public] [outDir=dist-cloudflare]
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

// ---- collect creator names that must not survive (from the unstripped data)
// Only used by the text safety net + verification; the allowlist below drops
// the fields that carry them, so this is defence in depth for allowed text.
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
for (const v of bootstrap.channelFeed || []) {
  if (v.channelName) creatorNames.add(v.channelName);
}
creatorNames.delete("用戶提供");
const creatorNamesSorted = [...creatorNames]
  .filter((n) => typeof n === "string" && n.length >= 2)
  .sort((a, b) => b.length - a.length);

// ---- small text safety net for allowed text fields.
// Unknown copy passes through untouched; only true source identifiers are
// neutralised: forbidden-domain URLs, creator names, and the bare
// youtube/github/hexdata/overlay tokens (overlay -> 攻略推薦表).
const FORBIDDEN_URL =
  /https?:\/\/[^\s"'<>`]*(?:youtube\.com|youtu\.be|ytimg\.com|hexdata|github\.com|githubusercontent\.com|insanmini)[^\s"'<>`]*/gi;
function scrubText(value) {
  if (typeof value !== "string") return undefined;
  let out = value.replace(FORBIDDEN_URL, "");
  for (const name of creatorNamesSorted) out = out.split(name).join("玩家");
  out = out
    .replace(/overlay\s*出裝表/gi, "攻略推薦表")
    .replace(/overlay/gi, "攻略推薦表")
    .replace(/hexscore/gi, "綜合評分")
    .replace(/hexdata/gi, "真實數據")
    .replace(/youtuber/gi, "")
    .replace(/youtube/gi, "")
    .replace(/youtu\.be|ytimg/gi, "")
    .replace(/github/gi, "")
    .replace(/insanmini/gi, "")
    .replace(/（\s*）|\(\s*\)/g, "")
    .replace(/[ \t]{2,}/g, " ")
    .replace(/\s+([，。；：、）])/g, "$1")
    .replace(/（\s+/g, "（")
    .replace(/\s+）/g, "）")
    .trim();
  return out;
}
// Recommendation-table builds show no X/6 count anywhere in served text.
function stripTableCounts(value) {
  if (typeof value === "string") {
    return value
      .replace(/\d+\/6/g, "")
      .replace(/（\s*）|\(\s*\)/g, "")
      .replace(/[ \t]{2,}/g, " ")
      .replace(/\s+([，。；：、）])/g, "$1")
      .replace(/（\s+/g, "（")
      .replace(/\s+）/g, "）")
      .trim();
  }
  if (Array.isArray(value)) return value.map(stripTableCounts);
  if (value && typeof value === "object") {
    const out = {};
    for (const [k, v] of Object.entries(value)) {
      out[k] =
        k === "id" || k === "evidenceKind" || k === "evidenceLabel" || k === "method"
          ? v
          : stripTableCounts(v);
    }
    return out;
  }
  return value;
}

// ---- allowlist helpers: pick(obj, [[outKey, srcKey, transform], ...])
// Fields not listed are dropped; a transform returning undefined omits the
// field. This is the whole data policy: add a field here to serve it.
const isObj = (v) => Boolean(v) && typeof v === "object" && !Array.isArray(v);
function pick(obj, entries) {
  if (!isObj(obj)) return undefined;
  const out = {};
  for (const [outKey, srcKey, fn] of entries) {
    if (!(srcKey in obj)) continue;
    const v = fn ? fn(obj[srcKey], obj) : obj[srcKey];
    if (v !== undefined) out[outKey] = v;
  }
  return out;
}
const F = (key, fn) => [key, key, fn];
const R = (outKey, srcKey, fn) => [outKey, srcKey, fn];
const text = (v) => scrubText(v);
const rawString = (v) => (typeof v === "string" ? v : undefined);
const num = (v) =>
  v === null || (typeof v === "number" && Number.isFinite(v)) ? v : undefined;
const bool = (v) => (typeof v === "boolean" ? v : undefined);
const scalar = (v) =>
  v === null || ["string", "number", "boolean"].includes(typeof v) ? v : undefined;
const textList = (v) =>
  Array.isArray(v) ? v.map(text).filter((t) => t !== undefined && t !== "") : undefined;
const stringList = (v) =>
  Array.isArray(v) ? v.filter((t) => typeof t === "string") : undefined;
const listOf = (fn) => (v) =>
  Array.isArray(v) ? v.map(fn).filter((t) => t !== undefined) : undefined;
const mapOf = (fn) => (v) => {
  if (!isObj(v)) return undefined;
  const out = {};
  for (const [k, val] of Object.entries(v)) {
    const t = fn(val, k);
    if (t !== undefined) out[k] = t;
  }
  return out;
};

// ---- bootstrap.json allowlist
const transformChampion = (c) =>
  pick(c, [
    F("id", rawString), F("key", scalar), F("name", text), F("nameEn", text),
    F("title", text), F("titleEn", text), F("tags", stringList),
    F("primaryCategory", text), F("baseCategories", stringList),
    F("avatar", text), F("splash", text), F("aliases", textList),
  ]);
const transformItem = (it) =>
  pick(it, [
    F("id", scalar), F("name", text), F("plaintext", text),
    F("description", text), F("gold", num), F("tags", stringList),
    F("into", stringList), F("icon", text), F("aliases", textList),
  ]);
const transformAugment = (a) =>
  pick(a, [
    F("id", rawString), F("numId", num), F("name", text), F("rarity", rawString),
    F("icon", text), F("description", text), F("aliases", textList),
  ]);
const transformBuildAugment = (a) =>
  pick(a, [
    F("id", rawString), F("priority", text), F("rate", scalar),
    F("synergy", text), F("evidence", text), F("name", text),
  ]);
const transformSituational = (entry) =>
  typeof entry === "string"
    ? entry
    : pick(entry, [F("id", scalar), F("note", text)]);
const transformSlot = (slot) =>
  pick(slot, [
    F("id", scalar), F("score", scalar), F("margin", scalar),
    F("timestampSec", num), F("note", text),
  ]);

// Evidence kind is derived from the upstream recognition method, then the
// method itself is replaced by the neutral code the public app keys on.
function deriveEvidenceKind(build) {
  const method = String(build?.hudEvidence?.method || "").toLowerCase();
  if (/overlay|build-table/.test(method)) return "table";
  if (/hud|scoreboard|bottom|screenshot|postgame/.test(method)) return "hud";
  return "unverified";
}
const EVIDENCE_LABELS = {
  table: "攻略推薦表",
  hud: "實戰截圖",
  unverified: "未核實參考",
};

function transformBuild(b) {
  if (!isObj(b)) return undefined;
  const evidenceKind = deriveEvidenceKind(b);
  const out = pick(b, [
    F("id", (v) =>
      typeof v === "string"
        ? scrubText(v.replace(/-overlay(?=-|$)/g, "-table"))
        : undefined),
    F("championId", rawString), F("category", text), F("tier", scalar),
    F("title", text), F("archetype", text), F("patch", text),
    F("featured", bool),
    F("tags", (v) => {
      const tags = textList(v);
      return tags
        ? [...new Set(tags.filter((t) => t !== "玩家"))]
        : undefined;
    }),
    F("summoners", stringList), F("skillPriority", stringList),
    F("items", (items) =>
      pick(items, [
        F("starter", stringList),
        F("boots", (v) => (v === null ? null : rawString(v))),
        F("core", stringList),
        F("situational", listOf(transformSituational)),
      ])),
    F("augments", listOf(transformBuildAugment)),
    F("mechanics", text), F("skillOrder", text),
    F("evidence", (ev) =>
      pick(ev, [
        F("class", text), F("stats", text), F("gameplay", text),
        F("items", text), F("augments", text),
        R("note", "sourceNote", text), F("note", text),
      ])),
    F("autoSynced", bool), F("verifiedExplicitItems", bool),
    F("explicitItemIds", stringList), F("completeness", text),
    F("hudEvidence", (ev) =>
      pick(ev, [
        F("method", () => evidenceKind),
        F("timestampSec", num), F("note", text),
        F("slots", listOf(transformSlot)),
      ])),
    F("updatedAt", rawString), F("last_verified", rawString), F("generic", bool),
  ]);
  // The one source-derived field kept: publish date (no creator/url/title).
  if (typeof b.source?.publishedAt === "string" && b.source.publishedAt) {
    out.publishedAt = b.source.publishedAt;
  }
  out.evidenceKind = evidenceKind;
  out.evidenceLabel = EVIDENCE_LABELS[evidenceKind];
  return evidenceKind === "table" ? stripTableCounts(out) : out;
}

const publicBootstrap =
  pick(bootstrap, [
    F("version", text), F("seasonPatch", text),
    F("champions", listOf(transformChampion)),
    F("items", mapOf(transformItem)),
    F("augments", listOf(transformAugment)),
    F("builds", listOf(transformBuild)),
    // channels / channelFeed are never served in this edition.
    F("lastGlobalSyncAt", rawString),
    F("autoSyncIntervalMinutes", num),
    F("augmentAliases", (v) => {
      if (!isObj(v)) return undefined;
      const out = {};
      for (const [k, val] of Object.entries(v)) {
        if (typeof val === "string") out[scrubText(k)] = val;
      }
      return out;
    }),
  ]) || {};
publicBootstrap.champions = publicBootstrap.champions || [];
publicBootstrap.items = publicBootstrap.items || {};
publicBootstrap.augments = publicBootstrap.augments || [];
publicBootstrap.builds = publicBootstrap.builds || [];
publicBootstrap.channels = [];
publicBootstrap.channelFeed = [];
writeJson(bootstrapPath, publicBootstrap);

// ---- hexdata-augments.json -> realdata-augments.json allowlist
// Attribution (source/sourceUrl/fetchedAt/url/augmentUrl) is dropped by
// omission; hexdataId/hexScore are renamed to dataId/rating.
const transformRealItemStat = (x) =>
  pick(x, [
    F("itemId", scalar), F("name", text), F("games", num),
    F("pickRate", num), F("winrate", num),
  ]);
const transformCommonBuild = (cb) =>
  pick(cb, [
    F("heroKey", rawString), F("heroName", text),
    R("rating", "hexScore", num), F("samples", num), F("games", num),
    F("winrate", num), F("items", listOf(transformRealItemStat)),
    F("boots", transformRealItemStat),
  ]);
const transformRealAugment = (a) =>
  pick(a, [
    R("dataId", "hexdataId", scalar), F("slug", text), F("nameZh", text),
    F("score", num), F("winrate", num), F("pickrate", num),
    F("samples", num), F("heroCount", num),
    F("topHeroes", listOf((h) =>
      pick(h, [
        F("heroKey", rawString), F("nameZh", text),
        R("rating", "hexScore", num), F("winrate", num),
        F("samples", num), F("itemHints", textList),
      ]))),
    F("commonBuilds", listOf(transformCommonBuild)),
    F("commonBuild", transformCommonBuild),
  ]);
const transformChampionSet = (set) =>
  pick(set, [
    R("augmentDataId", "augmentHexdataId", scalar),
    F("augmentNameZh", text), R("rating", "hexScore", num),
    F("samples", num), F("games", num), F("winrate", num),
    F("items", listOf(transformRealItemStat)),
    F("boots", transformRealItemStat),
  ]);

const hexPath = path.join(outDir, "data", "hexdata-augments.json");
if (fs.existsSync(hexPath)) {
  const real =
    pick(readJson(hexPath), [
      F("patch", text), F("dataDate", rawString),
      F("augments", listOf(transformRealAugment)),
      F("championSets", mapOf(listOf(transformChampionSet))),
    ]) || {};
  real.augments = real.augments || [];
  real.championSets = real.championSets || {};
  writeJson(path.join(outDir, "data", "realdata-augments.json"), real);
  fs.rmSync(hexPath);
}

// ---- small data files: allowlist to empty/neutral shapes
const hudPath = path.join(outDir, "data", "hud-checked.json");
if (fs.existsSync(hudPath)) {
  const hud = readJson(hudPath);
  writeJson(hudPath, {
    updatedAt: typeof hud.updatedAt === "string" ? hud.updatedAt : "",
    checkedIds: [],
  });
}
const segPath = path.join(outDir, "data", "video-segments.json");
if (fs.existsSync(segPath)) writeJson(segPath, { videos: {}, gaps: {} });
const patchPath = path.join(outDir, "data", "patch-changes.json");
if (fs.existsSync(patchPath)) {
  const transformPatchEntry = (e) =>
    pick(e, [
      F("detail", text), F("id", rawString), F("kind", rawString),
      F("name", text), F("nameEn", text),
    ]);
  const patch =
    pick(readJson(patchPath), [
      F("augmentsAdded", listOf(transformPatchEntry)),
      F("augmentsChanged", listOf(transformPatchEntry)),
      F("augmentsRemoved", listOf(transformPatchEntry)),
      F("championsBuffed", stringList), F("championsNerfed", stringList),
      F("note", text), F("patch", text), F("previousPatch", text),
      F("updatedAt", rawString),
    ]) || {};
  writeJson(patchPath, patch);
}

// ---- index.html / app.js / styles.css text transforms
function replaceAll(text, pairs) {
  let out = text;
  for (const [from, to] of pairs) {
    out = typeof from === "string" ? out.split(from).join(to) : out.replace(from, () => to);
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
  // legend: recommendation-table evidence is labelled, not hidden
  [/[ \t]*<li><span class="overlay-badge">[\s\S]*?<\/li>\n/,
   '          <li><span class="table-badge">攻略推薦表</span> 裝備由攻略推薦表辨識，唔顯示格數，未認到嘅格留空唔估</li>\n'],
  ["未經 AI 認裝，只作參考，排最後，要撳原片自己確認", "未經 AI 認裝，只作參考，排最後"],
  ["完整 6 格 ≠ 已核實，睇徽章先；符文欄冇寫即係影片冇提，唔好估；合輯片有分段時間，撳連結跳去嗰段。英雄頁嘅「稜彩 / 黃金 / 白銀海克斯」欄為外部 Hexdata 實戰真實數據。",
   "完整 6 格 ≠ 已核實，睇徽章先；符文欄冇寫即係未有記錄，唔好估。英雄頁嘅「稜彩 / 黃金 / 白銀海克斯」欄為實戰真實數據。"],
  ["<span>僅顯示 YouTuber 影片套路</span>", "<span>僅顯示收錄套路</span>"],
  // augments / fated sections
  ["收錄全部 235 個海克斯真實數據（來源：Hexdata Patch 16.24），按實戰出場率與 HexScore 整理通用出裝、本站已核實示範與推薦英雄；未有數據不估算。",
   "收錄全部 235 個海克斯真實數據（Patch 16.24），按實戰出場率與綜合評分整理通用出裝、本站已核實示範與推薦英雄；未有數據不估算。"],
  ["下面係外部數據主流參考，本站實戰收錄套路另外列於英雄頁。",
   "下面係主流數據參考，本站實戰收錄套路另外列於英雄頁。"],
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
  [/[ \t]*<button[^>]*id="submit-github"[^>]*>[\s\S]*?<\/button>\n?/, ""],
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
  ["已從原片遊戲畫面辨識出 n 件裝備（≥4 件），數字越大越完整", "已從實戰截圖（遊戲畫面）辨識出 n 件裝備（≥4 件），數字越大越完整"],
  ["已辨識出 1–3 件核心裝備，其餘欄位請參考原片", "已辨識出 1–3 件核心裝備"],
  ["尚未經畫面裝備核實，建議點擊原片確認細節", "尚未經畫面裝備核實"],
  ["原片畫面過於模糊或遮擋，暫無法自動讀取裝備", "畫面過於模糊或遮擋，暫無法自動讀取裝備"],
  ["合輯影片附有分段時間，點擊連結可直接跳轉；英雄頁的「稜彩 / 黃金 / 白銀海克斯」為 Hexdata 實戰統計數據。",
   "英雄頁的「稜彩 / 黃金 / 白銀海克斯」為實戰統計數據。"],
  ["收錄全部 235 個海克斯真實數據（來源：Hexdata Patch 16.24），按實戰出場率與 HexScore 整理通用出裝、本站示範與推薦英雄。",
   "收錄全部 235 個海克斯真實數據（Patch 16.24），按實戰出場率與綜合評分整理通用出裝、本站示範與推薦英雄。"],
  ["沒有 GitHub 帳號也可直接複製格式到 Discord 投稿。", "也可直接複製格式到 Discord 投稿。"],
]);

// Legend must explain both neutral evidence labels. Inject whichever is
// missing at the legend-list anchor; no anchor (or already explained) is a
// no-op, never a failure.
{
  const legendItems = [];
  if (!index.includes("實戰截圖")) {
    legendItems.push(
      '<li><span class="verified-badge">實戰截圖</span> 已Verified／部分Verified n/6：裝備由實戰遊戲畫面（HUD／計分板）辨識，數字為認到嘅格數</li>'
    );
  }
  if (!index.includes("攻略推薦表")) {
    legendItems.push(
      '<li><span class="table-badge">攻略推薦表</span> 裝備由攻略推薦表辨識，唔顯示格數，未認到嘅格留空唔估</li>'
    );
  }
  if (legendItems.length && /<ul class="legend-list">/.test(index)) {
    index = index.replace(
      /(<ul class="legend-list">)/,
      (m) => `${m}\n          ${legendItems.join("\n          ")}`
    );
  }
}
// Small safety net for changed copy: true source identifiers only, generic
// words （來源/原片/頻道/創作者…) pass through.
index = index.replace(FORBIDDEN_URL, "");
for (const name of creatorNamesSorted) index = index.split(name).join("玩家");
index = replaceAll(index, [
  ["overlay出裝表", "攻略推薦表"],
  ["overlay-badge", "table-badge"],
  [/overlay/gi, "攻略推薦表"],
  [/hexscore/gi, "綜合評分"],
  [/hexdata/gi, "真實數據"],
  [/youtuber/gi, ""],
  [/youtube/gi, ""],
  [/youtu\.be|ytimg/gi, ""],
  [/github/gi, ""],
  [/insanmini/gi, ""],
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
  ["只列已確認資訊，完整裝備請觀看 YouTube 原片", "只列已確認資訊"],
  ["未有完整裝備清單，請觀看原片確認", "未有完整裝備清單"],
  ["前往 YouTube 原片", "查看"],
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

// Neutral evidence labels in badges/remark/canvas. Whole-function
// replacement so upstream copy wording changes inside them cannot break
// the transform; a missing/renamed function is a no-op and the token
// safety net below still neutralises overlay/counts.
function replaceFunction(text, name, replacement) {
  const re = new RegExp("  function " + name + "\\([^)]*\\) \\{[\\s\\S]*?\\n  \\}\\n");
  return text.replace(re, () => replacement);
}
app = replaceFunction(app, "evidenceKind", [
  '  function evidenceKind(build) {',
  '    if (build?.evidenceKind === "table" || build?.evidenceKind === "hud") return build.evidenceKind;',
  '    const method = String(build?.hudEvidence?.method || "").toLowerCase();',
  '    if (method.includes("table")) return "table";',
  '    return "hud";',
  '  }',
  '',
].join("\n"));
app = replaceFunction(app, "partialBadgeHtml", [
  '  function partialBadgeHtml(build, extraClass = "") {',
  '    const n = recognizedSlotCount(build);',
  '    if (evidenceKind(build) === "table") {',
  '      return `<span class="table-badge ${extraClass}" title="攻略推薦表證據：部分Verified，未齊，未認到嘅格留空唔估">攻略推薦表 · 部分Verified</span>`;',
  '    }',
  '    return `<span class="partial-badge ${extraClass}" title="實戰截圖證據：已辨識 ${n}/6 件裝備，未齊，未認到嘅格留空唔估">實戰截圖 · 部分Verified ${n}/6</span>`;',
  '  }',
  '',
].join("\n"));
app = replaceFunction(app, "verifiedBadgeHtml", [
  '  function verifiedBadgeHtml(extraClass = "", build = null) {',
  '    const n = build ? recognizedSlotCount(build) : 6;',
  '    const kind = build ? evidenceKind(build) : "hud";',
  '    if (kind === "table") {',
  '      return `<span class="table-badge ${extraClass}" title="攻略推薦表證據：已Verified，推薦配置，未認到嘅格留空唔估">✓ 攻略推薦表 · 已Verified</span>`;',
  '    }',
  '    const label = n >= 6 ? "✓ 實戰截圖 · 已Verified 6/6" : `實戰截圖 · 已Verified ${n}/6`;',
  '    const title = n >= 6',
  '      ? "實戰截圖證據：已Verified，確認完整 6/6 件裝備"',
  '      : `實戰截圖證據：已Verified，確認 ${n}/6 件裝備，未認到嘅格留空唔估`;',
  '    return `<span class="verified-badge ${extraClass}" title="${title}">${label}</span>`;',
  '  }',
  '',
].join("\n"));
app = replaceFunction(app, "buildRemarkHtml", [
  '  function buildRemarkHtml(build) {',
  '    const wrong = (typeof WRONG_REF_BUILDS !== "undefined" ? WRONG_REF_BUILDS : {})[build.id];',
  '    if (wrong) {',
  '      return `<div class="estimate-box wrong-ref-box"><div class="estimate-head"><span class="estimate-badge">${escapeHtml(wrong.split("：")[0])}</span><span>${escapeHtml(wrong)}，下方配置僅供參考。</span></div></div>`;',
  '    }',
  '    if (!isHudVerified(build) && !isPartialHud(build)) {',
  '      return `<div class="estimate-box"><div class="estimate-head"><span class="estimate-badge">未核實參考</span><span>此套路尚未經實戰截圖核實，下方配置僅供參考。</span></div></div>`;',
  '    }',
  '    const n = recognizedSlotCount(build);',
  '    if (evidenceKind(build) === "table") {',
  '      if (n < 6) return `<div class="estimate-box"><div class="estimate-head"><span class="estimate-badge">攻略推薦表 · ${n >= 4 ? "已Verified" : "部分Verified"}</span><span>攻略推薦表證據：下面只顯示認到嘅裝備；未認到嘅格留空唔估，唔係完整六神裝。</span></div></div>`;',
  '      return "";',
  '    }',
  '    if (n < 6) {',
  '      const label = n >= 4 ? `已Verified ${n}/6` : `部分Verified ${n}/6`;',
  '      return `<div class="estimate-box"><div class="estimate-head"><span class="estimate-badge">實戰截圖 · ${label}</span><span>實戰截圖證據：此套路目前顯示已確認的 ${n}/6 件核心裝備，未認到嘅格留空唔估。</span></div></div>`;',
  '    }',
  '    return "";',
  '  }',
  '',
].join("\n"));
// Copy-to-Discord canvas badge: table branch first (either upstream or
// already-transformed wording), then the remaining HUD branch.
app = app.replace(
  /if \(kind === "(?:overlay|table)"\) \{\s*badgeText = [^;]+;/,
  () => 'if (kind === "table") {\n                badgeText = isVer ? "✓ 攻略推薦表 · 已Verified" : "攻略推薦表 · 部分Verified";'
);
app = app.replace(
  /badgeText = nSlots >= 6 \? [^;]+;/,
  () => 'badgeText = nSlots >= 6 ? "✓ 實戰截圖 · 已Verified 6/6" : isVer ? `實戰截圖 · 已Verified ${nSlots}/6` : `實戰截圖 · 部分Verified ${nSlots}/6`;'
);
// Small safety net for changed copy/code: creator names, forbidden-domain
// URLs, and overlay tokens/counts. Bare youtube/github/hexdata in code is
// left to the targeted transforms + verification (a true leak fails loud).
app = app.replace(FORBIDDEN_URL, "");
for (const name of creatorNamesSorted) app = app.split(name).join("玩家");
app = replaceAll(app, [
  ["overlay出裝表", "攻略推薦表"],
  [/攻略推薦表\s*部分\s*\$\{[^}]+\}\/6/g, "攻略推薦表 · 部分Verified"],
  [/攻略推薦表\s*\$\{[^}]+\}\/6/g, "攻略推薦表"],
  [/✓ 攻略推薦表 6\/6/g, "✓ 攻略推薦表 · 已Verified"],
  ["overlay-badge", "table-badge"],
  ["-overlay", "-table"],
  ['"overlay"', '"table"'],
  ["'overlay'", "'table'"],
  [/overlay/gi, "攻略推薦表"],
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
  styles = replaceAll(styles, [
    ["-overlay", "-table"],
    [/overlay/gi, "table"],
  ]);
  fs.writeFileSync(stylesPath, styles);
}

// ---- verification: fail only on true source leaks.
// Generic words （來源/原片/頻道/創作者/影片…) in neutral copy are allowed;
// youtube/github/hexdata/creator names/external source URLs, the overlay
// term, the GitHub submission button/handler, and X/6 counts on
// recommendation-table builds are not.
const forbidden = [
  /youtube/i, /youtu\.be/i, /ytimg/i, /hexdata/i,
  /github/i, /insanmini/i, /overlay/i, /submit-github/,
  ...creatorNamesSorted.map(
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
      // A 攻略推薦表 badge/label must never carry an X/6 count. Code/copy
      // only: in data, a HUD build may legitimately mention 攻略推薦表
      // alongside its own count; table builds are checked per-build below.
      if (/\.(html|js)$/.test(entry.name) &&
          /攻略推薦表[^"'\n`]*?(?:\d+\/6|\$\{[^}]+\}\/6)/.test(text)) {
        failures.push(`${path.relative(outDir, p)}: 攻略推薦表 label still shows X/6`);
      }
    }
  }
})(outDir);
const labelCounts = { 攻略推薦表: 0, 實戰截圖: 0, 未核實參考: 0 };
{
  const distBootstrap = readJson(bootstrapPath);
  if ((distBootstrap.channels || []).length || (distBootstrap.channelFeed || []).length) {
    failures.push("bootstrap.json: channels/channelFeed not empty");
  }
  for (const b of distBootstrap.builds || []) {
    if (b.evidenceLabel in labelCounts) labelCounts[b.evidenceLabel]++;
    else failures.push(`bootstrap.json: build ${b.id} has no neutral evidenceLabel`);
    if (b.evidenceKind !== "table") continue;
    const text = JSON.stringify(b);
    if (/\d+\/6/.test(text)) {
      failures.push(`bootstrap.json: table build ${b.id} still shows X/6`);
    }
  }
}
if (failures.length) {
  console.error("Cloudflare public build FAILED source check:");
  for (const f of failures) console.error("  " + f);
  process.exit(1);
}
console.log(
  `Cloudflare public build OK -> ${outDir} ` +
  `(${publicBootstrap.builds.length} builds: 攻略推薦表 ${labelCounts["攻略推薦表"]}, ` +
  `實戰截圖 ${labelCounts["實戰截圖"]}, 未核實參考 ${labelCounts["未核實參考"]}; ` +
  `sources/github/overlay stripped)`
);
