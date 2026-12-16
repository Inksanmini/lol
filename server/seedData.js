const INITIAL_CHANNELS = [
  {
    id: "UCt8B8ZQ8k2qhXz_yzomrZvA",
    name: "寧靜的小貓咪",
    handle: "@寧靜的小貓咪",
    platform: "youtube",
    url: "https://www.youtube.com/@%E5%AF%A7%E9%9D%9C%E7%9A%84%E5%B0%8F%E8%B2%93%E5%92%AA",
    avatar: "https://yt3.googleusercontent.com/sQ-m-Hou2U_DUSnWJJb1Qk0cuXXVW1EGH4Er25Kn3R3oAK1QrcxVA-yol5nDFms4_fCZB6vg=s176-c-k-c0x00ffffff-no-rj",
    focus: "海克斯大亂鬥套路實測・隱藏機制・版本暗改",
    autoImportBuilds: false
  },
  {
    id: "UCax4aqtlSNa6zjbxaGD1BIQ",
    name: "蟲蟲小祥",
    handle: "@蟲蟲小祥",
    platform: "youtube",
    url: "https://www.youtube.com/@%E8%9F%B2%E8%9F%B2%E5%B0%8F%E7%A5%A5",
    avatar: "",
    focus: "ARAM 海克斯大亂鬥邪道流派・AP貪啃奇實戰",
    autoImportBuilds: false
  },
  {
    id: "UCYNB0H8Q0GU0jmPtEUv27zQ",
    name: "好狠的綠光",
    handle: "@好狠的绿光",
    platform: "youtube",
    url: "https://www.youtube.com/@%E5%A5%BD%E7%8B%A0%E7%9A%84%E7%BB%BF%E5%85%89",
    avatar: "",
    focus: "海克斯大亂鬥 4.0 極限攻速與黑科技套路",
    autoImportBuilds: false
  },
  {
    id: "UCs4v6BiEyrMjZzVxn_O2b4A",
    name: "大亂鬥錄像廳",
    handle: "@大乱斗录像厅",
    platform: "youtube",
    url: "https://www.youtube.com/channel/UCs4v6BiEyrMjZzVxn_O2b4A",
    avatar: "",
    focus: "海克斯大亂鬥 4.0 每日高能爽局與符文聯動套路",
    autoImportBuilds: false
  },
  {
    id: "UC1Sg6njW9oAO50nWcltA9FA",
    name: "海鬥爽局錄像",
    handle: "@海斗爽局录像",
    platform: "youtube",
    url: "https://www.youtube.com/channel/UC1Sg6njW9oAO50nWcltA9FA",
    avatar: "",
    focus: "海克斯大亂鬥 4.0 究極聯動與千層心鋼邪道流",
    autoImportBuilds: false
  },
  {
    id: "UCvpw8eonFUI0ON-z25asr8Q",
    name: "不死斬劍聖",
    handle: "@不死斩剑圣",
    platform: "youtube",
    url: "https://www.youtube.com/channel/UCvpw8eonFUI0ON-z25asr8Q",
    avatar: "",
    focus: "海克斯大亂鬥穿甲暴擊與無限連招解壓套路",
    autoImportBuilds: false
  },
  {
    id: "UCCgDLmcdCZVDduZUZ-9W04A",
    name: "Hextech Lab",
    handle: "@HextechLab",
    platform: "youtube",
    url: "https://www.youtube.com/channel/UCCgDLmcdCZVDduZUZ-9W04A",
    avatar: "",
    focus: "ARAM: Mayhem Augment Synergies & Hidden Mechanics",
    autoImportBuilds: false
  },
  {
    id: "UCs3uyp_kFapuagJkM7jCfTA",
    name: "泡泡老兔",
    handle: "@泡泡老兔",
    platform: "youtube",
    url: "https://www.youtube.com/channel/UCs3uyp_kFapuagJkM7jCfTA",
    avatar: "",
    focus: "數據流教學・overlay 出裝表・裝備數據分析",
    autoImportBuilds: false
  },
  {
    id: "UCZUcBH8A0cEhHGPfr3ZWnlA",
    name: "防御塔质检员",
    handle: "@FYTZJY",
    platform: "youtube",
    url: "https://www.youtube.com/@FYTZJY",
    avatar: "",
    focus: "海克斯大亂鬥黑科技套路・Shorts（主分析頻道）",
    autoImportBuilds: false
  }
];

// Pre-audit curated seed builds were removed 2026-12-14 (full database
// review): reseeding must never silently restore unverified/fake builds.
// data/db.json is the only source of builds; if it is missing/corrupt,
// sync_static.js and server.js fail loudly instead of reseeding.
const INITIAL_BUILDS = [];

const DELETED_CHANNEL_NAMES = ["Body Those Fools", "亂鬥博士", "不專業褪色者-阿青"];

module.exports = {
  INITIAL_CHANNELS,
  INITIAL_BUILDS,
  DELETED_CHANNEL_NAMES
};
