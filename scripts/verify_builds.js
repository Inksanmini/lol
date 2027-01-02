#!/usr/bin/env node
/**
 * Automated BUILD_RULES.md validator (run via `npm run verify-builds`).
 *
 * Usage:
 *   node scripts/verify_builds.js                     # Structural checks (errors) + legacy score debt (warnings)
 *   node scripts/verify_builds.js --strict            # Enforce strict score & margin rules on ALL builds
 *   node scripts/verify_builds.js --base origin/main  # Enforce strict score & margin rules on ADDED/MODIFIED builds in a PR
 *   node scripts/verify_builds.js --report-legacy     # List legacy violations of 2026-12-27 rules, exit 0 (audit only)
 */
"use strict";

const { execSync } = require("child_process");
const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "..");
const dbPath = path.join(ROOT, "data", "db.json");
const bootstrapPath = path.join(ROOT, "public", "data", "bootstrap.json");
const db = JSON.parse(fs.readFileSync(dbPath, "utf-8"));
const gamedata = JSON.parse(fs.readFileSync(path.join(ROOT, "data", "gamedata.json"), "utf-8"));

const validChampIds = new Set(gamedata.champions.map((c) => c.id));
// 通用輔助套路區: generic support overlay builds not tied to one champion.
for (const g of ["GenericSupport", "GenericAD", "GenericMage", "GenericMarksman", "GenericAugment"]) validChampIds.add(g);
const validItemIds = new Set(Object.keys(gamedata.items));
const rejectedVids = new Set(db.rejectedVideoIds || []);
const tombVids = new Set((db.tombstones && db.tombstones.videoIds) || []);
const tombBids = new Set((db.tombstones && db.tombstones.buildIds) || []);

const strictAll = process.argv.includes("--strict");
const reportLegacy = process.argv.includes("--report-legacy");
const validAugIds = new Set((gamedata.augments || []).map((a) => a.id));
const itemById = gamedata.items || {};
const isBoots = (iid) => ((itemById[String(iid)] || {}).tags || []).includes("Boots");
// 完整大裝口徑 (BUILD_RULES §10.4): 非鞋、非起始/消耗、gold>=2000
const isCompleteItem = (iid) => {
  const it = itemById[String(iid)];
  if (!it || isBoots(iid)) return false;
  const tags = it.tags || [];
  if (tags.includes("Consumable") || tags.includes("Lane")) return false;
  return (it.gold || 0) >= 2000;
};
const TEAR_SERIES = ["3070", "3003", "3004", "3119", "2526"];
const LIFELINE_SERIES = ["3053", "3156", "6673", "2525", "3814"];
const LAST_WHISPER_SERIES = ["3035", "3036", "3033", "6694"];
const legacyReport = [];
const baseIdx = process.argv.indexOf("--base");
const baseRef = baseIdx !== -1 && process.argv[baseIdx + 1] ? process.argv[baseIdx + 1] : null;

// Determine which build IDs were newly added or had their items.core changed compared to baseRef
const changedBuildIds = new Set();
if (baseRef) {
  try {
    const baseRaw = execSync(`git show ${baseRef}:data/db.json`, {
      cwd: ROOT,
      encoding: "utf-8",
      maxBuffer: 20 * 1024 * 1024,
      stdio: ["ignore", "pipe", "ignore"]
    });
    const baseDb = JSON.parse(baseRaw);
    const baseCoreMap = new Map(
      (baseDb.builds || []).map((b) => [b.id, new Set(((b.items && b.items.core) || []).map(String))])
    );
    for (const b of db.builds || []) {
      const prevSet = baseCoreMap.get(b.id);
      const curItems = ((b.items && b.items.core) || []).map(String);
      if (!prevSet || curItems.some((iid) => !prevSet.has(iid))) {
        changedBuildIds.add(b.id);
      }
    }
  } catch (err) {
    console.warn(`Warning: could not read ${baseRef}:data/db.json (${err.message}); skipping diff-strict check.`);
  }
}

