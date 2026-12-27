#!/usr/bin/env python3
import json
import os
import re
import subprocess

OUT_PATH = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "data", "gamedata.json")

CHAMPION_ALIASES = {
    "TahmKench": ["塔姆", "蛤蟆", "河流之王", "蟾蜍", "鯰魚"],
    "Volibear": ["狗熊", "雷霆咆哮", "熊"],
    "Thresh": ["錘石", "魂鎖典獄長", "燈籠"],
    "Katarina": ["卡特", "不祥"],
    "Draven": ["德萊文", "文森特"],
    "Kalista": ["滑板鞋", "卡莉絲塔"],
    "Lucian": ["聖槍遊俠", "奧巴馬", "盧錫安"],
    "Shen": ["腰子", "暮光之眼"],
    "Samira": ["莎彌拉", "沙漠玫瑰"],
    "Jhin": ["戲命師", "瘸子", "瘸天帝"],
    "Illaoi": ["俄洛伊", "觸手媽"],
    "Fizz": ["小魚人", "菲茲"],
    "Hecarim": ["人馬", "赫卡里姆"],
    "Malphite": ["石頭人", "墨菲特", "車頭"],
    "Shyvana": ["龍女", "希瓦娜"],
    "Blitzcrank": ["機器人", "蒸汽機器人"],
    "Nunu": ["努努", "雪人"],
    "Kaisa": ["卡莎", "凱莎"],
    "Ezreal": ["EZ", "伊澤"],
    "Chogath": ["大蟲子", "科蟲", "科加斯"],
    "Ryze": ["光頭", "流浪法師", "瑞茲"],
    "Jax": ["武器大師", "武器", "賈克斯"],
    "Varus": ["韋魯斯", "法洛士"],
    "Aatrox": ["劍魔", "亞托克斯"],
    "Maokai": ["大樹", "茂凱"],
    "Gangplank": ["船長", "剛普朗克"],
    "JarvanIV": ["皇子", "嘉文", "嘉文四世"],
    "Vladimir": ["血鬼", "吸血鬼", "弗拉迪米爾"],
    "LeBlanc": ["妖姬", "樂芙蘭", "勒布朗"],
    "Fiora": ["劍姬", "菲歐拉"],
    "Teemo": ["提摩", "迅捷斥候"],
    "Shaco": ["小丑", "薩科"],
    "MasterYi": ["劍聖", "易大師"],
    "Yasuo": ["亞索", "快樂風男"],
    "Yone": ["永恩"],
    "Zed": ["劫", "火影"],
    "LeeSin": ["盲僧", "瞎子", "李星"],
    "Vayne": ["VN", "薇恩", "汎"],
    "Twitch": ["老鼠", "圖奇"],
    "KogMaw": ["大嘴", "寇格魔"],
    "Ashe": ["寒冰", "艾希"],
    "MissFortune": ["好運姐", "女槍", "MF"],
    "Caitlyn": ["女警", "凱特琳"],
    "Jinx": ["金克絲", "吉茵珂絲"],
    "lux": ["光輝", "拉克絲"],
    "Lux": ["光輝", "拉克絲"],
    "Morgana": ["莫甘娜"],
    "Karma": ["扇子媽", "卡瑪"],
    "Lulu": ["露璐"],
    "Sona": ["琴女", "索娜"],
    "Seraphine": ["星籟歌姬", "薩勒芬妮"],
    "Soraka": ["奶媽", "索拉卡"],
    "Yuumi": ["悠咪", "魔法貓咪"],
    "Pyke": ["派克", "水鬼"],
    "Nautilus": ["泰坦", "深海泰坦", "諾提勒斯"],
    "Leona": ["日女", "蕾歐娜"],
    "Alistar": ["牛頭", "亞歷斯塔"],
    "Sion": ["老司機", "塞恩", "賽恩"],
    "Ornn": ["羊頭", "山羊", "鄂爾"],
    "Mordekaiser": ["鐵男", "莫德凱撒"],
    "Sett": ["腕豪", "瑟提", "賽特"],
    "Darius": ["諾手", "達瑞斯"],
    "Garen": ["蓋倫", "大寶劍"],
    "Nasus": ["狗頭", "納瑟斯"],
    "Veigar": ["小法", "小法師", "維迦"],
    "AurelionSol": ["龍王", "龍獸", "翱銳龍獸"],
    "Karthus": ["死歌", "卡爾瑟斯"],
    "Smolder": ["小火龍", "史矛德"],
    "Hwei": ["異畫師", "赫威"],
    "Aurora": ["兔女", "歐羅拉"],
    "Ambessa": ["安蓓薩"],
    "Mel": ["梅爾"],
    "Viktor": ["維克托", "機械先驅"],
    "Sylas": ["塞拉斯", "偷大哥"],
    "Akali": ["阿卡麗"],
    "Kassadin": ["卡薩丁"],
    "Ekko": ["艾克"],
    "Diana": ["皎月", "黛安娜"],
    "Gragas": ["酒桶", "古拉格斯"],
    "Singed": ["煉金", "辛吉德"],
    "Urgot": ["螃蟹", "厄加特", "烏爾加特"],
    "Kayle": ["天使", "凱爾"],
    "Tryndamere": ["蠻王", "泰達米爾"],
    "Rammus": ["龍龜", "拉姆斯"],
    "Amumu": ["木木", "阿姆姆"],
    "Zac": ["扎克", "札克"],
    "Sejuani": ["豬妹", "史瓦妮"],
    "braum": ["布隆"],
    "Braum": ["布隆"],
    "Bard": ["巴德"],
    "Zilean": ["時光老頭", "極靈"],
    "Heimerdinger": ["大頭", "漢默丁格"],
    "Ziggs": ["炸彈人", "希格斯"],
    "Xerath": ["澤拉斯"],
    "Velkoz": ["大眼", "威寇茲"],
    "Brand": ["火男", "布蘭德"],
    "Zyra": ["婕拉", "枷蘿"],
    "Swain": ["烏鴉", "斯溫"],
    "Fiddlesticks": ["稻草人", "費德提克"],
    "Shaco": ["小丑", "薩科"],
    "Nidalee": ["豹女", "奈德麗"],
    "Jayce": ["杰斯", "杰西"],
    "Pantheon": ["潘森"],
    "Wukong": ["猴子", "悟空"],
    "MonkeyKing": ["猴子", "悟空"],
    "Rengar": ["獅子狗", "雷葛爾"],
    "Khazix": ["螳螂", "卡力斯"],
    "Evelynn": ["寡婦", "伊芙琳"],
    "Talon": ["男刀", "塔隆"],
    "Qiyana": ["奇亞娜"],
    "Riven": ["銳雯", "雷玟"],
    "Irelia": ["刀妹", "伊瑞莉雅"],
    "Camille": ["青鋼影", "卡蜜兒"],
    "Gwen": ["格溫", "關"],
    "Lillia": ["小鹿", "莉莉婭"],
    "Briar": ["貝蕾亞"],
    "Viego": ["破敗王", "維爾戈", "비에고"],
    "Graves": ["男槍", "葛雷夫"],
    "TwistedFate": ["卡牌", "逆命"],
    "Gangplank": ["船長", "剛普朗克"],
    "Aphelios": ["月男", "亞菲利歐"],
    "Zeri": ["澤麗", "婕莉"],
    "Xayah": ["霞", "剎雅"],
    "Rakan": ["洛", "銳空"],
    "Senna": ["賽娜", "姍娜"],
    "Sivir": ["輪子媽", "希維爾"],
    "Tristana": ["小砲", "崔絲塔娜"],
    "Corki": ["飛機", "庫奇"],
    "Quinn": ["鳥人", "葵恩"],
    "Kindred": ["千珏", "鏡爪"],
    "Akshan": ["阿克尚", "埃可尚"],
    "Nilah": ["尼菈"],
    "Neeko": ["妮蔻", "妮可"],
    "Zoe": ["佐伊", "柔依"],
    "Ahri": ["狐狸", "阿狸"],
    "Syndra": ["辛德拉", "星朵拉"],
    "Orianna": ["發條", "奧莉安娜"],
    "Azir": ["沙皇", "阿祈爾"],
    "Anivia": ["冰鳥", "艾妮維亞"],
    "Lissandra": ["冰女", "麗珊卓"],
    "Malzahar": ["螞蚱", "馬爾札哈"],
    "Kennen": ["凱南", "電耗子"],
    "Rumble": ["蘭博", "藍寶"],
    "galio": ["加里奧"],
    "Galio": ["加里奧", "加里歐"],
    "Poppy": ["波比"],
    "Kled": ["克烈", "克雷德"],
    "gnar": ["納爾"],
    "Gnar": ["納爾"],
    "Renekton": ["鱷魚", "雷尼克頓"],
    "Olaf": ["奧拉夫", "歐拉夫"],
    "Trundle": ["巨魔", "特朗德"],
    "Udyr": ["烏迪爾"],
    "Skarner": ["蠍子", "史加納"],
    "Warwick": ["狼人", "沃維克"],
    "Vi": ["蔚", "菲艾"],
    "XinZhao": ["趙信"],
    "Nocturne": ["夢魘", "夜曲"],
    "RekSai": ["挖掘機", "雷珂煞"],
    "Belveth": ["卑爾維斯", "虛空女皇"],
    "Elise": ["蜘蛛", "伊莉絲"],
    "Ivern": ["翠神", "埃爾文"],
    "Taric": ["寶石", "塔里克"],
    "Janna": ["風女", "珍娜"],
    "Nami": ["美人魚", "娜米"],
    "Renata": ["烈娜塔", "睿娜妲"],
    "Milio": ["米利歐"],
}

