const crypto = require("crypto");
const express = require("express");
const fs = require("fs");
const path = require("path");
const { DELETED_CHANNEL_NAMES } = require("./server/seedData");
const {
  resolveYouTubeChannel,
  parseUrlToBuildDraft,
  syncAllChannels
} = require("./server/syncEngine");

const app = express();
const PORT = process.env.PORT || 3000;

const TWELVE_HOURS_MS = 12 * 60 * 60 * 1000;
const AUTO_SYNC_MINUTES = 720;

const DATA_DIR = path.join(__dirname, "data");
const IMG_CACHE_DIR = path.join(DATA_DIR, "imgcache");
const PUBLIC_DIR = path.join(__dirname, "public");
const PUBLIC_DATA_DIR = path.join(PUBLIC_DIR, "data");
const STATIC_BOOTSTRAP_PATH = path.join(PUBLIC_DATA_DIR, "bootstrap.json");
const GAMEDATA_PATH = path.join(DATA_DIR, "gamedata.json");
const DB_PATH = path.join(DATA_DIR, "db.json");

fs.mkdirSync(IMG_CACHE_DIR, { recursive: true });
fs.mkdirSync(PUBLIC_DATA_DIR, { recursive: true });

app.use((req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  next();
});
app.use(express.json({ limit: "512kb" }));
app.use(express.static(PUBLIC_DIR));

const gamedata = JSON.parse(fs.readFileSync(GAMEDATA_PATH, "utf-8"));

function buildBootstrapPayload(dbObj) {
  return {
    version: gamedata.version,
    seasonPatch: gamedata.seasonPatch,
    champions: gamedata.champions,
    items: gamedata.items,
    augments: gamedata.augments,
    builds: dbObj.builds,
    channels: dbObj.channels,
    channelFeed: (dbObj.channelFeed || []).filter(
      (f) => !(dbObj.rejectedVideoIds || []).includes(f.videoId) &&
        !((dbObj.tombstones || {}).videoIds || []).includes(f.videoId)
    ),
    lastGlobalSyncAt: dbObj.lastGlobalSyncAt,
    autoSyncIntervalMinutes: AUTO_SYNC_MINUTES
  };
}

function exportStaticBootstrap(dbObj) {
  try {
    const tmp = `${STATIC_BOOTSTRAP_PATH}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(buildBootstrapPayload(dbObj)), "utf-8");
    fs.renameSync(tmp, STATIC_BOOTSTRAP_PATH);
  } catch (err) {
    console.error("Failed exporting public/data/bootstrap.json:", err.message);
  }
}

function loadOrInitDb() {
  // data/db.json is the only source of builds/channels. Missing/corrupt
  // db fails loudly — never silently reseed pre-audit builds.
  let parsed;
  try {
    parsed = JSON.parse(fs.readFileSync(DB_PATH, "utf-8"));
  } catch (err) {
    throw new Error(`data/db.json unreadable (${err.message}); refusing to reseed. Restore db.json from git.`);
  }
  if (!parsed || !Array.isArray(parsed.builds) || !Array.isArray(parsed.channels)) {
    throw new Error("data/db.json missing builds/channels arrays; refusing to reseed. Restore db.json from git.");
  }
  parsed.tombstones = parsed.tombstones || {};
  parsed.tombstones.channelNames = [
    ...new Set([...(parsed.tombstones.channelNames || []), ...DELETED_CHANNEL_NAMES])
  ];
  const deletedNames = new Set(parsed.tombstones.channelNames);
  const deletedIds = new Set(parsed.tombstones.channelIds || []);
  parsed.channels = parsed.channels.filter(
    (c) => !deletedNames.has(c.name) && !deletedIds.has(c.id)
  );
  exportStaticBootstrap(parsed);
  return parsed;
}

function saveDb(dbObj) {
  const tmp = `${DB_PATH}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(dbObj, null, 2), "utf-8");
  fs.renameSync(tmp, DB_PATH);
  exportStaticBootstrap(dbObj);
}

const db = loadOrInitDb();
let syncInProgress = false;

async function triggerSync() {
  if (syncInProgress) return { skipped: true, reason: "Sync already running" };
  syncInProgress = true;
  try {
    const summary = await syncAllChannels(db, gamedata);
    saveDb(db);
    return summary;
  } finally {
    syncInProgress = false;
  }
}

/* ==========================================================================
   Same-Origin Image Proxy & Persistent Disk Cache (/api/img?u=...)
   Prevents preview iframe CSP blocks, Referer hotlink blocks, and CDN throttling
   ========================================================================== */
