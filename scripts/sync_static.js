#!/usr/bin/env node
"use strict";

const fs = require("fs");
const path = require("path");
const { DELETED_CHANNEL_NAMES } = require("../server/seedData");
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

  // data/db.json is the only source of builds/channels. If it is missing
  // or corrupt, fail loudly — never reseed pre-audit builds.
  let db = null;
  try {
    const parsed = JSON.parse(fs.readFileSync(DB_PATH, "utf-8"));
    if (parsed && Array.isArray(parsed.builds) && Array.isArray(parsed.channels)) {
      db = parsed;
    }
  } catch (err) {
    throw new Error(`data/db.json unreadable (${err.message}); refusing to reseed. Restore db.json from git.`);
  }
  if (!db) {
    throw new Error("data/db.json missing builds/channels arrays; refusing to reseed. Restore db.json from git.");
  }

  // Tombstones: user-deleted channels/builds/videos never resurrect.
  db.tombstones = db.tombstones || {};
  db.tombstones.channelNames = [...new Set([...(db.tombstones.channelNames || []), ...DELETED_CHANNEL_NAMES])];
  const deletedNames = new Set(db.tombstones.channelNames);
  const deletedIds = new Set(db.tombstones.channelIds || []);
  db.channels = db.channels.filter((c) => !deletedNames.has(c.name) && !deletedIds.has(c.id));
  const deletedBuildIds = new Set(db.tombstones.buildIds || []);
  db.builds = db.builds.filter((b) => !deletedBuildIds.has(b.id));

  // Purge legacy auto builds without HUD evidence (text-derived auto
  // creation is disabled; see server/syncEngine.js).
  db.builds = db.builds.filter(
    (b) => !b.autoSynced ||
      (b.verifiedExplicitItems === true && Array.isArray(b.explicitItemIds) && b.completeness && b.hudEvidence)
  );

  const summary = await syncAllChannels(db, gamedata);
  fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2), "utf-8");

  // Regenerate/prune hud-checked.json + video-segments.json so they
  // cannot drift: drop build sources, rejected and aged-out feed videos.
  const buildVideoIds = new Set(db.builds.map((b) => b.source?.videoId).filter(Boolean));
  const feedVideoIds = new Set((db.channelFeed || []).map((f) => f.videoId));
  const rejected = new Set([...(db.rejectedVideoIds || []), ...(db.tombstones.videoIds || [])]);
  const hudPath = path.join(PUBLIC_DATA_DIR, "hud-checked.json");
  if (fs.existsSync(hudPath)) {
    const hud = JSON.parse(fs.readFileSync(hudPath, "utf-8"));
    hud.checkedVideoIds = (hud.checkedVideoIds || []).filter(
      (v) => feedVideoIds.has(v) && !buildVideoIds.has(v) && !rejected.has(v)
    );
    hud.updatedAt = new Date().toISOString().slice(0, 10);
    fs.writeFileSync(hudPath, JSON.stringify(hud, null, 2) + "\n", "utf-8");
  }
  const segPath = path.join(PUBLIC_DATA_DIR, "video-segments.json");
  if (fs.existsSync(segPath)) {
    const seg = JSON.parse(fs.readFileSync(segPath, "utf-8"));
    for (const vid of Object.keys(seg.videos || {})) {
      if (!feedVideoIds.has(vid) || rejected.has(vid)) delete seg.videos[vid];
    }
    fs.writeFileSync(segPath, JSON.stringify(seg, null, 2) + "\n", "utf-8");
  }

  const payload = {
    version: gamedata.version,
    seasonPatch: gamedata.seasonPatch,
    champions: gamedata.champions,
    items: gamedata.items,
    augments: gamedata.augments,
    augmentAliases: gamedata.augmentAliases || {},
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
