#!/usr/bin/env python3
"""Fetch Hexdata augment stats (external data) -> public/data/hexdata-augments.json
Source: https://hexdata.com.cn/augments (factual stats only, attributed in UI).
Polite: sequential requests with delay, raw cache optional via HEXDATA_CACHE dir.
"""
import json, os, re, sys, time, urllib.request

BASE = "https://hexdata.com.cn"
OUT = os.path.join(os.path.dirname(__file__), "..", "public", "data", "hexdata-augments.json")
CACHE = os.environ.get("HEXDATA_CACHE", "")

def fetch(path):
    if CACHE:
        fn = os.path.join(CACHE, re.sub(r"[^A-Za-z0-9]+", "_", path) + ".html")
        if os.path.exists(fn):
            return open(fn, encoding="utf-8").read()
    req = urllib.request.Request(BASE + path, headers={"User-Agent": "Mozilla/5.0 HEXTEC-data-fetch"})
    html = urllib.request.urlopen(req, timeout=30).read().decode("utf-8", "ignore")
    if CACHE:
        os.makedirs(CACHE, exist_ok=True)
        open(fn, "w", encoding="utf-8").write(html)
    time.sleep(0.3)
    return html

def num(s):
    return float(s.replace(",", "")) if s else None

def main():
    listing = fetch("/augments")
    m = re.search(r"Patch ([\d.]+).*?数据日期 ([\d-]+).*?覆盖 (\d+) 个海克斯", listing, re.S)
    patch, date = (m.group(1), m.group(2)) if m else (None, None)
    # list rows: <a href="/augment/1134-draw-your-sword">亮出你的剑</a> ... 综合评分 84.5 · 胜率 58.0%
    rows = [(p, i, slug, name, "", sc, win) for p, i, slug, name, sc, win in re.findall(
        r'href="(/augment/(\d+)-([a-z0-9-]+))">([^<]+)</a></td><td>综合评分 ([\d.]+) · 胜率 ([\d.]+)%', listing)]
    seen, augments = set(), []
    for path, hid, slug, name, _mid, score, win in rows:
        if hid in seen:
            continue
        seen.add(hid)
        detail = fetch(path)
        dm = re.search(r"胜率 ([\d.]+)%，选取率 ([\d.]+)%，综合评分 ([\d.]+)，样本 ([\d,]+) 场，覆盖 (\d+) 位英雄", detail)
        heroes = []
        tbl = re.search(r"<table>.*?</table>", detail, re.S)
        if tbl:
            for hm in re.finditer(r'href="/hero/(\d+)-([a-z0-9]+)">([^<]+)</a></td><td>([\d.]+)</td><td>([\d.]+)%</td><td>([\d,]+)</td>', tbl.group(0)):
                heroes.append({"heroKey": hm.group(2), "nameZh": hm.group(3),
                               "hexScore": num(hm.group(4)), "winrate": num(hm.group(5)),
                               "samples": int(hm.group(6).replace(",", ""))})
        hints = {}
        for hm in re.finditer(r"出装可以优先考虑 ([^。]+)。", detail):
            pass  # hints attached below by hero order in prose list
        hint_items = re.findall(r"<li><a href=\"/hero/\d+-([a-z0-9]+)\">[^<]+</a>：搭配胜率 [\d.]+%，HexScore [\d.]+，样本 [\d,]+ 场；出装可以优先考虑 ([^。]+)。</li>", detail)
        for key, items in hint_items:
            hints[key] = [i.strip() for i in items.split("、")]
        for h in heroes:
            if h["heroKey"] in hints:
                h["itemHints"] = hints[h["heroKey"]]
        augments.append({
            "hexdataId": int(hid), "slug": slug, "nameZh": name.strip(),
            "score": num(dm.group(3)) if dm else num(score), "winrate": num(dm.group(1)) if dm else num(win),
            "pickrate": num(dm.group(2)) if dm else None,
            "samples": int(dm.group(4).replace(",", "")) if dm else None,
            "heroCount": int(dm.group(5)) if dm else len(heroes),
            "url": BASE + path, "topHeroes": heroes[:8],
        })
        print(f"{len(augments)} {name} {score}", flush=True)
    augments.sort(key=lambda a: -(a["score"] or 0))
    holder = {"augments": augments}
    enrich_common_builds(holder)
    enrich_champion_sets(holder)
    data = {"source": "Hexdata", "sourceUrl": BASE + "/augments", "patch": patch,
            "dataDate": date, "fetchedAt": time.strftime("%Y-%m-%d"), "augments": augments,
            "championSets": holder.get("championSets", {})}
    with open(OUT, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, separators=(",", ":"))
    print(f"Wrote {len(augments)} augments patch={patch} date={date} -> {OUT}")