ITEM_ALIASES = {
    "3087": ["電刀", "斯塔提克電刃", "閃電刀"],
    "3084": ["心之鋼", "心鋼", "噹噹裝"],
    "3089": ["帽子", "死帽", "滅世者的死亡之帽"],
    "4633": ["峽谷", "製造者"],
    "3115": ["納什", "納什之牙"],
    "3100": ["巫妖", "閃耀巫妖"],
    "4645": ["影焰", "暗影之炎"],
    "3135": ["法穿棒", "虛空杖"],
    "3146": ["科技槍", "槍刃", "吸血槍"],
    "6695": ["破盾刀", "巨蛇", "蛇牙"],
    "3748": ["巨九", "巨型九頭蛇", "泰坦"],
    "3074": ["貪欲", "貪欲九頭蛇"],
    "3153": ["破敗", "破敗王者之刃", "隕落"],
    "6672": ["海妖"],
    "3094": ["火砲", "疾射火砲"],
    "3031": ["無盡"],
    "6676": ["收集者", "蒐集"],
    "3036": ["大穿甲", "多明尼克", "領主"],
    "2502": ["無終恨意", "絕望甲"],
    "3065": ["振奮", "綠甲"],
    "6665": ["賈克修", "千變者"],
    "2523": ["C44", "光學C44"],
    "2510": ["暮夜", "黎明"],
    "3157": ["金人", "沙漏", "中婭"],
    "4629": ["星界驅馳", "宇宙驅動"],
    "6653": ["面具", "大面具", "蘭德里的折磨"],
    "6655": ["盧登", "盧登的夥伴"],
    "4646": ["風暴浪湧"],
    "2503": ["黑火炬", "黑焰"],
    "3003": ["大天使", "熾天使"],
    "6657": ["時光", "時光杖"],
    "3119": ["末日寒冬", "凜冬"],
    "3110": ["冰心"],
    "3075": ["反甲"],
    "3068": ["日炎"],
    "2501": ["霸王血鎧", "血甲"],
    "124011": ["花劍", "破曉劍"],
    "3190": ["鳥盾", "鋼鐵烈陽"],
    "6617": ["奶冠", "月石"],
    "3020": ["法穿鞋"],
    "3006": ["攻速鞋"],
    "3158": ["CD鞋", "明朗鞋"],
    "3111": ["水銀鞋", "魔抗鞋"],
    "3047": ["鐵板鞋", "布甲鞋"],
    "3009": ["三速鞋"],
}

