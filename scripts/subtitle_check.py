#!/usr/bin/env python3
"""Subtitle verification cross-check for HUD builds.

If a video has subtitles / automatic captions, download them and match
known item + augment names (Traditional and Simplified) against the
caption text with timestamps. Mentions are evidence only: they can
confirm augments and cross-check HUD items, never invent a build.

Usage: subtitle_check.py <videoId> [<videoId> ...]
Output: one JSON object per video:
  {videoId, hasSubtitles, lang, mentions: [{kind,id,name,timestampSec,text}]}
"""
import json, re, subprocess, sys, tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
LANGS = "zh-Hant,zh-TW,zh-Hans,zh-CN,zh,en"


def load_names():
    boot = json.loads((ROOT / "public/data/bootstrap.json").read_text())
    names = []
    for it in boot.get("items", {}).values() if isinstance(boot.get("items"), dict) else boot.get("items", []):
        if len(it.get("name", "")) >= 3:
            names.append(("item", it["id"], it["name"]))
    for a in boot.get("augments", []):
        if len(a.get("name", "")) >= 3:
            names.append(("augment", a["id"], a["name"]))
    try:
        from opencc import OpenCC
        cc = OpenCC("t2s")
        extra = [(k, i, cc.convert(n)) for k, i, n in names]
        names += [e for e in extra if e[2] not in {n for _, _, n in names}]
    except Exception:
        pass
    return names


def fetch_captions(video_id, tmp):
    out = str(Path(tmp) / "%(id)s.%(ext)s")
    proc = subprocess.run(
        [sys.executable, "-m", "yt_dlp", "--no-warnings", "--no-download",
         "--write-subs", "--write-auto-subs", "--sub-langs", LANGS,
         "--sub-format", "vtt", "-o", out,
         f"https://www.youtube.com/watch?v={video_id}"],
        capture_output=True, text=True, timeout=120)
    files = sorted(Path(tmp).glob(f"{video_id}*.vtt"))
    return files


def parse_vtt(path):
    cues = []
    text = path.read_text(errors="ignore")
    for block in re.split(r"\n\n+", text):
        m = re.search(r"(\d+):(\d+):(\d+)[.,](\d+)\s*-->", block)
        if not m:
            continue
        start = int(m.group(1)) * 3600 + int(m.group(2)) * 60 + int(m.group(3))
        lines = [l for l in block.splitlines() if "-->" not in l and l.strip()
                 and not l.strip().isdigit() and l.strip() != "WEBVTT"]
        cue = re.sub(r"<[^>]+>", "", " ".join(lines)).strip()
        if cue:
            cues.append((start, cue))
    return cues


def check(video_id, names):
    with tempfile.TemporaryDirectory() as tmp:
        files = fetch_captions(video_id, tmp)
        if not files:
            return {"videoId": video_id, "hasSubtitles": False, "mentions": []}
        # Prefer manual zh subs over auto/en by filename order.
        files.sort(key=lambda f: (".en." in f.name, f.name))
        cues = parse_vtt(files[0])
        mentions, seen = [], set()
        for start, cue in cues:
            for kind, nid, name in names:
                if name in cue and (nid, start // 30) not in seen:
                    seen.add((nid, start // 30))
                    mentions.append({"kind": kind, "id": nid, "name": name,
                                     "timestampSec": start, "text": cue[:120]})
        return {"videoId": video_id, "hasSubtitles": True,
                "file": files[0].name, "cues": len(cues), "mentions": mentions}


def main():
    names = load_names()
    for vid in sys.argv[1:]:
        try:
            print(json.dumps(check(vid, names), ensure_ascii=False))
        except Exception as e:
            print(json.dumps({"videoId": vid, "hasSubtitles": False,
                              "error": str(e)[:200], "mentions": []},
                             ensure_ascii=False))


if __name__ == "__main__":
    main()
