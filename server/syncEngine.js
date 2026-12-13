const SIMP_TO_TRAD_MAP = {
  "电": "電", "钢": "鋼", "纳": "納", "峡": "峽", "制": "製", "祸": "禍", "灭": "滅",
  "帽": "帽", "暗": "黯", "虚": "虛", "枪": "槍", "锋": "鋒", "头": "頭", "贪": "貪",
  "败": "敗", "陨": "殞", "杀": "殺", "炮": "砲", "无": "無", "尽": "盡", "集": "集",
  "穿": "穿", "领": "領", "终": "終", "绝": "絕", "绿": "綠", "奋": "奮", "变": "變",
  "贾": "賈", "修": "修", "学": "學", "娅": "婭", "驱": "驅", "驰": "馳", "动": "動",
  "兰": "蘭", "卢": "盧", "伙": "夥", "风": "風", "涌": "湧", "炬": "炬", "炽": "熾",
  "时": "時", "凛": "凜", "荆": "荊", "铠": "鎧", "剑": "劍", "晓": "曉", "鸟": "鳥",
  "阳": "陽", "战": "戰", "锤": "錘", "石": "石", "头": "頭", "虫": "蟲", "莱": "萊",
  "滑": "滑", "丝": "絲", "圣": "聖", "游": "遊", "侠": "俠", "奥": "奧", "马": "馬",
  "锡": "錫", "弥": "彌", "戏": "戲", "师": "師", "触": "觸", "鱼": "魚", "兹": "茲",
  "机": "機", "韦": "韋", "鲁": "魯", "亚": "亞", "树": "樹", "凯": "凱", "刚": "剛",
  "嘉": "嘉", "萨": "薩", "乐": "樂", "姬": "姬", "欧": "歐", "丑": "丑", "科": "科",
  "易": "易", "索": "索", "瞎": "瞎", "薇": "薇", "图": "圖", "嘴": "嘴", "运": "運",
  "萝": "蘿", "丝": "絲", "辉": "輝", "玛": "瑪", "璐": "璐", "娜": "娜", "妈": "媽",
  "猫咪": "貓咪", "猫": "貓", "诺": "諾", "蕾": "蕾", "历": "歷", "赛": "賽", "铁": "鐵",
  "豪": "豪", "达": "達", "盖": "蓋", "宝": "寶", "维": "維", "龙": "龍", "兽": "獸",
  "歌": "歌", "尔": "爾", "异": "異", "画": "畫", "罗": "羅", "蓓": "蓓", "梅": "梅",
  "克": "克", "塞": "塞", "偷": "偷", "丽": "麗", "黛": "黛", "炼": "煉", "乌": "烏",
  "蛮": "蠻", "龟": "龜", "猪": "豬", "极": "極", "灵": "靈", "汉": "漢", "泽": "澤",
  "威": "威", "兰": "蘭", "鸦": "鴉", "温": "溫", "费": "費", "奈": "奈", "狮": "獅",
  "螳": "螳", "妇": "婦", "隆": "隆", "锐": "銳", "青": "青", "影": "影", "关": "關",
  "鹿": "鹿", "贝": "貝", "破": "破", "男": "男", "逆": "逆", "菲": "菲", "泽": "澤",
  "霞": "霞", "洛": "洛", "轮": "輪", "崔": "崔", "库": "庫", "鸟": "鳥", "珏": "珏",
  "阿": "阿", "狸": "狸", "发": "發", "条": "條", "祈": "祈", "冰": "冰", "珊": "珊",
  "蚂": "螞", "凯": "凱", "耗": "耗", "博": "博", "蓝": "藍", "鳄": "鱷", "顿": "頓",
  "蝎": "蠍", "沃": "沃", "赵": "趙", "梦": "夢", "魇": "魘", "掘": "掘", "皇": "皇",
  "宝": "寶", "珍": "珍", "转": "轉", "赢": "贏", "双": "雙", "击": "擊", "冲": "衝",
  "护": "護", "赌": "賭", "恶": "惡", "术": "術", "秘": "祕", "祕": "祕", "袭": "襲",
  "弹": "彈", "终": "終", "革": "革", "层": "層", "面": "麵", "饼": "餅", "伤": "傷",
  "装": "裝", "乱": "亂", "斗": "鬥", "套": "套", "实": "實", "测": "測", "强": "強",
  "敌": "敵", "压": "壓", "锅": "鍋", "插": "插", "满": "滿", "发": "發", "级": "級",
  "万": "萬", "血": "血", "吞": "吞", "盘": "盤", "韩": "韓", "速": "速", "飞": "飛"
};

