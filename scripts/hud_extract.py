#!/usr/bin/env python3
"""
HUD scoreboard build extractor for HEX.GG.

YouTube RSS only exposes title/description, so a real 6-item build can
only be read from the video itself. This script:
  1. downloads the 720p video-only stream (no audio) with yt-dlp,
  2. extracts frames from the later part of the video,
  3. finds scoreboard frames by template-matching item icons against
     the known 1280x720 scoreboard item grid,
  4. identifies the player's row by the blue player name,
  5. reports the 6 item slots with match scores.

A slot is only accepted when its best match is strong (>= 0.70) and
clearly ahead of the runner-up (>= 0.15 margin). Anything else is
reported as unverified -- never guessed. A build is only usable when
all 6 slots meet this bar; weird / blurry / ambiguous videos are
ignored or rejected from the YouTube feed data, never padded.

Usage:
  python3 scripts/hud_extract.py VIDEO_ID [VIDEO_ID ...] \
      --bootstrap public/data/bootstrap.json --cache-dir /tmp/hud-cache

Requires: yt-dlp, ffmpeg, opencv-python-headless, pillow (pip).
"""
import argparse
import json
import os
import subprocess
import sys
import urllib.request

import cv2
import numpy as np

# 1280x720 scoreboard geometry (default HUD scale).
GRID_X_LEFT = [308, 331, 354, 377, 400, 422]
GRID_X_RIGHT = [835, 858, 881, 904, 926, 949]
GRID_X = GRID_X_LEFT
GRID_Y = [224, 275, 325, 376, 426]
ICON = 22
ACCEPT_SCORE = 0.70
ACCEPT_MARGIN = 0.15


def load_icons(bootstrap_path, cache_dir):
    with open(bootstrap_path, encoding="utf-8") as fh:
        data = json.load(fh)
    items = data["items"]
    icon_dir = os.path.join(cache_dir, "item-icons")
    os.makedirs(icon_dir, exist_ok=True)
    ids, names, vecs = [], [], []
    for iid, it in items.items():
        path = os.path.join(icon_dir, f"{iid}.png")
        if not os.path.exists(path):
            try:
                urllib.request.urlretrieve(it["icon"], path)
            except Exception:
                continue
        img = cv2.imread(path)
        if img is None:
            continue
        small = cv2.resize(img, (ICON, ICON)).astype(np.float64).ravel()
        small -= small.mean()
        norm = np.linalg.norm(small)
        if norm == 0:
            continue
        ids.append(iid)
        names.append(it["name"])
        vecs.append(small / norm)
    return ids, names, np.stack(vecs)


def slot_scores(frame, x, y, icon_matrix):
    slot = frame[y:y + ICON, x:x + ICON]
    if slot.shape[0] != ICON or slot.shape[1] != ICON:
        return None
    vec = slot.astype(np.float64).ravel()
    vec -= vec.mean()
    norm = np.linalg.norm(vec)
    if norm == 0:
        return None
    return icon_matrix @ (vec / norm)


def blue_name_pixels(frame, row_y):
    roi = frame[max(0, row_y - 28):row_y - 5, 330:470].astype(int)
    if roi.size == 0:
        return 0
    b, g, r = roi[:, :, 0], roi[:, :, 1], roi[:, :, 2]
    return int(((b > 120) & (b > r + 40) & (g > r + 20)).sum())


def analyse_frame(frame, ids, names, icon_matrix):
    """Return (mean_best_score, player_row_index, slots) or None."""
    if frame.shape[1] != 1280 or frame.shape[0] != 720:
        frame = cv2.resize(frame, (1280, 720))
    rows = []
    total_best = []
    for grid_x in (GRID_X_LEFT, GRID_X_RIGHT):
     for y in GRID_Y:
        slots = []
        for x in grid_x:
            scores = slot_scores(frame, x, y, icon_matrix)
            if scores is None:
                return None
            order = np.argsort(scores)[::-1]
            best, second = order[0], order[1]
            slots.append({
                "id": ids[best],
                "name": names[best],
                "score": round(float(scores[best]), 3),
                "margin": round(float(scores[best] - scores[second]), 3),
                "runnerUp": {"id": ids[second], "name": names[second],
                             "score": round(float(scores[second]), 3)},
            })
            total_best.append(float(scores[best]))
        rows.append(slots)
    mean_best = float(np.mean(total_best))
    # Player row: blue name text. Require a clear winner.
    blues = [blue_name_pixels(frame, y) for y in GRID_Y]
    player = int(np.argmax(blues))
    if blues[player] < 30:
        player = -1
    return mean_best, player, rows, blues


