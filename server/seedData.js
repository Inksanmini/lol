const INITIAL_CHANNELS = [
  {
    id: "UCt8B8ZQ8k2qhXz_yzomrZvA",
    name: "寧靜的小貓咪",
    handle: "@寧靜的小貓咪",
    platform: "youtube",
    url: "https://www.youtube.com/@%E5%AF%A7%E9%9D%9C%E7%9A%84%E5%B0%8F%E8%B2%93%E5%92%AA",
    avatar: "https://yt3.googleusercontent.com/sQ-m-Hou2U_DUSnWJJb1Qk0cuXXVW1EGH4Er25Kn3R3oAK1QrcxVA-yol5nDFms4_fCZB6vg=s176-c-k-c0x00ffffff-no-rj",
    focus: "海克斯大亂鬥套路實測・隱藏機制・版本暗改",
    autoImportBuilds: true
  },
  {
    id: "UCax4aqtlSNa6zjbxaGD1BIQ",
    name: "蟲蟲小祥",
    handle: "@蟲蟲小祥",
    platform: "youtube",
    url: "https://www.youtube.com/@%E8%9F%B2%E8%9F%B2%E5%B0%8F%E7%A5%A5",
    avatar: "",
    focus: "ARAM 海克斯大亂鬥邪道流派・AP貪啃奇實戰",
    autoImportBuilds: true
  },
  {
    id: "UCYNB0H8Q0GU0jmPtEUv27zQ",
    name: "好狠的綠光",
    handle: "@好狠的绿光",
    platform: "youtube",
    url: "https://www.youtube.com/@%E5%A5%BD%E7%8B%A0%E7%9A%84%E7%BB%BF%E5%85%89",
    avatar: "",
    focus: "海克斯大亂鬥 4.0 極限攻速與黑科技套路",
    autoImportBuilds: true
  },
  {
    id: "UCxH2vWrG1gAlI9kFs8SlKQQ",
    name: "不專業褪色者-阿青",
    handle: "@不專業褪色者-阿青",
    platform: "youtube",
    url: "https://www.youtube.com/channel/UCxH2vWrG1gAlI9kFs8SlKQQ",
    avatar: "",
    focus: "ARAM 海克斯大亂鬥單英雄實戰・一片歌手與爆殺流",
    autoImportBuilds: true
  },
  {
    id: "UCs4v6BiEyrMjZzVxn_O2b4A",
    name: "大亂鬥錄像廳",
    handle: "@大乱斗录像厅",
    platform: "youtube",
    url: "https://www.youtube.com/channel/UCs4v6BiEyrMjZzVxn_O2b4A",
    avatar: "",
    focus: "海克斯大亂鬥 4.0 每日高能爽局與符文聯動套路",
    autoImportBuilds: true
  },
  {
    id: "UC1Sg6njW9oAO50nWcltA9FA",
    name: "海鬥爽局錄像",
    handle: "@海斗爽局录像",
    platform: "youtube",
    url: "https://www.youtube.com/channel/UC1Sg6njW9oAO50nWcltA9FA",
    avatar: "",
    focus: "海克斯大亂鬥 4.0 究極聯動與千層心鋼邪道流",
    autoImportBuilds: true
  },
  {
    id: "UCN73J1rslg6VqvcjPePvoLA",
    name: "亂鬥博士",
    handle: "@乱斗博士",
    platform: "youtube",
    url: "https://www.youtube.com/channel/UCN73J1rslg6VqvcjPePvoLA",
    avatar: "",
    focus: "海克斯大亂鬥 4.0 黑科技測試與冷門流派開發",
    autoImportBuilds: true
  },
  {
    id: "UCvpw8eonFUI0ON-z25asr8Q",
    name: "不死斬劍聖",
    handle: "@不死斩剑圣",
    platform: "youtube",
    url: "https://www.youtube.com/channel/UCvpw8eonFUI0ON-z25asr8Q",
    avatar: "",
    focus: "海克斯大亂鬥穿甲暴擊與無限連招解壓套路",
    autoImportBuilds: true
  },
  {
    id: "UCAnzXbVagFFXnikKr0LjTUg",
    name: "Body Those Fools",
    handle: "@BodyThoseFools",
    platform: "youtube",
    url: "https://www.youtube.com/channel/UCAnzXbVagFFXnikKr0LjTUg",
    avatar: "",
    focus: "English ARAM: Mayhem Off-Meta Builds & Exodia Augments",
    autoImportBuilds: true
  },
  {
    id: "UCCgDLmcdCZVDduZUZ-9W04A",
    name: "Hextech Lab",
    handle: "@HextechLab",
    platform: "youtube",
    url: "https://www.youtube.com/channel/UCCgDLmcdCZVDduZUZ-9W04A",
    avatar: "",
    focus: "ARAM: Mayhem Augment Synergies & Hidden Mechanics",
    autoImportBuilds: true
  }
];