# 簡中／國服譯名 -> 台服強化 ID（2026-12-27 用戶規則）。
# 認裝／驗證遇到左邊譯名時 map 去右邊 ID，唔好因譯名唔同漏填已確認海克斯。
# 注意：裸 ID "Typhoon" 仍然係無效 ID，必須寫 ARAM_Typhoon。
AUGMENT_ALIASES_CN_TO_TW = {
    "虛幻武器": "ARAM_EtherealWeapon",   # 幻影武器
    "珠光護手": "ARAM_JeweledGauntlet",  # 寶石手套
    "易損": "ARAM_Vulnerability",        # 見縫插針
    "尤里卡": "ARAM_Eureka",             # 靈光一閃
    "單曲紅人": "OneHitWonder",          # 一片歌手
    "颶風": "ARAM_Typhoon",              # 颱風
}

# DDragon zh_TW plaintext 錯配（混入其他裝備舊簡介）嘅裝備：
# plaintext 留空，顯示／文案改用 description，唔好引用錯配簡介。
PLAINTEXT_MISMATCH_IDS = {"3008", "3073", "3118", "3137", "4005"}

KIWI_CUSTOM_DESCRIPTIONS = {
    "命定武器": "選取後，你的第一件傳說裝備成為「命定武器」，隨戰鬥參與、擊殺與助攻持續成長並大幅放大該裝備的核心屬性與穿透／特效收益（法師首選黯影之炎，物理刺客／射手常選巨蛇鋒牙或海妖殺手）。",
    "蜜蜂來襲！！！": "戰鬥中週期性在身邊召喚毒蜂群自動追蹤並叮咬附近敵人，造成持續魔法傷害與減速；近身纏鬥坦克（如貪啃奇）與高攻速拉扯射手（如克黎思妲）觸發頻率極度誇張。",
    "彈跳蜜蜂": "發射巨型蜂群在敵陣間多次彈跳並造成高額範圍傷害與混亂，團戰密集地形壓制力極強。",
    "三度傷害": "每第 3 次普攻或技能命中額外觸發一次爆發傷害並重複施加命中特效（On-Hit），卡特蓮娜大招與多段特效英雄拿到直接質變。",
    "裝甲衝擊": "根據你的額外物理防禦轉化為技能與普攻的額外衝擊傷害，疊加高護甲裝備時坦度與爆發兼備。",
    "土豪賭客": "每次獲得大量隨機金幣或屬性獎勵並有機率開出稀有裝備／鐵砧加成，高風險高回報的滾雪球稜鏡強化。",
    "靈活轉換": "將你的額外物理攻擊（AD）按比例轉換為魔法攻擊（AP），雙修或購買物攻裝備轉 AP 爆發的核心組件。",
    "轉換惡作劇": "將你的額外魔法攻擊（AP）按比例轉換為額外物理攻擊，打破常規出裝限制。",
    "心鋼起來": "任務型海克斯：累積雄心之鋼層數達標後，使雄心之鋼獲得的生命值堆層成倍暴增，後期輕鬆突破萬血巨獸。",
    "神聖雪球": "標記（雪球）強化為神聖雪球，冷卻極短、命中附帶高額真實／範圍爆發與擊飛控場，開戰坦克神技。",
    "奧術公理": "施放技能命中時縮減大招冷卻並提升大招爆發傷害，頻繁開大的法師與鬥士首選。",
    "一轉就贏": "旋轉類技能（如達瑞文飛斧、卡特蓮娜、蓋倫、悟空）獲得大幅技能加速與高額百分比傷害增幅。",
    "射手法師": "你的普攻額外附帶基於魔法攻擊（AP）的物理／魔法混合傷害，AP 攻速流（如納什 AP 弗力貝爾、瑟雷西、賈克斯）必拿神級強化。",
    "巨像之勇氣": "定身或硬控敵方英雄時獲得基於最大生命與雙攻的巨額護盾，冷卻極短，控制型近戰（貪啃奇、弗力貝爾、慎）幾乎全程頂盾無敵。",
    "極度邪惡": "技能每次命中敵方英雄永久疊加魔法攻擊（AP），大亂鬥單線高頻碰撞可輕鬆疊出數百點免費 AP。",
    "煉獄使者": "所有技能命中都會施加可疊加的煉獄灼燒，並在灼燒期間持續削減你自己所有基礎技能的冷卻時間。",
}