def download(video_id, cache_dir):
    out = os.path.join(cache_dir, f"{video_id}.mp4")
    if os.path.exists(out) and os.path.getsize(out) > 1_000_000:
        return out
    subprocess.run(
        [sys.executable, "-m", "yt_dlp", "--no-warnings",
         "-f", "bv*[height<=720]", "-o", out,
         f"https://www.youtube.com/watch?v={video_id}"],
        check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    return out


def extract_frames(video_path, cache_dir, video_id):
    probe = subprocess.run(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration",
         "-of", "csv=p=0", video_path],
        capture_output=True, text=True, check=True)
    duration = float(probe.stdout.strip())
    frame_dir = os.path.join(cache_dir, f"{video_id}-frames")
    os.makedirs(frame_dir, exist_ok=True)
    start = duration * 0.35
    subprocess.run(
        ["ffmpeg", "-y", "-v", "error", "-ss", str(start), "-i", video_path,
         "-vf", "fps=1/5,scale=1280:720", "-q:v", "3",
         os.path.join(frame_dir, "f-%04d.jpg")],
        check=True)
    frames = sorted(os.path.join(frame_dir, f) for f in os.listdir(frame_dir)
                    if f.endswith(".jpg"))
    return duration, start, frames


def process(video_id, ids, names, icon_matrix, cache_dir, keep_video=False):
    video_path = download(video_id, cache_dir)
    duration, start, frame_paths = extract_frames(video_path, cache_dir, video_id)
    candidates = []
    for i, path in enumerate(frame_paths):
        frame = cv2.imread(path)
        if frame is None:
            continue
        result = analyse_frame(frame, ids, names, icon_matrix)
        if result is None:
            continue
        mean_best, player, rows, blues = result
        # Real scoreboards score ~0.78-0.83 mean; gameplay false
        # positives scored 0.55-0.64 in testing, so require 0.72.
        if mean_best < 0.72:
            continue
        # Player may be on either team; blue-name detection only
        # covers the left team, so report every row and let the
        # caller pick the row matching the champion / KDA.
        def accepted_count(row):
            return sum(1 for s in row if s["score"] >= ACCEPT_SCORE
                       and s["margin"] >= ACCEPT_MARGIN)
        best_row = max(range(len(rows)), key=lambda i: accepted_count(rows[i]))
        slots = rows[best_row]
        accepted = [s for s in slots
                    if s["score"] >= ACCEPT_SCORE and s["margin"] >= ACCEPT_MARGIN]
        candidates.append({
            "timestampSec": round(start + i * 5),
            "meanScoreboardScore": round(mean_best, 3),
            "playerRow": player,
            "blueNamePixels": blues[player] if player >= 0 else 0,
            "bestRow": best_row,
            "rows": rows,
            "acceptedSlots": len(accepted),
            "slots": slots,
        })
    if not keep_video:
        try:
            os.remove(video_path)
        except OSError:
            pass
    # Best candidate: most accepted slots, then latest timestamp
    # (late game = final build), then highest mean score.
    candidates.sort(key=lambda c: (c["acceptedSlots"], c["timestampSec"],
                                   c["meanScoreboardScore"]), reverse=True)
    return {"videoId": video_id, "durationSec": round(duration),
            "scoreboardFrames": len(candidates),
            "best": candidates[0] if candidates else None,
            "allCandidates": candidates[:5]}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("video_ids", nargs="+")
    ap.add_argument("--bootstrap", default="public/data/bootstrap.json")
    ap.add_argument("--cache-dir", default="/tmp/hexgg-hud-cache")
    ap.add_argument("--keep-video", action="store_true")
    args = ap.parse_args()
    os.makedirs(args.cache_dir, exist_ok=True)
    ids, names, icon_matrix = load_icons(args.bootstrap, args.cache_dir)
    results = []
    for vid in args.video_ids:
        try:
            res = process(vid, ids, names, icon_matrix, args.cache_dir,
                          keep_video=args.keep_video)
        except Exception as exc:  # keep going; report failure honestly
            res = {"videoId": vid, "error": str(exc)}
        results.append(res)
        print(json.dumps(res, ensure_ascii=False), flush=True)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
