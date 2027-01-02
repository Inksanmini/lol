(() => {
  "use strict";

  // 6大類: champion classes. A champion can belong to more than one
  // (e.g. Fighter/Tank = 戰士 + 坦克). Build playstyle (AD/AP/攻速…)
  // stays on the build itself and is shown as a secondary tag.
  const CATEGORIES = ["戰士", "法師", "刺客", "射手", "坦克", "輔助"];

  const TAG_CATEGORY = {
    Fighter: "戰士",
    Mage: "法師",
    Assassin: "刺客",
    Marksman: "射手",
    Tank: "坦克",
    Support: "輔助"
  };

  const CATEGORY_META = {
    戰士: { label: "近戰／持續", fillClass: "fill-fighter", desc: "跳臉纏鬥・半坦輸出" },
    法師: { label: "法術／爆發", fillClass: "fill-mage", desc: "技能核彈・範圍清場" },
    刺客: { label: "切入／收割", fillClass: "fill-assassin", desc: "瞬間蒸發・殘血收割" },
    射手: { label: "遠程／普攻", fillClass: "fill-marksman", desc: "站樁輸出・攻速特效" },
    坦克: { label: "巨獸／反傷", fillClass: "fill-tank", desc: "心鋼萬血・裝甲衝擊法坦" },
    輔助: { label: "護盾／黑科技", fillClass: "fill-sup", desc: "無限白盾・全隊狂暴增益" }
  };

  const SUMMONER_NAMES = {
    SummonerSnowball: "標記（雪球）",
    SummonerFlash: "閃現",
    SummonerHaste: "鬼步",
    SummonerExhaust: "虛弱",
    SummonerHeal: "治癒",
    SummonerBarrier: "光盾"
  };

  const TIER_LABELS = {
    prismatic: "稜鏡",
    gold: "黃金",
    silver: "白銀"
  };

  const LOCAL_BUILDS_KEY = "HEXTECH_ARAM_LOCAL_BUILDS_V1";

  const state = {
    isStaticMode: false, // true when hosted on GitHub Pages / Google Sites without Express API
    autoSyncIntervalMinutes: 720,
    version: "16.24.1",
    seasonPatch: "26.24",
    champions: [],
    champMap: new Map(),
    champKeyMap: new Map(),
    items: {},
    augments: [],
    augMap: new Map(),
    builds: [],
    channels: [],
    channelFeed: [],
    hudCheckedIds: new Set(),
    videoSegments: {},
    lastGlobalSyncAt: null,

    lcu: {
      enabled: false,
      connected: false,
      inChampSelect: false,
      lastChampId: null,
      benchChampIds: [],
      phase: "Offline",
      timer: null
    },

    activeView: "builds", // 'builds' | 'augments' | 'tierlist' | 'feed'
    roleFilter: "ALL", // 'ALL' | 戰士 | 法師 | 刺客 | 射手 | 坦克 | 輔助
    alphaFilter: "ALL", // 'ALL' | 'A-D' | 'E-I' | 'J-M' | 'N-R' | 'S-U' | 'V-Z'
    videoOnly: false,
    searchQuery: "",
    tierListRoleFilter: "ALL",
    tierListQuery: "",
    tierListAugOnly: false,
    feedChannelFilter: "ALL", // 'ALL' | 'BUILDS_ONLY' | channelId
    augSearchQuery: "",
    augRarityFilter: "ALL",
    hexdata: null, // external Hexdata augment stats // 'ALL' | 'prismatic' | 'gold' | 'silver'
    champAugRarity: "prismatic", // inline augment panel filter on Build page

    selectedChampionId: "TahmKench",
    selectedBuildId: null,
    inspectedItemId: null,
    playingVideoBuildId: null,

    draft: {
      sourceMeta: null,
      starter: ["3112", "1001"],
      core: ["3084", "4633", "3020", "3089", "3100", "4645"],
      augments: []
    }
  };

  const els = {
    brandHomeBtn: document.getElementById("brand-home-btn"),
    patchBadge: document.getElementById("patch-badge"),
    globalSearchInput: document.getElementById("global-search-input"),
    globalSearchDropdown: document.getElementById("global-search-dropdown"),

    tabBuilds: document.getElementById("tab-mode-builds"),
    tabAugments: document.getElementById("tab-mode-augments"),
    mainstreamSearch: document.getElementById("mainstream-search"),
    mainstreamRarity: document.getElementById("mainstream-rarity"),
    mainstreamClear: document.getElementById("mainstream-clear"),
    mainstreamCount: document.getElementById("mainstream-count"),
    mainstreamSort: document.getElementById("mainstream-sort"),
    tabTierlist: document.getElementById("tab-mode-tierlist"),
    tabFeed: document.getElementById("tab-mode-feed"),
    badgeAugmentsCount: document.getElementById("badge-augments-count"),
    badgeBuildsCount: document.getElementById("badge-builds-count"),
    badgeFeedCount: document.getElementById("badge-feed-count"),

    syncStatusLabel: document.getElementById("sync-status-label"),
    btnLcuLink: document.getElementById("btn-lcu-link"),
    lcuBtnLabel: document.getElementById("lcu-btn-label"),
    lcuBenchBar: document.getElementById("lcu-bench-bar"),
    btnSyncNow: document.getElementById("btn-sync-now"),
    iconSync: document.getElementById("icon-sync"),
    btnOpenChannels: document.getElementById("btn-open-channels"),
    channelsCount: document.getElementById("channels-count"),
    btnOpenImport: document.getElementById("btn-open-import"),

    featuredStrip: document.getElementById("featured-strip"),
    allocationOverview: document.getElementById("allocation-overview"),
    allocationCards: document.getElementById("allocation-cards"),

    viewDashboard: document.getElementById("view-dashboard"),
    viewAugments: document.getElementById("view-augments"),
    viewFeed: document.getElementById("view-feed"),
    buildStage: document.getElementById("build-stage"),
    tierlistStage: document.getElementById("tierlist-stage"),
    augmentsDirGrid: document.getElementById("augments-dir-grid"),

    champCountText: document.getElementById("champ-count-text"),
    champSearch: document.getElementById("champ-search"),
    btnClearSearch: document.getElementById("btn-clear-search"),
    roleTabs: document.getElementById("role-tabs"),
    alphaBar: document.getElementById("alpha-bar"),
    chkVideoOnly: document.getElementById("chk-video-only"),
    championGrid: document.getElementById("champion-grid"),

    feedChannelsStrip: document.getElementById("feed-channels-strip"),
    feedGrid: document.getElementById("feed-grid"),
    btnFeedAddChannel: document.getElementById("btn-feed-add-channel"),
    btnFeedRefresh: document.getElementById("btn-feed-refresh"),

    modalImport: document.getElementById("modal-import"),
    btnCloseImport: document.getElementById("btn-close-import"),
    btnCancelImport: document.getElementById("btn-cancel-import"),
    importUrlInput: document.getElementById("import-url-input"),
    importNotesInput: document.getElementById("import-notes-input"),
    btnParseUrl: document.getElementById("btn-parse-url"),
    importChampSelect: document.getElementById("import-champ-select"),
    importCategorySelect: document.getElementById("import-category-select"),
    importCreatorInput: document.getElementById("import-creator-input"),
    importTitleInput: document.getElementById("import-title-input"),
    importArchetypeInput: document.getElementById("import-archetype-input"),
    importSelectedItems: document.getElementById("import-selected-items"),
    importItemSearch: document.getElementById("import-item-search"),
    importItemPicker: document.getElementById("import-item-picker"),
    importSelectedAugments: document.getElementById("import-selected-augments"),
    importAugmentSearch: document.getElementById("import-augment-search"),
    importAugmentPicker: document.getElementById("import-augment-picker"),
    importMechanicsInput: document.getElementById("import-mechanics-input"),
    btnSaveBuild: document.getElementById("btn-save-build"),

    modalChannels: document.getElementById("modal-channels"),
    btnCloseChannels: document.getElementById("btn-close-channels"),
    btnDoneChannels: document.getElementById("btn-done-channels"),
    newChannelInput: document.getElementById("new-channel-input"),
    btnAddChannel: document.getElementById("btn-add-channel"),
    channelsList: document.getElementById("channels-list"),

    modalLcu: document.getElementById("modal-lcu"),
    btnCloseLcu: document.getElementById("btn-close-lcu"),
    lcuModalStatus: document.getElementById("lcu-modal-status"),
    btnLcuConnect: document.getElementById("btn-lcu-connect"),
    btnLcuStop: document.getElementById("btn-lcu-stop"),

    toast: document.getElementById("toast")
  };

  let toastTimer = null;
  function showToast(msg) {
    els.toast.textContent = msg;
    els.toast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => els.toast.classList.remove("show"), 3400);
  }

  function escapeHtml(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function safeExternalUrl(raw) {
    const trimmed = String(raw || "").trim();
    if (!trimmed) return "#";
    try {
      const parsed = new URL(trimmed);
      if (parsed.protocol === "https:" || parsed.protocol === "http:") {
        return parsed.toString();
      }
    } catch (_) {}
    return "#";
  }

  function normalizeRawImgUrl(raw) {
    return String(raw || "")
      .trim()
      .replace(/^http:\/\//i, "https://")
      .replace(/^https:\/\/i[0-9]\.ytimg\.com\//i, "https://i.ytimg.com/");
  }

  function makeSvgPlaceholder(label) {
    const clean = String(label || "HEX")
      .replace(/[^\u4e00-\u9fa5a-zA-Z0-9]/g, "")
      .slice(0, 2)
      .toUpperCase() || "HX";
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="0 0 96 96"><rect width="96" height="96" rx="12" fill="#131822"/><rect x="4" y="4" width="88" height="88" rx="9" fill="none" stroke="#3b82f6" stroke-opacity="0.45" stroke-width="2"/><text x="48" y="55" text-anchor="middle" fill="#cbd5e1" font-family="sans-serif" font-weight="700" font-size="24">${clean}</text></svg>`;
    return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  }

  function resolveImgSrc(raw) {
    const norm = normalizeRawImgUrl(raw);
    if (!norm) return makeSvgPlaceholder("HEX");
    if (norm.startsWith("data:") || norm.startsWith("./") || norm.startsWith("blob:")) return norm;
    if (!state.isStaticMode && /^https?:\/\//i.test(norm)) {
      return `./api/img?u=${encodeURIComponent(norm)}`;
    }
    return norm;
  }

  function renderImg(rawUrl, altText, extraAttrs = "") {
    const norm = normalizeRawImgUrl(rawUrl);
    const resolved = resolveImgSrc(norm);
    return `<img src="${escapeHtml(resolved)}" data-raw-src="${escapeHtml(norm)}" alt="${escapeHtml(altText || "")}" referrerpolicy="no-referrer" decoding="async" ${extraAttrs} />`;
  }

  // Global 3-stage image fallback: same-origin proxy -> direct CDN -> wsrv.nl CDN mirror -> SVG badge
  window.addEventListener(
    "error",
    (e) => {
      const img = e.target;
      if (!img || img.tagName !== "IMG") return;
      const raw = img.getAttribute("data-raw-src") || "";
      const step = Number(img.getAttribute("data-fb-step") || "0");

      if (step === 0 && raw && (img.currentSrc || img.src || "").includes("/api/img")) {
        img.setAttribute("data-fb-step", "1");
        img.src = raw;
        return;
      }
      if (step <= 1 && /^https?:\/\//i.test(raw)) {
        img.setAttribute("data-fb-step", "2");
        img.src = `https://wsrv.nl/?url=${encodeURIComponent(raw)}`;
        return;
      }
      if (step < 3) {
        img.setAttribute("data-fb-step", "3");
        img.src = makeSvgPlaceholder(img.getAttribute("alt") || "HEX");
      }
    },
    true
  );

  function loadLocalCustomBuilds() {
    try {
      const raw = localStorage.getItem(LOCAL_BUILDS_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      if (!Array.isArray(parsed)) return [];
      return parsed.filter((b) => !(b.archetype || "").startsWith("海克斯大亂鬥推薦"));
    } catch (_) {
      return [];
    }
  }

  function saveLocalCustomBuilds(list) {
    try {
      localStorage.setItem(LOCAL_BUILDS_KEY, JSON.stringify(list));
    } catch (_) {}
  }

  function normSearchToken(s) {
    return String(s || "")
      .toLowerCase()
      .replace(/['’.\s&-]/g, "");
  }

  function formatRelativeSync(iso) {
    if (!iso) return "每12小時自動更新";
    const diffSec = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
    if (diffSec < 60) return "已同步最新 (每12小時自動更新)";
    if (diffSec < 3600) return `${Math.floor(diffSec / 60)} 分鐘前同步 · 每12小時更新`;
    if (diffSec < 86400) return `${Math.floor(diffSec / 3600)} 小時前同步 · 每12小時更新`;
    return `${new Date(iso).toLocaleDateString("zh-HK")} 同步 · 每12小時更新`;
  }

  function getSavedBuildsForChampion(champId) {
    // Sort: 已Verified (>=4/6 recognised) first, then 部分Verified
    // (1-3/6), then unverified; newest video date within a rank.
    return state.builds
      .filter((b) => b.championId === champId)
      .sort(
        (a, b) =>
          hudRank(a) - hudRank(b) ||
          recognizedSlotCount(b) - recognizedSlotCount(a) ||
          String(b.source?.publishedAt || "").localeCompare(
            String(a.source?.publishedAt || "")
          )
      );
  }

  // Only return real video/imported builds — never mix in unverified template builds
  function getEffectiveBuildsForChampion(champ) {
    return getSavedBuildsForChampion(champ.id);
  }

  function getChampionCategories(champ) {
    const set = new Set(
      (champ.tags || []).map((t) => TAG_CATEGORY[t]).filter(Boolean)
    );
    return CATEGORIES.filter((c) => set.has(c));
  }

  function getChampionPrimaryCategory(champ) {
    const first = (champ.tags || []).map((t) => TAG_CATEGORY[t]).find(Boolean);
    return first || getChampionCategories(champ)[0] || "戰士";
  }

  function getBuildCategories(build) {
    const champ = state.champMap.get(build.championId);
    return champ ? getChampionCategories(champ) : [];
  }


  // Badge rule (user, 2026-12-14): recognised >=4 slots =>
  // 「已Verified n/6」green (6/6 => 「✓ 已Verified 6/6」);
  // recognised 1-3 slots => 「部分Verified n/6」cyan.
  // n is always the honest recognised count — a 4/6 or 5/6 build is
  // never presented as 6/6, and completeness stays "partial" in data
  // until all 6 slots are recognised.
  function recognizedSlotCount(build) {
    const slots = build?.hudEvidence?.slots;
    if (build?.verifiedExplicitItems !== true || !Array.isArray(slots)) return 0;
    const ids = Array.isArray(build.explicitItemIds)
      ? build.explicitItemIds.filter(Boolean)
      : slots.filter((slot) => slot?.id).map((slot) => slot.id);
    return Math.min(6, ids.length);
  }

  // Display-level verified: >=4 recognised slots (not only full 6/6).
  function isHudVerified(build) {
    return recognizedSlotCount(build) >= 4;
  }

  function hudRank(build) {
    if (isHudVerified(build)) return 0;
    if (isPartialHud(build)) return 1;
    return 2;
  }

  function championVerifiedBuild(champId) {
    return (
      getSavedBuildsForChampion(champId)
        .filter(isHudVerified)
        .sort((a, b) => recognizedSlotCount(b) - recognizedSlotCount(a))[0] || null
    );
  }

  function championHasHudVerified(champId) {
    return Boolean(championVerifiedBuild(champId));
  }

  function championPartialBuild(champId) {
    return (
      getSavedBuildsForChampion(champId)
        .filter(isPartialHud)
        .sort((a, b) => recognizedSlotCount(b) - recognizedSlotCount(a))[0] || null
    );
  }

  // 部分Verified: HUD recognised 1-3 of 6 slots; the build is shown
  // with only the recognised items, never padded to six.
  function isPartialHud(build) {
    const n = recognizedSlotCount(build);
    return n >= 1 && n <= 3;
  }

  function evidenceSourceKind(build) {
    const method = String(build?.hudEvidence?.method || "").toLowerCase();
    if (method.includes("overlay")) return "overlay";
    if (method.includes("screenshot")) return "screenshot";
    return "hud";
  }

  function partialBadgeHtml(build, extraClass = "") {
    const n = recognizedSlotCount(build);
    const kind = evidenceSourceKind(build);
    const prefix = kind === "overlay" ? "overlay出裝表" : kind === "screenshot" ? "截圖" : "HUD";
    const cls = kind === "overlay" ? "overlay-badge" : "partial-badge";
    const label = kind === "overlay" ? `overlay部分 ${n}/6` : `部分Verified ${n}/6`;
    return `<span class="${cls} ${extraClass}" title="${prefix} 已辨識 ${n}/6 件裝備，其餘欄位請參考原片">${label}</span>`;
  }

  // Stale-version label (2027-01-02): a build recognised on an older
  // patch than the current seasonPatch stays visible but is marked
  // 待覆核 until re-checked on the current patch. last_verified is the
  // date it was last recognition-checked.
  function isStaleBuild(build) {
    return Boolean(build?.patch && state.seasonPatch && build.patch !== state.seasonPatch);
  }

  function staleBadgeHtml(build, extraClass = "") {
    if (!isStaleBuild(build)) return "";
    const lv = build.last_verified ? `，最後核實 ${build.last_verified}` : "";
    return `<span class="stale-badge ${extraClass}" title="此套路喺 ${escapeHtml(build.patch)} 版本核實，現版本 ${escapeHtml(state.seasonPatch)}${lv}，待覆核">待覆核 ${escapeHtml(build.patch)}</span>`;
  }

  function buildBadgeHtml(build, extraClass = "") {
    const stale = staleBadgeHtml(build, extraClass);
    if (isHudVerified(build)) return verifiedBadgeHtml(extraClass, build) + stale;
    if (isPartialHud(build)) return partialBadgeHtml(build, extraClass) + stale;
    // Curated/reference builds stay visible but are honestly labelled:
    // no HUD evidence backs their items, augments or tier.
    return unverifiedBadgeHtml(extraClass) + stale;
  }

  function verifiedBadgeHtml(extraClass = "", build = null) {
    const n = build ? recognizedSlotCount(build) : 6;
    const kind = build ? evidenceSourceKind(build) : "hud";
    if (kind === "overlay") {
      const label = n >= 6 ? "✓ overlay出裝表 6/6" : `overlay出裝表 ${n}/6`;
      const title =
        n >= 6
          ? "創作者於影片中附上的推薦出裝表（6/6 件）"
          : `創作者出裝表已辨識 ${n}/6 件裝備，其餘欄位請參考原片`;
      return `<span class="overlay-badge ${extraClass}" title="${title}">${label}</span>`;
    }
    const prefix = kind === "screenshot" ? "截圖計分板" : "實戰畫面";
    const label = n >= 6 ? `✓ 已Verified 6/6` : `已Verified ${n}/6`;
    const title =
      n >= 6
        ? `已Verified：從${prefix}確認完整 6/6 件裝備`
        : `已Verified：從${prefix}確認 ${n}/6 件裝備，其餘欄位請參考原片`;
    return `<span class="verified-badge ${extraClass}" title="${title}">${label}</span>`;
  }

  function unverifiedBadgeHtml(extraClass = "") {
    return `<span class="unverified-badge ${extraClass}" title="尚未經遊戲畫面核實裝備，建議點擊原片確認">未AI核實</span>`;
  }

  // Wrong-source / mechanism-reference builds: kept for reference value
  // (user decision), but prominently remarked — the source video does
  // not evidence this champion's build.
  const WRONG_SOURCE_BUILDS = {
    "leesin-shield-enchanter-support": "機制參考：來源片主角為弗拉迪米爾",
    "jarvan-aery-flag-support": "來源待核實：來源片為 AP 弗力貝爾",
    "malphite-double-ult-ap-nuke": "機制參考：來源片未包含墨菲特",
    "ryze-dual-silver-1000ap-tank": "機制參考：來源為通用模式教學",
    "tahmkench-phase-dusk-bees": "召喚峽谷參考：來源為召喚峽谷攻略，非海克斯大亂鬥"
  };

  function buildRemarkHtml(build) {
    const wrong = WRONG_SOURCE_BUILDS[build.id];
    if (wrong) {
      return `<div class="estimate-box wrong-source-box"><div class="estimate-head"><span class="estimate-badge">${escapeHtml(wrong.split("：")[0])}</span><span>${escapeHtml(wrong)}，下方配置僅供參考，請以原片為準。</span></div></div>`;
    }
    if (!isHudVerified(build) && !isPartialHud(build)) {
      return `<div class="estimate-box"><div class="estimate-head"><span class="estimate-badge">尚未核實</span><span>此套路尚未經實戰畫面核實，下方配置僅供參考，請以原片為準。</span></div></div>`;
    }
    const n = recognizedSlotCount(build);
    if (n < 6) {
      const label = n >= 4 ? `已Verified ${n}/6` : `部分Verified ${n}/6`;
      return `<div class="estimate-box"><div class="estimate-head"><span class="estimate-badge">${label}</span><span>此套路目前顯示已確認的 ${n}/6 件核心裝備，完整六神裝請參考原片。</span></div></div>`;
    }
    return "";
  }

  function unidentifiedBadgeHtml(extraClass = "") {
    return `<span class="unidentified-badge ${extraClass}" title="原片畫面模糊或遮擋，暫無法自動讀取裝備">無法辨認</span>`;
  }

  // Video HUD status: verified build > already watched but could not
  // classify （無法辨認） > not watched yet （未AI核實）.
  function bestBuildForVideo(video) {
    // Compilations share one videoId across champions; badge the video
    // by its best-evidenced build (>=4 verified > 1-3 partial > rest).
    return (
      state.builds
        .filter((b) => b.source?.videoId && b.source.videoId === video.videoId)
        .sort(
          (a, b) =>
            hudRank(a) - hudRank(b) ||
            recognizedSlotCount(b) - recognizedSlotCount(a)
        )[0] || null
    );
  }

  function videoHudStatus(video) {
    const build = bestBuildForVideo(video);
    if (build && isHudVerified(build)) return "verified";
    if (build && isPartialHud(build)) return "partial";
    if (state.hudCheckedIds?.has(video.videoId)) return "unidentified";
    return "unverified";
  }

  function videoStatusBadgeHtml(video, extraClass = "") {
    const status = videoHudStatus(video);
    if (status === "verified") return verifiedBadgeHtml(extraClass, bestBuildForVideo(video));
    if (status === "partial") {
      return partialBadgeHtml(bestBuildForVideo(video), extraClass);
    }
    if (status === "unidentified") return unidentifiedBadgeHtml(extraClass);
    return unverifiedBadgeHtml(extraClass);
  }

  // Sort videos: 已Verified (>=4/6) first, then 部分Verified (1-3/6),
  // then the rest; newest video date within a rank.
  function sortVideosByVerifiedThenDate(videos) {
    const rank = (v) => {
      const status = videoHudStatus(v);
      return status === "verified" ? 0 : status === "partial" ? 1 : 2;
    };
    return [...videos].sort(
      (a, b) =>
        rank(a) - rank(b) ||
        recognizedSlotCount(bestBuildForVideo(b)) - recognizedSlotCount(bestBuildForVideo(a)) ||
        String(b.publishedAt || "").localeCompare(String(a.publishedAt || ""))
    );
  }

  function getChampionBestTier(champId) {
    // No build carries evidenced tier data; OP/T1 labels were generated.
    return null;
  }

  function matchesBilingualSearch(champ, rawQuery) {
    if (!rawQuery) return true;
    const q = rawQuery.trim().toLowerCase();
    const qNorm = normSearchToken(rawQuery);
    if (!q) return true;

    if (champ.name.toLowerCase().includes(q)) return true;
    if ((champ.nameEn || "").toLowerCase().includes(q)) return true;
    if (normSearchToken(champ.nameEn).includes(qNorm)) return true;
    if (champ.id.toLowerCase().includes(qNorm)) return true;
    if ((champ.title || "").toLowerCase().includes(q)) return true;
    if ((champ.titleEn || "").toLowerCase().includes(q)) return true;
    if ((champ.aliases || []).some((a) => a.toLowerCase().includes(q))) return true;

    // Also match builds, categories, items, or augments on this champion
    if (getChampionCategories(champ).some((cat) => cat.toLowerCase() === q)) return true;
    for (const b of getSavedBuildsForChampion(champ.id)) {
      if (b.title.toLowerCase().includes(q)) return true;
      if ((b.source?.creator || "").toLowerCase().includes(q)) return true;
      if ((b.tags || []).some((t) => t.toLowerCase().includes(q))) return true;
      for (const iid of b.items?.core || []) {
        const it = state.items[iid];
        if (it && (it.name.toLowerCase().includes(q) || (it.aliases || []).some((al) => al.toLowerCase().includes(q)))) {
          return true;
        }
      }
      for (const augRef of b.augments || []) {
        const aug = state.augMap.get(augRef.id);
        if (aug && aug.name.toLowerCase().includes(q)) return true;
      }
    }
    return false;
  }

  function matchesAlphaRange(champ, range) {
    if (!range || range === "ALL") return true;
    const first = ((champ.nameEn || champ.id || "A").replace(/[^a-zA-Z]/g, "")[0] || "A").toUpperCase();
    const [start, end] = range.split("-");
    return first >= start && first <= end;
  }

  function applyBootstrapData(data, preserveSelection = false) {
    if (data.version) state.version = data.version;
    if (data.seasonPatch) state.seasonPatch = data.seasonPatch;
    if (data.autoSyncIntervalMinutes) state.autoSyncIntervalMinutes = data.autoSyncIntervalMinutes;
    if (data.champions) {
      state.champions = data.champions;
      // 通用輔助套路區: generic support overlay builds are not tied to a
      // single champion (demo heroes differ per segment), so they live
      // under a pseudo-champion in the 輔助 category instead of being
      // falsely attributed to e.g. Soraka/Lulu.
      const genericChamps = [
        { id: "GenericSupport", key: "generic-support", name: "通用輔助", nameEn: "Generic Support", title: "通用輔助套路（唔綁單一英雄）", titleEn: "Generic support builds", tags: ["Support"], primaryCategory: "輔助", baseCategories: ["輔助"], iconItem: "6621", aliases: ["通用輔助", "輔助套路"] },
        { id: "GenericAD", key: "generic-ad", name: "通用AD", nameEn: "Generic AD", title: "通用AD套路（唔綁單一英雄）", titleEn: "Generic AD builds", tags: ["Fighter"], primaryCategory: "AD", baseCategories: ["AD"], iconItem: "6699", aliases: ["通用AD", "AD套路"] },
        { id: "GenericMage", key: "generic-mage", name: "通用法師", nameEn: "Generic Mage", title: "通用法師套路（唔綁單一英雄）", titleEn: "Generic mage builds", tags: ["Mage"], primaryCategory: "AP", baseCategories: ["AP"], iconItem: "3089", aliases: ["通用法師", "法師套路"] },
        { id: "GenericMarksman", key: "generic-marksman", name: "通用射手", nameEn: "Generic Marksman", title: "通用射手套路（唔綁單一英雄）", titleEn: "Generic marksman builds", tags: ["Marksman"], primaryCategory: "AD", baseCategories: ["AD"], iconItem: "6676", aliases: ["通用射手", "射手套路"] },
        { id: "GenericAugment", key: "generic-augment", name: "通用海克斯", nameEn: "Generic Augment", title: "純海克斯強化推薦（唔綁單一英雄與裝備）", titleEn: "Pure augment recommendations", tags: ["Mage", "Fighter", "Support", "Marksman", "Assassin", "Tank"], primaryCategory: "海克斯", baseCategories: ["戰士", "法師", "刺客", "射手", "坦克", "輔助"], iconItem: "3152", aliases: ["通用海克斯", "海克斯通用", "符文推薦", "純符文", "海克斯強化", "麵包三明治", "終極革新", "沉重皇冠", "基本功"] }
      ];
      for (const g of genericChamps) {
        if ((data.builds || []).some((b) => b.championId === g.id) &&
            !state.champions.some((c) => c.id === g.id)) {
          const { iconItem, ...rest } = g;
          state.champions = [...state.champions, { ...rest,
            avatar: `https://ddragon.leagueoflegends.com/cdn/16.24.1/img/item/${iconItem}.png`,
            splash: `https://ddragon.leagueoflegends.com/cdn/16.24.1/img/item/${iconItem}.png` }];
        }
      }
      state.champMap = new Map(state.champions.map((c) => [c.id, c]));
      state.champKeyMap = new Map(state.champions.map((c) => [String(c.key), c]));
    }
    if (data.items) state.items = data.items;
    if (data.augments) {
      state.augments = data.augments;
      state.augMap = new Map(data.augments.map((a) => [a.id, a]));
    }
    if (data.builds) {
      if (state.isStaticMode) {
        const localBuilds = loadLocalCustomBuilds();
        const remoteFiltered = data.builds.filter((rb) => !localBuilds.some((lb) => lb.id === rb.id));
        state.builds = [...localBuilds, ...remoteFiltered];
      } else {
        state.builds = data.builds;
      }
    }
    if (data.channels) state.channels = data.channels;
    if (data.channelFeed) state.channelFeed = data.channelFeed;
    if (data.lastGlobalSyncAt !== undefined) state.lastGlobalSyncAt = data.lastGlobalSyncAt;

    const champ = state.champMap.get(state.selectedChampionId) || state.champions[0];
    if (champ) {
      const effBuilds = getEffectiveBuildsForChampion(champ);
      if (!preserveSelection || !effBuilds.some((b) => b.id === state.selectedBuildId)) {
        state.selectedBuildId = effBuilds[0]?.id || null;
      }
    }

    renderAll();
    populateImportChampSelect();
    if (!state.hexdata) {
      fetch("./data/hexdata-augments.json").then(r=>r.ok?r.json():null).then(d=>{ if(d){state.hexdata=d; renderAugmentsView(); renderBuildStage(); renderChampionGrid();} }).catch(()=>{});
    }
  }

  function renderAll() {
    renderHeaderCounters();
    renderFeaturedStrip();
    renderAllocationOverview();
    renderChampionGrid();
    renderBuildStage();
    renderTierListStage();
    renderAugmentsView();
    renderFeedView();
  }

  function renderHeaderCounters() {
    els.patchBadge.textContent = `v${state.seasonPatch}`;
    els.badgeBuildsCount.textContent = `${state.builds.length}`;
    els.badgeFeedCount.textContent = `${state.channelFeed.length}`;
    els.channelsCount.textContent = `${state.channels.length}`;
    els.syncStatusLabel.textContent = formatRelativeSync(state.lastGlobalSyncAt);
  }

  function renderFeaturedStrip() {
    const rank = hudRank;
    const featured = [...state.builds]
      .sort(
        (a, b) =>
          rank(a) - rank(b) ||
          recognizedSlotCount(b) - recognizedSlotCount(a) ||
          Number(Boolean(b.featured)) - Number(Boolean(a.featured)) ||
          String(b.source?.publishedAt || "").localeCompare(String(a.source?.publishedAt || ""))
      )
      .slice(0, 6);

    els.featuredStrip.innerHTML = featured
      .map((b) => {
        const champ = state.champMap.get(b.championId);
        if (!champ) return "";
        const isActive = state.activeView === "builds" && state.selectedBuildId === b.id;
        return `
          <button
            type="button"
            class="featured-chip ${isActive ? "active" : ""}"
            data-jump-champ="${escapeHtml(champ.id)}"
            data-jump-build="${escapeHtml(b.id)}"
          >
            ${renderImg(champ.avatar, champ.name, 'loading="lazy"')}
            <span class="cat-pill cat-${escapeHtml(getChampionPrimaryCategory(champ))}" style="padding: 0 4px; font-size: 0.64rem;">${escapeHtml(getChampionPrimaryCategory(champ))}</span>
            <span>${escapeHtml(champ.name)} ${escapeHtml(champ.nameEn)}</span>
          </button>
        `;
      })
      .join("");
  }

  function renderAllocationOverview() {
    const totalBuilds = Math.max(1, state.builds.length);
    els.allocationCards.innerHTML = CATEGORIES.map((cat) => {
      const meta = CATEGORY_META[cat];
      const catBuilds = state.builds.filter((b) => getBuildCategories(b).includes(cat));
      const catChamps = state.champions.filter((c) => getChampionCategories(c).includes(cat));
      const pct = Math.max(10, Math.round((catBuilds.length / totalBuilds) * 100));
      const isActive = state.roleFilter === cat;

      const sampleNames = [...catBuilds].sort((a,b)=>hudRank(a)-hudRank(b)||recognizedSlotCount(b)-recognizedSlotCount(a))
        .slice(0, 3)
        .map((b) => {
          const ch = state.champMap.get(b.championId);
          return ch ? `${ch.name} (${ch.nameEn})` : "";
        })
        .filter((v, i, arr) => v && arr.indexOf(v) === i)
        .join(" · ");

      return `
        <button
          type="button"
          class="alloc-card ${isActive ? "active" : ""}"
          data-alloc-role="${escapeHtml(cat)}"
          title="點擊篩選 ${escapeHtml(cat)} 英雄與套路"
        >
          <div class="alloc-top">
            <span class="alloc-title">
              <span class="cat-pill cat-${escapeHtml(cat)}">${escapeHtml(cat)}</span>
              <span>${escapeHtml(meta.label.replace(/^[A-Z]+\s*/, ""))}</span>
            </span>
            <span class="alloc-counts">${catBuilds.length} 影片套路 · ${catChamps.length} 英雄</span>
          </div>
          <div class="alloc-bar-track">
            <div class="alloc-bar-fill ${meta.fillClass}" style="width: ${pct}%;"></div>
          </div>
          <div class="alloc-samples">${escapeHtml(sampleNames || meta.desc)}</div>
        </button>
      `;
    }).join("");
  }

  function renderChampionGrid() {
    const buildsCountByChamp = new Map();
    for (const b of state.builds) {
      buildsCountByChamp.set(b.championId, (buildsCountByChamp.get(b.championId) || 0) + 1);
    }
    // Uncertain-video champions also count as YouTuber video套路 for
    // filtering/sorting, even without a build (no build table shown).
    const buildSourceIds = new Set(state.builds.map((b) => b.source?.videoId).filter(Boolean));
    const uncertainCountByChamp = new Map();
    for (const v of state.channelFeed || []) {
      if (buildSourceIds.has(v.videoId)) continue;
      const segChamp = (state.videoSegments[v.videoId] || []).map((sg) => sg.championId);
      const champIds = segChamp.length
        ? segChamp
        : v.detectedChampionId && (v.championInTitle === true || v.isBuildCandidate === true)
          ? [v.detectedChampionId]
          : [];
      for (const cid of champIds) {
        uncertainCountByChamp.set(cid, (uncertainCountByChamp.get(cid) || 0) + 1);
      }
    }

    const filtered = state.champions.filter((c) => {
      const count = buildsCountByChamp.get(c.id) || 0;
      if (state.videoOnly && count === 0 && !(uncertainCountByChamp.get(c.id) > 0)) return false;
      if (state.roleFilter !== "ALL") {
        const cats = getChampionCategories(c);
        if (!cats.includes(state.roleFilter)) return false;
      }
      if (!matchesAlphaRange(c, state.alphaFilter)) return false;
      return matchesBilingualSearch(c, state.searchQuery);
    });

    // Sort rule (user 2026-12-14): Verified pinned top, unverified last.
    // 已Verified (>=4/6, more slots first) > 部分Verified (1-3/6) >
    // 未AI核實/未肯定 > no record. Applies even under A-Z filter.
    const champRank = (c) => {
      const builds = getSavedBuildsForChampion(c.id);
      if (!builds.length) return (uncertainCountByChamp.get(c.id) || 0) > 0 ? 2 : 3;
      return Math.min(...builds.map(hudRank));
    };
    const champSlots = (c) => Math.max(0, ...getSavedBuildsForChampion(c.id).map(recognizedSlotCount));
    filtered.sort((a, b) =>
      champRank(a) - champRank(b) ||
      champSlots(b) - champSlots(a) ||
      (buildsCountByChamp.get(b.id) || 0) - (buildsCountByChamp.get(a.id) || 0) ||
      (uncertainCountByChamp.get(b.id) || 0) - (uncertainCountByChamp.get(a.id) || 0) ||
      (a.nameEn || a.id).localeCompare(b.nameEn || b.id)
    );

    const isGen = (c) => String(c.id || "").startsWith("Generic");
    const genericCount = filtered.filter(isGen).length;
    const realChampCount = filtered.length - genericCount;
    const totalGeneric = state.champions.filter(isGen).length;
    const totalReal = state.champions.length - totalGeneric;
    els.champCountText.textContent = genericCount > 0
      ? `${realChampCount} 英雄 + ${genericCount} 通用`
      : `${realChampCount} / ${totalReal} 英雄`;

    if (filtered.length === 0) {
      els.championGrid.innerHTML = `
        <div style="grid-column: 1 / -1; text-align: center; padding: 2rem 0.5rem; color: var(--text-muted); font-size: 0.8rem;">
          找不到符合條件的中英文英雄
        </div>
      `;
      return;
    }

    // Generic builds （通用輔助/AD/法師/射手） sit at the top of the
    // category column, separated from champions (user 2026-12-27).
    const genericTiles = filtered.filter((c) => c.id.startsWith("Generic"));
    const championTiles = filtered.filter((c) => !c.id.startsWith("Generic"));
    const tileHtml = (c) => {
        const vCount = buildsCountByChamp.get(c.id) || 0;
        const uCount = uncertainCountByChamp.get(c.id) || 0;
        const bestTier = getChampionBestTier(c.id);
        const isSelected = c.id === state.selectedChampionId;
        const verifiedBuild = championVerifiedBuild(c.id);
        const hasVerified = Boolean(verifiedBuild);
        const partialBuild = championPartialBuild(c.id);
        const showUnverified = !hasVerified && !partialBuild && (vCount > 0 || uCount > 0);
        const rdCount = realDataSetsFor(c.id).length;
        return `
          <button
            type="button"
            class="champ-tile ${vCount > 0 || uCount > 0 || rdCount > 0 ? "has-video" : "no-record"} ${isSelected ? "selected" : ""} ${hasVerified ? "has-verified" : ""} ${partialBuild ? "has-partial" : ""} ${showUnverified ? "has-unverified" : ""}"
            data-champ-id="${escapeHtml(c.id)}"
            title="${escapeHtml(c.name)} / ${escapeHtml(c.nameEn)}（${vCount > 0 ? `${vCount} 套影片記錄` : rdCount > 0 ? `${rdCount} 套真實數據` : "真實數據載入中"}）"
          >
            ${hasVerified || partialBuild || showUnverified ? `<span class="tile-badges">${hasVerified ? verifiedBadgeHtml("", verifiedBuild) : ""}${partialBuild ? partialBadgeHtml(partialBuild) : ""}${showUnverified ? unverifiedBadgeHtml() : ""}</span>` : ""}
            <div class="champ-avatar-wrap">
              ${renderImg(c.avatar, `${c.name} ${c.nameEn}`, 'loading="lazy" width="52" height="52"')}
              ${vCount > 0 ? `<span class="champ-video-dot">${vCount}片</span>` : uCount > 0 ? `<span class="champ-video-dot champ-uncertain-dot">未肯定${uCount}片</span>` : `<span class="champ-norecord-dot champ-realdata-dot">${rdCount > 0 ? `真實數據${rdCount}套` : "真實數據"}</span>`}
              ${bestTier ? `<span class="champ-corner-tier corner-${bestTier}">${bestTier}</span>` : ""}
            </div>
            <span class="champ-cn">${escapeHtml(c.name)}</span>
            <span class="champ-en">${escapeHtml(c.nameEn || c.id)}</span>
          </button>
        `;
    };
    const sectionHead = (label) =>
      `<div class="champ-section-head" role="heading" aria-level="3">${label}</div>`;
    els.championGrid.innerHTML =
      (genericTiles.length
        ? sectionHead("通用套路（唔綁單一英雄）") + `<div class="generic-tile-strip">${genericTiles.map(tileHtml).join("")}</div>`
        : "") +
      (championTiles.length
        ? (genericTiles.length ? sectionHead("英雄") : "") + championTiles.map(tileHtml).join("")
        : "");

  }

  /* ==========================================================================
     HEX.GG 1~15 Level Skill Priority Matrix Generator
     ========================================================================== */

  function buildSkillMatrixHtml(prio) {
    if (!Array.isArray(prio) || prio.length !== 3 || !prio.every((k) => ["Q", "W", "E"].includes(k))) {
      return ""; // 未有記錄: never invent a skill order
    }
    const order = prio;
    const [first, second, third] = order;
    // Standard ARAM level 1-15 allocation (start lvl 3 with Q/W/E, R at 6, 11)
    const lvlPick = {
      1: first,
      2: second,
      3: third,
      4: first,
      5: first,
      6: "R",
      7: first,
      8: second,
      9: first,
      10: second,
      11: "R",
      12: second,
      13: second,
      14: third,
      15: third
    };

    const levels = Array.from({ length: 15 }, (_, i) => i + 1);
    const headerRow = `<tr><th>技能</th>${levels.map((l) => `<th>${l}</th>`).join("")}</tr>`;
    const rows = ["Q", "W", "E", "R"]
      .map((sk) => {
        const cells = levels
          .map((l) => {
            const hit = lvlPick[l] === sk;
            if (!hit) return `<td></td>`;
            const cls = sk === "R" ? "sm-ult skill-R" : `sm-active skill-${sk}`;
            return `<td class="${cls}">${sk}</td>`;
          })
          .join("");
        return `<tr><td class="sm-label skill-${sk}">${sk}</td>${cells}</tr>`;
      })
      .join("");

    return `
      <table class="skill-matrix" aria-label="1至15級技能點法表">
        <thead>${headerRow}</thead>
        <tbody>${rows}</tbody>
      </table>
    `;
  }

  function renderItemSlot(itemId, stepNum = null, build = null) {
    const it = state.items[itemId];
    if (!it) return "";
    const isInspected = state.inspectedItemId === itemId;
    return `
      <button
        type="button"
        class="item-slot ${isInspected ? "inspected" : ""} ${build?.destinyItemId === itemId ? "is-destiny" : ""}"
        ${build?.destinyItemId === itemId ? 'title="命定武器：呢件裝備擊殺會永久成長"' : ""}
        data-inspect-item="${escapeHtml(itemId)}"
      >
        ${stepNum !== null ? `<span class="item-step-num">#${stepNum}</span>` : ""}
        ${build?.destinyItemId === itemId ? `<span class="destiny-badge">命定</span>` : ""}
        ${renderImg(it.icon, it.name, 'class="item-icon" loading="lazy" width="42" height="42"')}
        <span class="item-name">${escapeHtml(it.name)}</span>
        <span class="item-gold">${it.gold}g</span>
      </button>
    `;
  }

  function renderItemInspector(build) {
    const defaultId =
      state.inspectedItemId && state.items[state.inspectedItemId]
        ? state.inspectedItemId
        : (build.items?.core && build.items.core[0]) || "3084";

    const it = state.items[defaultId];
    if (!it) return "";
    const aliasStr = it.aliases && it.aliases.length > 0 ? `（俗稱：${it.aliases.slice(0, 3).join(" / ")}）` : "";

    return `
      <div class="item-inspector">
        ${renderImg(it.icon, it.name, 'width="38" height="38"')}
        <div style="min-width: 0; flex: 1;">
          <div style="display: flex; align-items: center; gap: 0.5rem; flex-wrap: wrap; font-weight: 700; font-size: 0.85rem;">
            <span>${escapeHtml(it.name)}</span>
            <span style="font-size: 0.75rem; color: var(--text-muted); font-weight: 500;">${escapeHtml(aliasStr)}</span>
            <span class="patch-pill">${it.gold}g</span>
          </div>
          <div style="font-size: 0.77rem; color: var(--text-secondary); margin-top: 2px;">
            ${escapeHtml(it.description || it.plaintext || "點擊任意裝備圖示查看海克斯大亂鬥詳細屬性與被動效果。")}
          </div>
        </div>
      </div>
    `;
  }

  /* ==========================================================================
     HEX.GG Single Champion Build Analysis Stage
     ========================================================================== */

  // Uncertain builds belong on the champion page with a 6-slot
  // ESTIMATE shown for reference, always remarked 未肯定估算:
  // it is not the video's confirmed equipment.
  // Only place a video under a champion when the champion is in the
  // title (isBuildCandidate is the proxy in older feed data).
  function getUncertainVideoRefs(champ, excludeVideoIds = new Set()) {
    const refs = [];
    for (const v of state.channelFeed || []) {
      if (excludeVideoIds.has(v.videoId)) continue;
      // Compilation segment for this champion beats whole-video detection.
      const seg = (state.videoSegments[v.videoId] || []).find(
        (sg) => sg.championId === champ.id
      );
      if (seg) {
        refs.push({ ...v, segment: seg });
      } else if (
        v.detectedChampionId === champ.id &&
        (v.championInTitle === true || v.isBuildCandidate === true)
      ) {
        refs.push(v);
      }
    }
    return sortVideosByVerifiedThenDate(refs);
  }

  function segmentTimeLabel(sec) {
    const m = Math.floor((sec || 0) / 60);
    const s = String((sec || 0) % 60).padStart(2, "0");
    return `${m}:${s}`;
  }

  function estimateItemsHtml(v) {
    // Only AI-recognized info from THIS video is shown. Template /
    // category estimates are hidden: not recognized from the video,
    // so do not display invented item icons.
    const augs = (v.detectedAugmentIds || [])
      .map((aid) => state.augMap.get(aid))
      .filter(Boolean);
    const augHtml = augs.length
      ? `<div class="estimate-items">${augs.map((a) => `<span class="estimate-item" title="${escapeHtml(a.name)}">${a.icon ? renderImg(a.icon, a.name, 'loading="lazy" width="34" height="34"') : ""}<span>${escapeHtml(a.name)}</span></span>`).join("")}</div>`
      : "";
    return `
      <div class="estimate-box">
        <div class="estimate-head">
          <span class="estimate-badge">未AI核實</span>
          <span>未有完整裝備清單，請觀看原片確認</span>
        </div>
        ${augHtml}
      </div>`;
  }

  function renderUncertainVideoRefsHtml(videos) {
    if (!videos.length) return "";
    return `
      <div class="opgg-card">
        <div class="opgg-card-header">
          <h3>
            <span>未肯定出裝影片（${videos.length} 部）</span>
            <span class="en-sub">只列已確認資訊，完整裝備請觀看 YouTube 原片</span>
          </h3>
        </div>
        <div class="opgg-card-body">
          <div class="feed-grid">
            ${videos
              .map(
                (v) => `
                  <article class="feed-card is-${videoHudStatus(v)}">
                    <div class="feed-thumb">
                      ${renderImg(v.thumbnail, v.title, 'loading="lazy"')}
                      ${videoStatusBadgeHtml(v, "badge-on-thumb")}
                    </div>
                    <div class="feed-body">
                      <div class="feed-meta">
                        ${videoStatusBadgeHtml(v)}
                        <a href="${escapeHtml(safeExternalUrl(v.channelUrl))}" target="_blank" rel="noopener noreferrer">@${escapeHtml(v.channelName)}</a>
                        <span>${escapeHtml(v.publishedAt || "")} ${v.isShorts ? "· Shorts" : ""}</span>
                      </div>
                      <h3 class="feed-title">${escapeHtml(v.title)}</h3>
                      ${v.segment ? `<p class="segment-label">合輯分段 ${segmentTimeLabel(v.segment.start)}–${segmentTimeLabel(v.segment.end)}｜${escapeHtml(v.segment.label)}</p>` : ""}
                      ${v.detectionNote ? `<p class="segment-label">⚠ ${escapeHtml(v.detectionNote)}</p>` : ""}
                      ${estimateItemsHtml(v)}
                      <div class="feed-actions">
                        <a class="btn btn-sm btn-primary" href="${escapeHtml(safeExternalUrl(v.videoUrl))}${v.segment ? `&t=${v.segment.start}s` : ""}" target="_blank" rel="noopener noreferrer">前往 YouTube 原片${v.segment ? `（${segmentTimeLabel(v.segment.start)}）` : ""} ↗</a>
                      </div>
                    </div>
                  </article>
                `
              )
              .join("")}
          </div>
        </div>
      </div>
    `;
  }

  function renderBuildStage() {
    const champ = state.champMap.get(state.selectedChampionId) || state.champions[0];
    if (!champ) return;

    const effBuilds = getEffectiveBuildsForChampion(champ);
    const champCats = getChampionCategories(champ);

    if (effBuilds.length === 0) {
      state.selectedBuildId = null;
      const resolvedSplash = resolveImgSrc(champ.splash);
      const rawSplash = normalizeRawImgUrl(champ.splash);
      const ytSearchUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(`海克斯大亂鬥 ${champ.name} ${champ.nameEn} 套路`)}`;
      const relatedVideos = getUncertainVideoRefs(champ);
      const explicitAugMap = new Map();
      for (const v of relatedVideos) {
        for (const aid of v.detectedAugmentIds || []) {
          const augObj = state.augMap.get(aid);
          if (augObj && !explicitAugMap.has(aid)) {
            explicitAugMap.set(aid, { aug: augObj, video: v });
          }
        }
      }
      const explicitAugEntries = Array.from(explicitAugMap.values());

      const explicitAugsHtml =
        explicitAugEntries.length > 0
          ? `
            <div class="opgg-card">
              <div class="opgg-card-header">
                <h3>
                  <span>已確認海克斯強化推薦（${explicitAugEntries.length} 項）</span>
                  <span class="en-sub">僅顯示影片明確提及之海克斯強化，未額外推測裝備或 AD/AP 定位</span>
                </h3>
              </div>
              <div class="opgg-card-body">
                <div class="aug-table-list">
                  ${explicitAugEntries
                    .map(
                      ({ aug, video }) => `
                        <div class="aug-row">
                          <div class="aug-row-icon">
                            ${aug.icon ? renderImg(aug.icon, aug.name, 'loading="lazy" width="38" height="38"') : "✦"}
                          </div>
                          <div class="aug-row-main">
                            <div class="aug-row-title">
                              <strong>${escapeHtml(aug.name)}</strong>
                              <span class="aug-rarity-pill rarity-${escapeHtml(aug.rarity || "gold")}">${escapeHtml(TIER_LABELS[aug.rarity] || "黃金")}</span>
                              <span class="patch-pill">來自 @${escapeHtml(video.channelName)} 實戰片</span>
                            </div>
                            <div class="aug-row-desc">${escapeHtml(aug.description || video.title)}</div>
                          </div>
                          <div class="aug-row-rate" style="min-width: 112px;">
                            <a class="btn btn-sm" href="${escapeHtml(safeExternalUrl(video.videoUrl))}" target="_blank" rel="noopener noreferrer">睇原片 ↗</a>
                          </div>
                        </div>
                      `
                    )
                    .join("")}
                </div>
              </div>
            </div>
          `
          : "";

      const relatedVideosHtml = renderUncertainVideoRefsHtml(relatedVideos);

    els.buildStage.innerHTML = `
        <div class="opgg-header-card">
          <div class="opgg-header-splash" style="background-image: url('${escapeHtml(resolvedSplash)}'), url('${escapeHtml(rawSplash)}');"></div>
          <div class="opgg-header-overlay"></div>
          <div class="opgg-header-body">
            <div class="opgg-header-top">
              <div class="opgg-champ-profile">
                <div class="opgg-portrait-box">
                  ${renderImg(champ.avatar, `${champ.name} ${champ.nameEn}`, 'width="64" height="64"')}
                  <span class="opgg-portrait-tier opgg-tier-NONE">${explicitAugEntries.length > 0 ? "僅海克斯" : "真實數據"}</span>
                </div>
                <div class="opgg-title-block">
                  <h2>
                    <span>${escapeHtml(champ.name)}</span>
                    <span class="opgg-en-name">${escapeHtml(champ.nameEn || champ.id)}</span>
                  </h2>
                  <div class="opgg-subtitle-row">
                    <span class="opgg-epithet">${escapeHtml(champ.title)} · ${escapeHtml(champ.titleEn || "")}</span>
                  </div>
                </div>
              </div>

              <div style="display: flex; gap: 0.45rem; flex-wrap: wrap;">
                <button type="button" class="btn btn-sm btn-subtle" data-go-tierlist="1">查看全部已驗證套路</button>
                <button type="button" class="btn btn-sm btn-primary" data-add-for-champ="${escapeHtml(champ.id)}">
                  + 投稿 ${escapeHtml(champ.name)} 新套路
                </button>
              </div>
            </div>
          </div>
        </div>

        ${explicitAugsHtml}

        ${championAugmentsPanelHtml(champ)}

        ${championRealDataHtml(champ)}

        ${
          explicitAugEntries.length === 0
            ? `
              <div class="no-record-card">
                <span class="no-record-badge">真實數據出裝見上 · Real Data Builds Above</span>
                <h3>「${escapeHtml(champ.name)}（${escapeHtml(champ.nameEn || champ.id)}）」暫時未有已核實出裝，上方真實數據出裝可參考</h3>
                <p>
                  為確保資料 100% 準確不誤導，系統不會胡亂推測裝備或 AD/AP 定位。${
                    relatedVideos.length > 0
                      ? "下方已列出追蹤頻道抓取到的實戰影片，可直接觀看原片參考！"
                      : "你可以直接去 YouTube 搜尋最新實戰影片，或貼上連結手動整理收錄！"
                  }
                </p>
                <div style="display: flex; gap: 0.6rem; flex-wrap: wrap; justify-content: center; margin-top: 0.4rem;">
                  <a class="btn btn-sm" href="${escapeHtml(ytSearchUrl)}" target="_blank" rel="noopener noreferrer">
                    去 YouTube 搜尋「${escapeHtml(champ.name)} 海克斯大亂鬥」↗
                  </a>
                  <button type="button" class="btn btn-sm btn-primary" data-add-for-champ="${escapeHtml(champ.id)}">
                    + 貼上影片連結新增 ${escapeHtml(champ.name)} 套路
                  </button>
                </div>
              </div>
            `
            : ""
        }

        ${relatedVideosHtml}
      `;
      return;
    }

    let activeBuild = effBuilds.find((b) => b.id === state.selectedBuildId) || effBuilds[0];
    if (activeBuild && state.selectedBuildId !== activeBuild.id) {
      state.selectedBuildId = activeBuild.id;
    }

    const tier = null; // tier labels are not evidenced; never display
    const cat = getChampionPrimaryCategory(champ);

    const buildTabsHtml = effBuilds
      .map((b) => {
        const isAct = b.id === activeBuild.id;
        const bCat = getChampionPrimaryCategory(champ);
        return `
          <button
            type="button"
            class="opgg-build-tab ${isAct ? "active" : ""}"
            data-select-build="${escapeHtml(b.id)}"
          >
            <div class="b-tab-meta">
              ${buildBadgeHtml(b, "dc-badge-inline")}
              <span class="cat-pill cat-${escapeHtml(bCat)}">${escapeHtml(bCat)}</span>
              ${b.category ? `<span class="cat-pill cat-${escapeHtml(b.category)}">${escapeHtml(b.category)}流</span>` : ""}
              <span>${b.isTemplate ? "通用推薦" : `@${escapeHtml(b.source?.creator || "YouTuber")}`}</span>
              ${WRONG_SOURCE_BUILDS[b.id] ? `<span class="estimate-badge">${escapeHtml(WRONG_SOURCE_BUILDS[b.id].split("：")[0])}</span>` : ""}
            </div>
            <div class="b-tab-title">${escapeHtml(b.title)}</div>
          </button>
        `;
      })
      .join("");

    // Summoners & Skill Priority
    const sumSpells = activeBuild.summoners && activeBuild.summoners.length === 2
      ? activeBuild.summoners
      : []; // 未有記錄: never invent summoner spells
    const sumIconsHtml = sumSpells
      .map((sp) => {
        const spUrl = `https://ddragon.leagueoflegends.com/cdn/${state.version}/img/spell/${sp}.png`;
        const spName = SUMMONER_NAMES[sp] || sp;
        return renderImg(spUrl, spName, `title="${escapeHtml(spName)}" width="34" height="34"`);
      })
      .join("");

    const prio = Array.isArray(activeBuild.skillPriority) &&
      activeBuild.skillPriority.length === 3 &&
      activeBuild.skillPriority.every((k) => ["Q", "W", "E"].includes(k))
      ? activeBuild.skillPriority
      : []; // 未有記錄: never invent skill order
    const prioHtml = prio
      .map((sk, i) => {
        const box = `<span class="skill-key-box skill-${sk}">${sk}</span>`;
        return i < 2 ? `${box}<span class="opgg-chevron">▶</span>` : box;
      })
      .join("");

    // Augments Rows
    const augmentsRowsHtml = (activeBuild.augments || [])
      .map((augRef, idx) => {
        const aug = state.augMap.get(augRef.id) || {
          id: augRef.id,
          name: augRef.name || augRef.id,
          rarity: null, // 未收錄: never invent a rarity
          icon: "",
          description: ""
        };
        const rawDesc = augRef.synergy || aug.description || "";
        const effectDesc = rawDesc && !/^海克斯大亂鬥強化裝置（.*）$/.test(rawDesc.trim())
          ? rawDesc
          : "暫無效果詳情";
        const rate = typeof augRef.rate === "number" ? augRef.rate : null;
        return `
          <div class="aug-row">
            <div class="aug-row-icon">
              ${aug.icon ? renderImg(aug.icon, aug.name, 'loading="lazy" width="38" height="38"') : "✦"}
            </div>
            <div class="aug-row-main">
              <div class="aug-row-title">
                <strong>${escapeHtml(aug.name)}</strong>
                <span class="aug-rarity-pill rarity-${escapeHtml(aug.rarity || "unknown")}">${escapeHtml(TIER_LABELS[aug.rarity] || "未收錄")}</span>
                <span class="patch-pill">${escapeHtml(augRef.priority || "S 核心")}</span>

              </div>
              <div class="aug-row-desc">${escapeHtml(effectDesc)}</div>
            </div>
            ${rate === null ? "" : `<div class="aug-row-rate">
              <span class="rate-num">${rate}%</span>
              <span class="rate-label">套路契合度</span>
              <div class="rate-bar"><div class="rate-bar-fill" style="width: ${rate}%;"></div></div>
            </div>`}
          </div>
        `;
      })
      .join("");

    // Items Rows (HEX.GG structured table)
    const starterHtml = (activeBuild.items?.starter || [])
      .map((iid) => renderItemSlot(iid))
      .join("");

    // Smart display-time item order (does NOT alter data/db.json or hudEvidence.slots):
    // Starter -> #1 Rush/Core -> Tier-2 Boots -> Mid-game Core -> Late-game Pen/Deathcap/Jak'Sho
    const sortItemsLogicalOrder = (rawIds) => {
      const STARTER = new Set(["3112", "2051", "3177", "1054", "1055", "1056", "1082", "1083", "3070"]);
      const BASIC_BOOTS = new Set(["1001", "2422"]);
      const T2_BOOTS = new Set(["3006", "3008", "3009", "3020", "3047", "3111", "3117", "3158", "3010", "3013", "3170", "3171", "3172", "3173", "3174", "3175", "3176"]);
      const RUSH = new Set([
        "3084", "6657", "3118", "6697", "6676", "4646", "3100", "3508", "3153", "6672", "3087",
        "2503", "6655", "4628", "6696", "6692", "3142", "3078", "6610", "6631", "6698", "3748",
        "3074", "4633", "3115", "6617", "6620", "3504", "3003", "3004", "3124", "3091", "6694",
        "6691", "3161", "6630", "3071", "6632", "4005", "3190", "6621", "2501", "3083"
      ]);
      const LATE = new Set(["3026", "3072", "3157", "3102", "2504"]);
      const VERY_LATE = new Set(["3089", "3135", "3036", "3033", "6665"]);
      const isBoot = (id) => {
        if (!id) return false;
        const s = String(id);
        return T2_BOOTS.has(s) || (state.items[s]?.tags?.includes("Boots") && !BASIC_BOOTS.has(s));
      };
      const nonNull = rawIds.filter(Boolean);
      const nulls = rawIds.filter((x) => !x);
      const starters = [];
      const basicBoots = [];
      const t2Boots = [];
      const rest = [];
      nonNull.forEach((id, idx) => {
        const s = String(id);
        if (STARTER.has(s)) starters.push({ id, idx });
        else if (BASIC_BOOTS.has(s)) basicBoots.push({ id, idx });
        else if (isBoot(s)) t2Boots.push({ id, idx });
        else {
          const st = RUSH.has(s) ? 2 : VERY_LATE.has(s) ? 5 : LATE.has(s) ? 4 : 3;
          rest.push({ id, idx, st });
        }
      });
      rest.sort((a, b) => a.st - b.st || a.idx - b.idx);
      const out = [...starters.map((x) => x.id), ...basicBoots.map((x) => x.id)];
      if (rest.length > 0) {
        out.push(rest[0].id);
        out.push(...t2Boots.map((x) => x.id));
        out.push(...rest.slice(1).map((x) => x.id));
      } else {
        out.push(...t2Boots.map((x) => x.id));
      }
      return [...out, ...nulls];
    };

    const rawCoreIds = activeBuild.items?.core || [];
    const coreIds = sortItemsLogicalOrder(rawCoreIds);
    const itemsWereReordered = JSON.stringify(rawCoreIds) !== JSON.stringify(coreIds);
    const detectedBootsId =
      activeBuild.items?.boots ||
      coreIds.find((id) => ["3020", "3006", "3008", "3158", "3111", "3009", "3047"].includes(id)) ||
      ""; // no boots recorded, do not invent Sorcerer's Shoes
    const nonBootsCore = coreIds.filter((id) => id !== detectedBootsId);
    const core3Ids = nonBootsCore.slice(0, 3);

    const core3Html = core3Ids
      .map((iid, idx) => {
        const slot = renderItemSlot(iid, idx + 1, activeBuild).replace('class="item-slot', `style="--i:${idx}" class="item-slot`);
        return idx < core3Ids.length - 1 ? `${slot}<span class="opgg-chevron core3-link" aria-hidden="true"></span>` : slot;
      })
      .join("");

    // v9: full 6 — core-3 items are tagged so users can map them at a glance;
    // unconfirmed slots stay visibly empty (never filled with a guessed item).
    const core3Set = new Set(core3Ids);
    const full6Slots = coreIds.map((iid, idx) => {
      const slot = renderItemSlot(iid, idx + 1, activeBuild);
      return slot.replace('class="item-slot', `style="--i:${idx}" class="item-slot${core3Set.has(iid) ? " is-core3" : ""}`);
    });
    for (let k = coreIds.length; k < 6; k++) {
      full6Slots.push(`<span class="item-slot is-empty" style="--i:${k}" aria-label="第 ${k + 1} 格未確認"><span class="item-step-num">#${k + 1}</span><span class="empty-slot-box" aria-hidden="true"></span><span class="item-name">未確認</span></span>`);
    }
    const full6Html = full6Slots
      .map((slot, idx) => (idx < full6Slots.length - 1 ? `${slot}<span class="opgg-chevron" aria-hidden="true">→</span>` : slot))
      .join("");

    const sitItems = activeBuild.items?.situational || [];
    const sitHtml = sitItems
      .map((s) => {
        const it = state.items[s.id];
        if (!it) return "";
        return `
          <div class="sit-chip" data-inspect-item="${escapeHtml(it.id)}">
            ${renderImg(it.icon, it.name, 'loading="lazy" width="32" height="32"')}
            <div>
              <strong>${escapeHtml(it.name)} <span style="color: var(--gold-accent); font-family: var(--font-mono);">(${it.gold}g)</span></strong>
              <span>${escapeHtml(s.note || "")}</span>
            </div>
          </div>
        `;
      })
      .join("");

    // Video & Mechanics
    const src = activeBuild.source || {};
    const videoId = /^[a-zA-Z0-9_-]{11}$/.test(src.videoId || "") ? src.videoId : "";
    const isPlaying = state.playingVideoBuildId === activeBuild.id && videoId;
    const canDelete = Boolean(activeBuild.customCreated || (!state.isStaticMode && activeBuild.autoSynced));

    const mediaBoxHtml = isPlaying
      ? `
        <div class="video-media-box">
          <iframe
            src="https://www.youtube-nocookie.com/embed/${escapeHtml(videoId)}?autoplay=1&rel=0"
            title="${escapeHtml(src.videoTitle || activeBuild.title)}"
            referrerpolicy="strict-origin-when-cross-origin"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowfullscreen
          ></iframe>
        </div>
      `
      : `
        <div class="video-media-box">
          ${renderImg(src.thumbnail || champ.splash, src.videoTitle || activeBuild.title, 'loading="lazy"')}
          ${
            videoId
              ? `
                <button type="button" class="video-play-overlay" data-play-video="${escapeHtml(activeBuild.id)}" aria-label="播放原片">
                  <div class="play-circle">
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor"><polygon points="6 4 20 12 6 20 6 4"></polygon></svg>
                  </div>
                </button>
              `
              : ""
          }
        </div>
      `;

    const resolvedSplash = resolveImgSrc(champ.splash);
    const rawSplash = normalizeRawImgUrl(champ.splash);

    // Evidenced-info sections: any info the video actually shows gets its
    // own field, even if incomplete. Empty fields are hidden, never invented.
    const ev = activeBuild.evidence || {};
    const evRows = [
      ["屬性數字", ev.stats],
      ["玩法重點", ev.gameplay],
      ["來源備註", ev.sourceNote]
    ].filter(([, v]) => v);
    const evidenceHtml = ""; // 證據唔顯示 (user 2026-12-27); data kept in db for audit
    const augmentOnlyNote =
      coreIds.length === 0 && (activeBuild.augments || []).length > 0
        ? `<p style="margin:0 0 0.6rem;color:var(--gold-accent);font-weight:700;">純海克斯強化推薦，唔綁定固定裝備，按所選英雄常規出裝配搭即可。</p>`
        : ev.class === "B"
          ? `<p style="margin:0 0 0.6rem;color:var(--gold-accent);font-weight:700;">呢套以推薦符文為主，出裝請按對局彈性調整。</p>`
          : "";

      // Description first (user 2026-12-27): 流派/機制說明 at top of detail,
    // right after champion header, before augments/items. Larger, prominent headings.
    const mechanicsText = (() => {
      let txt = String(activeBuild.mechanics || "").trim();
      const idx = txt.indexOf("點玩：");
      if (idx !== -1) {
        txt = txt.slice(idx + 3).trim();
      } else {
        txt = txt
          .replace(/^\d{4}-\d{2}-\d{2}\s*AI認裝[^：]*：/u, "")
          .replace(/[^。；\n]*(?:未達門檻|留空唔估|唔map|bootstrap|唔估|唔好當完整六神裝抄)[^。；\n]*[。；]?/gu, "")
          .trim();
      }
      txt = txt.replace(/[；。]?\s*slot\d+未辨認[^。]*[。]?/gu, "").trim();
      return txt || "點擊下方影片查看實戰玩法與連招示範。";
    })();
    const mechanicsHtml = escapeHtml(mechanicsText).replace(
      /【([^】]{1,12})】/g,
      '<span class="mechanics-heading">【$1】</span>'
    );
    const descSections = [];
    const secRe = /【([^】]+)】\s*([^【]*)/g;
    let sm;
    while ((sm = secRe.exec(mechanicsText)) !== null) {
      const k = sm[1].trim();
      const v = sm[2].trim();
      if (k && v) descSections.push({ key: k, val: v });
    }
    const descriptionBodyHtml = descSections.length >= 2
      ? `<div class="desc-grid">${descSections
          .map(
            (s) =>
              `<div class="desc-block ${s.key === "流派" || s.key === "核心機制" || s.key === "注意" ? "is-wide" : ""} ${s.key === "注意" ? "is-warn" : ""}"><span class="desc-chip">${escapeHtml(s.key)}</span><p class="desc-text">${escapeHtml(s.val)}</p></div>`
          )
          .join("")}</div>`
      : `<p class="mechanics-copy">${mechanicsHtml}</p>`;
    const descriptionCardHtml = `
      <div class="opgg-card description-top-card">
        <div class="opgg-card-header">
          <h3>
            <span>流派機制 · 點玩</span>
            <span class="en-sub">Playstyle &amp; Mechanics</span>
          </h3>
          <span class="description-updated">${activeBuild.patch ? `版本 ${escapeHtml(activeBuild.patch)}` : ""}${activeBuild.last_verified ? ` · 最後核實 ${escapeHtml(activeBuild.last_verified)}` : activeBuild.updatedAt ? ` · 更新：${escapeHtml(activeBuild.updatedAt)}` : ""}</span>
        </div>
        <div class="opgg-card-body">
          ${descriptionBodyHtml}
          ${(activeBuild.tags || []).length ? `<div class="desc-tags">${(activeBuild.tags || []).map((t) => `<span class="patch-pill">#${escapeHtml(t)}</span>`).join("")}</div>` : ""}
        </div>
      </div>`;

    const augmentsCardHtml = `
        <div class="opgg-card">
          <div class="opgg-card-header">
            <h3>
              <span>推薦符文</span>
              <span class="en-sub">Recommended Augments（海克斯強化）</span>
            </h3>
            <span class="cat-pill cat-${escapeHtml(cat)}">${escapeHtml(cat)} 流派核心</span>
          </div>
          <div class="opgg-card-body">
            ${augmentOnlyNote}
            <div class="aug-table-list">
              ${augmentsRowsHtml || `<div class="aug-empty-note">呢套出裝暫未有推薦符文</div>`}
            </div>
          </div>
        </div>`;

    const v9Key = `${champ.id}|${activeBuild.id}`;
    els.buildStage.classList.toggle("v9-enter", els.buildStage.dataset.v9k !== v9Key);
    els.buildStage.dataset.v9k = v9Key;
    els.buildStage.innerHTML = `
      <!-- Champion header -->
      <div class="opgg-header-card">
        <span class="header-badges">${buildBadgeHtml(activeBuild, "dc-badge-header")}</span>
        <div class="opgg-header-splash" style="background-image: url('${escapeHtml(resolvedSplash)}'), url('${escapeHtml(rawSplash)}');"></div>
        <div class="opgg-header-overlay"></div>
        <div class="opgg-header-body">
          <div class="opgg-header-top">
            <div class="opgg-champ-profile">
              <div class="opgg-portrait-box">
                ${renderImg(champ.avatar, `${champ.name} ${champ.nameEn}`, 'width="64" height="64"')}

              </div>
              <div class="opgg-title-block">
                <h2>
                  <span>${escapeHtml(champ.name)}</span>
                  <span class="opgg-en-name">${escapeHtml(champ.nameEn || champ.id)}</span>
                </h2>
                <div class="opgg-subtitle-row">
                  <span class="opgg-epithet">${escapeHtml(champ.title)} · ${escapeHtml(champ.titleEn || "")}</span>
                  ${champCats.map((c) => `<span class="cat-pill cat-${escapeHtml(c)}">${escapeHtml(c)}</span>`).join("")}
                </div>
                <div class="v9-build-line">
                  ${activeBuild.archetype ? `<span class="v9-arch">${escapeHtml(activeBuild.archetype)}</span>` : ""}
                  <span class="v9-build-title">${escapeHtml(activeBuild.title || "")}</span>
                </div>
              </div>
            </div>

            <div style="display: flex; gap: 0.45rem; flex-wrap: wrap;">
              <button type="button" class="btn btn-sm btn-subtle" data-go-tierlist="1">查看全部排行表</button>
              <button type="button" class="btn btn-sm" data-copy-build="${escapeHtml(activeBuild.id)}" title="自動產生精美出裝圖並複製到剪貼簿，可直接貼去 Discord / WhatsApp"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="M21 15l-5-5L5 21"/></svg><span>複製出裝圖</span></button>
              <button type="button" class="btn btn-sm btn-primary" data-add-for-champ="${escapeHtml(champ.id)}">
                + 投稿 ${escapeHtml(champ.name)} 新套路
              </button>
              ${canDelete ? `<button type="button" class="btn btn-sm btn-subtle" data-delete-build="${escapeHtml(activeBuild.id)}" style="color: var(--danger);">刪除</button>` : ""}
            </div>
          </div>

          ${
            effBuilds.length > 1
              ? `<div class="opgg-build-tabs" role="tablist">
            ${buildTabsHtml}
          </div>`
              : ""
          }
        </div>
      </div>

      ${buildRemarkHtml(activeBuild)}

      ${
        coreIds.length === 0 && (activeBuild.augments || []).length > 0
          ? ""
          : `<!-- Row 1 (Above the fold): Structured Item Build Progression Table -->
      <div class="opgg-card">
        <div class="opgg-card-header">
          <h3>
            <span>出裝順序與配置表</span>
            <span class="en-sub">Item Builds (${escapeHtml(activeBuild.archetype || "")})</span>
          </h3>
          <span style="font-size: 0.75rem; color: var(--text-muted);">${itemsWereReordered ? "已按常規出裝邏輯排序（原片裝備格次序可能不同）· " : ""}點擊任意裝備圖示可於下方檢視完整數值</span>
        </div>

        <table class="opgg-item-table">
          <tbody>
            ${
              starterHtml || detectedBootsId
                ? `<tr>
              <th>起手與鞋類<br /><span style="font-weight: 500; font-size: 0.7rem; color: var(--text-muted);">Starter &amp; Boots</span></th>
              <td>
                <div style="display: flex; align-items: center; gap: 1.4rem; flex-wrap: wrap;">
                  ${starterHtml ? `<div class="opgg-inline-items">${starterHtml}</div>` : ""}
                  ${starterHtml && detectedBootsId ? `<span style="color: var(--border-strong);">|</span>` : ""}
                  ${detectedBootsId ? `<div class="opgg-inline-items">${renderItemSlot(detectedBootsId)}</div>` : ""}
                </div>
              </td>
            </tr>`
                : ""
            }
            <tr>
              <th>核心三件套<br /><span style="font-weight: 500; font-size: 0.7rem; color: var(--text-muted);">Core Build</span></th>
              <td>
                <div class="core3-row">
                  <div class="opgg-inline-items core3-items">${core3Html}</div>
                  <div class="core3-meta">
                    <span class="rate-num">核心成型組合</span>
                    <span class="rate-label">${escapeHtml((activeBuild.tags || []).slice(0, 2).join(" · "))}</span>
                  </div>
                </div>
              </td>
            </tr>
            <tr>
              <th>完整六神裝順序<br /><span style="font-weight: 500; font-size: 0.7rem; color: var(--text-muted);">Full Build 1-6</span></th>
              <td>
                <div class="opgg-inline-items full6-items">${full6Html}</div>
              </td>
            </tr>
            ${
              sitHtml
                ? `
                  <tr>
                    <th>局勢替換可選裝<br /><span style="font-weight: 500; font-size: 0.7rem; color: var(--text-muted);">Optional Items</span></th>
                    <td><div class="situational-chips">${sitHtml}</div></td>
                  </tr>
                `
                : ""
            }
          </tbody>
        </table>

        ${renderItemInspector(activeBuild)}
      </div>`
      }

      <!-- Row 2: Recommended Augments (+ Spells & Skill Matrix when data exists) -->
      <div class="${sumIconsHtml || prio.length === 3 ? "opgg-grid-2col" : "opgg-grid-1col"}">
        ${augmentsCardHtml}

        ${
          sumIconsHtml || prio.length === 3
            ? `<div class="opgg-card">
          <div class="opgg-card-header">
            <h3>
              <span>召喚師技能 &amp; 技能點法</span>
              <span class="en-sub">Spells &amp; Skill Order</span>
            </h3>
          </div>
          <div class="opgg-card-body">
            <div class="summoner-skill-box">
              <div class="summoners-row">
                <div>
                  <div style="font-size: 0.72rem; color: var(--text-muted); margin-bottom: 4px;">推薦召喚師技能</div>
                  <div class="sum-icons">${sumIconsHtml || `<span style="font-size:0.76rem;color:var(--text-muted);">原片未提及</span>`}</div>
                </div>
                <div>
                  <div style="font-size: 0.72rem; color: var(--text-muted); margin-bottom: 4px; text-align: right;">主副點優先級</div>
                  <div class="skill-prio-badges">${prioHtml || `<span style="font-size:0.76rem;color:var(--text-muted);">原片未提及</span>`}</div>
                </div>
              </div>

              ${
                prio.length === 3
                  ? `<div>
                <div style="font-size: 0.74rem; color: var(--text-secondary); margin-bottom: 6px; font-weight: 600;">
                  ${escapeHtml(activeBuild.skillOrder || `主 ${prio[0]} 副 ${prio[1]}，有 R 點 R`)}
                </div>
                ${buildSkillMatrixHtml(prio)}
              </div>`
                  : ""
              }
            </div>
          </div>
        </div>`
            : ""
        }
      </div>

      <!-- Row 3: Compact 2-column Playstyle & Mechanics -->
      ${descriptionCardHtml}

      <!-- Row 3: Mechanics & Creator Source Video -->
      <div class="opgg-card">
        <div class="opgg-card-header">
          <h3>
            <span>實戰影片來源</span>
            <span class="en-sub">Mechanics &amp; Creator Reel</span>
          </h3>
        </div>
        <div class="opgg-card-body">
          <div class="mechanics-video-grid source-only-grid">
            <div class="source-video-card">
              ${mediaBoxHtml}
              <div class="source-video-meta">
                <div style="display: flex; justify-content: space-between; font-size: 0.74rem; color: var(--text-muted); margin-bottom: 0.25rem;">
                  <span>創作者：<a href="${escapeHtml(safeExternalUrl(src.creatorUrl || src.videoUrl))}" target="_blank" rel="noopener noreferrer">@${escapeHtml(src.creator || "YouTuber")}</a> ${buildBadgeHtml(activeBuild)}</span>
                  <span>${escapeHtml(src.publishedAt || "")}</span>
                </div>
                <div style="font-size: 0.84rem; font-weight: 700; margin-bottom: 0.55rem; line-height: 1.38;">
                  ${escapeHtml(src.videoTitle || activeBuild.title)}
                </div>
                <div style="display: flex; gap: 0.45rem; flex-wrap: wrap;">
                  ${
                    videoId && !isPlaying
                      ? `<button type="button" class="btn btn-sm btn-primary" data-play-video="${escapeHtml(activeBuild.id)}">▶ 站內播放原片</button>`
                      : ""
                  }
                  ${
                    src.videoUrl && safeExternalUrl(src.videoUrl) !== "#"
                      ? `<a class="btn btn-sm" href="${escapeHtml(safeExternalUrl(src.videoUrl))}" target="_blank" rel="noopener noreferrer">${activeBuild.isTemplate ? "於 YouTube 搜尋此英雄套路 ↗" : `前往 ${escapeHtml(src.platform || "YouTube")} 觀看 ↗`}</a>`
                      : ""
                  }
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>


      ${renderUncertainVideoRefsHtml(
        getUncertainVideoRefs(
          champ,
          new Set(effBuilds.map((b) => b.source?.videoId).filter(Boolean))
        )
      )}
      ${evidenceHtml}
    `;
  }

  /* ==========================================================================
     HEX.GG Tier List & 6大類 Allocation Table Stage
     ========================================================================== */

  function renderTierListStage() {
    const tlQ = String(state.tierListQuery || "").trim().toLowerCase();
    const filteredBuilds = state.builds.filter((b) => {
      if (state.tierListRoleFilter !== "ALL" && !getBuildCategories(b).includes(state.tierListRoleFilter)) {
        return false;
      }
      if (state.tierListAugOnly && !(b.augments || []).length) return false;
      const champ = state.champMap.get(b.championId);
      if (!champ) return false;
      if (!matchesBilingualSearch(champ, state.searchQuery)) return false;
      if (tlQ) {
        const itemStr = (b.items?.core || []).map((id) => state.items[id]?.name || "").join(" ");
        const augStr = (b.augments || []).map((a) => state.augMap.get(a.id)?.name || a.id || "").join(" ");
        const hay = `${champ.name} ${champ.nameEn || ""} ${b.title || ""} ${b.archetype || ""} ${(b.tags || []).join(" ")} ${itemStr} ${augStr}`.toLowerCase();
        if (!hay.includes(tlQ)) return false;
      }
      return true;
    });

    const rank = hudRank;
    filteredBuilds.sort((a, b) => rank(a) - rank(b) || recognizedSlotCount(b) - recognizedSlotCount(a) || String(b.source?.publishedAt || "").localeCompare(String(a.source?.publishedAt || "")));

    const isNoiseTag = (t, champName) => !t || t === champName || /邪道$|實戰$|核實|出裝表|實戰截圖|攻略推薦表/.test(t);
    const rowsHtml = filteredBuilds
      .map((b, idx) => {
        const champ = state.champMap.get(b.championId);
        if (!champ) return "";
        const cat = getChampionPrimaryCategory(champ);
        const miniItems = (b.items?.core || [])
          .slice(0, 6)
          .map((iid) => {
            const it = state.items[iid];
            return it ? renderImg(it.icon, it.name, `title="${escapeHtml(it.name)}" loading="lazy" width="28" height="28"`) : "";
          })
          .join("");

        const miniAugs = (b.augments || [])
          .slice(0, 3)
          .map((ar) => {
            const aug = state.augMap.get(ar.id);
            return aug && aug.icon
              ? renderImg(aug.icon, aug.name, `title="${escapeHtml(aug.name)}" loading="lazy" width="28" height="28"`)
              : "";
          })
          .join("");

        let rightColHtml = "";
        if (miniAugs) {
          rightColHtml = `<div class="tl-mini-icons">${miniAugs}</div>`;
        } else {
          const cleanTags = (b.tags || []).filter((t) => !isNoiseTag(t, champ.name)).slice(0, 2);
          if (cleanTags.length) {
            rightColHtml = `<div class="tl-tag-chips">${cleanTags.map((t) => `<span class="tl-tag-chip">${escapeHtml(t)}</span>`).join("")}</div>`;
          } else if (b.archetype) {
            const shortArch = b.archetype.split(/[・／/（(]/)[0].slice(0, 12);
            rightColHtml = `<div class="tl-tag-chips"><span class="tl-tag-chip">${escapeHtml(shortArch)}</span></div>`;
          }
        }

        return `
          <tr data-jump-champ="${escapeHtml(champ.id)}" data-jump-build="${escapeHtml(b.id)}">
            <td style="font-family: var(--font-mono); color: var(--text-muted); width: 38px;">${idx + 1}</td>
            <td>
              <div class="tl-champ-cell">
                ${renderImg(champ.avatar, champ.name, 'loading="lazy" width="36" height="36"')}
                <div>
                  <div style="font-weight: 800; color: var(--text-primary);">${escapeHtml(champ.name)}</div>
                  <div style="font-size: 0.72rem; color: var(--text-muted);">${escapeHtml(champ.nameEn || champ.id)}</div>
                </div>
              </div>
            </td>
            <td><span class="cat-pill cat-${escapeHtml(cat)}">${escapeHtml(cat)}</span></td>
            <td>${buildBadgeHtml(b)}</td>
            <td>
              <div style="font-weight: 700; color: var(--text-primary);">${escapeHtml(b.title)}</div>
              <div style="font-size: 0.72rem; color: var(--text-muted);">@${escapeHtml(b.source?.creator || "YouTuber")} · ${escapeHtml(b.source?.platform || "YouTube")}</div>
            </td>
            <td><div class="tl-mini-icons tl-items-6">${miniItems}</div></td>
            <td>${rightColHtml}</td>
          </tr>
        `;
      })
      .join("");

    const emptyRow = `<tr><td colspan="7" style="text-align: center; padding: 2rem; color: var(--text-muted);">無符合篩選條件的套路</td></tr>`;
    const existingTbody = els.tierlistStage.querySelector("#tl-tbody");
    if (existingTbody) {
      existingTbody.innerHTML = rowsHtml || emptyRow;
      const cntEl = els.tierlistStage.querySelector("#tl-count");
      if (cntEl) cntEl.textContent = `HEXTEC Build Tier List (${filteredBuilds.length})`;
      els.tierlistStage.querySelectorAll("[data-tl-role]").forEach((btn) => {
        btn.classList.toggle("active", btn.getAttribute("data-tl-role") === state.tierListRoleFilter);
      });
      const augBtn = els.tierlistStage.querySelector("[data-tl-aug-only]");
      if (augBtn) augBtn.classList.toggle("active", Boolean(state.tierListAugOnly));
      return;
    }

    els.tierlistStage.innerHTML = `
      <div class="opgg-card">
        <div class="opgg-card-header">
          <div class="tierlist-toolbar" style="width: 100%;">
            <h3>
              <span>海克斯大亂鬥非主流出裝排行總覽</span>
              <span id="tl-count" class="en-sub">HEXTEC Build Tier List (${filteredBuilds.length})</span>
            </h3>
            <div class="tl-controls-row">
              <div class="tl-search-wrap">
                <input id="tl-search" type="search" class="tl-search-input" value="${escapeHtml(state.tierListQuery)}" placeholder="搜尋英雄 / 裝備 / 流派 / 海克斯…" aria-label="搜尋排行表套路" />
              </div>
              <button type="button" class="tier-pill-btn tl-aug-toggle ${state.tierListAugOnly ? "active" : ""}" data-tl-aug-only="1">只睇有海克斯</button>
              <div class="tier-filter-pills">
                ${["ALL", ...CATEGORIES]
                  .map(
                    (r) => `
                      <button
                        type="button"
                        class="tier-pill-btn ${state.tierListRoleFilter === r ? "active" : ""}"
                        data-tl-role="${escapeHtml(r)}"
                      >
                        ${r === "ALL" ? "全部" : escapeHtml(r)}
                      </button>
                    `
                  )
                  .join("")}
              </div>
            </div>
          </div>
        </div>
        <div class="opgg-tier-table-wrap">
          <table class="opgg-tier-table">
            <thead>
              <tr>
                <th>#</th>
                <th>英雄 (中文 / English)</th>
                <th>定位</th>
                <th>驗證狀態</th>
                <th>YouTuber / Reels 邪道流派</th>
                <th>核心出裝</th>
                <th>海克斯 / 特色</th>
              </tr>
            </thead>
            <tbody id="tl-tbody">
              ${rowsHtml || emptyRow}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  /* ==========================================================================
     Creator Feed View (網上追蹤頻道最新動態 — 每 12 小時自動更新)
     ========================================================================== */

  function renderFeedView() {
    const allFeed = state.channelFeed || [];
    const buildCandidatesCount = allFeed.filter((v) => v.detectedChampionId).length;

    if (els.feedChannelsStrip) {
      const channelPills = (state.channels || [])
        .map((ch) => {
          const cnt = allFeed.filter((v) => v.channelId === ch.id).length;
          const isAct = state.feedChannelFilter === ch.id;
          return `
            <button
              type="button"
              class="feed-ch-pill ${isAct ? "active" : ""}"
              data-feed-filter="${escapeHtml(ch.id)}"
            >
              ${ch.avatar ? renderImg(ch.avatar, ch.name, 'loading="lazy" width="18" height="18"') : ""}
              <span>@${escapeHtml(ch.name)} (${cnt})</span>
            </button>
          `;
        })
        .join("");

      const syncTimeText = state.lastGlobalSyncAt
        ? new Date(state.lastGlobalSyncAt).toLocaleString("zh-HK", {
            month: "2-digit",
            day: "2-digit",
            hour: "2-digit",
            minute: "2-digit"
          })
        : "準備中";

      els.feedChannelsStrip.innerHTML = `
        <button
          type="button"
          class="feed-ch-pill ${state.feedChannelFilter === "ALL" ? "active" : ""}"
          data-feed-filter="ALL"
        >
          <span>全部最新動態 (${allFeed.length})</span>
        </button>
        <button
          type="button"
          class="feed-ch-pill ${state.feedChannelFilter === "BUILDS_ONLY" ? "active" : ""}"
          data-feed-filter="BUILDS_ONLY"
        >
          <span>已識別英雄套路 (${buildCandidatesCount})</span>
        </button>
        ${channelPills}
        <span class="feed-sync-meta">自動追蹤週期：每 12 小時 · 上次更新：${escapeHtml(syncTimeText)}</span>
      `;
    }

    if (allFeed.length === 0) {
      els.feedGrid.innerHTML = `
        <div style="grid-column: 1 / -1; text-align: center; padding: 3rem 1rem; color: var(--text-secondary);">
          正在同步 YouTube 頻道最新海克斯大亂鬥影片...
        </div>
      `;
      return;
    }

    const filteredFeed = allFeed.filter((v) => {
      if (state.feedChannelFilter === "ALL") return true;
      if (state.feedChannelFilter === "BUILDS_ONLY") return Boolean(v.detectedChampionId);
      return v.channelId === state.feedChannelFilter;
    });

    if (filteredFeed.length === 0) {
      els.feedGrid.innerHTML = `
        <div style="grid-column: 1 / -1; text-align: center; padding: 2.5rem 1rem; color: var(--text-muted);">
          此篩選條件下暫無最新影片動態
        </div>
      `;
      return;
    }

    els.feedGrid.innerHTML = sortVideosByVerifiedThenDate(filteredFeed)
      .map((v) => {
        const existingBuild = state.builds.find((b) => b.source?.videoId && b.source.videoId === v.videoId);
        const champ = v.detectedChampionId ? state.champMap.get(v.detectedChampionId) : null;
        return `
          <article class="feed-card is-${videoHudStatus(v)}">
            <div class="feed-thumb">
              ${renderImg(v.thumbnail, v.title, 'loading="lazy"')}
              ${videoStatusBadgeHtml(v, "badge-on-thumb")}
              ${
                champ
                  ? `<span class="feed-champ-badge">
                      ${v.detectedCategory ? `<span class="cat-pill cat-${escapeHtml(v.detectedCategory)}">${escapeHtml(v.detectedCategory)}</span>` : ""}
                      <span>${escapeHtml(champ.name)} ${escapeHtml(champ.nameEn)}</span>
                    </span>`
                  : `<span class="feed-champ-badge">海克斯大亂鬥情報</span>`
              }
            </div>
            <div class="feed-body">
              <div class="feed-meta">
                <a href="${escapeHtml(safeExternalUrl(v.channelUrl))}" target="_blank" rel="noopener noreferrer">@${escapeHtml(v.channelName)}</a>
                <span>${escapeHtml(v.publishedAt || "")} ${v.isShorts ? "· Shorts" : ""}</span>
              </div>
              <h3 class="feed-title">${escapeHtml(v.title)}</h3>
              ${v.detectionNote ? `<p class="segment-label">⚠ ${escapeHtml(v.detectionNote)}</p>` : ""}
              <p class="feed-snippet">${escapeHtml(v.descriptionSnippet || "點擊下方投稿此片，或前往觀看原片。")}</p>
              <div class="feed-actions">
                ${
                  existingBuild
                    ? `<button type="button" class="btn btn-sm btn-primary" data-jump-champ="${escapeHtml(existingBuild.championId)}" data-jump-build="${escapeHtml(existingBuild.id)}">查看已收錄出裝</button>`
                    : `<button type="button" class="btn btn-sm btn-primary" data-import-feed-url="${escapeHtml(v.videoUrl)}">${state.isStaticMode ? "投稿此片" : "一鍵轉為英雄出裝"}</button>`
                }
                <a class="btn btn-sm" href="${escapeHtml(safeExternalUrl(v.videoUrl))}" target="_blank" rel="noopener noreferrer">觀看原片 ↗</a>
              </div>
            </div>
          </article>
        `;
      })
      .join("");
  }

  /* ==========================================================================
     Augment-to-Champion Recommendation Page (海克斯強化查英雄 — 零推測資料)
     ========================================================================== */


  // Hexdata simplified item names -> our item names (traditional)
  const HEX_ITEM_ZH = {"亡者的板甲":"死者肩甲","公理圆弧":"公理弧刃","兰德里的折磨":"黎安卓的折磨","冰脉护手":"冰脈護手","凛冬之临":"凜冬之臨","原生质护带":"原質馭帶","基克的聚合":"吉克聚合","多米尼克领主的致意":"多明尼克的問候","大天使之杖":"大天使之杖","女妖面纱":"女妖面紗","巫妖之祸":"巫妖之禍","幽梦之灵":"妖夢鬼刀","放血者的诅咒":"放血者詛咒","无尽之刃":"無盡之刃","无穷饥渴":"無盡飢渴","无终恨意":"無終恨意","时光之杖":"時光之杖","明朗之靴":"愛歐尼亞之靴","暴食胫甲":"貪婪護脛","末日寒冬":"末日寒冬","歌之权冠":"歌謠之冠","死亡之舞":"死亡之舞","毁坏仪式":"毀壞儀式","沃格勒特的巫师帽":"烏莉特巫師帽","流水法杖":"流水法杖","深渊面具":"深淵面具","灭世者的死亡之帽":"死亡之帽","炽天使之拥":"熾天使之擁","炽热香炉":"熾熱香爐","狂妄":"傲慢","狂徒铠甲":"狂徒鎧甲","狂战士胫甲":"狂戰士護脛","班德尔音管":"班德爾笛子","电震涡流剑":"電流旋風劍","界弓":"界弓","破舰者":"破艦者","终极九头蛇":"終極九頭蛇","花晓之剑":"花曉之劍","虚空献祭":"虛空獻祭","裂隙制造者":"峽谷製造者","败魔":"敗魔","赛瑞尔达的怨恨":"賽瑞達的怨恨","轻灵之靴":"輕靈之靴","金铲铲":"黃金鍋鏟","霸王血铠":"狂霸血甲","骑士之誓":"騎士誓願","魔切":"魔宗","黄昏与黎明":"黃昏與黎明","黎明核心":"破曉之核","黯炎火炬":"黑焰火炬"};
  function hexItemByZh(zh){ const name=HEX_ITEM_ZH[zh]||zh; return Object.values(state.items).find(i=>i.name===name)||null; }
  // 通用出裝（真實數據主流，唔係AI）：Hexdata hero-augment-items 實戰逐件統計，
  // 範本英雄 = 樣本充足適配英雄中 HexScore 最高者，裝備 = 嗰個英雄抽呢個海克斯時
  // 真實最常出嘅大件（連場次/出場率/勝率），唔跨英雄溝、唔AI砌。最少3件先顯示。

  // Build頁：AI核實出裝下面嘅主流配對（真實數據，唔係AI分析）。
  // 條件：呢套build嘅海克斯喺Hexdata有通用出裝(>=3件)；適配英雄包唔包呢個英雄都顯示，
  // 該英雄海克斯強化（真實數據 Hexdata）：直接在英雄出裝頁按稀有度切換（預設稜彩），唔使轉去第二頁
  function championAugmentsPanelHtml(champ) {
    if (!champ || champ.id.startsWith("Generic")) return "";
    if (!state.hexdata) {
      return `<div class="opgg-card champ-aug-panel"><div class="opgg-card-header"><h3><span>海克斯強化配對</span><span class="en-sub">Prismatic / Gold / Silver</span></h3><span class="mainstream-not-ai">真實數據</span></div><div class="opgg-card-body"><div class="aug-best-note">載入外部數據中…</div></div></div>`;
    }
    const heroKey = String(champ.id).toLowerCase();
    const byNum = new Map((state.augments || []).map((a) => [a.numId, a]));
    const matched = [];
    for (const hex of state.hexdata.augments || []) {
      const th = (hex.topHeroes || []).find((h) => h.heroKey === heroKey);
      if (!th) continue;
      const aug = byNum.get(hex.hexdataId);
      const rarity = aug?.rarity || "unknown";
      matched.push({ hex, th, aug, rarity });
    }
    if (!matched.length) return "";
    matched.sort((a, b) => (b.th.hexScore || 0) - (a.th.hexScore || 0));

    const counts = { ALL: matched.length, prismatic: 0, gold: 0, silver: 0 };
    for (const m of matched) {
      if (m.rarity === "prismatic" || m.rarity === "gold" || m.rarity === "silver") {
        counts[m.rarity]++;
      }
    }

    let activeRarity = state.champAugRarity || "prismatic";
    if (activeRarity !== "ALL" && counts[activeRarity] === 0) activeRarity = "ALL";
    const list = activeRarity === "ALL" ? matched : matched.filter((m) => m.rarity === activeRarity);

    const pills = [
      { key: "prismatic", label: "稜彩", count: counts.prismatic },
      { key: "gold", label: "黃金", count: counts.gold },
      { key: "silver", label: "白銀", count: counts.silver },
      { key: "ALL", label: "全部", count: counts.ALL },
    ]
      .filter((p) => p.key === "ALL" || p.count > 0)
      .map(
        (p) =>
          `<button type="button" class="champ-aug-tab rarity-tab-${p.key} ${activeRarity === p.key ? "active" : ""}" data-champ-aug-rarity="${p.key}">${p.label} <span class="champ-aug-cnt">${p.count}</span></button>`
      )
      .join("");

    const cards = list
      .map(({ hex, th, aug, rarity }) => {
        const name = aug?.name || hex.nameZh;
        const iconHtml = aug?.icon
          ? renderImg(aug.icon, name, 'loading="lazy" width="38" height="38"')
          : `<span class="champ-aug-icon-fallback">${rarity === "prismatic" ? "稜" : rarity === "gold" ? "金" : "銀"}</span>`;
        const rarityLabel = TIER_LABELS[rarity] || "未知";
        const hints =
          th.itemHints && th.itemHints.length
            ? `<div class="champ-aug-hints">優先裝：${th.itemHints.map((z) => escapeHtml(hexItemByZh(z)?.name || z)).join(" · ")}</div>`
            : "";
        return `
          <div class="champ-aug-card rarity-border-${escapeHtml(rarity)}">
            <div class="champ-aug-icon">${iconHtml}</div>
            <div class="champ-aug-body">
              <div class="champ-aug-top">
                <strong class="champ-aug-name">${escapeHtml(name)}</strong>
                <span class="aug-rarity-pill rarity-${escapeHtml(rarity)}">${escapeHtml(rarityLabel)}</span>
                <span class="champ-aug-score">HexScore <b>${th.hexScore}</b></span>
              </div>
              <div class="champ-aug-stats">
                <span>搭配勝率 <b>${th.winrate}%</b></span>
                <span>樣本 ${Number(th.samples || 0).toLocaleString()}</span>
                <a href="${escapeHtml(hex.url)}" target="_blank" rel="noopener noreferrer">Hexdata ↗</a>
              </div>
              ${hints}
            </div>
          </div>
        `;
      })
      .join("");

    return `
      <div class="opgg-card champ-aug-panel" aria-label="${escapeHtml(champ.name)} 海克斯強化推薦">
        <div class="opgg-card-header champ-aug-header">
          <div class="champ-aug-title-row">
            <h3>
              <span>${escapeHtml(champ.name)} 海克斯強化推薦</span>
              <span class="en-sub">Augments (免轉頁即睇)</span>
            </h3>
            <span class="mainstream-not-ai">真實數據</span>
          </div>
          <div class="champ-aug-controls">
            <div class="champ-aug-tabs" role="tablist">${pills}</div>
            <button type="button" class="btn btn-sm btn-subtle champ-aug-all-btn" data-go-augments="1">全部 235 海克斯 →</button>
          </div>
        </div>
        <div class="opgg-card-body">
          <div class="champ-aug-grid">${cards || `<div class="aug-best-note">呢個稀有度暫無數據，試下切換「全部」。</div>`}</div>
          <div class="aug-best-note" style="margin-top:0.55rem;">外部實戰數據（Hexdata Patch ${escapeHtml(state.hexdata.patch || "")} · ${escapeHtml(state.hexdata.dataDate || "")}），按 HexScore 排序。</div>
        </div>
      </div>
    `;
  }

  // 包就標明配對英雄嘅樣本/勝率/HexScore，唔包就標範本英雄。冇match就乜都唔show。
  function mainstreamBelowAiHtml(champ, build){
    if(!state.hexdata || !build) return "";
    const hexByNum=new Map(state.hexdata.augments.map(h=>[h.hexdataId,h]));
    const blocks=[];
    for(const ar of build.augments||[]){
      const aug=state.augMap.get(ar.id); if(!aug) continue;
      const hex=hexByNum.get(aug.numId); if(!hex) continue;
      const builds=(hex.commonBuilds||(hex.commonBuild?[hex.commonBuild]:[])).filter(b=>b.items?.length>=3);
      if(!builds.length) continue;
      const heroKey=champ.id.toLowerCase();
      const matchedHero=(hex.topHeroes||[]).find(h=>h.heroKey===heroKey);
      const cb=builds.find(b=>b.heroKey===heroKey)||builds[0];
      const chip=x=>{const it=state.items[x.itemId];return `<span class="aug-build-item" title="${escapeHtml(x.name)} · ${x.games.toLocaleString()}場 · 出場率${x.pickRate}% · 勝率${x.winrate}%">${it?renderImg(it.icon,x.name,'loading="lazy" width="40" height="40"'):""}<small>${escapeHtml(x.name)}<br>${x.pickRate}%出場</small></span>`;};
      blocks.push(`<div class="mainstream-below-block">
        <div class="aug-best-note"><strong>${escapeHtml(aug.name)}</strong> · Hexdata評分 ${hex.score} · 勝率 ${hex.winrate}%${matchedHero?` · <strong>配對英雄：${escapeHtml(champ.name)}</strong> 樣本 ${matchedHero.samples.toLocaleString()} · 搭配勝率 ${matchedHero.winrate}% · HexScore ${matchedHero.hexScore}`:` · 範本英雄：${escapeHtml(cb.heroName)}`}</div>
        <div class="aug-build-items">${cb.items.map(chip).join("")}${cb.boots?chip(cb.boots):""}</div>
        <div class="aug-best-note">範本：${escapeHtml(cb.heroName)} · ${cb.games.toLocaleString()} 場 · 勝率 ${cb.winrate}%${cb.hexScore?` · HexScore ${cb.hexScore}`:""} · <a href="${escapeHtml(hex.url)}" target="_blank" rel="noopener noreferrer">Hexdata原頁 ↗</a></div>
      </div>`);
    }
    if(!blocks.length) return "";
    return `<div class="opgg-card mainstream-below-ai">
      <div class="opgg-card-header"><h3><span>主流數據配對</span><span class="en-sub">Mainstream Real Data</span></h3>
      <span class="mainstream-not-ai">真實數據</span></div>
      <div class="opgg-card-body">${blocks.join("")}
      <div class="aug-best-note">外部實戰主流統計 · 來源：Hexdata Patch ${escapeHtml(state.hexdata.patch||"")} · ${escapeHtml(state.hexdata.dataDate||"")}。</div></div>
    </div>`;
  }

  // 每英雄真實數據 2-3 套：Hexdata 適配海克斯 (HexScore) + 該英雄自己實戰最常出裝備。
  function realDataSetsFor(champId){ return (state.hexdata?.championSets||{})[String(champId).toLowerCase()]||[]; }
  function realDataAugmentsHtml(champ){
    if(champ.id.startsWith("Generic")) return `<span>通用套路，唔綁單一英雄，未有符文證據唔估</span>`;
    if(!state.hexdata) return `<span>真實數據載入中…</span>`;
    const sets=realDataSetsFor(champ.id);
    if(!sets.length) return `<span>暫無實戰符文統計</span>`;
    const augByNum=new Map([...state.augMap.values()].map(a=>[a.numId,a]));
    const rows=sets.map(b=>{const aug=augByNum.get(b.augmentHexdataId);return `<div class="aug-row"><div class="aug-row-main"><div class="aug-row-title"><strong>${escapeHtml(aug?aug.name:b.augmentNameZh)}</strong><span class="patch-pill">真實數據</span></div><div class="aug-row-desc">${b.hexScore?`HexScore ${b.hexScore} · `:""}${b.games.toLocaleString()} 場 · 勝率 ${b.winrate}% · <a href="${escapeHtml(b.augmentUrl)}" target="_blank" rel="noopener noreferrer">Hexdata原頁 ↗</a></div></div></div>`;}).join("");
    return `<div class="aug-best-note">${escapeHtml(champ.name)} 實戰高契合海克斯（Hexdata Patch ${escapeHtml(state.hexdata.patch||"")} · ${escapeHtml(state.hexdata.dataDate||"")}）：</div>${rows}`;
  }
  function championRealDataHtml(champ){
    if(champ.id.startsWith("Generic")) return "";
    if(!state.hexdata) return `<div class="opgg-card mainstream-below-ai"><div class="opgg-card-header"><h3><span>真實數據出裝</span><span class="en-sub">Real Data Builds</span></h3><span class="mainstream-not-ai">真實數據</span></div><div class="opgg-card-body"><div class="aug-best-note">載入外部數據中…</div></div></div>`;
    const sets=(state.hexdata.championSets||{})[champ.id.toLowerCase()]||[];
    if(!sets.length) return `<div class="opgg-card mainstream-below-ai"><div class="opgg-card-header"><h3><span>真實數據出裝</span><span class="en-sub">Real Data Builds</span></h3><span class="mainstream-not-ai">真實數據</span></div><div class="opgg-card-body"><div class="aug-no-build">暫無足夠樣本的實戰出裝統計。</div></div></div>`;
    const augByNum=new Map([...state.augMap.values()].map(a=>[a.numId,a]));
    const chip=x=>{const it=state.items[x.itemId];return `<span class="aug-build-item" title="${escapeHtml(x.name)} · ${x.games.toLocaleString()}場 · 出場率${x.pickRate}% · 勝率${x.winrate}%">${it?renderImg(it.icon,x.name,'loading="lazy" width="40" height="40"'):""}<small>${escapeHtml(x.name)}<br>${x.pickRate}%出場</small></span>`;};
    const rows=sets.map((b,i)=>{const aug=augByNum.get(b.augmentHexdataId);return `<div class="mainstream-below-block">
      <div class="aug-best-note"><strong>真實數據 ${i+1} · ${escapeHtml(aug?aug.name:b.augmentNameZh)}</strong>${b.hexScore?` · HexScore ${b.hexScore}`:""} · ${b.games.toLocaleString()} 場 · 勝率 ${b.winrate}% · <a href="${escapeHtml(b.augmentUrl)}" target="_blank" rel="noopener noreferrer">Hexdata原頁 ↗</a></div>
      <div class="aug-build-items">${b.items.map(chip).join("")}${b.boots?chip(b.boots):""}</div></div>`;}).join("");
    const only=sets.length<3?`<div class="aug-best-note">目前共收錄 ${sets.length} 套足夠樣本的實戰主流配置。</div>`:"";
    return `<div class="opgg-card mainstream-below-ai">
      <div class="opgg-card-header"><h3><span>${escapeHtml(champ.name)} 真實數據出裝 ×${sets.length}</span><span class="en-sub">Real Data Builds</span></h3>
      <span class="mainstream-not-ai">真實數據</span></div>
      <div class="opgg-card-body">${rows}${only}
      <div class="aug-best-note">按 HexScore 排序的實戰主流大件組合（依平均出裝次序）· 來源：Hexdata Patch ${escapeHtml(state.hexdata.patch||"")} · ${escapeHtml(state.hexdata.dataDate||"")}。</div></div>
    </div>`;
  }
  function commonBuildHtml(bucket){
    const builds=(bucket.hex?.commonBuilds||(bucket.hex?.commonBuild?[bucket.hex.commonBuild]:[])).filter(b=>b.items?.length>=3);
    if(!builds.length)
      return `<div class="aug-common"><div class="aug-best-label">通用出裝（實戰主流）</div><div class="aug-no-build">目前樣本不足，暫無主流通用出裝統計。</div></div>`;
    const chip=x=>{const it=state.items[x.itemId];return `<span class="aug-build-item" title="${escapeHtml(x.name)} · ${x.games.toLocaleString()}場 · 出場率${x.pickRate}% · 勝率${x.winrate}%">${it?renderImg(it.icon,x.name,'loading="lazy" width="40" height="40"'):""}<small>${escapeHtml(x.name)}<br>${x.pickRate}%出場</small></span>`;};
    const renderRow=(cb,i)=>`<div class="aug-common-build"><div class="aug-best-note"><strong>通用出 ${i+1} · 範本：${escapeHtml(cb.heroName)}</strong> · ${cb.games.toLocaleString()} 場 · 勝率 ${cb.winrate}%${cb.hexScore?` · HexScore ${cb.hexScore}`:""}</div><div class="aug-build-items">${cb.items.map(chip).join("")}${cb.boots?chip(cb.boots):""}</div></div>`;
    const firstRow=renderRow(builds[0],0);
    const moreHtml=builds.length>1?`<details class="aug-more-builds"><summary>展開另外 ${builds.length-1} 套主流出裝 ▾</summary><div class="aug-more-body">${builds.slice(1).map((cb,i)=>renderRow(cb,i+1)).join("")}</div></details>`:"";
    const only=builds.length<3?`<div class="aug-best-note">目前共收錄 ${builds.length} 套足夠樣本的通用主流配置。</div>`:"";
    return `<div class="aug-common"><div class="aug-best-label">通用出裝 ×${builds.length}（實戰主流）</div>${firstRow}${moreHtml}${only}<div class="aug-best-note">依實戰出場率與平均出裝次序整理 · 來源：Hexdata Patch ${escapeHtml(state.hexdata.patch||"")} · ${escapeHtml(state.hexdata.dataDate||"")}。</div></div>`;
  }
  function hexHeroesHtml(bucket){
    const heroes=bucket.hex?.topHeroes||[]; if(!heroes.length) return "";
    const rows=heroes.map(h=>{ const c=[...state.champMap.values()].find(x=>x.id.toLowerCase()===h.heroKey);
      return `<button type="button" class="aug-champ-row" ${c?`data-jump-champ="${escapeHtml(c.id)}"`:""}>${c?renderImg(c.avatar,c.name,'loading="lazy" width="34" height="34"'):""}<div class="aug-champ-info"><div class="aug-champ-name"><span>${escapeHtml(c?c.name:h.nameZh)}</span><span class="patch-pill" style="margin-left:auto;">HexScore ${h.hexScore}</span></div><div class="aug-champ-note">搭配勝率 ${h.winrate}% · 樣本 ${h.samples.toLocaleString()}${h.itemHints?` · 優先：${h.itemHints.map(z=>escapeHtml(hexItemByZh(z)?.name||z)).join("、")}`:""}</div></div></button>`;}).join("");
    return `<div class="aug-dir-champs"><div class="aug-others-label">推薦英雄（外部數據：Hexdata）</div>${rows}</div>`;
  }
  function buildAugmentIndex() {
    const byAug = new Map();
    const ensure = (augId) => {
      const aug = state.augMap.get(augId);
      if (!aug) return null;
      if (!byAug.has(augId)) {
        byAug.set(augId, { aug, recs: [], seenKeys: new Set() });
      }
      return byAug.get(augId);
    };

    // 1. Verified full builds (curated + user-imported)
    for (const b of state.builds) {
      const champ = state.champMap.get(b.championId);
      if (!champ) continue;
      for (const ar of b.augments || []) {
        const bucket = ensure(ar.id);
        if (!bucket) continue;
        const k = `build:${champ.id}:${b.id}`;
        if (bucket.seenKeys.has(k)) continue;
        bucket.seenKeys.add(k);
        bucket.recs.push({
          champ,
          build: b,
          buildId: b.id,
          category: b.category || null,
          badge: ar.priority || "已驗證套路",
          note: ar.synergy || b.title,
          verifiedFull: true
        });
      }
    }

    // 2. Real tracked YouTube videos where BOTH champion & augment were explicitly mentioned
    for (const v of state.channelFeed || []) {
      if (!v.detectedChampionId || !Array.isArray(v.detectedAugmentIds) || v.detectedAugmentIds.length === 0) continue;
      const champ = state.champMap.get(v.detectedChampionId);
      if (!champ) continue;
      for (const aid of v.detectedAugmentIds) {
        const bucket = ensure(aid);
        if (!bucket) continue;
        const dup = bucket.recs.some((r) => r.champ.id === champ.id);
        if (dup) continue;
        bucket.recs.push({
          champ,
          build: null,
          buildId: null,
          category: v.detectedCategory || null,
          badge: `@${v.channelName} 實戰片`,
          note: v.title,
          verifiedFull: false
        });
      }
    }

    // 抽中就照出：每張卡置頂整體最夾嘅完整出裝。
    // 排序只用證據強度：已Verified(>=4/6) > 部分Verified(1-3/6) > 未AI核實 > 只影片提及。
    const recRank = (r) => (r.build ? hudRank(r.build) : 3);
    for (const bucket of byAug.values()) {
      bucket.recs.sort((a, b) => {
        if (recRank(a) !== recRank(b)) return recRank(a) - recRank(b);
        const na = a.build ? recognizedSlotCount(a.build) : 0;
        const nb = b.build ? recognizedSlotCount(b.build) : 0;
        if (nb !== na) return nb - na;
        return (b.build?.items?.core?.length || 0) - (a.build?.items?.core?.length || 0);
      });
      bucket.best = bucket.recs.find((r) => r.build) || null;
    }
    // External Hexdata layer: all 235 augments, matched by numId
    if (state.hexdata) {
      const byNum = new Map(state.augments.map(a => [a.numId, a]));
      for (const hex of state.hexdata.augments) {
        const aug = byNum.get(hex.hexdataId); if (!aug) continue;
        const bucket = ensure(aug.id); if (bucket) bucket.hex = hex;
      }
    }
    return Array.from(byAug.values())
      .filter((x) => x.recs.length > 0 || x.hex)
      .sort((a, b) => (b.hex?.score ?? -1) - (a.hex?.score ?? -1));
  }

  function renderAugmentsView() {
    if (!els.augmentsDirGrid) return;
    const allGroups = buildAugmentIndex();
    if (els.badgeAugmentsCount) {
      els.badgeAugmentsCount.textContent = `${allGroups.length}`;
    }

    // 主流區合併入嚟：全部235、搜海克斯/英雄/裝備、稀有度、排序、lazy顯示
    const q = (state.mainstreamQuery || "").trim().toLowerCase();
    const rarity = state.mainstreamRarity || "";
    const sortKey = state.mainstreamSort || "score";
    const hasBuild = g => (g.hex?.commonBuilds?.some(b => b.items?.length >= 3));
    const heroNames = g => (g.hex?.topHeroes || []).map(h => h.nameZh + " " + (([...state.champMap.values()].find(x => x.id.toLowerCase() === h.heroKey) || {}).name || "")).join(" ");
    const itemNames = g => (g.hex?.commonBuilds || []).flatMap(b => b.items.map(i => i.name)).join(" ");
    let filtered = allGroups.filter(g => {
      if (rarity && (g.aug.rarity || "gold") !== rarity) return false;
      if (!q) return true;
      return [g.aug.name, g.hex?.nameZh || "", g.aug.description || "", heroNames(g), itemNames(g),
        ...g.recs.map(r => r.champ.name + " " + (r.champ.nameEn || "") + " " + (r.note || ""))]
        .join(" ").toLowerCase().includes(q);
    });
    filtered.sort((a, b) => {
      const ha = hasBuild(a) ? 0 : 1, hb = hasBuild(b) ? 0 : 1;
      if (ha !== hb) return ha - hb;
      return (b.hex?.[sortKey] ?? -1) - (a.hex?.[sortKey] ?? -1);
    });
    const total = filtered.length;
    const shown = Math.min(state.mainstreamShown || 30, total);
    if (els.mainstreamCount) els.mainstreamCount.textContent = total ? `${shown} / ${total} 海克斯` : "";
    if (els.mainstreamClear) els.mainstreamClear.classList.toggle("visible", !!q);
    filtered = filtered.slice(0, shown);

    if (filtered.length === 0) {
      els.augmentsDirGrid.innerHTML = `
        <div style="grid-column: 1 / -1; text-align: center; padding: 2.5rem 1rem; color: var(--text-muted);">
          搵唔到符合「${escapeHtml(q)}」嘅海克斯，試下其他關鍵字或者清除搜尋。
        </div>
      `;
      return;
    }

    const itemIconsHtml = (build) => {
      const core = build.items?.core || [];
      const slots = [];
      for (let i = 0; i < 6; i++) {
        const it = core[i] ? state.items[core[i]] : null;
        slots.push(
          it
            ? `<span class="aug-build-item" title="${escapeHtml(it.name)}">${renderImg(it.icon, it.name, 'loading="lazy" width="40" height="40"')}<small>${escapeHtml(it.name)}</small></span>`
            : `<span class="aug-build-item is-empty" title="詳見原片"><span class="aug-build-empty">？</span><small>詳見原片</small></span>`
        );
      }
      return slots.join("");
    };

    els.augmentsDirGrid.innerHTML = filtered
      .map(({ aug, recs, best, hex }) => {
        const others = recs.filter((r) => r !== best);
        const bestHtml = best
          ? `
            <div class="aug-best-build">
              <div class="aug-best-label">${isHudVerified(best.build) || isPartialHud(best.build) ? "抽中就照出 · 整套出裝" : "整套出裝（僅供參考）"} ${buildBadgeHtml(best.build)}</div>
              <button type="button" class="aug-best-main" data-jump-champ="${escapeHtml(best.champ.id)}" data-jump-build="${escapeHtml(best.build.id)}">
                ${renderImg(best.champ.avatar, best.champ.name, 'loading="lazy" width="40" height="40"')}
                <span class="aug-best-info">
                  <strong>${escapeHtml(best.build.title)}</strong>
                  <small>示範英雄：${escapeHtml(best.champ.name)} ${escapeHtml(best.champ.nameEn || "")}${best.category ? ` · ${escapeHtml(best.category)}` : ""}${best.build.updatedAt ? ` · 更新 ${escapeHtml(best.build.updatedAt)}` : ""}</small>
                </span>
                <span class="aug-best-go">睇全套 →</span>
              </button>
              <div class="aug-build-items">${itemIconsHtml(best.build)}</div>
              ${best.note && best.note !== best.build.title ? `<div class="aug-best-note">${escapeHtml(best.note)}</div>` : ""}
            </div>`
          : `<div class="aug-no-build">暫無已收錄的示範出裝，可參考上方實戰主流出裝或下方推薦英雄。</div>`;
        const othersHtml = others.length
          ? `<div class="aug-dir-champs"><div class="aug-others-label">其他夾呢個海克斯嘅出裝／影片</div>${others
              .map(
                (r) => `
              <button type="button" class="aug-champ-row" data-jump-champ="${escapeHtml(r.champ.id)}" ${r.buildId ? `data-jump-build="${escapeHtml(r.buildId)}"` : ""}>
                ${renderImg(r.champ.avatar, r.champ.name, 'loading="lazy" width="34" height="34"')}
                <div class="aug-champ-info">
                  <div class="aug-champ-name"><span>${escapeHtml(r.build ? r.build.title : r.note)}</span>
                    <span class="patch-pill" style="margin-left:auto;">${r.build ? escapeHtml(r.badge) : escapeHtml(r.badge)}</span></div>
                  <div class="aug-champ-note">${escapeHtml(r.champ.name)}${r.build ? ` · ${(r.build.items?.core || []).map((id) => state.items[id]?.name || id).join(" → ")}` : " · 只影片提及，未入庫核實"}</div>
                </div>
              </button>`
              )
              .join("")}</div>`
          : "";
        return `
          <article class="aug-dir-card">
            <div class="aug-dir-head">
              <div class="aug-dir-icon">${aug.icon ? renderImg(aug.icon, aug.name, 'loading="lazy" width="36" height="36"') : "✦"}</div>
              <div style="min-width: 0; flex: 1;">
                <div class="aug-dir-title">
                  <strong>${escapeHtml(aug.name)}</strong>
                  <span class="aug-rarity-pill rarity-${escapeHtml(aug.rarity || "gold")}">${escapeHtml(TIER_LABELS[aug.rarity] || "黃金")}</span>
                  <span class="patch-pill">${best ? "有整套出裝" : "未有已核實出裝"}</span>
                  ${hex ? `<span class="patch-pill">Hexdata 評分 ${hex.score} · 勝率 ${hex.winrate}%</span>` : ""}
                </div>
                <div class="aug-dir-desc">${escapeHtml(aug.description || "")}</div>
              </div>
            </div>
            ${commonBuildHtml({aug, recs, best, hex})}
            ${bestHtml}
            ${hexHeroesHtml({aug, recs, best, hex})}
            ${othersHtml}
            ${hex ? `<div class="aug-best-note">外部數據：<a href="${escapeHtml(hex.url)}" target="_blank" rel="noopener noreferrer">Hexdata Patch ${escapeHtml(state.hexdata.patch||"")} · ${escapeHtml(state.hexdata.dataDate||"")} ↗</a>（評分/勝率/推薦英雄）</div>` : ""}
          </article>
        `;
      })
      .join("") + (shown < total ? `<div style="grid-column:1/-1;text-align:center;padding:1rem;"><button type="button" class="btn btn-primary" id="aug-load-more">載入更多（${shown} / ${total}）</button></div>` : "");
    const moreBtn = document.getElementById("aug-load-more");
    if (moreBtn) moreBtn.addEventListener("click", () => { state.mainstreamShown = (state.mainstreamShown || 30) + 30; renderAugmentsView(); });
  }

  /* ==========================================================================
     Global Bilingual Instant Search Autocomplete Dropdown
     ========================================================================== */

  function renderGlobalSearchDropdown(query) {
    const q = (query || "").trim();
    if (!q) {
      els.globalSearchDropdown.classList.add("hidden");
      return;
    }

    const matches = state.champions
      .filter((c) => matchesBilingualSearch(c, q))
      .slice(0, 10);

    if (matches.length === 0) {
      els.globalSearchDropdown.innerHTML = `
        <div style="padding: 0.75rem 0.9rem; font-size: 0.8rem; color: var(--text-muted);">
          找不到「${escapeHtml(q)}」對應的中英文英雄
        </div>
      `;
      els.globalSearchDropdown.classList.remove("hidden");
      return;
    }

    els.globalSearchDropdown.innerHTML = matches
      .map((c) => {
        const cats = getChampionCategories(c);
        const vCount = getSavedBuildsForChampion(c.id).length;
        return `
          <button type="button" class="gs-item" data-gs-champ="${escapeHtml(c.id)}">
            <div class="gs-item-left">
              ${renderImg(c.avatar, c.name, 'width="32" height="32"')}
              <div class="gs-names">
                <strong>${escapeHtml(c.name)}</strong>
                <span>${escapeHtml(c.nameEn || c.id)}</span>
              </div>
            </div>
            <div style="display: flex; align-items: center; gap: 4px;">
              ${vCount > 0 ? `<span class="patch-pill">${vCount} 影片套路</span>` : ""}
              ${cats.map((cat) => `<span class="cat-pill cat-${escapeHtml(cat)}">${escapeHtml(cat)}</span>`).join("")}
            </div>
          </button>
        `;
      })
      .join("");
    els.globalSearchDropdown.classList.remove("hidden");
  }

  /* ==========================================================================
     Import Modal & Channels Manager (Supports Express API + Static GitHub Pages)
     ========================================================================== */

  function populateImportChampSelect() {
    if (!els.importChampSelect) return;
    const sorted = [...state.champions].sort((a, b) => (a.nameEn || a.id).localeCompare(b.nameEn || b.id));
    els.importChampSelect.innerHTML = sorted
      .map((c) => `<option value="${escapeHtml(c.id)}">${escapeHtml(c.name)} / ${escapeHtml(c.nameEn)} (${escapeHtml(getChampionPrimaryCategory(c))})</option>`)
      .join("");
  }

  function openImportModal(prefillChampId = null, prefillUrl = null) {
    // 用戶投稿 modal (replaces old import form): prefill champion/url only.
    const urlEl = document.getElementById("submit-url");
    const champEl = document.getElementById("submit-champion");
    if (urlEl) urlEl.value = prefillUrl || "";
    const champ = state.champMap.get(prefillChampId || state.selectedChampionId);
    if (champEl) champEl.value = champ ? `${champ.name} ${champ.nameEn || ""}`.trim() : "";
    els.modalImport.classList.remove("hidden");
    if (urlEl) urlEl.focus();
  }

  function renderDraftSelectedItems() {
    if (state.draft.core.length === 0) {
      els.importSelectedItems.innerHTML = `<span style="font-size: 0.76rem; color: var(--text-muted); padding: 4px;">未偵測到明確裝備 — 請從下方手動點擊影片實際出裝（最多 6 件）</span>`;
      return;
    }
    els.importSelectedItems.innerHTML = state.draft.core
      .map((iid, idx) => {
        const it = state.items[iid];
        if (!it) return "";
        return `
          <span class="token-chip">
            ${renderImg(it.icon, it.name, 'width="22" height="22"')}
            <span>#${idx + 1} ${escapeHtml(it.name)}</span>
            <button type="button" class="token-remove" data-remove-draft-item="${escapeHtml(iid)}">✕</button>
          </span>
        `;
      })
      .join("");
  }

  function renderDraftItemPicker() {
    const q = (els.importItemSearch.value || "").trim().toLowerCase();
    const candidates = Object.values(state.items)
      .filter((it) => it.gold >= 900)
      .filter((it) => {
        if (!q) return it.gold >= 2200 || ["3020", "3006", "3158", "3111", "3009", "3047"].includes(it.id);
        return it.name.toLowerCase().includes(q) || (it.aliases || []).some((a) => a.toLowerCase().includes(q));
      })
      .sort((a, b) => b.gold - a.gold)
      .slice(0, 36);

    els.importItemPicker.innerHTML = candidates
      .map(
        (it) => `
          <button type="button" class="picker-option" data-add-draft-item="${escapeHtml(it.id)}">
            ${renderImg(it.icon, it.name, 'loading="lazy" width="22" height="22"')}
            <span>${escapeHtml(it.name)}</span>
          </button>
        `
      )
      .join("");
  }

  function renderDraftSelectedAugments() {
    if (state.draft.augments.length === 0) {
      els.importSelectedAugments.innerHTML = `<span style="font-size: 0.76rem; color: var(--text-muted); padding: 4px;">請從下方點擊加入影片實際使用的海克斯強化（最多 4 個）</span>`;
      return;
    }
    els.importSelectedAugments.innerHTML = state.draft.augments
      .map((augRef) => {
        const aug = state.augMap.get(augRef.id);
        if (!aug) return "";
        return `
          <span class="token-chip">
            ${aug.icon ? renderImg(aug.icon, aug.name, 'width="22" height="22"') : ""}
            <span>${escapeHtml(aug.name)}</span>
            <button type="button" class="token-remove" data-remove-draft-aug="${escapeHtml(aug.id)}">✕</button>
          </span>
        `;
      })
      .join("");
  }

  function renderDraftAugmentPicker() {
    const q = (els.importAugmentSearch.value || "").trim().toLowerCase();
    const popularIds = new Set([
      "WeaponOfDestiny", "BEES", "ARAM_TankEngine", "ARAM_Quest_SteelYourHeart",
      "ARAM_DualWield", "ARAM_Marksmage", "ARAM_EtherealWeapon", "ThirdTimesTheHarm",
      "ARAM_BacktoBasics", "ARAM_UltimateRevolution", "ArmoredImpact", "ARAM_StackosaurusRex",
      "BreadSandwich", "ARAM_SpinToWin", "ARAM_ADAPt", "ARAM_MindtoMatter",
      "ARAM_CourageoftheColossus", "ARAM_MysticPunch", "ChainLightning", "ARAM_DoubleTap",
      "ARAM_HighRoller", "ARAM_PhenomenalEvil", "ARAM_InfernalConduit", "GoldenSnowball"
    ]);

    const candidates = state.augments
      .filter((a) => (!q ? popularIds.has(a.id) : a.name.toLowerCase().includes(q) || a.description.toLowerCase().includes(q)))
      .slice(0, 36);

    els.importAugmentPicker.innerHTML = candidates
      .map(
        (a) => `
          <button type="button" class="picker-option" data-add-draft-aug="${escapeHtml(a.id)}">
            ${a.icon ? renderImg(a.icon, a.name, 'loading="lazy" width="22" height="22"') : ""}
            <span>${escapeHtml(a.name)}</span>
          </button>
        `
      )
      .join("");
  }

  // Client-side URL parser fallback for GitHub Pages / Google Sites static hosting
  // STRICT: Only extract items & augments explicitly mentioned in title/notes — never autofill generic templates!
  async function parseUrlClientSide(url, extraNotes) {
    const m =
      url.match(/[?&]v=([a-zA-Z0-9_-]{11})/) ||
      url.match(/youtu\.be\/([a-zA-Z0-9_-]{11})/) ||
      url.match(/\/shorts\/([a-zA-Z0-9_-]{11})/) ||
      url.match(/\/embed\/([a-zA-Z0-9_-]{11})/);
    const videoId = m ? m[1] : "";
    let platform = /instagram\.com/i.test(url)
      ? "IG Reels"
      : /tiktok\.com/i.test(url)
        ? "TikTok"
        : url.includes("/shorts/")
          ? "YouTube Shorts"
          : "YouTube";
    let videoTitle = "";
    let creator = "社群創作者";
    let creatorUrl = url;
    let thumbnail = videoId ? `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg` : "";

    try {
      const oeRes = await fetch(`https://noembed.com/embed?url=${encodeURIComponent(url)}`);
      if (oeRes.ok) {
        const oe = await oeRes.json();
        if (oe.title) videoTitle = oe.title;
        if (oe.author_name) creator = oe.author_name;
        if (oe.author_url) creatorUrl = oe.author_url;
        if (oe.thumbnail_url) thumbnail = oe.thumbnail_url;
      }
    } catch (_) {}

    const combined = `${videoTitle}\n${extraNotes || ""}`.toLowerCase();
    let matchedChamp =
      state.champions.find((c) => {
        const tokens = [c.name, c.nameEn, ...(c.aliases || [])].filter((x) => x && x.length >= 2);
        return tokens.some((t) => combined.includes(t.toLowerCase()));
      }) ||
      state.champMap.get(els.importChampSelect.value) ||
      state.champions[0];

    let category = matchedChamp?.primaryCategory || "AP";
    if (/輔助|護盾|月石|奶冠|花劍/.test(combined)) category = "輔助";
    else if (/坦克|心鋼|心之鋼|萬血|裝甲衝擊/.test(combined) && !/\bap\b/.test(combined)) category = "坦克";
    else if (/\bap\b|法穿|死帽|巫妖|峽谷/.test(combined)) category = "AP";
    else if (/攻速流|特效流|攻速特效/.test(combined)) category = "攻速";
    else if (/\bad\b|穿甲|暴擊|電刀|破盾/.test(combined)) category = "AD";

    const detectedItems = Object.values(state.items)
      .filter((it) => it.gold >= 900 && [it.name, ...(it.aliases || [])].some((nm) => nm && nm.length >= 2 && combined.includes(nm.toLowerCase())))
      .map((it) => it.id)
      .slice(0, 6);

    const augAliasMap = [
      ["小蜜蜂", "BEES"], ["蜜蜂", "BEES"], ["命定武器", "WeaponOfDestiny"], ["基本功", "ARAM_BacktoBasics"],
      ["大法師", "ARAM_Archmage"], ["寶石手套", "ARAM_JeweledGauntlet"], ["輕舞飛揚", "ARAM_TapDancer"],
      ["一片歌手", "OneHitWonder"], ["轟鳴低音", "TheBoomAndTheBass"], ["牙仙", "BurstingTeeth"],
      ["雙刀流", "ARAM_DualWield"], ["雙重命中", "ARAM_DoubleTap"], ["幻影武器", "ARAM_EtherealWeapon"],
      ["心鋼起來", "ARAM_Quest_SteelYourHeart"], ["坦克引擎", "ARAM_TankEngine"], ["祕術拳擊", "ARAM_MysticPunch"],
      ["秘術拳擊", "ARAM_MysticPunch"], ["終極革新", "ARAM_UltimateRevolution"], ["極度邪惡", "ARAM_PhenomenalEvil"]
    ];
    const detectedAugIds = [];
    for (const [kw, aid] of augAliasMap) {
      if (combined.includes(kw.toLowerCase()) && !detectedAugIds.includes(aid)) detectedAugIds.push(aid);
    }
    for (const aug of state.augments) {
      if (aug.name.length >= 3 && combined.includes(aug.name.toLowerCase()) && !detectedAugIds.includes(aug.id)) {
        detectedAugIds.push(aug.id);
      }
    }
    const detectedAugs = detectedAugIds.slice(0, 4).map((aid, idx) => {
      const aug = state.augMap.get(aid);
      return {
        id: aid,
        priority: idx === 0 ? "S+ 核心" : "S 搭配",
        rate: 95 - idx * 3,
        synergy: aug ? aug.description : ""
      };
    });

    const cleanTitle = (videoTitle || extraNotes || `${matchedChamp.name} 邪道套路`)
      .replace(/【[^】]*】/g, "")
      .replace(/#[^\s#]+/g, "")
      .trim()
      .slice(0, 36);

    return {
      championId: matchedChamp.id,
      category,
      title: cleanTitle || `${matchedChamp.name} ${category} 套路`,
      archetype: "實戰影片套路（請核對下方裝備）",
      mechanics: (extraNotes || videoTitle || `來自 ${creator} 的海克斯大亂鬥套路`).trim(),
      items: {
        starter: [],
        core: detectedItems
      },
      augments: detectedAugs,
      source: {
        platform,
        creator,
        creatorUrl,
        videoUrl: url,
        videoId,
        videoTitle: videoTitle || cleanTitle,
        thumbnail: thumbnail || matchedChamp.splash,
        publishedAt: new Date().toISOString().slice(0, 10)
      }
    };
  }

  async function handleParseUrl() {
    const url = els.importUrlInput.value.trim();
    const extraNotes = els.importNotesInput.value.trim();
    if (!url) {
      showToast("請先貼上 YouTube / Shorts / IG Reels 影片連結");
      els.importUrlInput.focus();
      return;
    }

    els.btnParseUrl.disabled = true;
    els.btnParseUrl.textContent = "解析中...";
    try {
      let d;
      if (state.isStaticMode) {
        d = await parseUrlClientSide(url, extraNotes);
      } else {
        const res = await fetch("./api/parse-url", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ url, extraNotes })
        });
        const data = await res.json();
        if (!data.ok) throw new Error(data.error || "解析失敗");
        d = data.draft;
      }

      state.draft.sourceMeta = d.source;
      state.draft.starter = d.items.starter;
      state.draft.core = d.items.core;
      state.draft.augments = d.augments;

      els.importChampSelect.value = d.championId;
      els.importCategorySelect.value = d.category || "AP";
      els.importCreatorInput.value = d.source.creator || "";
      els.importTitleInput.value = d.title || "";
      els.importArchetypeInput.value = d.archetype || "";
      els.importMechanicsInput.value = d.mechanics || "";

      renderDraftSelectedItems();
      renderDraftSelectedAugments();
      const ch = state.champMap.get(d.championId);
      showToast(`已成功解析！英雄：${ch ? `${ch.name} (${ch.nameEn})` : d.championId} · 定位：${d.category}`);
    } catch (err) {
      showToast(`解析失敗：${err.message}`);
    } finally {
      els.btnParseUrl.disabled = false;
      els.btnParseUrl.textContent = "智慧解析連結";
    }
  }

  async function handleSaveBuild() {
    const championId = els.importChampSelect.value;
    const category = els.importCategorySelect.value;
    const title = els.importTitleInput.value.trim();
    if (!title) {
      showToast("請輸入套路流派名稱");
      els.importTitleInput.focus();
      return;
    }
    if (state.draft.core.length === 0) {
      showToast("請至少選擇 1 件核心裝備");
      return;
    }

    const url = els.importUrlInput.value.trim();
    const creator = els.importCreatorInput.value.trim() || state.draft.sourceMeta?.creator || "社群創作者";
    const champ = state.champMap.get(championId);

    const payload = {
      championId,
      category,
      tier: null,
      title,
      archetype: els.importArchetypeInput.value.trim() || `${category} 社群邪道套路`,
      patch: state.seasonPatch,
      tags: [creator, `${category}${champ ? champ.name : ""}`, state.draft.sourceMeta?.platform || "YouTube/Reels"].filter(Boolean),
      source: {
        ...(state.draft.sourceMeta || {}),
        creator,
        videoUrl: url || state.draft.sourceMeta?.videoUrl || ""
      },
      items: {
        starter: state.draft.starter,
        core: state.draft.core,
        situational: []
      },
      augments: state.draft.augments,
      mechanics: els.importMechanicsInput.value.trim()
    };

    els.btnSaveBuild.disabled = true;
    els.btnSaveBuild.textContent = "儲存中...";
    try {
      if (state.isStaticMode) {
        const localBuild = {
          ...payload,
          id: `custom-${championId.toLowerCase()}-${Date.now().toString(36)}`,
          customCreated: true,
          summoners: [],
          skillPriority: [],
          mechanics: payload.mechanics || "搭配核心海克斯強化與關鍵裝備打出超模化學反應。"
        };
        const savedLocal = [localBuild, ...loadLocalCustomBuilds()];
        saveLocalCustomBuilds(savedLocal);
        state.builds = [localBuild, ...state.builds];
        state.selectedChampionId = localBuild.championId;
        state.selectedBuildId = localBuild.id;
        switchView("builds");
        renderAll();
        els.modalImport.classList.add("hidden");
        showToast(`已儲存至本機瀏覽器出裝庫【${champ?.name} (${champ?.nameEn})・${localBuild.title}】！`);
        return;
      }

      const res = await fetch("./api/builds", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (!data.ok) throw new Error(data.error || "儲存失敗");

      state.builds = data.builds;
      state.selectedChampionId = data.build.championId;
      state.selectedBuildId = data.build.id;
      switchView("builds");
      renderAll();

      els.modalImport.classList.add("hidden");
      showToast(`已新增【${champ?.name} (${champ?.nameEn})・${data.build.title}】！`);
    } catch (err) {
      showToast(`儲存失敗：${err.message}`);
    } finally {
      els.btnSaveBuild.disabled = false;
      els.btnSaveBuild.textContent = "儲存並發佈至出裝庫";
    }
  }

  function renderChannelsModalList() {
    if (state.channels.length === 0) {
      els.channelsList.innerHTML = `<div style="color: var(--text-muted); font-size: 0.82rem;">尚未追蹤任何頻道。</div>`;
      return;
    }

    els.channelsList.innerHTML = state.channels
      .map((ch) => {
        const initial = (ch.name || "YT").slice(0, 1);
        const statusOk = !ch.lastStatus || ch.lastStatus === "ok";
        return `
          <div class="channel-item">
            <div class="channel-info">
              <div class="channel-avatar">
                ${ch.avatar ? renderImg(ch.avatar, ch.name, 'width="36" height="36"') : escapeHtml(initial)}
              </div>
              <div class="channel-meta">
                <strong><a href="${escapeHtml(safeExternalUrl(ch.url))}" target="_blank" rel="noopener noreferrer">${escapeHtml(ch.name)}</a></strong>
                <span>${escapeHtml(ch.focus || ch.handle || "")} · ${statusOk ? "每12小時 RSS 追蹤中" : escapeHtml(ch.lastStatus)}</span>
              </div>
            </div>
            ${
              state.isStaticMode
                ? `<span class="patch-pill">GitHub Actions 每12小時同步</span>`
                : `
                  <div style="display: flex; align-items: center; gap: 0.5rem;">
                    <label style="font-size: 0.76rem; color: var(--text-secondary); display: inline-flex; align-items: center; gap: 4px; cursor: pointer;">
                      <input type="checkbox" data-toggle-channel="${escapeHtml(ch.id)}" ${ch.autoImportBuilds ? "checked" : ""} />
                      自動匯入新套路
                    </label>
                    <button type="button" class="btn btn-sm btn-subtle" data-remove-channel="${escapeHtml(ch.id)}" style="color: var(--danger);">移除</button>
                  </div>
                `
            }
          </div>
        `;
      })
      .join("");
  }

  async function handleManualSync() {
    els.btnSyncNow.disabled = true;
    els.iconSync.classList.add("spin");
    els.syncStatusLabel.textContent = "正在同步 YouTube 最新套路...";
    try {
      if (state.isStaticMode) {
        if (window.__HEX_INLINE_BOOTSTRAP__) {
          showToast("目前為單一 HTML 內嵌模式；如需每 12 小時自動網上更新，建議使用 GitHub Pages 部署！");
          return;
        }
        const res = await fetch(`./data/bootstrap.json?t=${Date.now()}`);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        applyBootstrapData(data, true);
        showToast(`已載入最新雲端資料（共 ${state.channelFeed.length} 部頻道影片，GitHub Actions 每 12 小時自動更新）`);
        return;
      }

      const res = await fetch("./api/sync", { method: "POST" });
      const data = await res.json();
      if (!data.ok) throw new Error(data.error || "同步失敗");
      applyBootstrapData(data, true);
      const s = data.summary || {};
      const extra = s.autoBuildsCreated > 0 ? `，新增 ${s.autoBuildsCreated} 套英雄出裝` : "";
      showToast(`網上同步完成！共追蹤 ${state.channelFeed.length} 部最新影片${extra}`);
    } catch (err) {
      showToast(`同步失敗：${err.message}`);
    } finally {
      els.btnSyncNow.disabled = false;
      els.iconSync.classList.remove("spin");
      renderHeaderCounters();
    }
  }

  async function handleAddChannel() {
    const val = els.newChannelInput.value.trim();
    if (!val) {
      showToast("請輸入 YouTube 頻道網址或 @Handle");
      return;
    }
    if (state.isStaticMode) {
      showToast("靜態網頁模式下，請於專案 server/seedData.js 加入頻道，GitHub Actions 會每 12 小時自動追蹤！");
      return;
    }
    els.btnAddChannel.disabled = true;
    els.btnAddChannel.textContent = "驗證中...";
    try {
      const res = await fetch("./api/channels", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ urlOrHandle: val })
      });
      const data = await res.json();
      if (!data.ok) throw new Error(data.error || "新增頻道失敗");
      els.newChannelInput.value = "";
      applyBootstrapData(data, true);
      renderChannelsModalList();
      showToast(`已追蹤頻道【${data.channel.name}】並完成同步！`);
    } catch (err) {
      showToast(`無法新增頻道：${err.message}`);
    } finally {
      els.btnAddChannel.disabled = false;
      els.btnAddChannel.textContent = "新增並同步";
    }
  }

  function setRoleFilter(role) {
    state.roleFilter = role;
    state.tierListRoleFilter = role;
    els.roleTabs.querySelectorAll(".opgg-role-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.getAttribute("data-role") === role);
    });
    renderAllocationOverview();
    renderChampionGrid();
    renderTierListStage();
  }

  function updateUrlHash() {
    try {
      const target =
        state.activeView === "builds" && state.selectedChampionId
          ? `#champ=${encodeURIComponent(state.selectedChampionId)}`
          : `#view=${encodeURIComponent(state.activeView)}`;
      if (window.location.hash !== target) {
        history.replaceState(null, "", target);
      }
    } catch (_) {}
  }

  function applyHashRoute() {
    const raw = (window.location.hash || "").replace(/^#/, "");
    if (!raw) return;
    const params = new URLSearchParams(raw);
    const view = params.get("view");
    const champParam = params.get("champ");
    if (champParam) {
      const lower = champParam.toLowerCase();
      const hit = state.champions.find((c) => c.id.toLowerCase() === lower || (c.nameEn || "").toLowerCase() === lower || c.name === champParam);
      if (hit) {
        selectChampion(hit.id);
        return;
      }
    }
    if (view && ["builds", "augments", "tierlist", "feed"].includes(view)) {
      switchView(view);
    }
  }

  function selectChampion(champId, buildId = null) {
    const champ = state.champMap.get(champId);
    if (!champ) return;
    state.selectedChampionId = champId;
    const eff = getEffectiveBuildsForChampion(champ);
    state.selectedBuildId = buildId && eff.some((b) => b.id === buildId) ? buildId : (eff[0]?.id || null);
    state.inspectedItemId = null;
    state.playingVideoBuildId = null;
    switchView("builds");
    updateUrlHash();
    renderFeaturedStrip();
    renderChampionGrid();
    renderBuildStage();
    // Detail panel sits below the champion grid; bring it into view
    // so clicking a tile visibly opens that champion's build.
    requestAnimationFrame(() => {
      const top = els.buildStage.getBoundingClientRect().top;
      const hdr = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--hdr-h")) || 0;
      if (top < hdr || top > window.innerHeight * 0.6) {
        els.buildStage.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    });
  }

  function switchView(mode) {
    state.activeView = mode;
    els.tabBuilds.classList.toggle("active", mode === "builds");
    if (els.tabAugments) els.tabAugments.classList.toggle("active", mode === "augments");
    els.tabTierlist.classList.toggle("active", mode === "tierlist");
    els.tabFeed.classList.toggle("active", mode === "feed");

    document.body.dataset.view = mode;
    const isDash = mode === "builds" || mode === "tierlist";
    els.viewDashboard.classList.toggle("hidden", !isDash);
    els.allocationOverview.classList.toggle("hidden", !isDash);
    els.buildStage.classList.toggle("hidden", mode !== "builds");
    els.tierlistStage.classList.toggle("hidden", mode !== "tierlist");
    if (els.viewAugments) els.viewAugments.classList.toggle("hidden", mode !== "augments");
    els.viewFeed.classList.toggle("hidden", mode !== "feed");
    updateUrlHash();
  }

  /* ==========================================================================
     Event Bindings
     ========================================================================== */

  function bindEvents() {
    els.brandHomeBtn.addEventListener("click", () => switchView("builds"));
    els.tabBuilds.addEventListener("click", () => switchView("builds"));
    if (els.tabAugments) els.tabAugments.addEventListener("click", () => switchView("augments"));
    const msReset=()=>{ state.mainstreamShown=30; renderAugmentsView(); };
    if (els.mainstreamSearch) els.mainstreamSearch.addEventListener("input", () => { state.mainstreamQuery = els.mainstreamSearch.value; msReset(); });
    if (els.mainstreamRarity) els.mainstreamRarity.querySelectorAll("[data-rarity]").forEach(chip=>chip.addEventListener("click",()=>{
      state.mainstreamRarity=chip.dataset.rarity;
      els.mainstreamRarity.querySelectorAll("[data-rarity]").forEach(c=>c.classList.toggle("active",c===chip));
      msReset();
    }));
    if (els.mainstreamSort) els.mainstreamSort.addEventListener("change", () => { state.mainstreamSort = els.mainstreamSort.value; msReset(); });
    if (els.mainstreamClear) els.mainstreamClear.addEventListener("click", () => { state.mainstreamQuery=""; if(els.mainstreamSearch){els.mainstreamSearch.value=""; els.mainstreamSearch.focus();} msReset(); });
    els.tabTierlist.addEventListener("click", () => switchView("tierlist"));
    els.tabFeed.addEventListener("click", () => switchView("feed"));


    if (els.feedChannelsStrip) {
      els.feedChannelsStrip.addEventListener("click", (e) => {
        const pill = e.target.closest("[data-feed-filter]");
        if (!pill) return;
        state.feedChannelFilter = pill.getAttribute("data-feed-filter") || "ALL";
        renderFeedView();
      });
    }

    // Top Global Search
    els.globalSearchInput.addEventListener("input", () => {
      renderGlobalSearchDropdown(els.globalSearchInput.value);
    });
    els.globalSearchInput.addEventListener("focus", () => {
      if (els.globalSearchInput.value.trim()) {
        renderGlobalSearchDropdown(els.globalSearchInput.value);
      }
    });
    els.globalSearchDropdown.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-gs-champ]");
      if (!btn) return;
      const cid = btn.getAttribute("data-gs-champ");
      els.globalSearchDropdown.classList.add("hidden");
      els.globalSearchInput.value = "";
      selectChampion(cid);
    });

    document.addEventListener("click", (e) => {
      if (!e.target.closest(".global-search-wrap")) {
        els.globalSearchDropdown.classList.add("hidden");
      }
    });

    // Allocation Overview 4-Role Cards
    els.allocationCards.addEventListener("click", (e) => {
      const card = e.target.closest("[data-alloc-role]");
      if (!card) return;
      const role = card.getAttribute("data-alloc-role");
      setRoleFilter(state.roleFilter === role ? "ALL" : role);
    });

    // Left Sidebar Search, Role Tabs, Alpha Bar, Video Toggle
    els.champSearch.addEventListener("input", () => {
      state.searchQuery = els.champSearch.value;
      els.btnClearSearch.classList.toggle("visible", state.searchQuery.length > 0);
      renderChampionGrid();
      renderTierListStage();
    });

    els.btnClearSearch.addEventListener("click", () => {
      els.champSearch.value = "";
      state.searchQuery = "";
      els.btnClearSearch.classList.remove("visible");
      renderChampionGrid();
      renderTierListStage();
    });

    els.roleTabs.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-role]");
      if (!btn) return;
      setRoleFilter(btn.getAttribute("data-role"));
    });

    els.alphaBar.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-alpha]");
      if (!btn) return;
      state.alphaFilter = btn.getAttribute("data-alpha");
      els.alphaBar.querySelectorAll(".alpha-btn").forEach((b) => b.classList.toggle("active", b === btn));
      renderChampionGrid();
    });

    els.chkVideoOnly.addEventListener("change", () => {
      state.videoOnly = els.chkVideoOnly.checked;
      renderChampionGrid();
    });

    els.championGrid.addEventListener("click", (e) => {
      const tile = e.target.closest("[data-champ-id]");
      if (!tile) return;
      selectChampion(tile.getAttribute("data-champ-id"));
    });

    // Tier List Filter & Row Clicks
    els.tierlistStage.addEventListener("click", (e) => {
      const pill = e.target.closest("[data-tl-role]");
      if (pill) {
        setRoleFilter(pill.getAttribute("data-tl-role"));
        return;
      }
      const augToggle = e.target.closest("[data-tl-aug-only]");
      if (augToggle) {
        state.tierListAugOnly = !state.tierListAugOnly;
        renderTierListStage();
        return;
      }
    });
    els.tierlistStage.addEventListener("input", (e) => {
      if (e.target && e.target.id === "tl-search") {
        state.tierListQuery = e.target.value;
        renderTierListStage();
      }
    });

    // Global jump & feed import
    document.body.addEventListener("click", (e) => {
      const jumpEl = e.target.closest("[data-jump-champ]");
      if (jumpEl) {
        selectChampion(jumpEl.getAttribute("data-jump-champ"), jumpEl.getAttribute("data-jump-build"));
        return;
      }

      const goTl = e.target.closest("[data-go-tierlist]");
      if (goTl) {
        switchView("tierlist");
        return;
      }

      const goAug = e.target.closest("[data-go-augments]");
      if (goAug) {
        switchView("augments");
        return;
      }

      const openLeg = e.target.closest("#btn-open-legend");
      if (openLeg) {
        document.getElementById("modal-legend")?.classList.remove("hidden");
        return;
      }

      if (e.target.closest("#btn-close-legend") || e.target.closest("#btn-done-legend") || e.target.id === "modal-legend") {
        document.getElementById("modal-legend")?.classList.add("hidden");
        return;
      }

      const feedImp = e.target.closest("[data-import-feed-url]");
      if (feedImp) {
        openImportModal(null, feedImp.getAttribute("data-import-feed-url"));
        return;
      }
    });

    // Build Stage Interactions
    els.buildStage.addEventListener("click", async (e) => {
      const augTab = e.target.closest("[data-champ-aug-rarity]");
      if (augTab) {
        state.champAugRarity = augTab.getAttribute("data-champ-aug-rarity") || "prismatic";
        renderBuildStage();
        return;
      }

      const bTab = e.target.closest("[data-select-build]");
      if (bTab) {
        state.selectedBuildId = bTab.getAttribute("data-select-build");
        state.inspectedItemId = null;
        state.playingVideoBuildId = null;
        renderFeaturedStrip();
        renderBuildStage();
        return;
      }

      const insp = e.target.closest("[data-inspect-item]");
      if (insp) {
        state.inspectedItemId = insp.getAttribute("data-inspect-item");
        renderBuildStage();
        return;
      }

      const playBtn = e.target.closest("[data-play-video]");
      if (playBtn) {
        state.playingVideoBuildId = playBtn.getAttribute("data-play-video");
        renderBuildStage();
        return;
      }

      const addBtn = e.target.closest("[data-add-for-champ]");
      if (addBtn) {
        openImportModal(addBtn.getAttribute("data-add-for-champ"));
        return;
      }

      const copyBtn = e.target.closest("[data-copy-build]");
      if (copyBtn) {
        const champ = state.champMap.get(state.selectedChampionId);
        const eff = champ ? getEffectiveBuildsForChampion(champ) : [];
        const b = eff.find((x) => x.id === copyBtn.getAttribute("data-copy-build"));
        if (b && champ) {
          const origHtml = copyBtn.innerHTML;
          copyBtn.disabled = true;
          copyBtn.textContent = "產生圖片中…";

          const makeSharePngBlob = async () => {
            const loadImg = (url) =>
              new Promise((resolve) => {
                if (!url) return resolve(null);
                const img = new Image();
                img.crossOrigin = "anonymous";
                const timer = setTimeout(() => resolve(null), 3500);
                img.onload = () => { clearTimeout(timer); resolve(img); };
                img.onerror = () => { clearTimeout(timer); resolve(null); };
                img.src = url;
              });

            const rrect = (ctx, x, y, w, h, r) => {
              ctx.beginPath();
              ctx.moveTo(x + r, y);
              ctx.arcTo(x + w, y, x + w, y + h, r);
              ctx.arcTo(x + w, y + h, x, y + h, r);
              ctx.arcTo(x, y + h, x, y, r);
              ctx.arcTo(x, y, x + w, y, r);
              ctx.closePath();
            };

            // Logical LoL item order (same logic as Build Stage)
            const sortCore = (rawIds) => {
              const STARTER = new Set(["3112", "2051", "3177", "1054", "1055", "1056", "1082", "1083", "3070"]);
              const BASIC_BOOTS = new Set(["1001", "2422"]);
              const T2_BOOTS = new Set(["3006", "3008", "3009", "3020", "3047", "3111", "3117", "3158", "3010", "3013", "3170", "3171", "3172", "3173", "3174", "3175", "3176"]);
              const RUSH = new Set([
                "3084", "6657", "3118", "6697", "6676", "4646", "3100", "3508", "3153", "6672", "3087",
                "2503", "6655", "4628", "6696", "6692", "3142", "3078", "6610", "6631", "6698", "3748",
                "3074", "4633", "3115", "6617", "6620", "3504", "3003", "3004", "3124", "3091", "6694",
                "6691", "3161", "6630", "3071", "6632", "4005", "3190", "6621", "2501", "3083"
              ]);
              const LATE = new Set(["3026", "3072", "3157", "3102", "2504"]);
              const VERY_LATE = new Set(["3089", "3135", "3036", "3033", "6665"]);
              const isBoot = (id) => id && (T2_BOOTS.has(String(id)) || (state.items[String(id)]?.tags?.includes("Boots") && !BASIC_BOOTS.has(String(id))));
              const nonNull = rawIds.filter(Boolean);
              const starters = [], basicBoots = [], t2Boots = [], rest = [];
              nonNull.forEach((id, idx) => {
                const s = String(id);
                if (STARTER.has(s)) starters.push({ id, idx });
                else if (BASIC_BOOTS.has(s)) basicBoots.push({ id, idx });
                else if (isBoot(s)) t2Boots.push({ id, idx });
                else rest.push({ id, idx, st: RUSH.has(s) ? 2 : VERY_LATE.has(s) ? 5 : LATE.has(s) ? 4 : 3 });
              });
              rest.sort((a, b2) => a.st - b2.st || a.idx - b2.idx);
              const out = [...starters.map((x) => x.id), ...basicBoots.map((x) => x.id)];
              if (rest.length > 0) {
                out.push(rest[0].id, ...t2Boots.map((x) => x.id), ...rest.slice(1).map((x) => x.id));
              } else {
                out.push(...t2Boots.map((x) => x.id));
              }
              return out;
            };

            const coreIds = sortCore(b.items?.core || []).slice(0, 6);
            // Only list augments if the build actually has them ("if 有 augment 就 list out")
            const displayAugs = (b.augments || [])
              .map((a) => state.augMap.get(a.id) || { name: a.name || a.id, icon: "" })
              .filter((a) => a && a.name)
              .slice(0, 6);

            const dpr = 2;
            const W = 960;
            const augRows = displayAugs.length > 3 ? 2 : displayAugs.length > 0 ? 1 : 0;
            const H = augRows === 2 ? 474 : augRows === 1 ? 430 : 350;
            const canvas = document.createElement("canvas");
            canvas.width = W * dpr;
            canvas.height = H * dpr;
            const ctx = canvas.getContext("2d");
            ctx.scale(dpr, dpr);

            // Load images in parallel (use direct URLs for CORS safety)
            const rawSplash = champ.splash || `https://ddragon.leagueoflegends.com/cdn/img/champion/splash/${champ.id}_0.jpg`;
            const rawAvatar = champ.avatar || "";
            const [splashImg, avatarImg, ...restImgs] = await Promise.all([
              loadImg(rawSplash),
              loadImg(rawAvatar),
              ...coreIds.map((id) => loadImg(state.items[id]?.icon || "")),
              ...displayAugs.map((a) => loadImg(a.icon || "")),
            ]);
            const itemImgs = restImgs.slice(0, coreIds.length);
            const augImgs = restImgs.slice(coreIds.length);

            // 1. Background canvas (Mobalytics deep navy + cobalt/gold glow)
            ctx.fillStyle = "#0c101a";
            ctx.fillRect(0, 0, W, H);

            if (splashImg) {
              ctx.save();
              ctx.globalAlpha = 0.24;
              const scale = Math.max(W / splashImg.width, H / splashImg.height);
              const sw = splashImg.width * scale;
              const sh = splashImg.height * scale;
              ctx.drawImage(splashImg, W - sw * 0.85, (H - sh) * 0.2, sw, sh);
              ctx.restore();
            }

            const bgGrad = ctx.createLinearGradient(0, 0, W, 0);
            bgGrad.addColorStop(0, "rgba(12, 16, 26, 0.98)");
            bgGrad.addColorStop(0.55, "rgba(12, 16, 26, 0.86)");
            bgGrad.addColorStop(1, "rgba(12, 16, 26, 0.55)");
            ctx.fillStyle = bgGrad;
            ctx.fillRect(0, 0, W, H);

            const topGlow = ctx.createRadialGradient(220, -20, 20, 220, -20, 420);
            topGlow.addColorStop(0, "rgba(83, 131, 232, 0.22)");
            topGlow.addColorStop(1, "rgba(83, 131, 232, 0)");
            ctx.fillStyle = topGlow;
            ctx.fillRect(0, 0, W, H);

            // Outer hairline frame
            rrect(ctx, 1, 1, W - 2, H - 2, 14);
            ctx.strokeStyle = "rgba(148, 174, 224, 0.2)";
            ctx.lineWidth = 1.5;
            ctx.stroke();

            // 2. Top Brand Strip
            ctx.font = '700 18px "Chakra Petch", "Noto Sans TC", sans-serif';
            ctx.fillStyle = "#ffffff";
            ctx.fillText("HEX", 28, 36);
            ctx.fillStyle = "#5383e8";
            ctx.fillText("TEC", 66, 36);

            ctx.font = '600 12px "Noto Sans TC", sans-serif';
            ctx.fillStyle = "#9aa7bd";
            ctx.fillText(`海克斯大亂鬥出裝卡 · ${state.patch || "v26.24"}`, 114, 35);

            // Verification badge top-right
            const nSlots = recognizedSlotCount(b);
            const isVer = isHudVerified(b);
            const isPart = isPartialHud(b);
            const kind = evidenceSourceKind(b);
            let badgeText = "未AI核實";
            let badgeBg = "rgba(124, 58, 237, 0.28)";
            let badgeFg = "#d8b4fe";
            let badgeBd = "rgba(167, 139, 250, 0.5)";
            if (isVer || isPart) {
              if (kind === "overlay") {
                badgeText = nSlots >= 6 ? "✓ overlay出裝表 6/6" : `overlay出裝表 ${nSlots}/6`;
                badgeBg = "rgba(14, 116, 144, 0.35)";
                badgeFg = "#67e8f9";
                badgeBd = "rgba(56, 189, 248, 0.55)";
              } else {
                badgeText = nSlots >= 6 ? "✓ 已Verified 6/6" : isVer ? `已Verified ${nSlots}/6` : `部分Verified ${nSlots}/6`;
                badgeBg = "rgba(21, 128, 61, 0.35)";
                badgeFg = "#86efac";
                badgeBd = "rgba(74, 222, 128, 0.55)";
              }
            }
            ctx.font = '700 12px "Noto Sans TC", sans-serif';
            const bw = ctx.measureText(badgeText).width + 22;
            rrect(ctx, W - 28 - bw, 17, bw, 26, 6);
            ctx.fillStyle = badgeBg;
            ctx.fill();
            ctx.strokeStyle = badgeBd;
            ctx.lineWidth = 1;
            ctx.stroke();
            ctx.fillStyle = badgeFg;
            ctx.fillText(badgeText, W - 28 - bw + 11, 34);

            // 3. Champion Hero Row
            const px = 28, py = 58, ps = 74;
            ctx.save();
            rrect(ctx, px, py, ps, ps, 10);
            ctx.clip();
            if (avatarImg) {
              ctx.drawImage(avatarImg, px - 3, py - 3, ps + 6, ps + 6);
            } else {
              ctx.fillStyle = "#1b2234";
              ctx.fillRect(px, py, ps, ps);
            }
            ctx.restore();
            rrect(ctx, px, py, ps, ps, 10);
            ctx.strokeStyle = "rgba(224, 179, 84, 0.75)";
            ctx.lineWidth = 2;
            ctx.stroke();

            ctx.font = '800 28px "Noto Sans TC", sans-serif';
            ctx.fillStyle = "#ffffff";
            ctx.fillText(champ.name, 118, 88);
            const cnW = ctx.measureText(champ.name).width;

            ctx.font = '600 16px "Chakra Petch", sans-serif';
            ctx.fillStyle = "#9aa7bd";
            ctx.fillText(champ.nameEn || champ.id, 118 + cnW + 10, 88);

            // Build title & creator
            ctx.font = '600 15px "Noto Sans TC", sans-serif';
            ctx.fillStyle = "#e0b354";
            const maxTitleW = W - 150;
            let titleStr = b.title || "";
            while (titleStr.length > 8 && ctx.measureText(titleStr).width > maxTitleW) {
              titleStr = titleStr.slice(0, -2) + "…";
            }
            ctx.fillText(titleStr, 118, 114);

            ctx.font = '500 12px "Noto Sans TC", sans-serif';
            ctx.fillStyle = "#8896b0";
            const creatorStr = b.source?.creator ? `創作者：@${b.source.creator}` : "HEXTEC 出裝圖鑑";
            ctx.fillText(`${b.category ? `${b.category} 流派 · ` : ""}${creatorStr}`, 118, 134);

            // 4. Item Progression Box
            const boxX = 28, boxY = 154, boxW = W - 56, boxH = 152;
            rrect(ctx, boxX, boxY, boxW, boxH, 10);
            ctx.fillStyle = "rgba(20, 26, 40, 0.88)";
            ctx.fill();
            ctx.strokeStyle = "rgba(148, 174, 224, 0.14)";
            ctx.lineWidth = 1;
            ctx.stroke();

            // Section header inside box
            ctx.fillStyle = "#5383e8";
            ctx.fillRect(boxX + 16, boxY + 14, 3, 14);
            ctx.font = '700 13px "Noto Sans TC", sans-serif';
            ctx.fillStyle = "#eef2f9";
            ctx.fillText("完整出裝順序", boxX + 26, boxY + 26);

            const slotW = 114;
            const gap = 34;
            const startX = boxX + 22;
            const iconY = boxY + 42;
            const iconSize = 68;

            coreIds.forEach((iid, i) => {
              const it = state.items[iid];
              const cx = startX + i * (slotW + gap);
              const ix = cx + (slotW - iconSize) / 2;

              // Arrow between items
              if (i < coreIds.length - 1) {
                ctx.font = '700 18px sans-serif';
                ctx.fillStyle = "rgba(148, 174, 224, 0.45)";
                ctx.fillText("→", cx + slotW + 7, iconY + iconSize / 2 + 6);
              }

              // Item icon frame
              ctx.save();
              rrect(ctx, ix, iconY, iconSize, iconSize, 8);
              ctx.clip();
              if (itemImgs[i]) {
                ctx.drawImage(itemImgs[i], ix, iconY, iconSize, iconSize);
              } else {
                ctx.fillStyle = "#141926";
                ctx.fillRect(ix, iconY, iconSize, iconSize);
              }
              ctx.restore();
              rrect(ctx, ix, iconY, iconSize, iconSize, 8);
              ctx.strokeStyle = i < 3 ? "rgba(83, 131, 232, 0.55)" : "rgba(148, 174, 224, 0.25)";
              ctx.lineWidth = 1.5;
              ctx.stroke();

              // Step badge #1..#6
              rrect(ctx, ix - 4, iconY - 6, 22, 16, 4);
              ctx.fillStyle = i < 3 ? "#4171d6" : "#1f273b";
              ctx.fill();
              ctx.font = '700 10px "JetBrains Mono", monospace';
              ctx.fillStyle = "#ffffff";
              ctx.textAlign = "center";
              ctx.fillText(`#${i + 1}`, ix + 7, iconY + 5);

              // Item name & gold
              ctx.font = '600 12px "Noto Sans TC", sans-serif';
              ctx.fillStyle = "#e6edf8";
              let nm = it?.name || String(iid);
              if (nm.length > 7) nm = nm.slice(0, 6) + "…";
              ctx.fillText(nm, cx + slotW / 2, iconY + iconSize + 17);

              if (it?.gold) {
                ctx.font = '600 11px "JetBrains Mono", monospace';
                ctx.fillStyle = "#e0b354";
                ctx.fillText(`${it.gold}g`, cx + slotW / 2, iconY + iconSize + 33);
              }
              ctx.textAlign = "left";
            });

            // 5. Augments Strip (only if build has augments)
            if (displayAugs.length) {
              const ay = 322;
              ctx.fillStyle = "#e0b354";
              ctx.fillRect(28, ay + 4, 3, 14);
              ctx.font = '700 13px "Noto Sans TC", sans-serif';
              ctx.fillStyle = "#eef2f9";
              ctx.fillText("推薦海克斯", 38, ay + 16);

              let ax = 28;
              let chipY = ay + 28;
              ctx.font = '600 13px "Noto Sans TC", sans-serif';
              displayAugs.forEach((aug, idx) => {
                const aImg = augImgs[idx];
                const label = aug.name;
                const textW = ctx.measureText(label).width;
                const cw = Math.min(290, textW + (aImg ? 48 : 34));
                if (ax + cw > W - 28) {
                  ax = 28;
                  chipY += 42;
                }
                rrect(ctx, ax, chipY, cw, 34, 7);
                ctx.fillStyle = "rgba(25, 32, 48, 0.92)";
                ctx.fill();
                ctx.strokeStyle = "rgba(224, 179, 84, 0.38)";
                ctx.lineWidth = 1;
                ctx.stroke();
                if (aImg) {
                  ctx.save();
                  rrect(ctx, ax + 6, chipY + 5, 24, 24, 5);
                  ctx.clip();
                  ctx.drawImage(aImg, ax + 6, chipY + 5, 24, 24);
                  ctx.restore();
                  ctx.fillStyle = "#f5d380";
                  ctx.fillText(label, ax + 36, chipY + 22);
                } else {
                  ctx.fillStyle = "#f5d380";
                  ctx.fillText(`✦ ${label}`, ax + 12, chipY + 22);
                }
                ax += cw + 10;
              });
            }

            // 6. Footer Watermark
            ctx.font = '500 11px "JetBrains Mono", "Noto Sans TC", sans-serif';
            ctx.fillStyle = "#66738c";
            const shareUrl = `${window.location.origin}${window.location.pathname}#champ=${champ.id}`;
            ctx.fillText(`HEXTEC · ${shareUrl.replace(/^https?:\/\//, "")}`, 28, H - 16);

            return new Promise((resolve, reject) => {
              canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("Canvas toBlob failed"))), "image/png");
            });
          };

          try {
            if (navigator.clipboard && typeof navigator.clipboard.write === "function" && typeof ClipboardItem !== "undefined") {
              // Pass Promise directly into ClipboardItem to preserve user gesture in Safari/Chrome
              await navigator.clipboard.write([new ClipboardItem({ "image/png": makeSharePngBlob() })]);
              showToast(`已複製「${champ.name}」出裝圖！直接 Ctrl+V 貼去 Discord / WhatsApp 即可分享`);
            } else {
              const blob = await makeSharePngBlob();
              const dlUrl = URL.createObjectURL(blob);
              const a = document.createElement("a");
              a.href = dlUrl;
              a.download = `HEXTEC_${champ.id}.png`;
              document.body.appendChild(a);
              a.click();
              a.remove();
              setTimeout(() => URL.revokeObjectURL(dlUrl), 3000);
              showToast(`此瀏覽器不支援直接複製圖片，已自動下載「${champ.name}」出裝圖！`);
            }
          } catch (err) {
            try {
              const blob = await makeSharePngBlob();
              const dlUrl = URL.createObjectURL(blob);
              const a = document.createElement("a");
              a.href = dlUrl;
              a.download = `HEXTEC_${champ.id}.png`;
              document.body.appendChild(a);
              a.click();
              a.remove();
              setTimeout(() => URL.revokeObjectURL(dlUrl), 3000);
              showToast(`已自動下載「${champ.name}」出裝圖（可直接拖入 Discord 分享）！`);
            } catch (_) {
              showToast("產生出裝圖失敗，請稍後再試");
            }
          } finally {
            copyBtn.disabled = false;
            copyBtn.classList.add("is-done");
            copyBtn.innerHTML = `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6L9 17l-5-5"/></svg><span>已完成</span>`;
            setTimeout(() => {
              copyBtn.classList.remove("is-done");
              copyBtn.innerHTML = origHtml;
            }, 1600);
          }
        }
        return;
      }

      const delBtn = e.target.closest("[data-delete-build]");
      if (delBtn) {
        const bid = delBtn.getAttribute("data-delete-build");
        if (state.isStaticMode) {
          const updatedLocal = loadLocalCustomBuilds().filter((x) => x.id !== bid);
          saveLocalCustomBuilds(updatedLocal);
          state.builds = state.builds.filter((x) => x.id !== bid);
          selectChampion(state.selectedChampionId);
          renderAll();
          showToast("已從本機出裝庫刪除該套路");
          return;
        }
        const res = await fetch(`./api/builds/${encodeURIComponent(bid)}`, { method: "DELETE" });
        const data = await res.json();
        if (data.ok) {
          state.builds = data.builds;
          selectChampion(state.selectedChampionId);
          renderAll();
          showToast("已刪除該套路");
        }
      }
    });

    // Sync & Modals
    els.btnSyncNow.addEventListener("click", handleManualSync);
    els.btnFeedRefresh.addEventListener("click", handleManualSync);

    els.btnOpenChannels.addEventListener("click", () => {
      renderChannelsModalList();
      els.modalChannels.classList.remove("hidden");
    });
    els.btnFeedAddChannel.addEventListener("click", () => {
      renderChannelsModalList();
      els.modalChannels.classList.remove("hidden");
      els.newChannelInput.focus();
    });
    els.btnCloseChannels.addEventListener("click", () => els.modalChannels.classList.add("hidden"));
    els.btnDoneChannels.addEventListener("click", () => els.modalChannels.classList.add("hidden"));
    els.btnAddChannel.addEventListener("click", handleAddChannel);
    els.newChannelInput.addEventListener("keydown", (e) => {
      if (e.key === "Enter") handleAddChannel();
    });

    els.channelsList.addEventListener("click", async (e) => {
      if (state.isStaticMode) return;
      const rmBtn = e.target.closest("[data-remove-channel]");
      if (rmBtn) {
        const id = rmBtn.getAttribute("data-remove-channel");
        const res = await fetch(`./api/channels/${encodeURIComponent(id)}`, { method: "DELETE" });
        const data = await res.json();
        if (data.ok) {
          state.channels = data.channels;
          renderHeaderCounters();
          renderChannelsModalList();
          showToast("已移除追蹤頻道");
        }
      }
    });

    els.channelsList.addEventListener("change", async (e) => {
      if (state.isStaticMode) return;
      const chk = e.target.closest("[data-toggle-channel]");
      if (chk) {
        const id = chk.getAttribute("data-toggle-channel");
        const res = await fetch(`./api/channels/${encodeURIComponent(id)}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ autoImportBuilds: chk.checked })
        });
        const data = await res.json();
        if (data.ok) {
          state.channels = data.channels;
          showToast(chk.checked ? "已開啟新片自動匯入" : "已關閉自動匯入");
        }
      }
    });

    els.btnOpenImport.addEventListener("click", () => openImportModal(state.selectedChampionId));
    els.btnCloseImport.addEventListener("click", () => els.modalImport.classList.add("hidden"));
    els.btnCancelImport.addEventListener("click", () => els.modalImport.classList.add("hidden"));
    els.btnParseUrl?.addEventListener("click", handleParseUrl);
    els.btnSaveBuild?.addEventListener("click", handleSaveBuild);
    els.importItemSearch?.addEventListener("input", renderDraftItemPicker);
    els.importAugmentSearch?.addEventListener("input", renderDraftAugmentPicker);

    els.importItemPicker?.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-add-draft-item]");
      if (!btn) return;
      const iid = btn.getAttribute("data-add-draft-item");
      if (state.draft.core.includes(iid)) return showToast("已在核心出裝清單中");
      if (state.draft.core.length >= 6) return showToast("核心神裝最多 6 件");
      state.draft.core.push(iid);
      renderDraftSelectedItems();
    });

    els.importSelectedItems?.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-remove-draft-item]");
      if (!btn) return;
      state.draft.core = state.draft.core.filter((x) => x !== btn.getAttribute("data-remove-draft-item"));
      renderDraftSelectedItems();
    });

    els.importAugmentPicker?.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-add-draft-aug]");
      if (!btn) return;
      const aid = btn.getAttribute("data-add-draft-aug");
      if (state.draft.augments.some((x) => x.id === aid)) return showToast("已在海克斯清單中");
      if (state.draft.augments.length >= 4) return showToast("最多選擇 4 個核心海克斯");
      const aug = state.augMap.get(aid);
      state.draft.augments.push({
        id: aid,
        priority: state.draft.augments.length === 0 ? "S+ 核心" : "S 搭配",
        rate: 94,
        synergy: aug ? aug.description : ""
      });
      renderDraftSelectedAugments();
    });

    els.importSelectedAugments?.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-remove-draft-aug]");
      if (!btn) return;
      state.draft.augments = state.draft.augments.filter((x) => x.id !== btn.getAttribute("data-remove-draft-aug"));
      renderDraftSelectedAugments();
    });

    // LoL Client (LCU) Auto-Link Events
    if (els.btnLcuLink) {
      els.btnLcuLink.addEventListener("click", () => {
        updateLcuUi();
        els.modalLcu.classList.remove("hidden");
        if (!state.lcu.enabled) pollLcuBridge(true);
      });
    }
    if (els.btnCloseLcu) {
      els.btnCloseLcu.addEventListener("click", () => els.modalLcu.classList.add("hidden"));
    }
    if (els.btnLcuConnect) {
      els.btnLcuConnect.addEventListener("click", startLcuLink);
    }
    if (els.btnLcuStop) {
      els.btnLcuStop.addEventListener("click", stopLcuLink);
    }
    if (els.lcuBenchBar) {
      els.lcuBenchBar.addEventListener("click", (e) => {
        const chip = e.target.closest("[data-lcu-champ]");
        if (!chip) return;
        selectChampion(chip.getAttribute("data-lcu-champ"));
      });
    }

    // Keyboard shortcuts: '/' focuses global bilingual search, Escape closes modals/dropdown
    document.addEventListener("keydown", (e) => {
      if (e.key === "/" && !["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement?.tagName)) {
        e.preventDefault();
        els.globalSearchInput.focus();
      } else if (e.key === "Escape") {
        els.globalSearchDropdown.classList.add("hidden");
        els.modalImport.classList.add("hidden");
        els.modalChannels.classList.add("hidden");
        if (els.modalLcu) els.modalLcu.classList.add("hidden");
      }
    });
  }

  /* ==========================================================================
     LoL Client (LCU) Local Bridge Auto-Link & ARAM Bench Quick-Switch
     ========================================================================== */

  function updateLcuUi() {
    if (!els.btnLcuLink) return;
    const isLive = state.lcu.enabled && state.lcu.connected;
    els.btnLcuLink.classList.toggle("lcu-connected", isLive);

    if (isLive && state.lcu.inChampSelect && state.lcu.lastChampId) {
      const ch = state.champMap.get(state.lcu.lastChampId);
      els.lcuBtnLabel.textContent = ch ? `選角中: ${ch.name}` : "已連動 LoL";
    } else if (isLive) {
      els.lcuBtnLabel.textContent = "已連動 LoL";
    } else if (state.lcu.enabled) {
      els.lcuBtnLabel.textContent = "等待 LoL...";
    } else {
      els.lcuBtnLabel.textContent = "連結 LoL";
    }

    if (els.lcuModalStatus) {
      els.lcuModalStatus.classList.toggle("connected", isLive);
      if (isLive) {
        els.lcuModalStatus.textContent = `已連線至本地 LoL Client（目前狀態：${state.lcu.phase}）`;
      } else if (state.lcu.enabled) {
        els.lcuModalStatus.textContent = "自動連動已開啟，正在等待本地橋接器（http://127.0.0.1:29999）與 LoL Client...";
      } else {
        els.lcuModalStatus.textContent = "尚未偵測到本地 LoL 橋接器（http://127.0.0.1:29999）";
      }
    }
    if (els.btnLcuStop) {
      els.btnLcuStop.classList.toggle("hidden", !state.lcu.enabled);
    }
    renderLcuBenchBar();
  }

  function renderLcuBenchBar() {
    if (!els.lcuBenchBar) return;
    if (!state.lcu.enabled || !state.lcu.inChampSelect) {
      els.lcuBenchBar.classList.add("hidden");
      return;
    }

    const myChamp = state.lcu.lastChampId ? state.champMap.get(state.lcu.lastChampId) : null;
    const benchChamps = (state.lcu.benchChampIds || [])
      .map((cid) => state.champMap.get(cid))
      .filter(Boolean);

    const chips = [];
    if (myChamp) {
      const cnt = getSavedBuildsForChampion(myChamp.id).length;
      chips.push(`
        <button type="button" class="lcu-bench-chip ${state.selectedChampionId === myChamp.id ? "active" : ""}" data-lcu-champ="${escapeHtml(myChamp.id)}">
          ${renderImg(myChamp.avatar, myChamp.name, 'width="24" height="24"')}
          <span>我方選角：${escapeHtml(myChamp.name)} (${cnt > 0 ? `${cnt}套` : `真實數據${realDataSetsFor(myChamp.id).length || 3}套`})</span>
        </button>
      `);
    }
    for (const bc of benchChamps) {
      const cnt = getSavedBuildsForChampion(bc.id).length;
      chips.push(`
        <button type="button" class="lcu-bench-chip ${state.selectedChampionId === bc.id ? "active" : ""}" data-lcu-champ="${escapeHtml(bc.id)}">
          ${renderImg(bc.avatar, bc.name, 'width="24" height="24"')}
          <span>備戰席：${escapeHtml(bc.name)} (${cnt > 0 ? `${cnt}套` : `真實數據${realDataSetsFor(bc.id).length || 3}套`})</span>
        </button>
      `);
    }

    if (chips.length === 0) {
      els.lcuBenchBar.classList.add("hidden");
      return;
    }

    els.lcuBenchBar.innerHTML = `
      <div class="lcu-bench-inner">
        <span class="lcu-bench-label">● LoL 選角房即時同步</span>
        ${chips.join("")}
      </div>
    `;
    els.lcuBenchBar.classList.remove("hidden");
  }

  async function pollLcuBridge(oneShot = false) {
    try {
      const res = await fetch("http://127.0.0.1:29999/current-champion", { cache: "no-store" });
      if (!res.ok) throw new Error("Bridge offline");
      const data = await res.json();
      state.lcu.connected = Boolean(data.connected);
      state.lcu.inChampSelect = Boolean(data.inChampSelect);
      state.lcu.phase = data.phase || "Lobby";

      const benchIds = (data.benchChampionKeys || [])
        .map((k) => state.champKeyMap.get(String(k))?.id)
        .filter(Boolean);
      state.lcu.benchChampIds = benchIds;

      const myChamp = data.championKey ? state.champKeyMap.get(String(data.championKey)) : null;
      if (myChamp && myChamp.id !== state.lcu.lastChampId) {
        state.lcu.lastChampId = myChamp.id;
        if (state.lcu.enabled) {
          selectChampion(myChamp.id);
          const cnt = getSavedBuildsForChampion(myChamp.id).length;
          showToast(`LoL 選角同步：已自動切換至 ${myChamp.name} (${myChamp.nameEn})${cnt === 0 ? "（真實數據出裝）" : ""}`);
        }
      } else if (!myChamp) {
        state.lcu.lastChampId = null;
      }
    } catch (_) {
      state.lcu.connected = false;
      state.lcu.inChampSelect = false;
      state.lcu.phase = "Offline";
      if (!oneShot && !state.lcu.enabled) return;
    }
    updateLcuUi();
  }

  function startLcuLink() {
    state.lcu.enabled = true;
    localStorage.setItem("HEXTECH_LCU_AUTO_LINK", "1");
    if (state.lcu.timer) clearInterval(state.lcu.timer);
    pollLcuBridge(false);
    state.lcu.timer = setInterval(() => pollLcuBridge(false), 2000);
    els.modalLcu.classList.add("hidden");
    showToast("已開啟 LoL 選角房自動連動（每 2 秒偵測一次選角與備戰席）");
  }

  function stopLcuLink() {
    state.lcu.enabled = false;
    state.lcu.connected = false;
    state.lcu.inChampSelect = false;
    localStorage.removeItem("HEXTECH_LCU_AUTO_LINK");
    if (state.lcu.timer) {
      clearInterval(state.lcu.timer);
      state.lcu.timer = null;
    }
    updateLcuUi();
    els.modalLcu.classList.add("hidden");
    showToast("已中斷 LoL 客戶端自動連動");
  }

  async function init() {
    document.body.dataset.view = document.body.dataset.view || "builds";
    const topbarEl = document.querySelector(".topbar");
    if (topbarEl) {
      const setHdr = () => {
        const sticky = getComputedStyle(topbarEl).position === "sticky";
        document.documentElement.style.setProperty("--hdr-h", (sticky ? topbarEl.offsetHeight : 0) + "px");
      };
      setHdr();
      if ("ResizeObserver" in window) new ResizeObserver(setHdr).observe(topbarEl);
      window.addEventListener("resize", setHdr);
    }
    bindEvents();

    // HUD checked list: watched-but-unclassified videos show 無法辨認
    fetch("./data/hud-checked.json")
      .then((r) => (r.ok ? r.json() : null))
      .then((hc) => {
        if (hc?.checkedVideoIds) {
          state.hudCheckedIds = new Set(hc.checkedVideoIds);
          renderAll();
        }
      })
      .catch(() => {});

    // Compilation video segments: one video, several champions.
    fetch("./data/video-segments.json")
      .then((r) => (r.ok ? r.json() : null))
      .then((vs) => {
        if (vs?.videos) {
          state.videoSegments = vs.videos;
          renderAll();
        }
      })
      .catch(() => {});

    // Mode 1: Single-file inline bundle (for Google Sites "Embed Code")
    if (window.__HEX_INLINE_BOOTSTRAP__) {
      state.isStaticMode = true;
      document.body.classList.add("is-static-mode");
      applyBootstrapData(window.__HEX_INLINE_BOOTSTRAP__, false);
      applyHashRoute();
      return;
    }

    // Mode 2: Live Node/Express backend (./api/bootstrap) on localhost; skip noisy 404 probe on GitHub Pages
    const isKnownStaticHost = /\.github\.io$/i.test(window.location.hostname) || window.location.protocol === "file:";
    if (!isKnownStaticHost) {
      try {
        const res = await fetch("./api/bootstrap");
        if (!res.ok) throw new Error(`API status ${res.status}`);
        const contentType = res.headers.get("content-type") || "";
        if (!contentType.includes("application/json")) throw new Error("Not JSON API");
        const data = await res.json();
        state.isStaticMode = false;
        document.body.classList.remove("is-static-mode");
        applyBootstrapData(data, false);
        applyHashRoute();
      } catch (_) {
        state.isStaticMode = true;
      }
    } else {
      state.isStaticMode = true;
    }

    if (state.isStaticMode) {
      document.body.classList.add("is-static-mode");
      try {
        const staticRes = await fetch("./data/bootstrap.json");
        if (!staticRes.ok) throw new Error(`HTTP ${staticRes.status}`);
        const staticData = await staticRes.json();
        applyBootstrapData(staticData, false);
        applyHashRoute();
      } catch (err) {
        showToast(`資料載入失敗：${err.message}`);
      }
    }

    window.addEventListener("hashchange", applyHashRoute);

    // Auto-resume LoL Client link-up if user enabled it previously
    if (localStorage.getItem("HEXTECH_LCU_AUTO_LINK") === "1") {
      state.lcu.enabled = true;
      pollLcuBridge(false);
      state.lcu.timer = setInterval(() => pollLcuBridge(false), 2000);
    }

    // Update relative sync label locally every minute without unnecessary network polling
    setInterval(() => {
      if (state.lastGlobalSyncAt) {
        els.syncStatusLabel.textContent = formatRelativeSync(state.lastGlobalSyncAt);
      }
    }, 60000);

    // Light background refresh every 30 minutes (server auto-syncs channels every 12 hours)
    setInterval(async () => {
      if (document.hidden) return;
      try {
        const endpoint = state.isStaticMode ? `./data/bootstrap.json?t=${Date.now()}` : "./api/bootstrap";
        const res = await fetch(endpoint);
        if (!res.ok) return;
        const data = await res.json();
        applyBootstrapData(data, true);
      } catch (_) {}
    }, 30 * 60 * 1000);
  }

  // User submission: static site, no backend. Prefilled GitHub Issue
  // (label 投稿待核實) or copy text for Discord. AI verification +
  // owner approval before anything goes live.
  function initSubmission() {
    const urlEl = document.getElementById("submit-url");
    if (!urlEl) return;
    const champEl = document.getElementById("submit-champion");
    const noteEl = document.getElementById("submit-note");
    const msgEl = document.getElementById("submit-msg");
    const ALLOWED = ["youtube.com", "youtu.be", "instagram.com"];
    function validate() {
      const raw = urlEl.value.trim();
      if (!raw) { msgEl.textContent = "請先貼影片 link。"; return null; }
      let u;
      try { u = new URL(raw); } catch (_) { msgEl.textContent = "Link 格式唔啱，請貼完整網址。"; return null; }
      const host = u.hostname.replace(/^www\./, "").replace(/^m\./, "");
      if (!ALLOWED.includes(host)) {
        msgEl.textContent = "只接受 YouTube / Shorts / IG Reels link（youtube.com、youtu.be、instagram.com）。";
        return null;
      }
      msgEl.textContent = "";
      return { url: u.toString(), champion: champEl.value.trim(), note: noteEl.value.trim() };
    }
    document.getElementById("submit-github").addEventListener("click", () => {
      const v = validate(); if (!v) return;
      const title = `[投稿待核實] ${v.champion || "出裝投稿"} ${v.url}`;
      const body = [
        "## 影片 link", v.url, "",
        "## 英雄", v.champion || "（未填）", "",
        "## 備註", v.note || "（未填）", "",
        "---", "投稿入待核實隊列，AI 核實 + 站長批准先上 live。",
      ].join("\n");
      const issue = "https://github.com/Inksanmini/lol/issues/new?template=build-submission.yml"
        + "&labels=" + encodeURIComponent("投稿待核實")
        + "&title=" + encodeURIComponent(title)
        + "&body=" + encodeURIComponent(body);
      window.open(issue, "_blank", "noopener");
      msgEl.textContent = "已開 GitHub 投稿頁，登入後撳 Submit 就入隊列。";
    });
    document.getElementById("submit-copy").addEventListener("click", async () => {
      const v = validate(); if (!v) return;
      const text = `[HEXTEC 投稿待核實]\n影片：${v.url}\n英雄：${v.champion || "（未填）"}\n備註：${v.note || "（未填）"}`;
      try {
        await navigator.clipboard.writeText(text);
        msgEl.textContent = "已 copy，貼去 Discord 就得。";
        const btn = document.getElementById("submit-copy");
        btn.classList.add("is-done");
        setTimeout(() => btn.classList.remove("is-done"), 1600);
      } catch (_) {
        msgEl.textContent = text;
      }
    });
  }

  init();
  initSubmission();
})();