def curl_json(url):
    out = subprocess.check_output(["curl", "-sL", "-A", "Mozilla/5.0", url])
    return json.loads(out.decode("utf-8"))

def strip_html(text):
    if not text:
        return ""
    text = re.sub(r"<br\s*/?>", " ", text, flags=re.I)
    text = re.sub(r"<[^>]+>", "", text)
    text = re.sub(r"\{\{[^}]+\}\}", "命中特效", text)
    text = re.sub(r"\s+", " ", text).strip()
    return text

def format_arena_desc(desc, dv):
    if not desc:
        return ""
    dv = dv or {}
    def repl(m):
        expr = m.group(1)
        mult = 1.0
        if "*100" in expr:
            key = expr.split("*")[0]
            mult = 100.0
        else:
            key = expr
        val = dv.get(key)
        if isinstance(val, list) and val:
            num = val[0] * mult
        elif isinstance(val, (int, float)):
            num = val * mult
        else:
            return ""
        if abs(num - round(num)) < 0.05:
            return str(int(round(num)))
        return f"{num:.1f}"
    text = re.sub(r"@([^@]+)@", repl, desc)
    return strip_html(text)

AP_EXTRA_CHAMPS = {
    "Fizz", "Akali", "Katarina", "Evelynn", "Ekko", "Diana", "Kassadin", "LeBlanc",
    "Sylas", "Gwen", "Mordekaiser", "Rumble", "Lillia", "Singed", "Shyvana", "Gragas",
    "Elise", "Nidalee", "Kennen", "Teemo", "Kaisa", "KogMaw", "Varus", "Ezreal",
    "Shaco", "Jax", "Volibear", "TahmKench", "Udyr", "Nunu", "Malphite", "Chogath",
    "Blitzcrank", "Maokai", "Amumu", "Galio", "Kayle", "Twitch", "Azir", "Aurora", "Mel"
}