const errors = [];
const warnings = [];
const seenIds = new Set();

for (const b of db.builds || []) {
  const id = b.id || "<missing-id>";
  const enforceStrict = strictAll || changedBuildIds.has(id);
  const core = (b.items && b.items.core) || [];
  const starter = (b.items && b.items.starter) || [];
  const sit = (b.items && b.items.situational) || [];
  const vid = (b.source && b.source.videoId) || "";

  if (seenIds.has(id)) {
    errors.push(`[${id}] Duplicate build ID in data/db.json`);
  }
  seenIds.add(id);

  if (!validChampIds.has(b.championId)) {
    errors.push(`[${id}] Invalid championId: ${b.championId}`);
  }
  for (const iid of core) {
    if (!validItemIds.has(String(iid))) {
      errors.push(`[${id}] Unknown item ID in items.core: ${iid}`);
    }
  }
  if (vid && (rejectedVids.has(vid) || tombVids.has(vid))) {
    errors.push(`[${id}] Source videoId=${vid} is also in rejectedVideoIds/tombstones`);
  }
  if (tombBids.has(id)) {
    errors.push(`[${id}] buildId is in tombstones.buildIds`);
  }

  if (b.verifiedExplicitItems === true) {
    if (!b.hudEvidence || !Array.isArray(b.hudEvidence.slots)) {
      errors.push(`[${id}] verifiedExplicitItems=true requires hudEvidence.slots`);
      continue;
    }
    const slots = b.hudEvidence.slots;
    if (slots.length !== 6) {
      errors.push(`[${id}] hudEvidence.slots must have exactly 6 entries (unrecognized slots must use id: null), got ${slots.length}`);
    }
    const nonNull = slots.filter((s) => s && s.id !== null && s.id !== undefined);
    if (nonNull.length !== core.length) {
      errors.push(`[${id}] items.core (${core.length}) != non-null hudEvidence.slots (${nonNull.length})`);
    }
    if (!Array.isArray(b.explicitItemIds) || JSON.stringify(b.explicitItemIds) !== JSON.stringify(core)) {
      errors.push(`[${id}] explicitItemIds must exactly match items.core`);
    }
    const expectedComp = core.length === 6 ? "full" : "partial";
    if (b.completeness !== expectedComp) {
      errors.push(`[${id}] completeness must be "${expectedComp}" for ${core.length}/6 items, got "${b.completeness}"`);
    }
    if (!b.evidence || typeof b.evidence !== "object") {
      errors.push(`[${id}] Missing evidence object (must state HUD / overlay / screenshot)`);
    }
    if (b.tier != null || starter.length > 0 || sit.length > 0 || (b.summoners || []).length > 0 || (b.skillPriority || []).length > 0) {
      errors.push(`[${id}] Verified build must not include unverified legacy fields (tier/starter/situational/summoners/skillPriority)`);
    }

    const isOverlay = String((b.hudEvidence || {}).method || "").includes("overlay");
    const pushThreshold = (msg) => {
      if (reportLegacy) legacyReport.push(msg);
      else (enforceStrict ? errors : warnings).push(msg);
    };

    // Score & margin threshold check (§1)
    let lowExceptionCount = 0;
    let missingScoreCount = 0;
    let missingMarginCount = 0;
    for (const s of nonNull) {
      if (s.score == null) {
        missingScoreCount++;
        continue;
      }
      if (isOverlay && s.score < 0.80) {
        pushThreshold(`[${id}] Overlay slot ${s.id} score=${s.score} < 0.80 overlay threshold (§10.4)`);
      } else if (s.score < 0.65) {
        pushThreshold(`[${id}] Slot ${s.id} score=${s.score} < 0.65 minimum threshold`);
      } else if (s.score < 0.70) {
        lowExceptionCount++;
        if (s.margin != null && s.margin < 0.25) {
          errors.push(`[${id}] Slot ${s.id} exception score=${s.score} requires margin >= 0.25, got ${s.margin}`);
        }
      } else if (s.margin != null && s.margin < 0.15) {
        errors.push(`[${id}] Slot ${s.id} score=${s.score} requires margin >= 0.15, got ${s.margin}`);
      }
      if (s.margin == null) missingMarginCount++;
    }
    if (lowExceptionCount > 1) {
      pushThreshold(`[${id}] ${lowExceptionCount} slots in 0.65–0.70 range (BUILD_RULES allows max 1)`);
    }
    if (missingScoreCount > 0) {
      pushThreshold(`[${id}] ${missingScoreCount} slot(s) have score=null (must record numeric score)`);
    }
    if (missingMarginCount > 0) {
      pushThreshold(`[${id}] ${missingMarginCount} slot(s) missing margin`);
    }
  } else {
    if (b.featured === true) {
      errors.push(`[${id}] Unverified build cannot have featured=true`);
    }
  }
  // ---- 2026-12-27 checks (BUILD_RULES §10) ----
  {
    const pushNew = (msg) => {
      if (reportLegacy) legacyReport.push(msg);
      else if (enforceStrict) errors.push(msg);
      else warnings.push(msg);
    };
    const slots = (b.hudEvidence && b.hudEvidence.slots) || [];
    const nonNullSlots = slots.filter((x) => x && x.id !== null && x.id !== undefined);
    const method = String((b.hudEvidence || {}).method || "");
    const isOverlayB = method.includes("overlay");
    // 合法 ID 白名單: 裝備 (core/starter/situational/boots/explicit/slots) + 海克斯
    const refId = (x) => (x && typeof x === "object" ? x.id : x);
    const allItemRefs = [...core, ...starter, ...sit, ...(b.items && b.items.boots ? [b.items.boots] : []),
      ...(b.explicitItemIds || []), ...nonNullSlots.map((x) => x.id)].map(refId).filter((x) => x != null && x !== "");
    for (const iid of new Set(allItemRefs.map(String))) {
      if (!validItemIds.has(iid)) pushNew(`[${id}] Illegal item ID not in whitelist: ${iid}`);
    }
    for (const a of b.augments || []) {
      if (a && a.id && !validAugIds.has(a.id)) pushNew(`[${id}] Illegal augment ID not in whitelist: ${a.id} (簡中譯名請用 augmentAliases map)`);
    }
    if (b.verifiedExplicitItems === true) {
      const coreIds = core.map(String);
      // 裝備邏輯衝突
      const dup = coreIds.filter((x, i) => coreIds.indexOf(x) !== i);
      if (dup.length) pushNew(`[${id}] Duplicate unique item(s) in core: ${[...new Set(dup)].join(",")}`);
      if (coreIds.filter(isBoots).length > 1) pushNew(`[${id}] More than one pair of boots in core`);
      for (const [name, series] of [["女神淚", TEAR_SERIES], ["生命救主/命脈", LIFELINE_SERIES], ["最後耳語", LAST_WHISPER_SERIES]]) {
        const hit = coreIds.filter((x) => series.includes(x));
        if (hit.length > 1) pushNew(`[${id}] Mutually exclusive ${name} series items together: ${hit.join(",")}`);
      }
      // 反偷懶/造數: >=3 非空格 score 或 margin 全等, 或全為 0.05 整倍數
      const scores = nonNullSlots.map((x) => x.score).filter((x) => x != null);
      const margins = nonNullSlots.map((x) => x.margin).filter((x) => x != null);
      if (scores.length >= 3 && new Set(scores).size === 1) pushNew(`[${id}] Anti-laziness: all ${scores.length} scores identical (${scores[0]})`);
      if (margins.length >= 3 && new Set(margins).size === 1) pushNew(`[${id}] Anti-laziness: all ${margins.length} margins identical (${margins[0]})`);
      const is005 = (x) => Math.abs(x * 20 - Math.round(x * 20)) < 1e-9;
      if (scores.length >= 3 && scores.every(is005)) pushNew(`[${id}] Anti-laziness: all scores are 0.05 multiples`);
      if (margins.length >= 3 && margins.every(is005)) pushNew(`[${id}] Anti-laziness: all margins are 0.05 multiples`);
      // 時間窗: HUD 跨度 >15s 或 timestampSec===0
      if (!isOverlayB) {
        const ts = nonNullSlots.map((x) => x.timestampSec).filter((x) => x != null);
        if (ts.some((x) => x === 0)) pushNew(`[${id}] Abnormal timestampSec===0 on HUD slot(s)`);
        if (ts.length >= 2 && Math.max(...ts) - Math.min(...ts) > 15) {
          pushNew(`[${id}] HUD time-window span ${Math.max(...ts) - Math.min(...ts)}s > 15s (§10.1 single anchor window)`);
        }
        // 強制欄位: 身份驗證 + 時間窗
        const h = b.hudEvidence || {};
        if (!h.identityVerification) pushNew(`[${id}] HUD build missing hudEvidence.identityVerification (§10.1)`);
        if (h.anchorTimestampSec == null && h.timestampSec == null) pushNew(`[${id}] HUD build missing anchor timestamp (§10.1)`);
      }
      // Badge / core 數自動重算
      const coreCount = nonNullSlots.length;
      const nonBootCore = nonNullSlots.filter((x) => isCompleteItem(x.id)).length;
      if (b.core_count != null && b.core_count !== coreCount) pushNew(`[${id}] core_count=${b.core_count} != recomputed ${coreCount}`);
      if (b.non_boot_core_count != null && b.non_boot_core_count !== nonBootCore) pushNew(`[${id}] non_boot_core_count=${b.non_boot_core_count} != recomputed ${nonBootCore}`);
      const expectedBadge = coreCount >= 4 && nonBootCore >= 3 ? "已Verified"
        : nonBootCore >= 2 ? "部分Verified" : "未達入庫門檻";
      const titleText = `${b.title || ""} ${b.archetype || ""}`;
      const claimed = titleText.includes("部分Verified") ? "部分Verified"
        : titleText.includes("已Verified") ? "已Verified" : null;
      if (claimed && claimed !== expectedBadge) {
        pushNew(`[${id}] Badge mismatch: title claims ${claimed}, recomputed ${expectedBadge} (core=${coreCount}, nonBootComplete=${nonBootCore})`);
      }
      if (expectedBadge === "未達入庫門檻") {
        pushNew(`[${id}] Below publish threshold §10.4 (core=${coreCount}, nonBootComplete=${nonBootCore}; 禁止1/6, 部分需>=2件非鞋大裝)`);
      }
      const nMatch = titleText.match(/(\d)\/6/);
      if (nMatch && Number(nMatch[1]) !== coreCount) {
        pushNew(`[${id}] Title n/6=${nMatch[1]}/6 != recomputed core ${coreCount}/6`);
      }
    }
    // Generic* 強制欄位
    if (String(b.championId || "").startsWith("Generic")) {
      if (!b.archetype) pushNew(`[${id}] Generic build missing archetype (§10.6)`);
      if (!Array.isArray(b.required_augments) || b.required_augments.length === 0) {
        pushNew(`[${id}] Generic build missing required_augments (§10.6)`);
      }
    }
  }

}

