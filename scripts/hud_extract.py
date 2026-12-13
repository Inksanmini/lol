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
import time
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


def slot_scores(frame, x, y, icon_matrix, size=ICON):
    slot = frame[y:y + size, x:x + size]
    if slot.shape[0] != size or slot.shape[1] != size:
        return None
    if size != ICON:
        slot = cv2.resize(slot, (ICON, ICON))
    vec = slot.astype(np.float64).ravel()
    vec -= vec.mean()
    norm = np.linalg.norm(vec)
    if norm == 0:
        return None
    return icon_matrix @ (vec / norm)


def blue_name_pixels(frame, row_y, scale=1.0):
    roi = frame[max(0, row_y - int(28 * scale)):row_y - int(5 * scale),
                int(330 * scale):int(470 * scale)].astype(int)
    if roi.size == 0:
        return 0
    b, g, r = roi[:, :, 0], roi[:, :, 1], roi[:, :, 2]
    return int(((b > 120) & (b > r + 40) & (g > r + 20)).sum())


def analyse_frame(frame, ids, names, icon_matrix):
    """Return (mean_best_score, player_row_index, slots) or None."""
    # Geometry is defined at 1280x720; scale it to the frame size so
    # 1080p frames keep their extra detail instead of downscaling.
    scale = frame.shape[1] / 1280.0
    size = max(ICON, round(ICON * scale))
    rows = []
    total_best = []
    for grid_x in (GRID_X_LEFT, GRID_X_RIGHT):
     for gy in GRID_Y:
        y = round(gy * scale)
        slots = []
        for gx in grid_x:
            x = round(gx * scale)
            scores = slot_scores(frame, x, y, icon_matrix, size)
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
    blues = [blue_name_pixels(frame, round(y * scale), scale) for y in GRID_Y]
    player = int(np.argmax(blues))
    if blues[player] < 30 * scale * scale:
        player = -1
    return mean_best, player, rows, blues


def analyse_bottom(frame, ids, names, icon_matrix):
    """Scan for the bottom inventory grid (3x2) right of the ability bar.

    Grid position/scale varies by HUD settings, so scan origins/steps
    around the usual area and keep the layout with the best mean slot
    score. Returns (mean_best, slots) for the best layout.
    """
    h, w = frame.shape[:2]
    best = None
    for size in (round(w * f) for f in (0.016, 0.019, 0.022, 0.025)):
        step = size + max(2, round(w * 0.002))
        for gx in range(round(w * 0.54), round(w * 0.62), 4):
            for gy in range(round(h * 0.88), round(h * 0.94), 4):
                if gx + 2 * step + size > w or gy + step + size > h:
                    continue
                slots, scores_all = [], []
                for r in range(2):
                    for c in range(3):
                        scores = slot_scores(frame, gx + c * step,
                                             gy + r * step, icon_matrix, size)
                        if scores is None:
                            slots = None
                            break
                        order = np.argsort(scores)[::-1]
                        b, s2 = order[0], order[1]
                        slots.append({
                            "id": ids[b], "name": names[b],
                            "score": round(float(scores[b]), 3),
                            "margin": round(float(scores[b] - scores[s2]), 3),
                            "runnerUp": {"id": ids[s2], "name": names[s2],
                                         "score": round(float(scores[s2]), 3)},
                        })
                        scores_all.append(float(scores[b]))
                    if slots is None:
                        break
                if slots:
                    mean_best = float(np.mean(scores_all))
                    if best is None or mean_best > best[0]:
                        best = (mean_best, slots)
    return best


def download(video_id, cache_dir):
    out = os.path.join(cache_dir, f"{video_id}.mp4")
    if os.path.exists(out) and os.path.getsize(out) > 1_000_000:
        return out
    # 1080p: bottom-HUD icons are too small at 720p to match reliably.
    # Gentle retries: bulk parallel downloads get throttled by YouTube,
    # and stderr is kept so failures are diagnosable.
    last_err = ""
    for attempt in range(3):
        proc = subprocess.run(
            [sys.executable, "-m", "yt_dlp", "--no-warnings",
             "--retries", "5", "--fragment-retries", "5",
             "--sleep-requests", "1",
             "-f", "bv*[height<=1080]", "-o", out,
             f"https://www.youtube.com/watch?v={video_id}"],
            stdout=subprocess.DEVNULL, stderr=subprocess.PIPE, text=True)
        if proc.returncode == 0 and os.path.exists(out):
            return out
        last_err = (proc.stderr or "").strip()[-500:]
        if attempt < 2:
            time.sleep(20 * (attempt + 1))
    raise RuntimeError(f"yt-dlp download failed for {video_id}: {last_err}")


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
         "-vf", "fps=1/2,scale=1920:1080", "-q:v", "3",
         os.path.join(frame_dir, "f-%04d.jpg")],
        check=True)
    frames = sorted(os.path.join(frame_dir, f) for f in os.listdir(frame_dir)
                    if f.endswith(".jpg"))
    return duration, start, frames


def process(video_id, ids, names, icon_matrix, cache_dir, keep_video=False):
    video_path = download(video_id, cache_dir)
    duration, start, frame_paths = extract_frames(video_path, cache_dir, video_id)
    candidates = []
    bottom_best = None
    for i, path in enumerate(frame_paths):
        frame = cv2.imread(path)
        if frame is None:
            continue
        # Bottom inventory grid every ~10s; keep the best-scoring
        # layout across frames (multi-frame voting by best mean).
        if i % 5 == 0:
            bottom = analyse_bottom(frame, ids, names, icon_matrix)
            if bottom and (bottom_best is None or bottom[0] > bottom_best["meanScore"]):
                bslots = bottom[1]
                bottom_best = {
                    "timestampSec": round(start + i * 2),
                    "meanScore": round(bottom[0], 3),
                    "acceptedSlots": sum(
                        1 for sl in bslots
                        if sl["score"] >= ACCEPT_SCORE
                        and sl["margin"] >= ACCEPT_MARGIN),
                    "slots": bslots,
                }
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
            "timestampSec": round(start + i * 2),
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
            "bottomBest": bottom_best,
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