const INITIAL_BUILDS = [
  {
    id: "tahmkench-ap-oneshot",
    championId: "TahmKench",
    category: "AP",
    tier: "OP",
    title: "萬血一口吞・心鋼轉AP巨舌核彈流",
    archetype: "邪道全AP / 百分比秒吞",
    patch: "26.24",
    featured: true,
    tags: ["AP貪啃奇", "萬血秒吞", "超遠巨舌", "YouTuber實戰"],
    summoners: ["SummonerSnowball", "SummonerFlash"],
    skillPriority: ["Q", "W", "E"],
    source: {
      platform: "YouTube",
      creator: "蟲蟲小祥",
      creatorUrl: "https://www.youtube.com/@%E8%9F%B2%E8%9F%B2%E5%B0%8F%E7%A5%A5",
      videoUrl: "https://www.youtube.com/watch?v=KbiXxqh4b8c",
      videoId: "KbiXxqh4b8c",
      videoTitle: "AP貪啃奇！萬血科蟲一口吞！遇到無限血池血鬼照樣逆風翻盤！【ARAM海克斯大亂鬥】",
      thumbnail: "https://i.ytimg.com/vi/KbiXxqh4b8c/hqdefault.jpg",
      publishedAt: "2026-08-02"
    },
    items: {
      starter: ["3112", "1001"],
      boots: "3020",
      core: ["3084", "4633", "3020", "3089", "3100", "4645"],
      situational: [
        { id: "3135", note: "對面前排全出自然之力／凱尼克欺瞞者時補出40%法穿" },
        { id: "3115", note: "需要更快平A疊滿三層腥紅印記秒吞時替換巫妖" },
        { id: "3065", note: "敵方Poke極痛時強化Q回血與E灰盾轉化率" }
      ]
    },
    augments: [
      {
        id: "ARAM_TankEngine",
        priority: "S+ 天胡",
        rate: 99,
        synergy: "參與擊殺持續疊加體型與最大生命！貪啃奇 Q「巨舌鞭笞」距離隨體型成正比增長，後期半張地圖一舌舔暈後排。"
      },
      {
        id: "ARAM_Quest_SteelYourHeart",
        priority: "S+ 必拿",
        rate: 97,
        synergy: "心鋼層數翻倍暴漲，搭配峽谷製造者「額外生命轉魔法攻擊」被動，同時擁有萬血坦度與破千 AP。"
      },
      {
        id: "BEES",
        priority: "S 版本神級",
        rate: 94,
        synergy: "貼臉黏人與吞入腹中期間，身邊毒蜂瘋狂自動叮咬觸發峽谷製造者真傷增幅。"
      },
      {
        id: "ARAM_CourageoftheColossus",
        priority: "S 保命",
        rate: 91,
        synergy: "W 潛淵突襲擊飛或 Q 三層暈眩瞬間獲得數千點巨像護盾，補足全 AP 進場容錯率。"
      }
    ],
    mechanics: "貪啃奇被動「品味獨到」讓普攻與 Q 同時附帶【額外生命值 + 高額 AP 係數】雙重魔法傷害，且 R「大快朵頤」每 100 AP 大幅提升最大生命百分比魔傷！先以雄心之鋼撐起體型（拉長 Q 距離）再轉峽谷製造者＋死帽＋影焰，後期一口直接吞死萬血科加斯與吸血鬼。",
    skillOrder: "主 Q 副 W，有 R 點 R（Q 隨體型加長且高 AP 係數一舌半血）"
  },
  {
    id: "tahmkench-phase-dusk-bees",
    championId: "TahmKench",
    category: "AP",
    tier: "T1",
    title: "相位暮夜・北爛小蜜蜂光速秒吞流",
    archetype: "雙觸發攻速AP / 綁架流",
    patch: "26.24",
    featured: false,
    tags: ["AP貪啃奇", "光速三層", "暮夜與黎明", "蜜蜂來襲"],
    summoners: ["SummonerSnowball", "SummonerHaste"],
    skillPriority: ["Q", "E", "W"],
    source: {
      platform: "YouTube",
      creator: "韓服黑科技 / 海克斯套路",
      creatorUrl: "https://www.youtube.com/watch?v=1sBNepolH2U",
      videoUrl: "https://www.youtube.com/watch?v=1sBNepolH2U",
      videoId: "1sBNepolH2U",
      videoTitle: "韓服貪啃奇黑科技新玩法：相位暮夜，光速秒吞！",
      thumbnail: "https://i.ytimg.com/vi/1sBNepolH2U/hqdefault.jpg",
      publishedAt: "2026-10-27"
    },
    items: {
      starter: ["2051", "1001"],
      boots: "3009",
      core: ["2510", "3115", "3009", "4633", "3065", "2502"],
      situational: [
        { id: "3089", note: "大順風直接補死亡之帽將一舌與一口吞傷害拉滿" },
        { id: "4629", note: "星河馳騁提供高額技能加速與跑速，吞人後狂奔回自家塔下" }
      ]
    },
    augments: [
      {
        id: "BEES",
        priority: "S+ 必拿",
        rate: 96,
        synergy: "「蜜蜂來襲！！！」持續釋放毒蜂減速並消耗對手，貼身纏鬥無解。"
      },
      {
        id: "GoldenSnowball",
        priority: "S 開戰",
        rate: 93,
        synergy: "神聖雪球極短CD遠距飛臉，落地平A觸發「暮夜與黎明」雙重打擊瞬間疊滿3層印記秒吞。"
      },
      {
        id: "ARAM_EtherealWeapon",
        priority: "S+ 質變",
        rate: 98,
        synergy: "幻影武器讓 Q 遠程舔中直接額外施加一次普攻命中特效，Q+A 瞬間滿層吞人！"
      }
    ],
    mechanics: "S16 新裝備「暮夜與黎明」搭配納什之牙與「幻影武器」，解決了傳統 AP 貪啃奇需要慢慢 A 滿三層才能吞人的痛點。雪球飛臉 Q+A 瞬間滿層秒吞，開啟加速直接把對面 C 位綁架進我方人群！",
    skillOrder: "主 Q 副 E，有 R 點 R"
  },
  {
    id: "volibear-statikk-ap-35as",
    championId: "Volibear",
    category: "AP",
    tier: "OP",
    title: "電刀電動力學・3.5攻速狂雷秒疊 AP 流",
    archetype: "極限攻速全AP / 連鎖雷電",
    patch: "26.24",
    featured: true,
    tags: ["AP弗力貝爾", "一刀滿被動", "3.5攻速", "Shorts/Reels爆紅"],
    summoners: ["SummonerSnowball", "SummonerFlash"],
    skillPriority: ["E", "Q", "W"],
    source: {
      platform: "YouTube / Shorts",
      creator: "好狠的綠光",
      creatorUrl: "https://www.youtube.com/@%E5%A5%BD%E7%8B%A0%E7%9A%84%E7%BB%BF%E5%85%89",
      videoUrl: "https://www.youtube.com/watch?v=NY_4NCSf0NM",
      videoId: "NY_4NCSf0NM",
      videoTitle: "電動力學AP狗熊毀了海鬥！！3.5攻速猛A！！一發平A打滿5層被動",
      thumbnail: "https://i.ytimg.com/vi/NY_4NCSf0NM/hqdefault.jpg",
      publishedAt: "2026-11-23"
    },
    items: {
      starter: ["3112", "1042"],
      boots: "3006",
      core: ["3087", "3115", "3006", "4633", "3100", "3089"],
      situational: [
        { id: "3146", note: "海克斯科技槍刃提供雙攻與全能吸血，電網清兵瞬間回滿血" },
        { id: "4645", note: "敵方脆皮多時換黯影之炎，E+R 天降神雷直接暴擊收割" },
        { id: "3157", note: "進場被集火時開中婭沙漏等 E 技能巨額護盾落下" }
      ]
    },
    augments: [
      {
        id: "ARAM_DualWield",
        priority: "S+ 稜鏡",
        rate: 99,
        synergy: "雙刀流突破攻速上限並附帶第二發特效攻擊，配合被動 AP 攻速加成輕鬆飆上 3.5 攻速狂電全場！"
      },
      {
        id: "ARAM_Marksmage",
        priority: "S+ 核心",
        rate: 97,
        synergy: "射手法師讓每下普攻額外附加高額 AP 傷害，與弗力貝爾被動閃電、納什形成三重 AP 普攻特效。"
      },
      {
        id: "ChainLightning",
        priority: "S 連鎖電網",
        rate: 95,
        synergy: "連鎖閃電＋電刀＋被動狂雷漸起三重電網齊發，前排挨揍後排直接被電到融化！"
      }
    ],
    mechanics: "Reels 與 Shorts 最火紅的邪道 AP 狗熊核心彩蛋：首件出「史提克彈簧刀（電刀）」，開戰第一下平 A 觸發電刀連鎖閃電彈射多名敵人時，可瞬間疊滿弗力貝爾 5 層被動「狂雷漸起」！隨後納什＋死帽的高額 AP 同時轉化為超高攻速、連鎖雷電魔傷、E 技能破千護盾與 R 跳大核彈傷害。",
    skillOrder: "主 E 副 Q，有 R 點 R（E 高額 AP 護盾＋百分比魔傷）"
  },
  {
    id: "volibear-infinite-shield-ap-bruiser",
    championId: "Volibear",
    category: "坦克",
    tier: "OP",
    title: "高壓鍋無限技能・千盾不死回血法坦流",
    archetype: "無限CD半坦AP / 越打血越多",
    patch: "26.24",
    featured: false,
    tags: ["法坦狗熊", "無限護盾", "麵包三明治", "一打五"],
    summoners: ["SummonerSnowball", "SummonerFlash"],
    skillPriority: ["W", "E", "Q"],
    source: {
      platform: "YouTube",
      creator: "海克斯套路精選",
      creatorUrl: "https://www.youtube.com/watch?v=s_3ZTwRwTBY",
      videoUrl: "https://www.youtube.com/watch?v=s_3ZTwRwTBY",
      videoId: "s_3ZTwRwTBY",
      videoTitle: "海鬥狗熊無限技能流，打造極致回血護盾裝備！",
      thumbnail: "https://i.ytimg.com/vi/s_3ZTwRwTBY/hqdefault.jpg",
      publishedAt: "2026-11-06"
    },
    items: {
      starter: ["2051", "1001"],
      boots: "3158",
      core: ["4633", "3115", "3158", "3065", "2502", "4629"],
      situational: [
        { id: "6665", note: "千變萬化之賈克修補足雙防，持久戰硬到打不動" },
        { id: "2510", note: "暮夜與黎明加快技能與被動觸發節奏" }
      ]
    },
    augments: [
      {
        id: "ARAM_MysticPunch",
        priority: "S+ 天胡",
        rate: 99,
        synergy: "祕術拳擊讓每次普攻大幅縮減所有基礎技能冷卻，Q 暈眩、W 撕咬回血、E 雷盾幾乎零冷卻！"
      },
      {
        id: "BreadSandwich",
        priority: "S+ 彩蛋",
        rate: 95,
        synergy: "湊齊麵包彩蛋或高技能急速強化，2 秒一個 E 技能千血護盾。"
      },
      {
        id: "ARAM_CourageoftheColossus",
        priority: "S 雙盾",
        rate: 93,
        synergy: "Q 拍暈觸發巨像護盾＋E 裂天雷盾＋振奮盔甲 25% 增幅，血條全程白色。"
      }
    ],
    mechanics: "當隊伍缺乏坦克前排時選這套！峽谷製造者與納什撐起核心 AP 與全能吸血，振奮盔甲同時放大 W 已損生命回血、E 技能 80% AP 加成護盾與無盡絕望吸血，站在五人中央無限拍暈撕咬。",
    skillOrder: "主 W 副 E，有 R 點 R"
  },
  {
    id: "thresh-statikk-oneshot-whip",
    championId: "Thresh",
    category: "AD",
    tier: "OP",
    title: "寧靜小貓咪 26.23 套路・電刀火砲一鞭入魂流",
    archetype: "暴擊電刀AD / 遠程一鞭秒殺",
    patch: "26.23",
    featured: true,
    tags: ["寧靜的小貓咪", "電刀瑟雷西", "一鞭秒C位", "靈魂三倍疊"],
    summoners: ["SummonerFlash", "SummonerSnowball"],
    skillPriority: ["E", "Q", "W"],
    source: {
      platform: "YouTube",
      creator: "寧靜的小貓咪",
      creatorUrl: "https://www.youtube.com/@%E5%AF%A7%E9%9D%9C%E7%9A%84%E5%B0%8F%E8%B2%93%E5%92%AA",
      videoUrl: "https://www.youtube.com/watch?v=LuTBjFQgbcM",
      videoId: "LuTBjFQgbcM",
      videoTitle: "【海克斯大亂鬥】26.23套路分享丨電刀瑟雷西、破盾刀幻靈夜總會",
      thumbnail: "https://i.ytimg.com/vi/LuTBjFQgbcM/hqdefault.jpg",
      publishedAt: "2026-11-26"
    },
    items: {
      starter: ["3177", "1001"],
      boots: "3020",
      core: ["3087", "3094", "3020", "3031", "2523", "4645"],
      situational: [
        { id: "3146", note: "海克斯科技槍刃兼顧 AD 與 AP，完美契合瑟雷西 E 被動雙加成" },
        { id: "6695", note: "遇到護盾流陣容出巨蛇鋒牙（破盾刀）瞬間瓦解敵方白盾" },
        { id: "6676", note: "蒐集者配合一鞭暴擊直接觸發 5% 斬殺" }
      ]
    },
    augments: [
      {
        id: "ARAM_StackosaurusRex",
        priority: "S+ 天胡",
        rate: 99,
        synergy: "堆層暴龍讓撿取靈魂獲得的雙防、AP 與 E 被動魔傷額外暴增 75%！大亂鬥一次掉 3 顆靈魂，中後期輕鬆破兩百魂！"
      },
      {
        id: "ARAM_Marksmage",
        priority: "S 核心",
        rate: 94,
        synergy: "靈魂免費提供數百點 AP，射手法師將免費 AP 再轉化為普攻額外傷害。"
      },
      {
        id: "WeaponOfDestiny",
        priority: "S 強勢開局",
        rate: 92,
        synergy: "首件電刀或破盾刀綁定命定武器，前期清兵與一鞭爆發力直接拉滿。"
      }
    ],
    mechanics: "源自【寧靜的小貓咪】26.23 實測分享：瑟雷西加強後被動靈魂掉落極快，E 技能「厄運鐘擺」蓄力紅鞭擁有極高靈魂層數魔傷＋高達 200% 總物攻加成！首出「史提克彈簧刀」補足清兵與瞬間電擊爆發，搭配衝擊火炮超遠射程＋海克斯光學 C44＋無盡暴擊，隔著兵線一鞭直接抽乾脆皮 80% 血量！",
    skillOrder: "主 E 副 Q，有 R 點 R（核心靠 E 被動紅鞭蓄力一擊）"
  },
  {
    id: "leesin-shield-enchanter-support",
    championId: "LeeSin",
    category: "輔助",
    tier: "OP",
    title: "邪道救世護盾瞎・月石花劍 2秒三千盾保排流",
    archetype: "極限護盾輔助 / 全隊鎖血",
    patch: "26.24",
    featured: true,
    tags: ["邪道輔助李星", "無限W千盾", "月石花劍", "Reels快樂黑科技"],
    summoners: ["SummonerSnowball", "SummonerFlash"],
    skillPriority: ["W", "E", "Q"],
    source: {
      platform: "YouTube / Reels",
      creator: "海克斯邪道精選",
      creatorUrl: "https://www.youtube.com/results?search_query=%E6%B5%B7%E5%85%8B%E6%96%AF%E5%A4%A7%E4%BA%82%E9%AC%A5+%E8%AD%B7%E7%9B%BE%E6%9D%8E%E6%98%9F",
      videoUrl: "https://www.youtube.com/watch?v=5sP3ZAEGk4A",
      videoId: "5sP3ZAEGk4A",
      videoTitle: "海克斯大亂鬥邪道保護流：無限W護盾李星＋麵包急速，隊友血條全白根本殺不死！",
      thumbnail: "https://i.ytimg.com/vi/5sP3ZAEGk4A/hqdefault.jpg",
      publishedAt: "2026-10-18"
    },
    items: {
      starter: ["3112", "1001"],
      boots: "3158",
      core: ["6617", "124011", "3158", "3504", "6616", "3107"],
      situational: [
        { id: "3089", note: "後期補出死亡之帽直接將單次 W 鐵璧金身護盾推上 2500+" },
        { id: "3222", note: "對面強控多時出米凱的祝福幫自家大核解控兼+20%護盾強度" }
      ]
    },
    augments: [
      {
        id: "ARAM_BacktoBasics",
        priority: "S+ 核心神技",
        rate: 99,
        synergy: "基本功夫直接提供巨額護盾強度增幅與 60+ 技能加速！李星 W 摸隊友本身返還一半冷卻，實現 1.5 秒套一次全隊連鎖巨盾！"
      },
      {
        id: "BreadSandwich",
        priority: "S+ 零冷卻",
        rate: 96,
        synergy: "超高技能急速下 W 飛隊友幾乎無冷卻，搭配月之石連鎖彈射兩人同時拿巨盾。"
      },
      {
        id: "ARAM_PhenomenalEvil",
        priority: "S 疊AP",
        rate: 90,
        synergy: "E 拍地板蹭傷害疊高 AP，讓 W 80% AP 加成護盾越來越厚。"
      }
    ],
    mechanics: "海克斯大亂鬥最讓對手崩潰的「邪道輔助」玩法！李星在大亂鬥享有專屬【護盾量 Buff 係數】，且 W「鐵璧金身」擁有高達 80% AP 加成並在衝向友軍時返還 50% 冷卻！出齊月之石再生裝置＋破曉綻放之劍（花劍）＋流水／魔器，每 1.5 秒就能給主 C 套上兩千點以上白盾並附加全隊攻速與魔攻，刺客切進來連皮都刮不破！",
    skillOrder: "主 W 副 E，有 R 點 R（R 留著把切後排的刺客踢走保排）"
  },
  {
    id: "jarvan-aery-flag-support",
    championId: "JarvanIV",
    category: "輔助",
    tier: "T1",
    title: "無限插旗全隊狂暴・希利亞魔器邪道輔助皇子",
    archetype: "全隊攻速增益 / 自動觸發奶盾",
    patch: "26.24",
    featured: false,
    tags: ["輔助嘉文", "插秧流AP皇子", "全隊加攻速", "零操作混分王"],
    summoners: ["SummonerFlash", "SummonerSnowball"],
    skillPriority: ["E", "W", "Q"],
    source: {
      platform: "YouTube",
      creator: "大亂鬥錄像廳",
      creatorUrl: "https://www.youtube.com/results?search_query=%E6%B5%B7%E5%85%8B%E6%96%AF%E5%A4%A7%E4%BA%82%E9%AC%A5+%E6%8F%92%E7%A7%A7%E6%B5%81AP%E7%9A%87%E5%AD%90",
      videoUrl: "https://www.youtube.com/watch?v=NY_4NCSf0NM",
      videoId: "NY_4NCSf0NM",
      videoTitle: "【海克斯大亂鬥4.0】插秧流AP輔助皇子！手速多快就能插多快，全隊滿攻速！",
      thumbnail: "https://ddragon.leagueoflegends.com/cdn/img/champion/splash/JarvanIV_0.jpg",
      publishedAt: "2026-11-20"
    },
    items: {
      starter: ["3112", "1001"],
      boots: "3158",
      core: ["6620", "3158", "3504", "6616", "3190", "3107"],
      situational: [
        { id: "6653", note: "想補遠程消耗傷害可出黎安卓的折磨，一旗砸脆皮四分之一血" },
        { id: "6617", note: "月之石擴大群體護盾與希利亞治療聯動" }
      ]
    },
    augments: [
      {
        id: "BreadSandwich",
        priority: "S+ 插秧核心",
        rate: 98,
        synergy: "超高技能急速讓場上同時插滿 3~4 根德瑪西亞軍旗，全隊常駐巨額攻速、熾灼魔器與流水之杖！"
      },
      {
        id: "ARAM_PhenomenalEvil",
        priority: "S 遠程砸旗",
        rate: 92,
        synergy: "E 軍旗擁有 80% AP 高係數且極難閃躲，瘋狂蹭助攻與疊 AP。"
      }
    ],
    mechanics: "嘉文四世 E「德瑪西亞軍旗」具有 80% AP 爆發魔傷並為範圍內所有隊友提供高額攻速光環，可持續觸發軟輔神器（熾灼魔器、流水之杖、希利亞的迴響）！滿地插旗既能遠程無傷消耗，又能讓自家 ADC 攻速直接起飛。",
    skillOrder: "主 E 副 W，有 R 點 R"
  },
  {
    id: "katarina-third-times-the-harm",
    championId: "Katarina",
    category: "AD",
    tier: "OP",
    title: "寧靜小貓咪 26.22 套路・三度傷害特效陀螺流",
    archetype: "大招特效機關槍 / 魔武混傷",
    patch: "26.23",
    featured: true,
    tags: ["寧靜的小貓咪", "三度傷害", "特效卡特", "瞬間融化"],
    summoners: ["SummonerFlash", "SummonerSnowball"],
    skillPriority: ["Q", "E", "W"],
    source: {
      platform: "YouTube",
      creator: "寧靜的小貓咪",
      creatorUrl: "https://www.youtube.com/@%E5%AF%A7%E9%9D%9C%E7%9A%84%E5%B0%8F%E8%B2%93%E5%92%AA",
      videoUrl: "https://www.youtube.com/watch?v=9oTJye5XzBs",
      videoId: "9oTJye5XzBs",
      videoTitle: "【海克斯大亂鬥】26.22套路分享丨三度傷害卡特、一轉就贏達瑞文、蜜蜂來襲克黎思妲",
      thumbnail: "https://i.ytimg.com/vi/9oTJye5XzBs/hqdefault.jpg",
      publishedAt: "2026-11-07"
    },
    items: {
      starter: ["3177", "1001"],
      boots: "3020",
      core: ["3153", "3115", "3020", "3146", "3748", "4633"],
      situational: [
        { id: "6672", note: "海妖殺手配合大招超高頻率觸發三環爆發" },
        { id: "3091", note: "對面多 AP 控制時換智慧末刃補魔抗與特效魔傷" },
        { id: "3157", note: "進場收割後金人規避關鍵控制等技能刷新" }
      ]
    },
    augments: [
      {
        id: "ThirdTimesTheHarm",
        priority: "S+ 套路靈魂",
        rate: 99,
        synergy: "卡特大招 2.5 秒內傾瀉數十次飛刀並施加命中特效，完美高頻觸發「三度傷害」雙倍特效與爆發！"
      },
      {
        id: "ARAM_SpinToWin",
        priority: "S 疊乘增傷",
        rate: 95,
        synergy: "一轉就贏直接增幅卡特撿匕首旋轉與大招旋轉的總傷害與技能加速。"
      },
      {
        id: "ARAM_UltimateRevolution",
        priority: "S 雙大清場",
        rate: 93,
        synergy: "終極革新進場轉完第一個大招可立即無縫開第二次大招。"
      }
    ],
    mechanics: "【寧靜的小貓咪】26.22 精選套路：利用卡特蓮娜撿匕首與大招皆可觸發命中特效（On-Hit）的機制，結合 4.0 稜鏡海克斯「三度傷害」，以殞落＋納什＋科技槍＋泰坦九頭蛇打出物理、魔法、百分比生命三重混傷，連全坦前排都扛不住一輪旋轉！",
    skillOrder: "主 Q 副 E，有 R 點 R"
  },
  {
    id: "draven-spin-to-win-lethality",
    championId: "Draven",
    category: "AD",
    tier: "T1",
    title: "寧靜小貓咪套路・一轉就贏飛斧秒殺流",
    archetype: "旋轉增幅穿甲暴擊 / 兩斧一個",
    patch: "26.23",
    featured: false,
    tags: ["寧靜的小貓咪", "一轉就贏", "飛斧判定", "命定武器"],
    summoners: ["SummonerFlash", "SummonerHaste"],
    skillPriority: ["Q", "W", "E"],
    source: {
      platform: "YouTube",
      creator: "寧靜的小貓咪",
      creatorUrl: "https://www.youtube.com/@%E5%AF%A7%E9%9D%9C%E7%9A%84%E5%B0%8F%E8%B2%93%E5%92%AA",
      videoUrl: "https://www.youtube.com/watch?v=9oTJye5XzBs",
      videoId: "9oTJye5XzBs",
      videoTitle: "【海克斯大亂鬥】26.22套路分享丨三度傷害卡特、一轉就贏達瑞文、蜜蜂來襲克黎思妲",
      thumbnail: "https://i.ytimg.com/vi/9oTJye5XzBs/hqdefault.jpg",
      publishedAt: "2026-11-07"
    },
    items: {
      starter: ["3184", "1001"],
      boots: "3009",
      core: ["6676", "3009", "3031", "3072", "3036", "3094"],
      situational: [
        { id: "6695", note: "綁定命定武器時首件出巨蛇鋒牙，前期高穿甲滾雪球極快" },
        { id: "3508", note: "奪魄之鐮解決狂開 W 加速的魔力消耗" }
      ]
    },
    augments: [
      {
        id: "ARAM_SpinToWin",
        priority: "S+ 機制彩蛋",
        rate: 98,
        synergy: "達瑞文 Q「旋轉飛斧」與 R 都被系統判定為旋轉類技能！白銀海克斯直接白嫖巨額飛斧增傷！"
      },
      {
        id: "WeaponOfDestiny",
        priority: "S 雪球核心",
        rate: 94,
        synergy: "命定武器配合達瑞文被動賞金，前期拿到人頭後第一刀直接砍殘滿血法師。"
      },
      {
        id: "ARAM_HighRoller",
        priority: "A 經濟輾壓",
        rate: 89,
        synergy: "土豪賭客加速神裝成型，10 分鐘六神裝堵泉水。"
      }
    ],
    mechanics: "海克斯大亂鬥隱藏技能Tag彩蛋：達瑞文的 Q 名為「旋轉飛斧（Spinning Axe）」，完美吃到「一轉就贏（Spin To Win）」的旋轉技能傷害加成！搭配火砲＋無盡＋蒐集者，遠距離一發飛斧直接觸發蒐集者斬殺。",
    skillOrder: "主 Q 副 W，有 R 點 R"
  },
  {
    id: "kalista-bees-hurricane",
    championId: "Kalista",
    category: "AD",
    tier: "T1",
    title: "寧靜小貓咪套路・蜜蜂來襲無限跳躍毒蜂流",
    archetype: "高頻位移毒蜂海 / 半坦特效流",
    patch: "26.23",
    featured: false,
    tags: ["寧靜的小貓咪", "蜜蜂來襲", "無限滑步", "魔武混傷"],
    summoners: ["SummonerFlash", "SummonerHaste"],
    skillPriority: ["E", "Q", "W"],
    source: {
      platform: "YouTube",
      creator: "寧靜的小貓咪",
      creatorUrl: "https://www.youtube.com/@%E5%AF%A7%E9%9D%9C%E7%9A%84%E5%B0%8F%E8%B2%93%E5%92%AA",
      videoUrl: "https://www.youtube.com/watch?v=9oTJye5XzBs",
      videoId: "9oTJye5XzBs",
      videoTitle: "【海克斯大亂鬥】26.22套路分享丨三度傷害卡特、一轉就贏達瑞文、蜜蜂來襲克黎思妲",
      thumbnail: "https://i.ytimg.com/vi/9oTJye5XzBs/hqdefault.jpg",
      publishedAt: "2026-11-07"
    },
    items: {
      starter: ["3184", "1001"],
      boots: "3006",
      core: ["3153", "3006", "3124", "3085", "3091", "6665"],
      situational: [
        { id: "3748", note: "補出泰坦九頭蛇增加血量與颶風箭範圍濺射" },
        { id: "6673", note: "不朽盾弓防刺客秒殺，撐到拔矛斬殺線" }
      ]
    },
    augments: [
      {
        id: "BEES",
        priority: "S+ 核心必拿",
        rate: 97,
        synergy: "透過被動不斷跳躍拉扯在中近距離，持續釋放蜜蜂群追蹤敵人。"
      },
      {
        id: "ARAM_DualWield",
        priority: "S+ 雙倍插矛",
        rate: 98,
        synergy: "雙刀流讓長矛層數以雙倍速度堆疊，幾秒內插滿二十根矛一鍵 E 拔死前排。"
      }
    ],
    mechanics: "利用克黎思妲在大亂鬥的強化傷害係數，前三件殞落＋鬼索＋颶風箭拉滿群體插矛速度，後補智慧末刃與賈克修成為又肉又能跳的毒蜂戰神。",
    skillOrder: "主 E 副 Q，有 R 點 R"
  },
  {
    id: "ryze-dual-silver-1000ap-tank",
    championId: "Ryze",
    category: "AP",
    tier: "OP",
    title: "寧靜小貓咪邪道・雙銀轉換破千AP萬血萬藍法坦",
    archetype: "數值左腳踩右腳 / 法坦大魔王",
    patch: "26.24",
    featured: true,
    tags: ["寧靜的小貓咪", "破千AP", "萬血萬藍", "雙銀奇蹟"],
    summoners: ["SummonerFlash", "SummonerHaste"],
    skillPriority: ["Q", "E", "W"],
    source: {
      platform: "YouTube",
      creator: "寧靜的小貓咪",
      creatorUrl: "https://www.youtube.com/@%E5%AF%A7%E9%9D%9C%E7%9A%84%E5%B0%8F%E8%B2%93%E5%92%AA",
      videoUrl: "https://www.youtube.com/watch?v=57O5NGKKtK0",
      videoId: "57O5NGKKtK0",
      videoTitle: "海克斯大亂鬥套路分享：破千AP七千血六千藍雷茲，四件套即成形，靈活轉換、因心成體雙銀色",
      thumbnail: "https://i.ytimg.com/vi/57O5NGKKtK0/hqdefault.jpg",
      publishedAt: "2026-06-15"
    },
    items: {
      starter: ["3112", "3070"],
      boots: "3158",
      core: ["6657", "3003", "3158", "3004", "3089", "4633"],
      situational: [
        { id: "3110", note: "沒有拿到靈活轉換時，用冰霜之心取代魔劍正宗撐高藍量與物防" },
        { id: "3119", note: "若不買大天使改買凜冬將至需注意女神淚唯一限制" }
      ]
    },
    augments: [
      {
        id: "ARAM_MindtoMatter",
        priority: "S+ 核心白銀1",
        rate: 99,
        synergy: "「因心成體」將高達 6000+ 的最大魔力直接按比例增加為數千點額外最大生命值！"
      },
      {
        id: "ARAM_ADAPt",
        priority: "S+ 核心白銀2",
        rate: 98,
        synergy: "「靈活轉換」將魔切巨額 AD 轉為 AP，配合雷茲被動與大天使形成左腳踩右腳無限數值循環！"
      },
      {
        id: "ARAM_PhenomenalEvil",
        priority: "S 錦上添花",
        rate: 92,
        synergy: "雷茲 EQ 機關槍超高頻率疊加極度邪惡，輕鬆再拿 200+ AP。"
      }
    ],
    mechanics: "海克斯大亂鬥最具代表性的「雙白銀勝過雙稜鏡」數學套路！雷茲被動使 AP 提升百分比最大魔力，大天使與因心成體又把巨額魔力分別轉回 AP 與生命值，最後峽谷製造者再把額外生命轉回 AP——四件套成形即達成 1000+ AP、7000+ 血量！",
    skillOrder: "主 Q 副 E，有 R 點 R"
  },
  {
    id: "shen-illusion-no-damage",
    championId: "Shen",
    category: "坦克",
    tier: "OP",
    title: "寧靜小貓咪實戰・「常見幻覺慎沒傷害」心鋼巨九秒殺流",
    archetype: "萬血百分比重擊 / 雙觸發坦戰",
    patch: "26.24",
    featured: true,
    tags: ["寧靜的小貓咪", "慎沒有傷害", "心鋼巨九", "能坦能秒人"],
    summoners: ["SummonerSnowball", "SummonerFlash"],
    skillPriority: ["Q", "E", "W"],
    source: {
      platform: "YouTube",
      creator: "寧靜的小貓咪",
      creatorUrl: "https://www.youtube.com/@%E5%AF%A7%E9%9D%9C%E7%9A%84%E5%B0%8F%E8%B2%93%E5%92%AA",
      videoUrl: "https://www.youtube.com/watch?v=shzAENSGIgc",
      videoId: "shzAENSGIgc",
      videoTitle: "【寧靜的小貓咪】英雄聯盟常見幻覺，慎沒有傷害",
      thumbnail: "https://i.ytimg.com/vi/shzAENSGIgc/hqdefault.jpg",
      publishedAt: "2026-07-27"
    },
    items: {
      starter: ["2051", "1001"],
      boots: "3111",
      core: ["3084", "3748", "3111", "2510", "2501", "2502"],
      situational: [
        { id: "4633", note: "想走邪道 AP 大招萬盾＋Q 高額百分比魔傷時可將狂霸血甲換峽谷製造者" },
        { id: "6664", note: "對面 AP 多時出虛偽光彩清線兼高魔防" }
      ]
    },
    augments: [
      {
        id: "ARAM_Quest_SteelYourHeart",
        priority: "S+ 核心必拿",
        rate: 99,
        synergy: "心鋼層數翻倍同時餵養「泰坦九頭蛇」與「狂霸血甲」的生命轉物攻被動。"
      },
      {
        id: "ARAM_EtherealWeapon",
        priority: "S 爆發關鍵",
        rate: 94,
        synergy: "E 影襲嘲諷衝過敵人瞬間自動觸發心之鋼＋巨九特效！"
      },
      {
        id: "ARAM_CourageoftheColossus",
        priority: "S 無傷換血",
        rate: 95,
        synergy: "E 嘲諷多人觸發巨像勇氣＋被動劍陣護盾，進場零掉血砍翻後排。"
      }
    ],
    mechanics: "千萬別被「坦克沒傷害」的幻覺騙了！慎拉劍穿過敵人後的強化 Q 三刀擁有極高最大生命百分比魔傷，搭配雄心之鋼＋泰坦九頭蛇主動重置普攻＋暮夜與黎明，E 閃嘲諷瞬間三刀秒殺滿血射手。",
    skillOrder: "主 Q 副 E，有 R 點 R"
  },
  {
    id: "lucian-double-tap-kraken",
    championId: "Lucian",
    category: "AD",
    tier: "T1",
    title: "寧靜小貓咪實測・雙重命中海妖四連槍蒸發流",
    archetype: "四發特效瞬間傾瀉 / 無限滑步",
    patch: "26.23",
    featured: false,
    tags: ["寧靜的小貓咪", "雙重命中", "海妖路西恩", "一秒十二槍"],
    summoners: ["SummonerFlash", "SummonerHaste"],
    skillPriority: ["Q", "E", "W"],
    source: {
      platform: "YouTube",
      creator: "寧靜的小貓咪",
      creatorUrl: "https://www.youtube.com/@%E5%AF%A7%E9%9D%9C%E7%9A%84%E5%B0%8F%E8%B2%93%E5%92%AA",
      videoUrl: "https://www.youtube.com/watch?v=U5FM3x12ZIA",
      videoId: "U5FM3x12ZIA",
      videoTitle: "【寧靜的小貓咪】章魚燒說路西恩前期拿雙重命中出海妖",
      thumbnail: "https://i.ytimg.com/vi/U5FM3x12ZIA/hqdefault.jpg",
      publishedAt: "2026-07-18"
    },
    items: {
      starter: ["3184", "1001"],
      boots: "3158",
      core: ["6672", "3158", "3508", "6675", "3031", "3036"],
      situational: [
        { id: "3153", note: "敵方兩名以上心鋼坦克時補出殞落王者之劍" },
        { id: "2523", note: "海克斯光學 C44 強化大招聖槍洗禮遠程掃射傷害" }
      ]
    },
    augments: [
      {
        id: "ARAM_DoubleTap",
        priority: "S+ 天胡首選",
        rate: 99,
        synergy: "雙重命中與路西恩被動雙槍疊加，每次施放技能後平 A 直接瞬間打出海妖三環爆發並瘋狂縮減 E 冷卻！"
      },
      {
        id: "ARAM_BacktoBasics",
        priority: "S 滑步神技",
        rate: 93,
        synergy: "基本功夫換取全基礎技能巨額增傷與 60+ 急速，無限滑步連招。"
      }
    ],
    mechanics: "前期拿到「雙重命中」或「雙刀流」時千萬別猶豫，第一件直衝海妖殺手！路西恩被動第二槍與海克斯額外命中全部計算海妖層數，搭配那歐閃刃實現零冷卻無限 E 滑步。",
    skillOrder: "主 Q 副 E，有 R 點 R"
  },
  {
    id: "jhin-multiplier-5000ad-c44",
    championId: "Jhin",
    category: "AD",
    tier: "OP",
    title: "寧靜小貓咪 26.21 測試・乘算物攻 C44 一槍入魂流",
    archetype: "極限乘算物攻 / 遠程一槍秒殺",
    patch: "26.24",
    featured: false,
    tags: ["寧靜的小貓咪", "乘算物攻", "C44狙擊", "一槍一個"],
    summoners: ["SummonerFlash", "SummonerHaste"],
    skillPriority: ["Q", "W", "E"],
    source: {
      platform: "YouTube",
      creator: "寧靜的小貓咪",
      creatorUrl: "https://www.youtube.com/@%E5%AF%A7%E9%9D%9C%E7%9A%84%E5%B0%8F%E8%B2%93%E5%92%AA",
      videoUrl: "https://www.youtube.com/watch?v=YDxIABmTMWo",
      videoId: "YDxIABmTMWo",
      videoTitle: "【海克斯大亂鬥】「沉重皇冠」與燼的物攻算法，乘算丨26.21",
      thumbnail: "https://i.ytimg.com/vi/YDxIABmTMWo/hqdefault.jpg",
      publishedAt: "2026-10-31"
    },
    items: {
      starter: ["3184", "1001"],
      boots: "3009",
      core: ["2523", "3009", "3031", "3094", "6676", "3036"],
      situational: [
        { id: "6695", note: "綁定命定武器時可首出巨蛇鋒牙或蒐集者" },
        { id: "3142", note: "妖夢鬼刀主動加速配合第四發子彈拉扯" }
      ]
    },
    augments: [
      {
        id: "WeaponOfDestiny",
        priority: "S+ 核心必拿",
        rate: 97,
        synergy: "命定武器成長屬性與燼被動「低語」百分比總物攻呈乘算放大，後期面板物攻輕鬆破千！"
      },
      {
        id: "ARAM_HighRoller",
        priority: "S 疊暴擊攻速",
        rate: 92,
        synergy: "額外暴擊率與攻速全部透過燼被動轉化為巨額乘算 AD 與暴擊跑速。"
      }
    ],
    mechanics: "【寧靜的小貓咪】數據拆解：燼的被動「低語」與百分比物攻類海克斯採【乘算】疊加！搭配 S16 遠距神器「海克斯光學 C44」與衝擊火炮增加射程，第四槍暴擊直接遠距離一槍蒸發滿血後排。",
    skillOrder: "主 Q 副 W，有 R 點 R"
  },
  {
    id: "samira-back-to-basics-ranged",
    championId: "Samira",
    category: "AD",
    tier: "T1",
    title: "寧靜小貓咪實測・基本功夫封印大招超模 Q 爆殺流",
    archetype: "反直覺封印大招 / 1秒1發核彈Q",
    patch: "26.23",
    featured: false,
    tags: ["寧靜的小貓咪", "基本功夫", "反直覺邪道", "遠程Q爆發"],
    summoners: ["SummonerFlash", "SummonerSnowball"],
    skillPriority: ["Q", "E", "W"],
    source: {
      platform: "YouTube",
      creator: "寧靜的小貓咪",
      creatorUrl: "https://www.youtube.com/@%E5%AF%A7%E9%9D%9C%E7%9A%84%E5%B0%8F%E8%B2%93%E5%92%AA",
      videoUrl: "https://www.youtube.com/watch?v=21smHih3gxs",
      videoId: "21smHih3gxs",
      videoTitle: "【海克斯大亂鬥】為什麼有人煞蜜拉基本功遠程普攻有加成，但有人說沒有？",
      thumbnail: "https://i.ytimg.com/vi/21smHih3gxs/hqdefault.jpg",
      publishedAt: "2026-10-05"
    },
    items: {
      starter: ["3184", "1001"],
      boots: "3158",
      core: ["6676", "3158", "3031", "3072", "3036", "6673"],
      situational: [
        { id: "3508", note: "奪魄之鐮搭配超短CD的Q技能，每槍附帶耀光爆發" }
      ]
    },
    augments: [
      {
        id: "ARAM_BacktoBasics",
        priority: "S+ 邪道核心",
        rate: 98,
        synergy: "封印大招換來高達 35%~50% 基礎技能增傷與巨額急速！不用冒險進場轉大被控死，遠程 1 秒 1 發暴擊 Q 一槍破千！"
      },
      {
        id: "WeaponOfDestiny",
        priority: "S 穿甲暴擊",
        rate: 93,
        synergy: "首件蒐集者綁定命定武器，遠程 Q 暴擊直接觸發斬殺。"
      }
    ],
    mechanics: "反其道而行拿「基本功夫」，把煞蜜拉當成超短 CD 穿甲暴擊狙擊手來玩！遠程 Q 可暴擊、可吸血且享全額基本功夫技能增傷，安全在後排一槍一槍點爆對手。",
    skillOrder: "主 Q 副 E（基本功夫流無需依賴 R）"
  },
  {
    id: "kaisa-ethereal-weapon-ap-sniper",
    championId: "Kaisa",
    category: "AP",
    tier: "OP",
    title: "幻影武器電漿瞬爆・零冷卻 W 超視距 AP 狙擊流",
    archetype: "一砲滿電漿 / 超遠程無限Poke",
    patch: "26.24",
    featured: true,
    tags: ["AP凱莎", "幻影武器", "一砲五層電漿", "Reels熱門"],
    summoners: ["SummonerFlash", "SummonerHaste"],
    skillPriority: ["W", "Q", "E"],
    source: {
      platform: "YouTube",
      creator: "海克斯邪道錄像廳",
      creatorUrl: "https://www.youtube.com/watch?v=h5v0qQ51pIw",
      videoUrl: "https://www.youtube.com/watch?v=h5v0qQ51pIw",
      videoId: "h5v0qQ51pIw",
      videoTitle: "【海克斯大亂鬥】幻影武器AP凱莎，一發W直接引爆五層電漿！",
      thumbnail: "https://i.ytimg.com/vi/h5v0qQ51pIw/hqdefault.jpg",
      publishedAt: "2026-06-26"
    },
    items: {
      starter: ["3112", "3070"],
      boots: "3020",
      core: ["3004", "6655", "3020", "4645", "4628", "3089"],
      situational: [
        { id: "3115", note: "需要同時進化 E 與更快補平 A 時出納什之牙" },
        { id: "3135", note: "敵方堆魔防時必補虛空之杖" }
      ]
    },
    augments: [
      {
        id: "ARAM_EtherealWeapon",
        priority: "S+ 質變必拿",
        rate: 99,
        synergy: "進化後 W 命中疊 3 層電漿＋幻影武器額外附加 1 層＝單發 W 直接 4 層！連吃兩發瞬間引爆電漿！"
      },
      {
        id: "ARAM_InfernalConduit",
        priority: "S+ 零冷卻",
        rate: 96,
        synergy: "進化 W 返還 75% 冷卻搭配煉獄使者灼燒減 CD，1 秒 1 發超遠飛彈！"
      },
      {
        id: "ARAM_PhenomenalEvil",
        priority: "S 免費疊AP",
        rate: 92,
        synergy: "遠距離無限 W 命中快速疊高極度邪惡 AP。"
      }
    ],
    mechanics: "魔劍正宗＋盧登回音在前期同時湊夠 100 AD 與 100 AP（秒進化 Q 與 W）！一旦拿到「幻影武器」，每發 W 都額外觸發被動電漿與魔切特效，敵人在視野外連吃兩發 W 就直接引爆電漿黑屏！",
    skillOrder: "主 W 副 Q，有 R 點 R"
  },
  {
    id: "jax-ap-lichbane-oneshot",
    championId: "Jax",
    category: "AP",
    tier: "T1",
    title: "無腦跳臉血條蒸發・巫妖死帽核彈 AP 武器大師",
    archetype: "跳斬秒殺全AP / 大招雙防怪獸",
    patch: "26.24",
    featured: false,
    tags: ["AP賈克斯", "跳臉蒸發", "R巨額AOE", "YouTuber邪道"],
    summoners: ["SummonerSnowball", "SummonerFlash"],
    skillPriority: ["W", "E", "Q"],
    source: {
      platform: "YouTube",
      creator: "海克斯套路精選",
      creatorUrl: "https://www.youtube.com/watch?v=73ygzxEtvPs",
      videoUrl: "https://www.youtube.com/watch?v=73ygzxEtvPs",
      videoId: "73ygzxEtvPs",
      videoTitle: "【海克斯大亂鬥】AP武器大師！無腦跳臉，血條當場蒸發！",
      thumbnail: "https://i.ytimg.com/vi/73ygzxEtvPs/hqdefault.jpg",
      publishedAt: "2026-10-14"
    },
    items: {
      starter: ["3112", "1001"],
      boots: "3020",
      core: ["3100", "3115", "3020", "4645", "3089", "3157"],
      situational: [
        { id: "3146", note: "海克斯科技槍刃提供爆發減速與高額雙攻吸血" },
        { id: "4633", note: "敵方坦克較多時換峽谷製造者打持續真傷" }
      ]
    },
    augments: [
      {
        id: "ARAM_EtherealWeapon",
        priority: "S+ 核心秒殺",
        rate: 98,
        synergy: "開 W 後用 Q 跳斬或 E 震暈瞬間自動觸發巫妖之禍＋W＋大招被動三段 AP 核彈！"
      },
      {
        id: "ARAM_Marksmage",
        priority: "S 普攻質變",
        rate: 94,
        synergy: "800+ AP 加持下每刀普攻都像大招被動一樣痛。"
      }
    ],
    mechanics: "賈克斯 W、E（最大生命百分比魔傷）、以及 R 主動揮擊與被動全部擁有超誇張 AP 係數！開 E 蓄力 -> Q 跳臉 -> W+R 揮擊觸發巫妖與影焰暴擊，範圍內脆皮 0.2 秒直接蒸發。",
    skillOrder: "主 W 副 E，有 R 點 R"
  },
  {
    id: "malphite-double-ult-ap-nuke",
    championId: "Malphite",
    category: "AP",
    tier: "OP",
    title: "雙大招毀天滅地・終極革新核彈 AP 車頭流",
    archetype: "一秒雙R範圍清場 / 脆皮噩夢",
    patch: "26.24",
    featured: false,
    tags: ["AP墨菲特", "終極革新", "雙大招", "Reels快樂流"],
    summoners: ["SummonerFlash", "SummonerSnowball"],
    skillPriority: ["Q", "E", "W"],
    source: {
      platform: "YouTube",
      creator: "寧靜的小貓咪",
      creatorUrl: "https://www.youtube.com/@%E5%AF%A7%E9%9D%9C%E7%9A%84%E5%B0%8F%E8%B2%93%E5%92%AA",
      videoUrl: "https://www.youtube.com/watch?v=a8Gqukwqsyg",
      videoId: "a8Gqukwqsyg",
      videoTitle: "【海克斯大亂鬥】「終極革新」最新機制補充，雙大招玩法2026丨26.22",
      thumbnail: "https://i.ytimg.com/vi/a8Gqukwqsyg/hqdefault.jpg",
      publishedAt: "2026-11-17"
    },
    items: {
      starter: ["3112", "1001"],
      boots: "3020",
      core: ["6655", "3020", "4645", "4646", "3089", "3135"],
      situational: [
        { id: "3118", note: "惡意大幅縮減大招冷卻並在落點留下減魔抗領域" },
        { id: "3075", note: "若抽到「裝甲衝擊」可轉全護甲反甲冰心坦克流，同樣一撞秒脆皮" }
      ]
    },
    augments: [
      {
        id: "ARAM_UltimateRevolution",
        priority: "S+ 快樂天花板",
        rate: 99,
        synergy: "第一發 R 撞飛後排，對手交閃瞬間再撞第二發 R！26.22 修復冷卻重置後每波團雙大清場！"
      },
      {
        id: "WeaponOfDestiny",
        priority: "S 極致法穿",
        rate: 94,
        synergy: "首件黯影之炎或盧登綁定命定武器，固定法穿疊滿等同真實傷害。"
      },
      {
        id: "ArmoredImpact",
        priority: "S 備選轉坦",
        rate: 93,
        synergy: "若抽到「裝甲衝擊」可直接改出冰心＋反甲＋蘭頓轉坦克流，被動翻倍護甲轉核彈衝擊傷！"
      }
    ],
    mechanics: "海克斯大亂鬥最無腦快樂的車頭玩法！利用「終極革新」雙大招機制，搭配盧登＋影焰＋雷霆風暴，第一撞破女妖／逼閃現，0.5 秒後第二撞直接五殺收尾。",
    skillOrder: "主 Q 副 E，有 R 點 R"
  }
];

module.exports = {
  INITIAL_CHANNELS,
  INITIAL_BUILDS
};