# --- 真實數據通用範本 (not AI-derived) ---
# Source: Hexdata hero-augment-items (same public data the Hexdata site loads
# per hero page): per hero+augment, each item's games/wins/average build index
# from real ARAM Mayhem matches. Template = highest-sample adapted hero's
# actual most-played items. No mixing across heroes, no invented items.
def enrich_common_builds(data):
    boot_path = os.path.join(os.path.dirname(__file__), "..", "public", "data", "bootstrap.json")
    boot = json.load(open(boot_path, encoding="utf-8"))
    raw_items = boot["items"].values() if isinstance(boot["items"], dict) else boot["items"]
    items = {str(i["id"]): i for i in raw_items}
    champ_by_key = {c["id"].lower(): c for c in boot["champions"]}
    hero_cache = {}
    def hero_augments(hero_num):
        if hero_num not in hero_cache:
            raw = fetch(f"/data/hero-augment-items/{hero_num}.json")
            try:
                hero_cache[hero_num] = {a["augmentId"]: a for a in json.loads(raw).get("augments", [])}
            except Exception:
                hero_cache[hero_num] = {}
        return hero_cache[hero_num]
    from collections import Counter
    dist = Counter()
    for aug in data["augments"]:
        aug.pop("commonBuild", None); aug.pop("commonBuilds", None)
        heroes = [h for h in aug.get("topHeroes", []) if h.get("samples")]
        # rank: sample>=5000 by HexScore desc first, then rest by samples desc
        ranked = sorted([h for h in heroes if h["samples"] >= 5000], key=lambda h: -h["hexScore"]) + \
                 sorted([h for h in heroes if h["samples"] < 5000], key=lambda h: -h["samples"])
        builds = []
        for hero in ranked:
            if len(builds) >= 3: break
            champ = champ_by_key.get(hero["heroKey"])
            if not champ: continue
            entry = hero_augments(champ["key"]).get(str(aug["hexdataId"]))
            if not entry or not entry.get("games"): continue
            games = entry["games"]; usable = []
            for it in entry.get("items", []):
                meta = items.get(str(it["itemId"]))
                if not meta: continue
                tags = meta.get("tags") or []
                if "Consumable" in tags or "Trinket" in tags: continue
                usable.append((it, meta))
            boots = [x for x in usable if "Boots" in (x[1].get("tags") or []) and x[1].get("gold", 0) >= 600]
            core_pool = [x for x in usable if "Boots" not in (x[1].get("tags") or []) and x[1].get("gold", 0) >= 2000]
            core_pool.sort(key=lambda x: -x[0]["games"]); core = core_pool[:5]
            if len(core) < 3: continue
            core.sort(key=lambda x: x[0].get("averageIndex", 99))
            def fmt(x, games=games):
                it, meta = x
                return {"itemId": str(it["itemId"]), "name": meta["name"],
                        "games": it["games"], "pickRate": round(100 * it["games"] / games, 1),
                        "winrate": round(100 * it["wins"] / it["games"], 1) if it["games"] else None}
            build = {"source": "Hexdata hero-augment-items (real match item stats)",
                     "heroKey": hero["heroKey"], "heroName": champ["name"],
                     "hexScore": hero.get("hexScore"), "samples": hero["samples"],
                     "games": games, "winrate": round(100 * entry["wins"] / games, 1),
                     "items": [fmt(x) for x in core]}
            if boots: build["boots"] = fmt(max(boots, key=lambda x: x[0]["games"]))
            builds.append(build)
        dist[len(builds)] += 1
        if builds:
            aug["commonBuilds"] = builds
            aug["commonBuild"] = builds[0]  # back-compat
    covered = sum(v for k, v in dist.items() if k)
    print(f"commonBuilds distribution 3/2/1/0: {dist[3]}/{dist[2]}/{dist[1]}/{dist[0]}")
    print(f"commonBuild coverage: {covered}/{len(data['augments'])}")
    return data

def enrich_only():
    data = json.load(open(OUT, encoding="utf-8"))
    data = enrich_common_builds(data)
    data = enrich_champion_sets(data)
    data["fetchedAt"] = time.strftime("%Y-%m-%d")
    with open(OUT, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, separators=(",", ":"))