const ALLOWED_IMG_HOSTS = new Set([
  "ddragon.leagueoflegends.com",
  "raw.communitydragon.org",
  "i.ytimg.com",
  "i1.ytimg.com",
  "i2.ytimg.com",
  "i3.ytimg.com",
  "i4.ytimg.com",
  "i9.ytimg.com",
  "img.youtube.com",
  "yt3.googleusercontent.com",
  "yt3.ggpht.com"
]);

function normalizeImageUrl(raw) {
  const parsed = new URL(raw);
  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    throw new Error("Unsupported protocol");
  }
  const host = parsed.hostname.toLowerCase();
  if (!ALLOWED_IMG_HOSTS.has(host)) {
    throw new Error(`Disallowed image host: ${host}`);
  }
  if (/^i[0-9]\.ytimg\.com$/.test(host)) {
    parsed.hostname = "i.ytimg.com";
  }
  parsed.protocol = "https:";
  return parsed.toString();
}

const inflightImages = new Map();
let activeImageFetches = 0;
const MAX_CONCURRENT_IMAGE_FETCHES = 6;
const imageFetchQueue = [];

function runNextImageTask() {
  while (activeImageFetches < MAX_CONCURRENT_IMAGE_FETCHES && imageFetchQueue.length > 0) {
    const job = imageFetchQueue.shift();
    activeImageFetches++;
    job()
      .catch(() => {})
      .finally(() => {
        activeImageFetches--;
        runNextImageTask();
      });
  }
}

function enqueueImageFetch(fn) {
  return new Promise((resolve, reject) => {
    imageFetchQueue.push(async () => {
      try {
        resolve(await fn());
      } catch (err) {
        reject(err);
      }
    });
    runNextImageTask();
  });
}

async function fetchImageWithCache(targetUrl) {
  const hash = crypto.createHash("sha1").update(targetUrl).digest("hex");
  const binPath = path.join(IMG_CACHE_DIR, `${hash}.bin`);
  const metaPath = path.join(IMG_CACHE_DIR, `${hash}.type`);

  if (fs.existsSync(binPath) && fs.existsSync(metaPath)) {
    return {
      buffer: await fs.promises.readFile(binPath),
      contentType: (await fs.promises.readFile(metaPath, "utf-8")).trim() || "image/png"
    };
  }

  if (inflightImages.has(hash)) {
    return inflightImages.get(hash);
  }

  const promise = enqueueImageFetch(async () => {
    let lastErr = null;
    for (let attempt = 0; attempt < 2; attempt++) {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 9000);
      try {
        const upstream = await fetch(targetUrl, {
          signal: ctrl.signal,
          headers: {
            "User-Agent": "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
            Accept: "image/avif,image/webp,image/apng,image/svg+xml,image/*,*/*;q=0.8"
          }
        });
        if (!upstream.ok) {
          throw new Error(`Upstream HTTP ${upstream.status}`);
        }
        const contentType = upstream.headers.get("content-type") || "image/png";
        const arrBuf = await upstream.arrayBuffer();
        const buffer = Buffer.from(arrBuf);
        if (buffer.length < 32) {
          throw new Error("Empty image payload");
        }
        await fs.promises.writeFile(`${binPath}.tmp`, buffer);
        await fs.promises.rename(`${binPath}.tmp`, binPath);
        await fs.promises.writeFile(metaPath, contentType, "utf-8");
        return { buffer, contentType };
      } catch (err) {
        lastErr = err;
      } finally {
        clearTimeout(timer);
      }
    }
    throw lastErr || new Error("Image fetch failed");
  }).finally(() => {
    inflightImages.delete(hash);
  });

  inflightImages.set(hash, promise);
  return promise;
}

app.get("/api/img", async (req, res) => {
  try {
    const raw = String(req.query.u || "").trim();
    if (!raw) return res.status(400).send("Missing u");
    const targetUrl = normalizeImageUrl(raw);
    const { buffer, contentType } = await fetchImageWithCache(targetUrl);
    res.setHeader("Content-Type", contentType);
    res.setHeader("Cache-Control", "public, max-age=604800, immutable");
    res.setHeader("Cross-Origin-Resource-Policy", "cross-origin");
    res.send(buffer);
  } catch (err) {
    res.status(502).send("Image proxy error");
  }
});

app.get("/api/bootstrap", (req, res) => {
  res.json(buildBootstrapPayload(db));
});

