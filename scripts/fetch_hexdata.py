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
    data = {"source": "Hexdata", "sourceUrl": BASE + "/augments", "patch": patch,
            "dataDate": date, "fetchedAt": time.strftime("%Y-%m-%d"), "augments": augments}
    with open(OUT, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, separators=(",", ":"))
    print(f"Wrote {len(augments)} augments patch={patch} date={date} -> {OUT}")

if __name__ == "__main__":
    main()