// ---- Build fingerprint dedupe (2027-01-02) ----
// Video-ID dedupe alone lets the same build in twice from different
// videos. Fingerprint = champion + normalised archetype +
// required_augments + complete non-boot core items. Exact fingerprint
// match = duplicate; same champion with core-item Jaccard >= 0.80 =
// near-duplicate. Existing pairs are warnings (report only, never
// auto-delete); a pair involving a build changed vs --base is an
// error so new imports cannot add a (near-)duplicate.
{
  const normText = (s) =>
    String(s || "").toLowerCase().replace(/[\s/／・·\-—_，。:：()（）[\]]/g, "");
  const coreSet = (b) =>
    new Set(((b.items && b.items.core) || []).map(String).filter(isCompleteItem));
  const fingerprint = (b) =>
    [
      b.championId,
      normText(b.archetype),
      [...(b.required_augments || [])].sort().join(","),
      [...coreSet(b)].sort().join(","),
    ].join("|");
  const builds = db.builds || [];
  const byFingerprint = new Map();
  for (const b of builds) {
    const fp = fingerprint(b);
    if (!byFingerprint.has(fp)) byFingerprint.set(fp, []);
    byFingerprint.get(fp).push(b);
  }
  const dupeGate = (ids, msg) => {
    if (baseRef && ids.some((id) => changedBuildIds.has(id))) errors.push(msg);
    else warnings.push(msg);
  };
  for (const group of byFingerprint.values()) {
    if (group.length > 1) {
      const ids = group.map((b) => b.id);
      dupeGate(ids, `[fingerprint] Exact duplicate build fingerprint: ${ids.join(", ")}`);
    }
  }
  const byChampion = new Map();
  for (const b of builds) {
    if (!byChampion.has(b.championId)) byChampion.set(b.championId, []);
    byChampion.get(b.championId).push(b);
  }
  for (const group of byChampion.values()) {
    for (let i = 0; i < group.length; i++) {
      for (let j = i + 1; j < group.length; j++) {
        const a = group[i];
        const b = group[j];
        if (fingerprint(a) === fingerprint(b)) continue; // already exact
        const ca = coreSet(a);
        const cb = coreSet(b);
        if (ca.size === 0 || cb.size === 0) continue;
        const inter = [...ca].filter((x) => cb.has(x)).length;
        const jaccard = inter / (ca.size + cb.size - inter);
        if (jaccard >= 0.8) {
          dupeGate(
            [a.id, b.id],
            `[fingerprint] Near-duplicate builds (core Jaccard ${jaccard.toFixed(2)}): ${a.id} ~ ${b.id}`
          );
        }
      }
    }
  }
  // Patch / last_verified hygiene: patch must exist; last_verified
  // (date the build was last recognition-checked) must be a date.
  for (const b of builds) {
    if (!b.patch) warnings.push(`[${b.id}] Missing patch field`);
    if (b.last_verified != null && !/^\d{4}-\d{2}-\d{2}$/.test(b.last_verified)) {
      warnings.push(`[${b.id}] last_verified must be YYYY-MM-DD, got ${b.last_verified}`);
    }
  }
}