def compute_champ_categories(cid, tags, info):
    # 貝爾薇斯係 AD 鬥士；DDragon info 會令佢誤判 AP（2026-12-27 修正）。
    if cid == "Belveth":
        return "AD", ["AD"]
    cats = []
    attack = (info or {}).get("attack", 5)
    magic = (info or {}).get("magic", 5)

    if "Tank" in tags:
        cats.append("坦克")
    if "Support" in tags:
        cats.append("輔助")
    if "Mage" in tags or cid in AP_EXTRA_CHAMPS or (magic >= 7 and "Marksman" not in tags):
        if "AP" not in cats:
            cats.append("AP")
    if "Marksman" in tags or ("Fighter" in tags and magic < 7) or ("Assassin" in tags and magic < 7) or attack >= 7:
        if "AD" not in cats:
            cats.append("AD")

    if not cats:
        cats.append("AD" if attack >= magic else "AP")

    # Determine primary category in OP.GG order
    if "Support" in tags and tags[0] == "Support":
        primary = "輔助"
    elif "Tank" in tags and tags[0] == "Tank":
        primary = "坦克"
    elif "Mage" in tags or (magic > attack and "AP" in cats):
        primary = "AP"
    elif "AD" in cats:
        primary = "AD"
    else:
        primary = cats[0]

    return primary, cats

