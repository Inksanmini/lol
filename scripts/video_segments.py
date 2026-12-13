#!/usr/bin/env python3
"""Split compilation videos into per-champion segments via YouTube chapters.

One video often covers 2-4 champions (e.g. 蟲蟲小祥 5場AD特輯). Chapters
like "鏡爪｜彈跳蜜蜂＋升級無盡之刃" give segment start/end + champion.
Output: public/data/video-segments.json {videoId: [{start,end,label,championId}]}
Only segments whose label starts with a known champion name are kept.
"""
import json, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent

def chapters(vid):
    try:
        out = subprocess.run(
            [sys.executable, "-m", "yt_dlp", "--no-warnings", "--no-download",
             "--print", "%(chapters)j", f"https://www.youtube.com/watch?v={vid}"],
            capture_output=True, text=True, timeout=60)
        chs = json.loads(out.stdout.strip() or "null") or []
        if chs:
            return chs
        raise ValueError("empty")
    except Exception:
        return []

def chapters_retry(vid):
    for _ in range(3):
        chs = chapters(vid)
        if chs:
            return chs
    return []

def main():
    boot = json.loads((ROOT / "public/data/bootstrap.json").read_text())
    champ_by_name = {c["name"]: c["id"] for c in boot["champions"]}
    # simplified aliases seen in chapter labels
    champ_by_name.update({"杰斯": "Jayce", "剑圣": "MasterYi", "女枪": "MissFortune",
                          "狗头": "Nasus", "小火龙": "Smolder", "亚索": "Yasuo"})
    feed = boot.get("channelFeed", [])
    result = {}
    with ThreadPoolExecutor(max_workers=4) as ex:
        for v, chs in zip(feed, ex.map(chapters_retry, [v["videoId"] for v in feed])):
            segs = []
            for ch in chs:
                label = (ch.get("title") or "").strip()
                head = label.split("｜")[0].split("|")[0].split(" ")[0].strip()
                cid = champ_by_name.get(head)
                if cid:
                    segs.append({"start": ch.get("start_time"), "end": ch.get("end_time"),
                                 "label": label, "championId": cid})
            # only keep true compilations: 2+ champion segments
            if len({s["championId"] for s in segs}) >= 2:
                result[v["videoId"]] = segs
    out = {"generatedFrom": "youtube-chapters", "videos": result}
    (ROOT / "public/data/video-segments.json").write_text(
        json.dumps(out, ensure_ascii=False, indent=2))
    print(f"compilation videos with champion segments: {len(result)}")
    for vid, segs in list(result.items())[:10]:
        print(vid, [(s["championId"], s["start"], s["end"]) for s in segs])

if __name__ == "__main__":
    main()