function toTraditionalApprox(str) {
  if (!str) return "";
  let out = "";
  for (const ch of str) {
    out += SIMP_TO_TRAD_MAP[ch] || ch;
  }
  return out;
}

async function fetchText(url, timeoutMs = 8000) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      signal: ctrl.signal,
      headers: {
        "User-Agent": "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
        "Accept-Language": "zh-TW,zh;q=0.9,en;q=0.8"
      }
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.text();
  } finally {
    clearTimeout(timer);
  }
}

function decodeXml(str) {
  if (!str) return "";
  return str
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
}

function parseYouTubeRssXml(xml) {
  const entries = [];
  const channelTitleMatch = xml.match(/<title>([^<]+)<\/title>/);
  const channelTitle = channelTitleMatch ? decodeXml(channelTitleMatch[1]) : "";
  const entryRegex = /<entry>([\s\S]*?)<\/entry>/g;
  let match;
  while ((match = entryRegex.exec(xml)) !== null) {
    const block = match[1];
    const videoId = (block.match(/<yt:videoId>([^<]+)<\/yt:videoId>/) || [])[1] || "";
    const title = decodeXml((block.match(/<title>([^<]+)<\/title>/) || [])[1] || "");
    const link = (block.match(/<link[^>]+href="([^"]+)"/) || [])[1] || (videoId ? `https://www.youtube.com/watch?v=${videoId}` : "");
    const published = ((block.match(/<published>([^<]+)<\/published>/) || [])[1] || "").slice(0, 10);
    const rawThumb = (block.match(/<media:thumbnail[^>]+url="([^"]+)"/) || [])[1] || (videoId ? `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg` : "");
    const thumb = rawThumb.replace(/^https?:\/\/i[0-9]\.ytimg\.com\//i, "https://i.ytimg.com/");
    const desc = decodeXml((block.match(/<media:description>([\s\S]*?)<\/media:description>/) || [])[1] || "");
    if (videoId && title) {
      entries.push({
        videoId,
        title,
        videoUrl: link,
        isShorts: link.includes("/shorts/"),
        publishedAt: published,
        thumbnail: thumb,
        description: desc
      });
    }
  }
  return { channelTitle, entries };
}

async function resolveYouTubeChannel(input) {
  const trimmed = (input || "").trim();
  if (!trimmed) throw new Error("請輸入 YouTube 頻道網址或 @名稱");

  const directId = trimmed.match(/^(UC[a-zA-Z0-9_-]{22})$/);
  let url = trimmed;
  if (directId) {
    url = `https://www.youtube.com/channel/${directId[1]}`;
  } else if (trimmed.startsWith("@")) {
    url = `https://www.youtube.com/${encodeURIComponent(trimmed).replace(/%40/, "@")}`;
  } else if (!trimmed.startsWith("http")) {
    url = `https://www.youtube.com/@${encodeURIComponent(trimmed)}`;
  }

  let channelId = (url.match(/\/channel\/(UC[a-zA-Z0-9_-]{22})/) || [])[1] || "";
  let name = "";
  let avatar = "";
  let handle = "";

  try {
    const html = await fetchText(url, 9000);
    if (!channelId) {
      const extMatch = html.match(/"externalId":"(UC[a-zA-Z0-9_-]{22})"/) || html.match(/channel_id=(UC[a-zA-Z0-9_-]{22})/);
      if (extMatch) channelId = extMatch[1];
    }
    const titleMatch = html.match(/<meta property="og:title" content="([^"]+)"/);
    if (titleMatch) name = decodeXml(titleMatch[1]);
    const imgMatch = html.match(/<meta property="og:image" content="([^"]+)"/);
    if (imgMatch) avatar = imgMatch[1];
    const urlMatch = html.match(/<link rel="canonical" href="([^"]+)"/) || html.match(/<meta property="og:url" content="([^"]+)"/);
    if (urlMatch && urlMatch[1].includes("@")) {
      try {
        handle = decodeURIComponent(urlMatch[1].split("/").pop());
      } catch (_) {}
    }
  } catch (err) {
    if (!channelId) throw new Error(`無法讀取頻道頁面：${err.message}`);
  }

  if (!channelId) {
    throw new Error("找不到該 YouTube 頻道的 Channel ID，請確認網址是否正確");
  }

  // Verify RSS works
  const rssXml = await fetchText(`https://www.youtube.com/feeds/videos.xml?channel_id=${channelId}`, 8000);
  const parsed = parseYouTubeRssXml(rssXml);
  if (!name) name = parsed.channelTitle || channelId;
  if (!handle) {
    try {
      handle = trimmed.startsWith("@") ? trimmed : `@${name}`;
    } catch (_) {
      handle = `@${name}`;
    }
  }

  return {
    channel: {
      id: channelId,
      name,
      handle,
      platform: "youtube",
      url: url.startsWith("http") ? url : `https://www.youtube.com/channel/${channelId}`,
      avatar,
      focus: "自動追蹤海克斯大亂鬥／英雄套路頻道",
      autoImportBuilds: true
    },
    entries: parsed.entries
  };
}