def main():
    versions = curl_json("https://ddragon.leagueoflegends.com/api/versions.json")
    ver = versions[0]
    print("Latest DDragon version:", ver)

    champ_raw = curl_json(f"https://ddragon.leagueoflegends.com/cdn/{ver}/data/zh_TW/champion.json")["data"]
    champ_en_raw = curl_json(f"https://ddragon.leagueoflegends.com/cdn/{ver}/data/en_US/champion.json")["data"]
    champions = []
    for cid, c in sorted(champ_raw.items(), key=lambda x: x[0]):
        c_en = champ_en_raw.get(cid, {})
        primary_cat, base_cats = compute_champ_categories(cid, c.get("tags", []), c.get("info", {}))
        champions.append({
            "id": cid,
            "key": c["key"],
            "name": c["name"],
            "nameEn": c_en.get("name", cid),
            "title": c["title"],
            "titleEn": c_en.get("title", ""),
            "tags": c["tags"],
            "primaryCategory": primary_cat,
            "baseCategories": base_cats,
            "avatar": f"https://ddragon.leagueoflegends.com/cdn/{ver}/img/champion/{cid}.png",
            "splash": f"https://ddragon.leagueoflegends.com/cdn/img/champion/splash/{cid}_0.jpg",
            "aliases": CHAMPION_ALIASES.get(cid, [])
        })
    print(f"Loaded {len(champions)} bilingual champions.")

    item_raw = curl_json(f"https://ddragon.leagueoflegends.com/cdn/{ver}/data/zh_TW/item.json")["data"]
    items = {}
    for iid, it in item_raw.items():
        if iid.startswith("22") or iid.startswith("77") or iid.startswith("663146"):
            continue
        maps = it.get("maps", {})
        gold = it.get("gold", {})
        if not maps.get("12", False) and iid not in ["994403"]:
            continue
        if not gold.get("purchasable", True):
            continue
        items[iid] = {
            "id": iid,
            "name": it["name"],
            "plaintext": "" if iid in PLAINTEXT_MISMATCH_IDS else it.get("plaintext", ""),
            "description": strip_html(it.get("description", ""))[:260],
            "gold": gold.get("total", 0),
            "tags": it.get("tags", []),
            "into": it.get("into", []),
            "icon": f"https://ddragon.leagueoflegends.com/cdn/{ver}/img/item/{iid}.png",
            "aliases": ITEM_ALIASES.get(iid, [])
        }
    print(f"Loaded {len(items)} ARAM items.")

    arena_raw = curl_json("https://raw.communitydragon.org/latest/cdragon/arena/zh_tw.json").get("augments", [])
    arena_desc_by_name = {}
    for a in arena_raw:
        nm = (a.get("name") or "").strip()
        if nm:
            arena_desc_by_name[nm] = format_arena_desc(a.get("desc", ""), a.get("dataValues", {}))

    cherry_raw = curl_json("https://raw.communitydragon.org/latest/plugins/rcp-be-lol-game-data/global/zh_tw/v1/cherry-augments.json")
    rarity_map = {
        "kPrismatic": "prismatic",
        "kGold": "gold",
        "kSilver": "silver",
    }
    aug_by_name = {}
    for a in cherry_raw:
        nm = (a.get("nameTRA") or "").strip()
        if not nm or "鐵砧" in nm:
            continue
        api_id = a.get("augmentNameId") or str(a.get("id"))
        icon_path = (a.get("augmentSmallIconPath") or "").replace("/lol-game-data/assets/", "").lower()
        icon_url = f"https://raw.communitydragon.org/latest/plugins/rcp-be-lol-game-data/global/default/{icon_path}" if icon_path else ""
        rarity = rarity_map.get(a.get("rarity"), "gold")
        desc = KIWI_CUSTOM_DESCRIPTIONS.get(nm) or arena_desc_by_name.get(nm) or strip_html(a.get("summaryDescription", "")) or f"海克斯大亂鬥強化裝置（{nm}）"

        # Prefer ARAM_ or Kiwi entries when duplicate names exist
        existing = aug_by_name.get(nm)
        is_aram = api_id.startswith("ARAM_") or "kiwi" in icon_path
        if not existing or (is_aram and not existing.get("isAram")):
            aug_by_name[nm] = {
                "id": api_id,
                "numId": a.get("id"),
                "name": nm,
                "rarity": rarity,
                "icon": icon_url,
                "description": desc,
                "isAram": is_aram
            }

    augments = sorted(aug_by_name.values(), key=lambda x: ({"prismatic": 0, "gold": 1, "silver": 2}.get(x["rarity"], 3), x["name"]))
    cn_alias_by_id = {}
    for cn_name, aug_id in AUGMENT_ALIASES_CN_TO_TW.items():
        cn_alias_by_id.setdefault(aug_id, []).append(cn_name)
    for a in augments:
        a.pop("isAram", None)
        if a["id"] in cn_alias_by_id:
            a["aliases"] = cn_alias_by_id[a["id"]]
    print(f"Loaded {len(augments)} deduplicated Hextech augments.")

    payload = {
        "version": ver,
        "seasonPatch": "26." + ver.split(".")[1],
        "champions": champions,
        "items": items,
        "augments": augments,
        "augmentAliases": AUGMENT_ALIASES_CN_TO_TW
    }
    with open(OUT_PATH, "w", encoding="utf-8") as f:
        json.dump(payload, f, ensure_ascii=False, indent=2)
    print("Saved gamedata.json successfully to", OUT_PATH)

if __name__ == "__main__":
    main()
