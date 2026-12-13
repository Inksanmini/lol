#!/usr/bin/env python3
"""OCR evidence for HEX.GG builds: read item/augment names off frames.

Shop tooltips and augment-choice screens show names as large text;
OCR (RapidOCR, Chinese) reads them directly. This is evidence only:
a name counts when OCR text matches a known item/augment name
(traditional or simplified) with confidence >= 0.7. Nothing guessed.

Usage:
  python3 scripts/hud_ocr.py VIDEO_ID --bootstrap public/data/bootstrap.json
Requires: yt-dlp, ffmpeg, rapidocr-onnxruntime.
"""
import argparse
import json
import os
import subprocess
import sys
import tempfile

try:
    from opencc import OpenCC
    _cc = OpenCC("t2s")
    def to_simplified(text):
        return _cc.convert(text)
except Exception:
    def to_simplified(text):
        return text


def load_names(bootstrap_path):
    with open(bootstrap_path, encoding="utf-8") as fh:
        data = json.load(fh)
    out = {}
    for kind in ("items", "augments"):
        xs = data[kind]
        if isinstance(xs, dict):
            xs = list(xs.values())
        for x in xs:
            name = x.get("name")
            if name and len(name) >= 3:
                out[name] = (kind[:-1], x.get("id"))
                out[to_simplified(name)] = (kind[:-1], x.get("id"))
    return out


def ocr_video(video_id, names, every_sec=30):
    from rapidocr_onnxruntime import RapidOCR
    engine = RapidOCR()
    with tempfile.TemporaryDirectory() as tmp:
        video = os.path.join(tmp, "v.mp4")
        subprocess.run(
            [sys.executable, "-m", "yt_dlp", "--no-warnings", "--retries", "5",
             "-f", "bv*[height<=1080]", "-o", video,
             f"https://www.youtube.com/watch?v={video_id}"],
            check=True, stdout=subprocess.DEVNULL, stderr=subprocess.PIPE,
            text=True)
        subprocess.run(
            ["ffmpeg", "-y", "-v", "error", "-i", video,
             "-vf", f"fps=1/{every_sec},scale=1920:1080", "-q:v", "3",
             os.path.join(tmp, "f-%04d.jpg")], check=True)
        mentions = {}
        for i, fname in enumerate(sorted(os.listdir(tmp))):
            if not fname.endswith(".jpg"):
                continue
            result, _ = engine(os.path.join(tmp, fname))
            for _box, text, conf in result or []:
                if conf < 0.7:
                    continue
                for name, (kind, nid) in names.items():
                    if name in text:
                        key = (kind, nid)
                        if key not in mentions or conf > mentions[key]["conf"]:
                            mentions[key] = {
                                "kind": kind, "id": nid, "name": name,
                                "timestampSec": i * every_sec,
                                "conf": round(float(conf), 3),
                                "ocrText": text,
                            }
        return sorted(mentions.values(),
                      key=lambda m: (m["kind"], -m["conf"]))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("video_ids", nargs="+")
    ap.add_argument("--bootstrap", default="public/data/bootstrap.json")
    ap.add_argument("--every-sec", type=int, default=30)
    args = ap.parse_args()
    names = load_names(args.bootstrap)
    for vid in args.video_ids:
        try:
            res = {"videoId": vid,
                   "mentions": ocr_video(vid, names, args.every_sec)}
        except Exception as exc:
            res = {"videoId": vid, "error": str(exc)[-300:]}
        print(json.dumps(res, ensure_ascii=False), flush=True)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