function extractBuildFromText(rawTitle, rawDesc, gamedata, creatorName = "") {
  const stripCreator = (s) => {
    let t = s || "";
    t = t.replace(/寧靜的小貓咪|蟲蟲小祥|好狠的綠光|好狠的绿光|不專業褪色者-阿青|不專業褪色者|大亂鬥錄像廳|大乱斗录像厅|海鬥爽局錄像|海斗爽局录像|亂鬥博士|乱斗博士|不死斬劍聖|不死斩剑圣|不死斩海斗|不死斬海鬥|Body Those Fools|Hextech Lab/gi, " ");
    if (creatorName) t = t.split(creatorName).join(" ");
    return t;
  };
  const cleanedTitle = stripCreator(rawTitle);
  const cleanedDesc = stripCreator(rawDesc);
  const combinedRaw = `${cleanedTitle}\n${cleanedDesc}`;
  const normText = toTraditionalApprox(combinedRaw);
  const normTitle = toTraditionalApprox(cleanedTitle);

  const matchKeyword = (haystack, kw) => {
    if (!haystack || !kw) return false;
    // Use word-boundary matching for pure ASCII/English tokens to prevent 'Vi' matching 'video', 'Mel' matching 'melt', etc.
    if (/^[a-zA-Z0-9\s.'-]+$/.test(kw)) {
      const escaped = kw.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      return new RegExp(`(^|[^a-zA-Z0-9])${escaped}([^a-zA-Z0-9]|$)`, "i").test(haystack);
    }
    return haystack.toLowerCase().includes(kw.toLowerCase());
  };

  // 1. Detect Champion (prioritize matches in title over description, supports Chinese + English)
  const matchedChamps = [];
  for (const c of gamedata.champions) {
    const candidates = [c.name, c.nameEn, c.id, ...(c.aliases || [])].filter(Boolean);
    let bestScore = 0;
    let inTitle = false;
    for (const kw of candidates) {
      const normKw = toTraditionalApprox(kw);
      if (normKw.length === 1) {
        // Single-character aliases are too ambiguous to identify a champion.
        continue;
      } else {
        if (matchKeyword(normTitle, normKw) || matchKeyword(cleanedTitle, kw)) {
          inTitle = true;
          bestScore = Math.max(bestScore, 100 + normKw.length);
        } else if (matchKeyword(normText, normKw) || matchKeyword(combinedRaw, kw)) {
          bestScore = Math.max(bestScore, 40 + normKw.length);
        }
      }
    }
    if (bestScore > 0) {
      matchedChamps.push({ champ: c, score: bestScore, inTitle });
    }
  }
  matchedChamps.sort((a, b) => b.score - a.score);
  const detectedChamp = matchedChamps.length > 0 ? matchedChamps[0].champ : null;

  // 2. Detect items explicitly mentioned in text, with evidence.
  // Short aliases (2 chars) are a major false-positive source in Chinese
  // titles/descriptions, so only the full item name may be that short.
  const detectedItemIds = [];
  const itemEvidence = [];
  const allItems = Object.values(gamedata.items);
  for (const it of allItems) {
    if (it.gold < 900) continue;
    const names = [it.name, ...(it.aliases || [])].filter(
      (s, i) => s && (i === 0 ? s.length >= 2 : s.length >= 3)
    );
    for (const nm of names) {
      const normNm = toTraditionalApprox(nm);
      const inTitle = normTitle.toLowerCase().includes(normNm.toLowerCase());
      const inText = normText.toLowerCase().includes(normNm.toLowerCase());
      if (inText) {
        if (!detectedItemIds.includes(it.id)) {
          detectedItemIds.push(it.id);
          itemEvidence.push({ id: it.id, matched: nm, where: inTitle ? "title" : "description" });
        }
        break;
      }
    }
  }

  // 3. Detect Hextech Augments mentioned in text
  const detectedAugIds = [];
  const augSlang = [
    { kw: "小蜜蜂", id: "BEES" },
    { kw: "命定武器", id: "WeaponOfDestiny" },
    { kw: "命運武器", id: "WeaponOfDestiny" },
    { kw: "命運之武器", id: "WeaponOfDestiny" },
    { kw: "基本功", id: "ARAM_BacktoBasics" },
    { kw: "雙大招", id: "ARAM_UltimateRevolution" },
    { kw: "終極革新", id: "ARAM_UltimateRevolution" },
    { kw: "豪氣賭客", id: "ARAM_HighRoller" },
    { kw: "土豪賭客", id: "ARAM_HighRoller" },
    { kw: "三度傷害", id: "ThirdTimesTheHarm" },
    { kw: "雙刀", id: "ARAM_DualWield" },
    { kw: "雙重命中", id: "ARAM_DoubleTap" },
    { kw: "裝甲衝擊", id: "ArmoredImpact" },
    { kw: "幻影武器", id: "ARAM_EtherealWeapon" },
    { kw: "虛幻武器", id: "ARAM_EtherealWeapon" },
    { kw: "靈活轉換", id: "ARAM_ADAPt" },
    { kw: "因心成體", id: "ARAM_MindtoMatter" },
    { kw: "心鋼起來", id: "ARAM_Quest_SteelYourHeart" },
    { kw: "坦克引擎", id: "ARAM_TankEngine" },
    { kw: "一轉就贏", id: "ARAM_SpinToWin" },
    { kw: "射手法師", id: "ARAM_Marksmage" },
    { kw: "極度邪惡", id: "ARAM_PhenomenalEvil" },
    { kw: "煉獄使者", id: "ARAM_InfernalConduit" },
    { kw: "祕術拳擊", id: "ARAM_MysticPunch" },
    { kw: "秘術拳擊", id: "ARAM_MysticPunch" },
    { kw: "秘術衝拳", id: "ARAM_MysticPunch" },
    { kw: "秘术冲拳", id: "ARAM_MysticPunch" },
    { kw: "電動力學", id: "ChainLightning" },
    { kw: "連鎖閃電", id: "ChainLightning" },
    { kw: "大法師", id: "ARAM_Archmage" },
    { kw: "大法师", id: "ARAM_Archmage" },
    { kw: "寶石手套", id: "ARAM_JeweledGauntlet" },
    { kw: "珠光護手", id: "ARAM_JeweledGauntlet" },
    { kw: "珠光护手", id: "ARAM_JeweledGauntlet" },
    { kw: "輕舞飛揚", id: "ARAM_TapDancer" },
    { kw: "轻舞飞扬", id: "ARAM_TapDancer" },
    { kw: "一片歌手", id: "OneHitWonder" },
    { kw: "單曲紅人", id: "OneHitWonder" },
    { kw: "单曲红人", id: "OneHitWonder" },
    { kw: "轟鳴低音", id: "TheBoomAndTheBass" },
    { kw: "低音轟鳴", id: "TheBoomAndTheBass" },
    { kw: "低音轰鸣", id: "TheBoomAndTheBass" },
    { kw: "牙仙", id: "BurstingTeeth" },
    { kw: "縮小引擎", id: "ShrinkEngine" },
    { kw: "缩小引擎", id: "ShrinkEngine" },
    { kw: "究極九頭蛇", id: "Quest_UltraHydra" },
    { kw: "究极九头蛇", id: "Quest_UltraHydra" },
    { kw: "鋼化你心", id: "ARAM_Quest_SteelYourHeart" },
    { kw: "钢化你心", id: "ARAM_Quest_SteelYourHeart" },
    { kw: "疊角龍", id: "ARAM_StackosaurusRex" },
    { kw: "叠角龙", id: "ARAM_StackosaurusRex" },
    { kw: "神聖雪球", id: "GoldenSnowball" },
    { kw: "神圣雪球", id: "GoldenSnowball" }
  ];
  for (const s of augSlang) {
    if (normText.includes(toTraditionalApprox(s.kw)) && !detectedAugIds.includes(s.id)) {
      detectedAugIds.push(s.id);
    }
  }
  for (const aug of gamedata.augments) {
    if (aug.name.length >= 3 && normText.includes(toTraditionalApprox(aug.name))) {
      if (!detectedAugIds.includes(aug.id)) detectedAugIds.push(aug.id);
    }
  }

  // 4. Category only when explicitly stated. Never infer a full build
  // from a champion, a category word, or an archetype preset: anything
  // not written in the title/description stays empty / null, so the UI
  // can show "未有記錄" instead of a fabricated 6-item build.
  let explicitCategory = null;
  const upperText = normText.toUpperCase();
  if (upperText.includes("攻速流") || upperText.includes("特效流") || upperText.includes("攻速特效")) {
    explicitCategory = "攻速";
  } else if (upperText.includes("護盾流") || upperText.includes("輔助流")) {
    explicitCategory = "輔助";
  } else if (/(^|[^A-Z])AP([^A-Z]|$)/.test(upperText) || upperText.includes("法穿") || upperText.includes("法師流")) {
    explicitCategory = "AP";
  } else if (/(^|[^A-Z])AD([^A-Z]|$)/.test(upperText) || upperText.includes("穿甲流") || upperText.includes("暴擊流")) {
    explicitCategory = "AD";
  } else if (upperText.includes("坦克流") || upperText.includes("心鋼流")) {
    explicitCategory = "坦克";
  }

  const hasBuildKeywords = /(套路|出裝|玩法|實戰|實測|邪道|黑科技|Mayhem|Augment|Build)/i.test(normTitle);
  const championInTitle = Boolean(matchedChamps[0] && matchedChamps[0].inTitle);
  const isBuildCandidate = Boolean(
    detectedChamp && championInTitle &&
    (hasBuildKeywords || detectedItemIds.length >= 1 || detectedAugIds.length >= 1)
  );

  return {
    champion: detectedChamp,
    championInTitle,
    allMatchedChampions: matchedChamps.slice(0, 3).map((m) => m.champ),
    // No guessed category/archetype/starter/boots/summoners/skills.
    category: explicitCategory,
    explicitCategory,
    archetype: null,
    starter: [],
    boots: "",
    // Explicit items only, in detection order. Partial stays partial.
    core: detectedItemIds.slice(0, 6),
    explicitItemIds: detectedItemIds.slice(0, 6),
    itemEvidence,
    summoners: [],
    skillPriority: [],
    explicitItemsCount: detectedItemIds.length,
    explicitAugmentIds: detectedAugIds.slice(0, 4),
    augments: detectedAugIds.slice(0, 4).map((id) => {
      const augObj = gamedata.augments.find((a) => a.id === id);
      return {
        id,
        priority: "影片提及",
        // No invented synergy rate.
        rate: null,
        synergy: augObj ? augObj.description : ""
      };
    }),
    explicitAugmentsCount: detectedAugIds.length,
    completeness: detectedItemIds.length >= 6 ? "full" : "partial",
    isBuildCandidate
  };
}

function extractYouTubeVideoId(url) {
  if (!url) return "";
  const m =
    url.match(/[?&]v=([a-zA-Z0-9_-]{11})/) ||
    url.match(/youtu\.be\/([a-zA-Z0-9_-]{11})/) ||
    url.match(/\/shorts\/([a-zA-Z0-9_-]{11})/) ||
    url.match(/\/embed\/([a-zA-Z0-9_-]{11})/);
  return m ? m[1] : "";
}

async function parseUrlToBuildDraft(url, extraNotes, gamedata) {
  const cleanUrl = (url || "").trim();
  if (!cleanUrl) throw new Error("請貼上 YouTube / Shorts / IG Reels 影片連結");

  let platform = "Web";
  let videoId = "";
  let videoTitle = "";
  let creator = "社群創作者";
  let creatorUrl = cleanUrl;
  let thumbnail = "";
  let description = "";

  let parsedTarget;
  try {
    parsedTarget = new URL(cleanUrl);
  } catch (_) {
    throw new Error("網址格式無效，請貼上完整的 https:// 影片連結");
  }
  if (parsedTarget.protocol !== "https:" && parsedTarget.protocol !== "http:") {
    throw new Error("僅支援 HTTP / HTTPS 公開影片網址");
  }
  const host = parsedTarget.hostname.toLowerCase();
  const isYoutubeHost = /^(www\.|m\.)?youtube\.com$|^youtu\.be$/.test(host);
  const isInstagramHost = /^(www\.)?instagram\.com$/.test(host);
  const isTiktokHost = /^(www\.|vm\.|vt\.)?tiktok\.com$/.test(host);

  if (!isYoutubeHost && !isInstagramHost && !isTiktokHost) {
    throw new Error("為確保資安，僅支援解析 YouTube、YouTube Shorts、Instagram Reels 與 TikTok 公開連結");
  }

  if (isYoutubeHost) {
    platform = cleanUrl.includes("/shorts/") ? "YouTube Shorts" : "YouTube";
    videoId = extractYouTubeVideoId(cleanUrl);
    try {
      const oembedRaw = await fetchText(`https://www.youtube.com/oembed?url=${encodeURIComponent(cleanUrl)}&format=json`, 7000);
      const oe = JSON.parse(oembedRaw);
      videoTitle = oe.title || "";
      creator = oe.author_name || creator;
      creatorUrl = oe.author_url || creatorUrl;
      thumbnail = oe.thumbnail_url || (videoId ? `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg` : "");
    } catch (_) {
      if (videoId) thumbnail = `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`;
    }
    try {
      const watchUrl = videoId ? `https://www.youtube.com/watch?v=${videoId}` : cleanUrl;
      const html = await fetchText(watchUrl, 8000);
      if (!videoTitle) {
        const tm = html.match(/<meta name="title" content="([^"]+)"/);
        if (tm) videoTitle = decodeXml(tm[1]);
      }
      const shortDescMatch = html.match(/"shortDescription":"((?:[^"\\]|\\.)*)"/);
      if (shortDescMatch) {
        try {
          description = JSON.parse(`"${shortDescMatch[1]}"`);
        } catch (_) {}
      }
      if (!description) {
        const dm = html.match(/<meta property="og:description" content="([^"]+)"/);
        if (dm) description = decodeXml(dm[1]);
      }
    } catch (_) {}
  } else if (isInstagramHost) {
    platform = "IG Reels";
    creator = "Instagram Reels 創作者";
    try {
      const html = await fetchText(cleanUrl, 7000);
      const tm = html.match(/<meta property="og:title" content="([^"]+)"/);
      const dm = html.match(/<meta property="og:description" content="([^"]+)"/);
      const im = html.match(/<meta property="og:image" content="([^"]+)"/);
      if (tm) videoTitle = decodeXml(tm[1]);
      if (dm) description = decodeXml(dm[1]);
      if (im) thumbnail = decodeXml(im[1]);
    } catch (_) {}
  } else if (isTiktokHost) {
    platform = "TikTok / Reels";
    try {
      const oeRaw = await fetchText(`https://www.tiktok.com/oembed?url=${encodeURIComponent(cleanUrl)}`, 7000);
      const oe = JSON.parse(oeRaw);
      videoTitle = oe.title || "";
      creator = oe.author_name || "TikTok 創作者";
      creatorUrl = oe.author_url || cleanUrl;
      thumbnail = oe.thumbnail_url || "";
    } catch (_) {}
  }

  const combinedDesc = [description, extraNotes || ""].filter(Boolean).join("\n");
  const effectiveTitle = videoTitle || extraNotes || "社群海克斯大亂鬥套路";
  const parsed = extractBuildFromText(effectiveTitle, combinedDesc, gamedata);
  const champ = parsed.champion || gamedata.champions.find((c) => c.id === "TahmKench") || gamedata.champions[0];

  const cleanHeadline = effectiveTitle
    .replace(/【[^】]*】/g, "")
    .replace(/#[^\s#]+/g, "")
    .trim()
    .slice(0, 36);

  const explicitCore = (parsed.explicitItemIds || parsed.core || []).slice(0, 6);
  const explicitAugments = (parsed.explicitAugmentIds || []).map((id, idx) => {
    const augObj = gamedata.augments.find((a) => a.id === id);
    return {
      id,
      priority: "影片提及",
      rate: null,
      synergy: augObj ? augObj.description : "契合本套路核心機制"
    };
  });

  return {
    championId: champ.id,
    category: parsed.explicitCategory || null,
    tier: null,
    detectedChampion: Boolean(parsed.champion),
    title: cleanHeadline || `${champ.name} 影片套路`,
    archetype: "實戰影片套路（請核對下方裝備）",
    patch: gamedata.seasonPatch || "26.24",
    summoners: parsed.summoners || [],
    skillPriority: parsed.skillPriority || [],
    tags: [platform, creator].filter(Boolean).slice(0, 4),
    source: {
      platform,
      creator,
      creatorUrl,
      videoUrl: cleanUrl,
      videoId,
      videoTitle: effectiveTitle,
      thumbnail: thumbnail || champ.splash,
      publishedAt: new Date().toISOString().slice(0, 10)
    },
    items: {
      starter: [],
      boots: "",
      core: explicitCore,
      situational: []
    },
    augments: explicitAugments,
    mechanics: (extraNotes || description || effectiveTitle).trim().slice(0, 320) || `來自 ${creator} 分享的 ${champ.name} 海克斯大亂鬥套路。`,
    skillOrder: "依戰況主點核心輸出技能，有 R 點 R",
    meta: {
      explicitItemsCount: parsed.explicitItemsCount,
      explicitAugmentsCount: parsed.explicitAugmentsCount
    }
  };
}