# --- 每英雄真實數據 2-3 套 ---
# For every champion: top augments where the hero is in Hexdata adapted-hero
# table (HexScore known), items = that hero's own real most-played items for
# the augment (hero-augment-items). Supplement from hero entries by
# games/winrate if <3. Min 3 core items per set, never invented.
def enrich_champion_sets(data):
    boot_path = os.path.join(os.path.dirname(__file__), "..", "public", "data", "bootstrap.json")
    boot = json.load(open(boot_path, encoding="utf-8"))
    raw_items = boot["items"].values() if isinstance(boot["items"], dict) else boot["items"]
    items = {str(i["id"]): i for i in raw_items}
    aug_by_id = {a["hexdataId"]: a for a in data["augments"]}
    # heroKey -> [(hexScore, samples, winrate, augment)]
    adapted = {}
    for aug in data["augments"]:
        for h in aug.get("topHeroes", []):
            adapted.setdefault(h["heroKey"], []).append((h, aug))
    from collections import Counter
    dist = Counter(); sets = {}
    for champ in boot["champions"]:
        key = champ["id"].lower()
        raw = fetch(f"/data/hero-augment-items/{champ['key']}.json")
        try:
            entries = {a["augmentId"]: a for a in json.loads(raw).get("augments", [])}
        except Exception:
            entries = {}
        def build_set(aug, entry, hex_score, samples, winrate):
            games = entry.get("games") or 0
            if not games: return None
            usable = []
            for it in entry.get("items", []):
                meta = items.get(str(it["itemId"]))
                if not meta: continue
                tags = meta.get("tags") or []
                if "Consumable" in tags or "Trinket" in tags: continue
                usable.append((it, meta))
            boots = [x for x in usable if "Boots" in (x[1].get("tags") or []) and x[1].get("gold", 0) >= 600]
            core_pool = [x for x in usable if "Boots" not in (x[1].get("tags") or []) and x[1].get("gold", 0) >= 2000]
            core_pool.sort(key=lambda x: -x[0]["games"]); core = core_pool[:5]
            if len(core) < 3: return None
            core.sort(key=lambda x: x[0].get("averageIndex", 99))
            def fmt(x):
                it, meta = x
                return {"itemId": str(it["itemId"]), "name": meta["name"], "games": it["games"],
                        "pickRate": round(100 * it["games"] / games, 1),
                        "winrate": round(100 * it["wins"] / it["games"], 1) if it["games"] else None}
            out = {"augmentHexdataId": aug["hexdataId"], "augmentNameZh": aug["nameZh"],
                   "augmentUrl": aug["url"], "hexScore": hex_score, "samples": samples or games,
                   "games": games, "winrate": winrate if winrate is not None else round(100 * entry["wins"] / games, 1),
                   "items": [fmt(x) for x in core]}
            if boots: out["boots"] = fmt(max(boots, key=lambda x: x[0]["games"]))
            return out
        chosen, used = [], set()
        cand = sorted(adapted.get(key, []),
                      key=lambda ha: (0 if (ha[0].get("samples") or 0) >= 5000 else 1, -(ha[0].get("hexScore") or 0)))
        for h, aug in cand:
            if len(chosen) >= 3: break
            entry = entries.get(str(aug["hexdataId"]))
            if not entry: continue
            b = build_set(aug, entry, h.get("hexScore"), h.get("samples"), h.get("winrate"))
            if b: chosen.append(b); used.add(aug["hexdataId"])
        if len(chosen) < 3:  # supplement: own entries, games>=5000 by winrate, then games
            extra = []
            for aid, entry in entries.items():
                aug = aug_by_id.get(int(aid)) if aid.isdigit() else None
                if not aug or aug["hexdataId"] in used or not entry.get("games"): continue
                extra.append((aug, entry))
            extra.sort(key=lambda ae: (0 if ae[1]["games"] >= 5000 else 1,
                                       -(ae[1]["wins"] / ae[1]["games"]) if ae[1]["games"] >= 5000 else -ae[1]["games"]))
            for aug, entry in extra:
                if len(chosen) >= 3: break
                b = build_set(aug, entry, None, entry["games"], None)
                if b: chosen.append(b); used.add(aug["hexdataId"])
        dist[len(chosen)] += 1
        if chosen: sets[key] = chosen
        print(f"championSets {champ['id']} {len(chosen)}", flush=True)
    data["championSets"] = sets
    print(f"championSets distribution 3/2/1/0: {dist[3]}/{dist[2]}/{dist[1]}/{dist[0]} total {sum(dist.values())}")
    return data

if __name__ == "__main__":
    enrich_only() if "--enrich-only" in sys.argv else main()
