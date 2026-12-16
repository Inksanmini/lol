#!/usr/bin/env node
/**
 * Automated BUILD_RULES.md validator (run via `npm run verify-builds`).
 * Any AI (including Muse) MUST run this before opening a PR.
 * Exits with code 1 if any hard rule is violated; prints warnings for legacy debt.
 */
"use strict";

const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "..");
const db = JSON.parse(fs.readFileSync(path.join(ROOT, "data", "db.json"), "utf-8"));
const gamedata = JSON.parse(fs.readFileSync(path.join(ROOT, "data", "gamedata.json"), "utf-8"));

const validChampIds = new Set(gamedata.champions.map((c) => c.id));
const validItemIds = new Set(Object.keys(gamedata.items));
const rejectedVids = new Set(db.rejectedVideoIds || []);
const tombVids = new Set((db.tombstones && db.tombstones.videoIds) || []);
const tombBids = new Set((db.tombstones && db.tombstones.buildIds) || []);

const strict = process.argv.includes("--strict");
const errors = [];
const warnings = [];

for (const b of db.builds || []) {
  const id = b.id || "<missing-id>";
  const core = (b.items && b.items.core) || [];
  const starter = (b.items && b.items.starter) || [];
  const sit = (b.items && b.items.situational) || [];
  const vid = (b.source && b.source.videoId) || "";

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

    // Score & margin threshold check (§1)
    let lowExceptionCount = 0;
    let missingScoreCount = 0;
    let missingMarginCount = 0;
    for (const s of nonNull) {
      if (s.score == null) {
        missingScoreCount++;
        continue;
      }
      if (s.score < 0.65) {
        (strict ? errors : warnings).push(`[${id}] Slot ${s.id} score=${s.score} < 0.65 minimum threshold`);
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
      (strict ? errors : warnings).push(`[${id}] ${lowExceptionCount} slots in 0.65–0.70 range (BUILD_RULES allows max 1)`);
    }
    if (missingScoreCount > 0) {
      (strict ? errors : warnings).push(`[${id}] ${missingScoreCount} slot(s) have score=null (must record numeric score)`);
    }
    if (missingMarginCount > 0 && missingScoreCount === 0) {
      warnings.push(`[${id}] ${missingMarginCount} slot(s) missing margin`);
    }
  } else {
    if (b.featured === true) {
      errors.push(`[${id}] Unverified build cannot have featured=true`);
    }
  }
}

console.log(`Checked ${(db.builds || []).length} builds | Errors: ${errors.length} | Warnings: ${warnings.length}`);
if (errors.length > 0) {
  console.log("\n=== ERRORS (MUST FIX BEFORE PR) ===");
  for (const e of errors) console.log("  ✗", e);
}
if (warnings.length > 0) {
  console.log("\n=== WARNINGS (LEGACY / SCORE DEBT) ===");
  for (const w of warnings) console.log("  !", w);
}
process.exit(errors.length > 0 ? 1 : 0);