// Check public/data/bootstrap.json is in sync with data/db.json
if (fs.existsSync(bootstrapPath)) {
  try {
    const bs = JSON.parse(fs.readFileSync(bootstrapPath, "utf-8"));
    const dbIds = (db.builds || []).map((b) => b.id);
    const bsIds = (bs.builds || []).map((b) => b.id);
    if (JSON.stringify(bs.augmentAliases || {}) !== JSON.stringify(gamedata.augmentAliases || {})) {
      errors.push("bootstrap.json augmentAliases out of sync with gamedata.json");
    }
    if (JSON.stringify(dbIds) !== JSON.stringify(bsIds)) {
      errors.push("public/data/bootstrap.json is out of sync with data/db.json — run `node scripts/sync_static.js`!");
    }
  } catch (err) {
    errors.push(`Failed reading public/data/bootstrap.json: ${err.message}`);
  }
}

console.log(
  `Checked ${(db.builds || []).length} builds` +
    (baseRef ? ` (${changedBuildIds.size} changed vs ${baseRef} checked strictly)` : "") +
    ` | Errors: ${errors.length} | Warnings: ${warnings.length}`
);
if (errors.length > 0) {
  console.log("\n=== ERRORS (MUST FIX BEFORE MERGE) ===");
  for (const e of errors) console.log("  ✗", e);
}
if (warnings.length > 0) {
  console.log("\n=== WARNINGS (LEGACY / SCORE DEBT) ===");
  for (const w of warnings) console.log("  !", w);
}
if (reportLegacy) {
  console.log(`\n=== LEGACY REPORT (--report-legacy, ${legacyReport.length} findings, audit only) ===`);
  for (const e of legacyReport) console.log("  -", e);
}
process.exit(errors.length > 0 ? 1 : 0);
