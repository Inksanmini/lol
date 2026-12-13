#!/usr/bin/env node
"use strict";

const fs = require("fs");
const path = require("path");
const { INITIAL_CHANNELS, INITIAL_BUILDS } = require("../server/seedData");
const { syncAllChannels } = require("../server/syncEngine");

const ROOT_DIR = path.resolve(__dirname, "..");
const DATA_DIR = path.join(ROOT_DIR, "data");
const PUBLIC_DIR = path.join(ROOT_DIR, "public");
const PUBLIC_DATA_DIR = path.join(PUBLIC_DIR, "data");
const GAMEDATA_PATH = path.join(DATA_DIR, "gamedata.json");
const DB_PATH = path.join(DATA_DIR, "db.json");
const BOOTSTRAP_OUT = path.join(PUBLIC_DATA_DIR, "bootstrap.json");

async function main() {
  fs.mkdirSync(PUBLIC_DATA_DIR, { recursive: true });
  const gamedata = JSON.parse(fs.readFileSync(GAMEDATA_PATH, "utf-8"));

  let db = null;
  if (fs.existsSync(DB_PATH)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(DB_PATH, "utf-8"));
      if (parsed && Array.isArray(parsed.builds) && Array.isArray(parsed.channels)) {
        db = parsed;
      }
    } catch (_) {}
  }

  if (!db) {
    db = {
      channels: JSON.parse(JSON.stringify(INITIAL_CHANNELS)),
      builds: JSON.parse(JSON.stringify(INITIAL_BUILDS)),
      channelFeed: [],
      lastGlobalSyncAt: null
    };
  } else {
    // Purge legacy unverified auto-guessed builds so wrong preset items never appear
    // Purge legacy auto builds: verified flag alone is not enough, because
    // older code padded explicit items with preset items to reach six.
    // Keep only auto builds that record their explicit items + completeness.
    db.builds = (db.builds || []).filter(
      (b) => !b.autoSynced ||
        (b.verifiedExplicitItems === true && Array.isArray(b.explicitItemIds) && b.completeness)
    );
    for (const seedCh of INITIAL_CHANNELS) {
      if (!db.channels.some((c) => c.id === seedCh.id)) {
        db.channels.push(JSON.parse(JSON.stringify(seedCh)));
      }
    }
  }

  const summary = await syncAllChannels(db, gamedata);
  fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2), "utf-8");

  const payload = {
    version: gamedata.version,
    seasonPatch: gamedata.seasonPatch,
    champions: gamedata.champions,
    items: gamedata.items,
    augments: gamedata.augments,
    builds: db.builds,
    channels: db.channels,
    // Rejected after HUD review (weird / blurry / ambiguous / <70% match):
    // never publish them in the YouTube feed data again.
    channelFeed: (db.channelFeed || []).filter(
      (f) => !(db.rejectedVideoIds || []).includes(f.videoId)
    ),
    lastGlobalSyncAt: db.lastGlobalSyncAt,
    autoSyncIntervalMinutes: 720
  };

  fs.writeFileSync(BOOTSTRAP_OUT, JSON.stringify(payload), "utf-8");
  fs.writeFileSync(path.join(PUBLIC_DIR, ".nojekyll"), "", "utf-8");

  console.log("Static 12h sync & GitHub Pages export complete:", summary);
}

main().catch((err) => {
  console.error("sync_static failed:", err);
  process.exit(1);
});