app.post("/api/sync", async (req, res) => {
  try {
    const summary = await triggerSync();
    res.json({
      ok: true,
      summary,
      builds: db.builds,
      channels: db.channels,
      channelFeed: db.channelFeed,
      lastGlobalSyncAt: db.lastGlobalSyncAt
    });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

app.post("/api/channels", async (req, res) => {
  try {
    const { urlOrHandle, focus } = req.body || {};
    const { channel } = await resolveYouTubeChannel(urlOrHandle);
    if (focus && focus.trim()) channel.focus = focus.trim();

    const exists = db.channels.find((c) => c.id === channel.id);
    if (!exists) {
      db.channels.push(channel);
    } else {
      Object.assign(exists, channel);
    }
    const summary = await triggerSync();
    res.json({
      ok: true,
      channel,
      summary,
      builds: db.builds,
      channels: db.channels,
      channelFeed: db.channelFeed,
      lastGlobalSyncAt: db.lastGlobalSyncAt
    });
  } catch (err) {
    res.status(400).json({ ok: false, error: err.message });
  }
});

app.patch("/api/channels/:id", (req, res) => {
  const ch = db.channels.find((c) => c.id === req.params.id);
  if (!ch) return res.status(404).json({ ok: false, error: "找不到頻道" });
  if (typeof req.body.autoImportBuilds === "boolean") {
    ch.autoImportBuilds = req.body.autoImportBuilds;
  }
  saveDb(db);
  res.json({ ok: true, channel: ch, channels: db.channels });
});

app.delete("/api/channels/:id", (req, res) => {
  const idx = db.channels.findIndex((c) => c.id === req.params.id);
  if (idx === -1) return res.status(404).json({ ok: false, error: "找不到頻道" });
  db.channels.splice(idx, 1);
  saveDb(db);
  res.json({ ok: true, channels: db.channels });
});

app.post("/api/parse-url", async (req, res) => {
  try {
    const { url, extraNotes } = req.body || {};
    const draft = await parseUrlToBuildDraft(url, extraNotes, gamedata);
    res.json({ ok: true, draft });
  } catch (err) {
    res.status(400).json({ ok: false, error: err.message });
  }
});

app.post("/api/builds", (req, res) => {
  try {
    const payload = req.body || {};
    if (!payload.championId || !payload.title) {
      return res.status(400).json({ ok: false, error: "請選擇英雄並填寫流派名稱" });
    }
    const champExists = gamedata.champions.some((c) => c.id === payload.championId);
    if (!champExists) {
      return res.status(400).json({ ok: false, error: "無效的英雄 ID" });
    }

    const buildId =
      payload.id ||
      `custom-${payload.championId.toLowerCase()}-${Date.now().toString(36)}`;

    const validCats = ["AD", "AP", "坦克", "輔助"];
    const cat = validCats.includes(payload.category) ? payload.category : "AP";

    const newBuild = {
      id: buildId,
      championId: payload.championId,
      category: cat,
      tier: ["OP", "T1", "T2"].includes(payload.tier) ? payload.tier : "T1",
      title: String(payload.title).trim(),
      archetype: String(payload.archetype || "社群邪道套路").trim(),
      patch: String(payload.patch || gamedata.seasonPatch || "26.24").trim(),
      featured: Boolean(payload.featured),
      customCreated: true,
      summoners: Array.isArray(payload.summoners) ? payload.summoners.slice(0, 2) : ["SummonerFlash", "SummonerSnowball"],
      skillPriority: Array.isArray(payload.skillPriority) ? payload.skillPriority.slice(0, 3) : ["Q", "W", "E"],
      tags: Array.isArray(payload.tags) && payload.tags.length > 0
        ? payload.tags.slice(0, 5)
        : ["社群匯入", payload.source?.platform || "YouTube / Reels"],
      source: {
        platform: payload.source?.platform || "YouTube / Reels",
        creator: payload.source?.creator || "社群創作者",
        creatorUrl: payload.source?.creatorUrl || payload.source?.videoUrl || "",
        videoUrl: payload.source?.videoUrl || "",
        videoId: payload.source?.videoId || "",
        videoTitle: payload.source?.videoTitle || payload.title,
        thumbnail: payload.source?.thumbnail || "",
        publishedAt: payload.source?.publishedAt || new Date().toISOString().slice(0, 10)
      },
      items: {
        starter: Array.isArray(payload.items?.starter) ? payload.items.starter.slice(0, 4) : ["3112", "1001"],
        boots: payload.items?.boots || "3020",
        core: Array.isArray(payload.items?.core) ? payload.items.core.slice(0, 6) : [],
        situational: Array.isArray(payload.items?.situational) ? payload.items.situational.slice(0, 5) : []
      },
      augments: Array.isArray(payload.augments) ? payload.augments.slice(0, 5) : [],
      mechanics: String(payload.mechanics || "").trim() || "搭配核心海克斯強化與關鍵裝備打出超模化學反應。",
      skillOrder: String(payload.skillOrder || "主點核心傷害技能，有 R 點 R").trim()
    };

    const existingIdx = db.builds.findIndex((b) => b.id === buildId);
    if (existingIdx !== -1) {
      db.builds[existingIdx] = newBuild;
    } else {
      db.builds.unshift(newBuild);
    }
    saveDb(db);
    res.json({ ok: true, build: newBuild, builds: db.builds });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

app.delete("/api/builds/:id", (req, res) => {
  const idx = db.builds.findIndex((b) => b.id === req.params.id);
  if (idx === -1) return res.status(404).json({ ok: false, error: "找不到該出裝" });
  db.builds.splice(idx, 1);
  saveDb(db);
  res.json({ ok: true, builds: db.builds });
});

async function prewarmPriorityImages() {
  const urls = new Set();
  const ver = gamedata.version;
  for (const sp of ["SummonerSnowball", "SummonerFlash", "SummonerHaste", "SummonerExhaust", "SummonerHeal", "SummonerBarrier"]) {
    urls.add(`https://ddragon.leagueoflegends.com/cdn/${ver}/img/spell/${sp}.png`);
  }
  const augMap = new Map(gamedata.augments.map((a) => [a.id, a]));
  const champMap = new Map(gamedata.champions.map((c) => [c.id, c]));

  for (const b of db.builds) {
    const ch = champMap.get(b.championId);
    if (ch) {
      if (ch.avatar) urls.add(ch.avatar);
      if (ch.splash) urls.add(ch.splash);
    }
    if (b.source?.thumbnail) urls.add(b.source.thumbnail);
    for (const iid of [...(b.items?.starter || []), ...(b.items?.core || []), b.items?.boots].filter(Boolean)) {
      const it = gamedata.items[iid];
      if (it?.icon) urls.add(it.icon);
    }
    for (const s of b.items?.situational || []) {
      const it = gamedata.items[s.id];
      if (it?.icon) urls.add(it.icon);
    }
    for (const ar of b.augments || []) {
      const aug = augMap.get(ar.id);
      if (aug?.icon) urls.add(aug.icon);
    }
  }
  for (const ch of db.channels) {
    if (ch.avatar) urls.add(ch.avatar);
  }
  for (const f of (db.channelFeed || []).slice(0, 18)) {
    if (f.thumbnail) urls.add(f.thumbnail);
  }
  for (const c of gamedata.champions) {
    if (c.avatar) urls.add(c.avatar);
  }

  let cachedCount = 0;
  const tasks = [];
  for (const raw of urls) {
    try {
      const norm = normalizeImageUrl(raw);
      tasks.push(
        fetchImageWithCache(norm)
          .then(() => {
            cachedCount++;
          })
          .catch(() => {})
      );
    } catch (_) {}
  }
  await Promise.allSettled(tasks);
  console.log(`Background image cache warm complete: ${cachedCount}/${tasks.length} images ready on disk.`);
}

// Auto-sync every 12 hours (720 minutes)
setInterval(() => {
  triggerSync()
    .then((summary) => console.log("12h periodic channel sync complete:", summary))
    .catch((err) => console.error("12h periodic sync error:", err.message));
}, TWELVE_HOURS_MS);

app.listen(PORT, () => {
  console.log(`Hextech ARAM Builds server running on http://localhost:${PORT} (12h auto-sync)`);
  const lastMs = db.lastGlobalSyncAt ? new Date(db.lastGlobalSyncAt).getTime() : 0;
  const needsSync = !lastMs || Date.now() - lastMs >= TWELVE_HOURS_MS || !db.channelFeed || db.channelFeed.length === 0;
  if (needsSync) {
    triggerSync()
      .then((summary) => {
        console.log("Initial channel sync complete:", summary);
        prewarmPriorityImages();
      })
      .catch((err) => {
        console.error("Initial channel sync error:", err.message);
        prewarmPriorityImages();
      });
  } else {
    console.log(`Skipping startup RSS sync (last synced at ${db.lastGlobalSyncAt}, <12h ago).`);
    exportStaticBootstrap(db);
    prewarmPriorityImages();
  }
});
