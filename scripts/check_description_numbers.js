#!/usr/bin/env node
/*
 * check_description_numbers.js — anti-hallucination check for build
 * descriptions (BUILD_RULES §11, 2026-12-27).
 *
 * For each build's mechanics "點玩" section:
 *  1. Every number mentioned must appear in that build's item
 *     descriptions (bootstrap items[id].description) or augment
 *     descriptions, or be a slot count (n/6) / section-free small
 *     ordinal explicitly allowed below.
 *  2. Every item name from the item table mentioned must belong to
 *     the build (core/starter/boots/situational). Short aliases that
 *     are substrings of other names are matched longest-first.
 *
 * Usage: node scripts/check_description_numbers.js [buildId ...]
 * No args = check all builds that use the 【流派】 template.
 * Exit 1 if any violation; prints one line per violation.
 */
const fs = require("fs");
const path = require("path");

const root = path.join(__dirname, "..");
const db = JSON.parse(fs.readFileSync(path.join(root, "data/db.json"), "utf8"));
const bootstrap = JSON.parse(
  fs.readFileSync(path.join(root, "public/data/bootstrap.json"), "utf8")
);
const items = bootstrap.items || {};
const augMap = new Map((bootstrap.augments || []).map((a) => [a.id, a]));

// Numbers that are structural, not item stats: slot counts, section
// ordinals, "三環/兩次" style counts are written as Chinese numerals
// in copy, so Arabic digits should almost always be item stats.
const ALLOWED = new Set(["0", "1", "2", "3", "4", "5", "6"]);

function numbersIn(text) {
  return [...String(text || "").matchAll(/\d+(?:\.\d+)?/g)].map((m) => m[0]);
}

function buildItemIds(b) {
  const it = b.items || {};
  return [
    ...(it.core || []),
    ...(it.starter || []),
    ...(it.situational || []),
    ...(it.boots ? [it.boots] : []),
  ].map(String);
}

// Item names sorted longest-first so e.g. 無盡之刃 wins over 無盡飢渴
// partial overlaps when scanning.
const allNames = Object.entries(items)
  .map(([id, it]) => ({ id: String(id), name: it.name }))
  .filter((x) => x.name && x.name.length >= 3)
  .sort((a, b) => b.name.length - a.name.length);

const only = process.argv.slice(2);
let checked = 0;
let violations = 0;

for (const b of db.builds || []) {
  if (only.length && !only.includes(b.id)) continue;
  const mech = String(b.mechanics || "");
  const idx = mech.indexOf("點玩：");
  if (idx < 0) continue;
  const copy = mech.slice(idx + "點玩：".length);
  if (!only.length && !copy.includes("【流派】")) continue;
  checked += 1;

  const ids = buildItemIds(b);
  const allowedNums = new Set(ALLOWED);
  for (const id of ids) {
    for (const n of numbersIn(items[id]?.description)) allowedNums.add(n);
    for (const n of numbersIn(items[id]?.plaintext)) allowedNums.add(n);
  }
  for (const a of b.augments || []) {
    const aug = augMap.get(a.id);
    for (const n of numbersIn(aug?.description)) allowedNums.add(n);
  }
  // n/6 slot counts and percentages derived verbatim are covered by
  // description numbers; anything else must be removed from copy.
  for (const n of numbersIn(copy)) {
    if (!allowedNums.has(n)) {
      violations += 1;
      console.log(
        `FAIL ${b.id}: number ${n} not found in item/augment descriptions`
      );
    }
  }

  const own = new Set(ids);
  let rest = copy;
  for (const { id, name } of allNames) {
    if (!rest.includes(name)) continue;
    if (!own.has(id)) {
      violations += 1;
      console.log(`FAIL ${b.id}: mentions item ${name} (${id}) not in build`);
    }
    rest = rest.split(name).join(" ");
  }
}

console.log(
  `check_description_numbers: checked ${checked} builds, ${violations} violations`
);
process.exit(violations ? 1 : 0);
