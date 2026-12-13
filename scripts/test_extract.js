#!/usr/bin/env node
"use strict";
// Regression tests: capture must never invent a build.
// Run: node scripts/test_extract.js
const fs = require("fs");
const path = require("path");
const { extractBuildFromText } = require("../server/syncEngine");

const gamedata = JSON.parse(
  fs.readFileSync(path.join(__dirname, "..", "data", "gamedata.json"), "utf-8")
);
let failures = 0;
function check(name, cond, detail) {
  console.log(`${cond ? "PASS" : "FAIL"} ${name}${detail ? " — " + detail : ""}`);
  if (!cond) failures++;
}

// 1. Champion + augment only: no items, no category, no summoners invented.
let r = extractBuildFromText("艾希 大法師 海克斯大亂鬥", "", gamedata);
check("champion+augment only: core empty", r.core.length === 0, JSON.stringify(r.core));
check("champion+augment only: no category guess", r.category === null, String(r.category));
check("champion+augment only: no summoners/skill guess",
  r.summoners.length === 0 && r.skillPriority.length === 0);
check("champion+augment only: augment kept, rate null",
  r.augments.length >= 1 && r.augments[0].rate === null, JSON.stringify(r.augments));

// 2. Three explicit items: partial build stays at three, never padded to six.
const itemNames = Object.values(gamedata.items).filter((i) => i.gold >= 2000).slice(0, 3).map((i) => i.name);
r = extractBuildFromText(`貪啃奇 AP 出裝 ${itemNames.join(" ")}`, "", gamedata);
check("3 explicit items: not padded", r.core.length === r.explicitItemsCount && r.core.length <= 3,
  `core=${r.core.length} explicit=${r.explicitItemsCount} names=${itemNames.join(",")}`);
check("3 explicit items: completeness partial", r.completeness === "partial");
check("explicit AP category kept", r.category === "AP", String(r.category));

// 3. Champion only in description: not a build candidate for auto-import.
r = extractBuildFromText("海克斯大亂鬥爽局", "這場對面有貪啃奇", gamedata);
check("description-only champion: not candidate", r.isBuildCandidate === false,
  `champ=${r.champion && r.champion.id} inTitle=${r.championInTitle}`);

if (failures) { console.error(`${failures} failure(s)`); process.exit(1); }
console.log("All extract tests passed.");