async function syncAllChannels(db, gamedata) {
  let newVideosFound = 0;
  let autoBuildsCreated = 0;
  const existingVideoChampKeys = new Set(
    db.builds.map((b) => `${b.source?.videoId || b.source?.videoUrl}::${b.championId}`)
  );
  // Videos rejected after HUD review (ambiguous / unverifiable builds)
  // are removed from the feed and never re-synced.
  const rejectedVideoIds = new Set(db.rejectedVideoIds || []);
  const feedById = new Map(
    (db.channelFeed || [])
      .filter((f) => !rejectedVideoIds.has(f.videoId))
      .map((f) => [f.videoId, f])
  );

  for (const ch of db.channels) {
    if (ch.platform !== "youtube" || !ch.id) continue;
    try {
      if (!ch.avatar && ch.url) {
        try {
          const chHtml = await fetchText(ch.url, 6500);
          const imgMatch = chHtml.match(/<meta property="og:image" content="([^"]+)"/);
          if (imgMatch && imgMatch[1]) ch.avatar = decodeXml(imgMatch[1]);
        } catch (_) {}
      }
      const rssUrl = `https://www.youtube.com/feeds/videos.xml?channel_id=${ch.id}`;
      const xml = await fetchText(rssUrl, 8500);
      const { entries } = parseYouTubeRssXml(xml);
      ch.lastSyncedAt = new Date().toISOString();
      ch.lastStatus = "ok";
      ch.videoCount = entries.length;

      for (const entry of entries.slice(0, 15)) {
        if (rejectedVideoIds.has(entry.videoId)) continue;
        const parsed = extractBuildFromText(entry.title, entry.description, gamedata, ch.name);
        const isHextechAramRelated =
          /(海克斯|大亂鬥|大乱斗|隨機單中|大混戰|海鬥|海斗|ARAM|Mayhem|套路|爽局|英雄聯盟|LOL|Augment)/i.test(
            `${entry.title} ${entry.description}`
          );
        if (!isHextechAramRelated && !parsed.isBuildCandidate) continue;

        if (!feedById.has(entry.videoId)) newVideosFound++;

        feedById.set(entry.videoId, {
          videoId: entry.videoId,
          channelId: ch.id,
          channelName: ch.name,
          channelUrl: ch.url,
          title: toTraditionalApprox(entry.title),
          videoUrl: entry.videoUrl,
          isShorts: entry.isShorts,
          thumbnail: entry.thumbnail,
          publishedAt: entry.publishedAt,
          descriptionSnippet: toTraditionalApprox((entry.description || "").replace(/https?:\/\/\S+/g, "").trim()).slice(0, 140),
          detectedChampionId: parsed.champion ? parsed.champion.id : null,
          detectedChampionName: parsed.champion ? parsed.champion.name : null,
          detectedChampionNameEn: parsed.champion ? parsed.champion.nameEn : null,
          detectedCategory: parsed.explicitCategory || null,
          detectedAugmentIds: parsed.explicitAugmentIds || [],
          isBuildCandidate: parsed.isBuildCandidate,
          // Champion page may show this as a video-only reference when
          // the 6-item build is unverified; no items are shown for it.
          championInTitle: parsed.championInTitle
        });

        // STRICT ACCURACY GUARD: Only auto-create a build if the video text explicitly lists >= 3 real items.
        // Never autofill generic preset items into db.builds (prevents mismatched/hallucinated builds like Renekton/Aatrox).
        if (ch.autoImportBuilds && parsed.isBuildCandidate && parsed.champion && parsed.championInTitle && parsed.explicitItemsCount >= 3) {
          const key = `${entry.videoId}::${parsed.champion.id}`;
          if (!existingVideoChampKeys.has(key)) {
            existingVideoChampKeys.add(key);
            const cleanTitle = toTraditionalApprox(entry.title)
              .replace(/【[^】]*】/g, "")
              .replace(/#[^\s#]+/g, "")
              .trim()
              .slice(0, 34);

            db.builds.push({
              id: `auto-${parsed.champion.id.toLowerCase()}-${entry.videoId.toLowerCase()}`,
              championId: parsed.champion.id,
              category: parsed.explicitCategory || null,
              tier: null,
              title: cleanTitle || `${parsed.champion.name}・影片套路`,
              archetype: "影片提及裝備（未核實完整出裝）",
              completeness: parsed.completeness,
              explicitItemIds: parsed.explicitItemIds,
              itemEvidence: parsed.itemEvidence,
              patch: gamedata.seasonPatch || "26.24",
              featured: false,
              autoSynced: true,
              verifiedExplicitItems: true,
              summoners: parsed.summoners || [],
              skillPriority: parsed.skillPriority || [],
              tags: [ch.name, entry.isShorts ? "Shorts自動同步" : "頻道自動同步"],
              source: {
                platform: entry.isShorts ? "YouTube Shorts" : "YouTube",
                creator: ch.name,
                creatorUrl: ch.url,
                videoUrl: entry.videoUrl,
                videoId: entry.videoId,
                videoTitle: toTraditionalApprox(entry.title),
                thumbnail: entry.thumbnail,
                publishedAt: entry.publishedAt
              },
              items: {
                starter: [],
                boots: "",
                // Explicitly mentioned items only; never pad to six.
                core: parsed.explicitItemIds,
                situational: []
              },
              augments: parsed.augments,
              mechanics:
                toTraditionalApprox(
                  (entry.description || "")
                    .split("\n")
                    .filter((line) => line.trim() && !line.includes("http") && !line.includes("加入會員"))
                    .slice(0, 3)
                    .join(" ")
                ).slice(0, 260) ||
                `系統從追蹤頻道【${ch.name}】自動抓取更新之最新海克斯大亂鬥影片套路：${toTraditionalApprox(entry.title)}`,
              skillOrder: ""
            });
            autoBuildsCreated++;
          }
        }
      }
    } catch (err) {
      ch.lastSyncedAt = new Date().toISOString();
      ch.lastStatus = `error: ${err.message}`;
    }
  }

  db.channelFeed = Array.from(feedById.values())
    .sort((a, b) => (b.publishedAt || "").localeCompare(a.publishedAt || ""))
    .slice(0, 150);
  db.lastGlobalSyncAt = new Date().toISOString();

  return {
    syncedAt: db.lastGlobalSyncAt,
    channelsChecked: db.channels.length,
    newVideosFound,
    autoBuildsCreated,
    totalFeedVideos: db.channelFeed.length,
    totalBuilds: db.builds.length
  };
}

module.exports = {
  resolveYouTubeChannel,
  parseUrlToBuildDraft,
  syncAllChannels,
  extractBuildFromText
};
