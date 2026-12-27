#!/usr/bin/env python3
"""
HUD scoreboard / bottom-inventory build extractor for HEX.GG.

YouTube RSS only exposes title/description, so a real 6-item build can
only be read from the video itself. This script:
  1. downloads the <=1080p video-only stream (no audio) with yt-dlp,
  2. extracts frames from the later part of the video at native
     resolution (capped at 1080p tall, never upscaled),
  3. finds scoreboard frames by template-matching item icons against
     the known 1280x720 scoreboard item grid (geometry scaled to the
     frame; templates are resized to the slot, slots are never
     upscaled to template size),
  4. scans the bottom inventory grid (3x2) right of the ability bar,
  5. picks ONE anchor (best scoreboard or bottom candidate), then
     requires multi-frame consensus inside a <=15s window around it
     before any slot is reported as recognised in the artifact.

Open-set recognition (never guess):
  * Positive library = bootstrap items.
  * EXTRA_ICON_IDS = evolved / all-mode items missing from bootstrap
    (e.g. 3042 Muramana, 3040 Seraph's Embrace, 3121 Fimbulwinter).
    A winning extra is reported with inLibrary=false / unlisted=true
    so the caller decides whether to sync it into the library; it is
    a recognised candidate, not silently dropped or renamed to the
    nearest bootstrap item.
  * Negative classes = empty slot (synthetic dark-slot template plus
    a low-mean/low-variance test), Poro biscuit (2010), control ward
    (2055), trinkets (3340/3364), corrupting potion (2033) and
    Poro-Snax (2052). If the top hit is a negative class the slot is
    id=null with a reason -- never the nearest real item.
  * Colour verification: HSV hue-histogram similarity between slot
    and template. A template score that passes while hue similarity
    is very low (e.g. a red slot matching a grey/blue armour icon by
    shape) is rejected with reason "hue_mismatch".
  * The bottom-right stack-number corner and the outer border are
    masked out of BOTH slot crops and templates, consistently, so
    stack counts / slot frames cannot drive or break a match.
  * Low-saturation (grey: death screen / heavy desaturation) frames
    are skipped and counted; cooldown/death tinting must not be read
    as item identity.

Identity fingerprint:
  The passive+Q/W/E/R ability-bar region (approx. relative coords for
  the default 16:9 HUD, see SKILL_* below) is reduced to a normalised
  downscaled vector + perceptual hash per frame. Inside the anchor
  window every frame must stay consistent with the anchor frame; an
  abrupt change (spectator/replay camera switch to another player)
  splits the window -- only the contiguous segment containing the
  anchor is used for consensus. Limits, honestly: HUD scale/position
  settings move this region, cooldown sweeps / level pips / form
  swaps (Jayce, Nidalee, ...) change it, and replay/spectator HUDs
  differ from player HUDs. The fingerprint proves "same ability-bar
  appearance", NOT champion identity. With --spell-icons-dir
  (files <Champ>_P.png, <Champ>_Q.png, ... _W/_E/_R) the five cells
  are additionally matched against spell-icon templates and the best
  champion is named when the match is strong enough; cell geometry
  is approximate, so treat that name as evidence, not proof.

Acceptance bar (unchanged in spirit): a slot occurrence counts only
when score >= 0.70, margin over runner-up >= 0.15, hue check passes
and the winner is not a negative class. Consensus: the same item_id
must be accepted in >= 2 frames and in at least half of the frames
seen in the anchor segment, else the artifact slot is null.

Usage:
  python3 scripts/hud_extract.py VIDEO_ID [VIDEO_ID ...] \
      --bootstrap public/data/bootstrap.json --cache-dir /tmp/hud-cache \
      [--artifact-out /tmp/artifact.json] [--spell-icons-dir DIR] \
      [--anchor-window-sec 15]

Stdout: one JSON object per video (previous fields kept, new fields
added). --artifact-out writes the deterministic consensus artifact
({videoId, anchor_ts, identity_method, identity_consistency, slots,
thresholds, library, skipped_grey_frames, ...}); with several videos
it writes a list of such artifacts.

Requires: yt-dlp, ffmpeg, opencv-python-headless, pillow (pip).
"""
import argparse
import json
import math
import os
import re
import subprocess
import sys
import time
import urllib.request
from collections import Counter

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
SCOREBOARD_MEAN_MIN = 0.72
# Hue-histogram intersection below this (both slot and template
# saturated enough to judge) rejects an otherwise passing match.
HUE_MIN_SIMILARITY = 0.22
# Whole-frame mean HSV saturation below this = grey/death frame.
GREY_SATURATION_MEAN_MAX = 35.0
# Skill-fingerprint cosine to the anchor below this = identity change.
IDENTITY_MIN_COSINE = 0.55
ANCHOR_WINDOW_MAX_SEC = 15.0
# Matching resolution cap: slots larger than this (bottom grid at
# 1080p) are downscaled to it for matching -- 33px is the 1080p
# scoreboard slot size and keeps template matmuls bounded. Smaller
# slots are matched at native size (templates downscale to them).
MATCH_MAX_SIZE = 33
# HUD geometry below assumes a 16:9 landscape frame. Portrait shorts
# (gameplay band + blurred bars) would otherwise match templates
# against blur and invent a build, so they are refused honestly.
ASPECT_MIN, ASPECT_MAX = 1.5, 1.9

# Ability bar (passive + Q/W/E/R), relative coords, default 16:9 HUD.
# Approximate by design -- see module docstring limits.
SKILL_X0, SKILL_X1 = 0.398, 0.548
SKILL_Y0, SKILL_Y1 = 0.888, 0.982

# Evolved / all-mode items that can appear in a slot but are absent
# from bootstrap. Only IDs we are confident about; names are labels,
# the icon itself is fetched by ID from Data Dragon. Hydras are listed
# too so they are guaranteed present even if bootstrap drops them
# (when bootstrap already has an ID it stays a bootstrap entry).
EXTRA_ICON_IDS = {
    "3042": "Muramana （魔切/進化劍）",
    "3040": "Seraph's Embrace （熾天使/進化大天使）",
    "3121": "Fimbulwinter （進化凜冬）",
    "3041": "Mejai's Soulstealer （殺人書）",
    "3026": "Guardian Angel （守護天使）",
    "3074": "Ravenous Hydra （狂怒九頭蛇）",
    "3748": "Titanic Hydra （泰坦九頭蛇）",
    "6698": "Profane Hydra （瀆神九頭蛇）",
}

# Known non-build slot occupants. A top hit here => id null + reason.
NEGATIVE_ICON_IDS = {
    "2010": "Total Biscuit of Everlasting Will （餅乾）",
    "2055": "Control Ward （真眼）",
    "3340": "Stealth Ward （飾品眼）",
    "3364": "Oracle Lens （掃描）",
    "2033": "Corrupting Potion （腐敗藥水）",
    "2052": "Poro-Snax （魄羅餅）",
}


# ---------------------------------------------------------------- mask
_MASK_CACHE = {}


def mask_pixels(size):
    """Boolean (size,size) keep-mask: drop outer border + the
    bottom-right stack-number corner. Applied identically to slot
    crops and templates at whatever size is being matched."""
    if size in _MASK_CACHE:
        return _MASK_CACHE[size]
    keep = np.ones((size, size), dtype=bool)
    # Calibrated on cached gameplay frames: a heavier mask inflates
    # spurious correlations (smaller effective template); this size
    # still removes the slot frame + stack digits (see regression).
    border = max(1, round(size * 0.05))
    keep[:border, :] = keep[-border:, :] = False
    keep[:, :border] = keep[:, -border:] = False
    corner_w = max(2, math.ceil(size * 0.32))
    corner_h = max(2, math.ceil(size * 0.28))
    keep[size - corner_h:, size - corner_w:] = False
    _MASK_CACHE[size] = keep
    return keep


def masked_vec(img):
    """Mean-centred unit vector of the masked pixels of a square
    BGR image, or None for a (near-)uniform crop."""
    size = img.shape[0]
    keep = mask_pixels(size)
    vec = img[keep].astype(np.float64).ravel()
    vec -= vec.mean()
    norm = np.linalg.norm(vec)
    if norm < 1e-6:
        return None
    return vec / norm


def hue_histogram(img):
    """Normalised 18-bin hue histogram over saturated masked pixels,
    or None when too few pixels are saturated to judge colour
    (grey icons, grey frames -- colour check is then skipped)."""
    size = img.shape[0]
    keep = mask_pixels(size)
    hsv = cv2.cvtColor(img, cv2.COLOR_BGR2HSV)
    sel = keep & (hsv[:, :, 1] > 60) & (hsv[:, :, 2] > 40)
    if int(sel.sum()) < max(8, 0.08 * int(keep.sum())):
        return None
    hist = np.bincount((hsv[:, :, 0][sel] // 10).astype(int),
                       minlength=18).astype(np.float64)
    total = hist.sum()
    return hist / total if total else None


def hue_similarity(hist_a, hist_b):
    """Histogram intersection in [0,1]; None if either is unjudgeable."""
    if hist_a is None or hist_b is None:
        return None
    return float(np.minimum(hist_a, hist_b).sum())


# ------------------------------------------------------------- library
def _empty_slot_template(size=64):
    """Synthetic empty-slot texture: dark blue-grey with a soft
    diagonal falloff (a flat colour would have no matchable vector;
    the explicit low-mean/low-std test in match_slot_crop is the
    primary empty detector, this template is the open-set rival)."""
    yy, xx = np.mgrid[0:size, 0:size].astype(np.float64)
    base = 34.0 - 14.0 * (xx + yy) / (2 * size)
    img = np.stack([base + 6, base + 2, base - 2], axis=2)  # B,G,R
    return np.clip(img, 0, 255).astype(np.uint8)


def _fetch_icon(iid, version, icon_dir):
    """Data Dragon icon by ID, cached. Returns BGR image or None."""
    path = os.path.join(icon_dir, f"{iid}.png")
    for attempt in range(2):
        if not os.path.exists(path):
            url = ("https://ddragon.leagueoflegends.com/cdn/"
                   f"{version}/img/item/{iid}.png")
            try:
                req = urllib.request.Request(
                    url, headers={"User-Agent": "hextec-hud-extract"})
                with urllib.request.urlopen(req, timeout=15) as resp, \
                        open(path, "wb") as fh:
                    fh.write(resp.read())
            except Exception:
                return None
        img = cv2.imread(path)
        if img is not None:
            return img
        try:
            os.remove(path)  # corrupt cache entry; refetch once
        except OSError:
            return None
    return None


class Library:
    """Positive (bootstrap) + extra (unlisted) + negative templates.

    Template matrices are built per slot size and cached: matching
    downscales templates to a small slot instead of upscaling the
    slot, and upscales templates for large (1080p) slots as before.
    """

    def __init__(self, entries, metadata):
        self.entries = entries          # dicts: id,name,kind,inLibrary,img,hue
        self.metadata = metadata
        self.non_negative = np.array(
            [e["kind"] != "negative" for e in entries])
        self._matrices = {}

    def matrix_for(self, size):
        if size not in self._matrices:
            vecs = []
            for e in self.entries:
                resized = cv2.resize(e["img"], (size, size),
                                     interpolation=cv2.INTER_AREA
                                     if size < e["img"].shape[1]
                                     else cv2.INTER_LINEAR)
                vec = masked_vec(resized)
                vecs.append(vec if vec is not None
                            else np.zeros(int(mask_pixels(size).sum()) * 3))
            self._matrices[size] = np.stack(vecs)
        return self._matrices[size]


def load_library(bootstrap_path, cache_dir):
    with open(bootstrap_path, encoding="utf-8") as fh:
        data = json.load(fh)
    items = data["items"]
    # Data Dragon version from the bootstrap icon URL pattern.
    version = str(data.get("version") or "")
    for it in items.values():
        m = re.search(r"/cdn/([^/]+)/img/item/", it.get("icon", ""))
        if m:
            version = m.group(1)
            break
    icon_dir = os.path.join(cache_dir, "item-icons")
    os.makedirs(icon_dir, exist_ok=True)
    entries, failed = [], []

    def add(iid, name, kind, img):
        entries.append({
            "id": str(iid), "name": name, "kind": kind,
            "inLibrary": kind == "bootstrap", "img": img,
            "hue": hue_histogram(cv2.resize(img, (64, 64))),
        })

    for iid, it in items.items():
        img = _fetch_icon(str(iid), version, icon_dir)
        if img is None:
            # Fall back to the exact bootstrap URL once.
            try:
                urllib.request.urlretrieve(
                    it["icon"], os.path.join(icon_dir, f"{iid}.png"))
                img = cv2.imread(os.path.join(icon_dir, f"{iid}.png"))
            except Exception:
                img = None
        if img is None:
            failed.append(str(iid))
            continue
        add(iid, it["name"], "bootstrap", img)

    present = {e["id"] for e in entries}
    for iid, name in EXTRA_ICON_IDS.items():
        if iid in present:
            continue  # already bootstrap (e.g. Hydras): ensured present
        img = _fetch_icon(iid, version, icon_dir)
        if img is None:
            failed.append(iid)
            continue
        add(iid, name, "extra", img)
        present.add(iid)
    for iid, name in NEGATIVE_ICON_IDS.items():
        if iid in present:
            continue
        img = _fetch_icon(iid, version, icon_dir)
        if img is None:
            failed.append(iid)
            continue
        add(iid, name, "negative", img)
        present.add(iid)
    add("empty", "Empty slot （空格）", "negative", _empty_slot_template())

    metadata = {
        "positive": sum(1 for e in entries if e["kind"] == "bootstrap"),
        "extra": sum(1 for e in entries if e["kind"] == "extra"),
        "negative": sum(1 for e in entries if e["kind"] == "negative"),
        "extraIds": [e["id"] for e in entries if e["kind"] == "extra"],
        "negativeIds": [e["id"] for e in entries if e["kind"] == "negative"],
        "failed": failed,
        "dataDragonVersion": version,
    }
    return Library(entries, metadata)


def load_icons(bootstrap_path, cache_dir):
    """Back-compat wrapper: (ids, names, 22px matrix) over the whole
    open-set library. Prefer load_library() in new code."""
    lib = load_library(bootstrap_path, cache_dir)
    return ([e["id"] for e in lib.entries],
            [e["name"] for e in lib.entries],
            lib.matrix_for(ICON))


# ------------------------------------------------------------ matching
def match_slot_crop(crop, library, check_hue=True):
    """Match one square slot crop against the open-set library.

    Returns a slot dict. `id` is the candidate (None when the winner
    is a negative class / empty); `item_id` is set only when the
    occurrence is accepted (score+margin+hue, non-negative)."""
    if crop.shape[0] > MATCH_MAX_SIZE:
        crop = cv2.resize(crop, (MATCH_MAX_SIZE, MATCH_MAX_SIZE),
                          interpolation=cv2.INTER_AREA)
    size = crop.shape[0]
    keep = mask_pixels(size)
    masked = crop[keep].astype(np.float64)
    slot_mean, slot_std = float(masked.mean()), float(masked.std())
    # Empty slots are dark and near-uniform; real icons are neither
    # (darkest bootstrap icon mean ~48, lowest std ~43 at 22px).
    looks_empty = slot_mean < 42 and slot_std < 20
    vec = masked_vec(crop)
    if vec is None:
        return {"id": None, "item_id": None, "name": "Empty slot （空格）",
                "score": 0.0, "margin": 0.0, "runnerUp": None,
                "kind": "negative", "inLibrary": False, "unlisted": False,
                "detectionScore": 0.0,
                "hueSimilarity": None, "accepted": False,
                "reason": "empty_slot"}
    scores = library.matrix_for(size) @ vec
    # Detection means (scoreboard/layout search) must not be inflated
    # by empty/negative templates matching dark gameplay areas, so
    # they use the best NON-negative score. Slot score stays the
    # winner's own score.
    detection = float(scores[library.non_negative].max())
    order = np.argsort(scores)[::-1]
    best, second = int(order[0]), int(order[1])
    entry, runner = library.entries[best], library.entries[second]
    score = float(scores[best])
    margin = float(scores[best] - scores[second])
    hue_sim = (hue_similarity(hue_histogram(crop), entry["hue"])
               if check_hue else None)
    slot = {
        "id": entry["id"], "item_id": None, "name": entry["name"],
        "score": round(score, 3), "margin": round(margin, 3),
        "runnerUp": {"id": runner["id"], "name": runner["name"],
                     "score": round(float(scores[second]), 3),
                     "kind": runner["kind"],
                     "inLibrary": runner["inLibrary"]},
        "kind": entry["kind"], "inLibrary": entry["inLibrary"],
        "unlisted": entry["kind"] == "extra",
        "detectionScore": round(detection, 3),
        "hueSimilarity": (round(hue_sim, 3) if hue_sim is not None else None),
        "accepted": False, "reason": None,
    }
    if looks_empty or entry["id"] == "empty":
        slot.update(id=None, candidateId=entry["id"], kind="negative",
                    inLibrary=False, unlisted=False, reason="empty_slot")
    elif entry["kind"] == "negative":
        slot.update(id=None, candidateId=entry["id"],
                    reason=f"negative_class:{entry['id']}")
    elif score < ACCEPT_SCORE:
        slot["reason"] = "low_score"
    elif margin < ACCEPT_MARGIN:
        slot["reason"] = "low_margin"
    elif hue_sim is not None and hue_sim < HUE_MIN_SIMILARITY:
        slot["reason"] = "hue_mismatch"
    else:
        slot.update(item_id=entry["id"], accepted=True)
    return slot


def match_slot(frame, x, y, library, size):
    crop = frame[y:y + size, x:x + size]
    if crop.shape[0] != size or crop.shape[1] != size:
        return None
    return match_slot_crop(crop, library)


def slot_scores(frame, x, y, library, size=ICON):
    """Raw score vector (back-compat helper)."""
    crop = frame[y:y + size, x:x + size]
    if crop.shape[0] != size or crop.shape[1] != size:
        return None
    vec = masked_vec(crop)
    return None if vec is None else library.matrix_for(size) @ vec


def blue_name_pixels(frame, row_y, scale=1.0):
    roi = frame[max(0, row_y - int(28 * scale)):row_y - int(5 * scale),
                int(330 * scale):int(470 * scale)].astype(int)
    if roi.size == 0:
        return 0
    b, g, r = roi[:, :, 0], roi[:, :, 1], roi[:, :, 2]
    return int(((b > 120) & (b > r + 40) & (g > r + 20)).sum())


def analyse_frame(frame, library):
    """Return (mean_best_score, player_row_index, rows, blues) or None."""
    if not supported_aspect(frame):
        return None
    # Geometry is defined at 1280x720; scale it to the frame. Low-res
    # frames get smaller slots and templates are downscaled to fit --
    # the slot is never upscaled to 22px.
    scale = frame.shape[1] / 1280.0
    size = max(10, round(ICON * scale))
    rows, total_best = [], []
    for grid_x in (GRID_X_LEFT, GRID_X_RIGHT):
        for gy in GRID_Y:
            y = round(gy * scale)
            slots = []
            for gx in grid_x:
                slot = match_slot(frame, round(gx * scale), y, library, size)
                if slot is None:
                    return None
                slots.append(slot)
                total_best.append(slot["detectionScore"])
            rows.append(slots)
    mean_best = float(np.mean(total_best))
    blues = [blue_name_pixels(frame, round(y * scale), scale) for y in GRID_Y]
    player = int(np.argmax(blues))
    if blues[player] < 30 * scale * scale:
        player = -1
    return mean_best, player, rows, blues


def _bottom_slots(frame, library, gx, gy, size, step, check_hue):
    slots = []
    for r in range(2):
        for c in range(3):
            crop = frame[gy + r * step:gy + r * step + size,
                         gx + c * step:gx + c * step + size]
            if crop.shape[0] != size or crop.shape[1] != size:
                return None
            slots.append(match_slot_crop(crop, library, check_hue=check_hue))
    return slots


def analyse_bottom(frame, library, layout=None):
    """Bottom inventory grid (3x2) right of the ability bar.

    Without `layout`, scan origins/steps around the usual area and
    keep the layout with the best mean slot score (hue check only on
    the winning layout, for speed). With `layout`, re-evaluate that
    exact grid -- used for multi-frame consensus. Returns
    (mean_best, slots, layout) or None."""
    if not supported_aspect(frame):
        return None
    h, w = frame.shape[:2]
    if layout is not None:
        slots = _bottom_slots(frame, library, layout["x"], layout["y"],
                              layout["size"], layout["step"], check_hue=True)
        if slots is None:
            return None
        return (float(np.mean([s["detectionScore"] for s in slots])),
                slots, layout)
    # Layout scan objective: per slot, only a non-negative winner
    # scoring above 0.6 contributes (score-0.6); empty/negative
    # winners contribute 0. Plain mean-best-score pulled layouts
    # onto dark background (spurious ~0.63 matches there). No
    # hue/empty/dict work per layout; the winning layout is
    # re-matched in full above and its detection mean reported.
    # 4px scan (as before) plus a +-4px 1px refine per size:
    # template correlation is sharp, a coarser scan misses the
    # true grid (see regression).
    def scan(size, xs, ys):
        step = size + max(2, round(w * 0.002))
        match_size = min(size, MATCH_MAX_SIZE)
        matrix = library.matrix_for(match_size)
        best_local = None
        for gx in xs:
            for gy in ys:
                if gx < 0 or gy < 0 or gx + 2 * step + size > w \
                        or gy + step + size > h:
                    continue
                total = 0.0
                for r in range(2):
                    for c in range(3):
                        crop = frame[gy + r * step:gy + r * step + size,
                                     gx + c * step:gx + c * step + size]
                        if match_size != size:
                            crop = cv2.resize(
                                crop, (match_size, match_size),
                                interpolation=cv2.INTER_AREA)
                        vec = masked_vec(crop)
                        if vec is not None:
                            scores = matrix @ vec
                            best_idx = int(np.argmax(scores))
                            if library.non_negative[best_idx]:
                                total += max(0.0, float(scores[best_idx]) - 0.6)
                mean_best = total / 6
                if best_local is None or mean_best > best_local[0]:
                    best_local = (mean_best,
                                  {"x": gx, "y": gy, "size": size,
                                   "step": step})
        return best_local

    best = None
    for size in sorted({max(10, round(w * f))
                        for f in (0.016, 0.019, 0.022, 0.025)}):
        coarse = scan(size, range(round(w * 0.54), round(w * 0.62), 4),
                      range(round(h * 0.88), round(h * 0.94), 4))
        if coarse is None:
            continue
        lay = coarse[1]
        fine = scan(size, range(lay["x"] - 4, lay["x"] + 5),
                    range(lay["y"] - 4, lay["y"] + 5))
        cand = fine if fine and fine[0] >= coarse[0] else coarse
        if best is None or cand[0] > best[0]:
            best = cand
    if best is None:
        return None
    return analyse_bottom(frame, library, layout=best[1])


# ------------------------------------------------- grey / identity
def frame_saturation_mean(frame):
    return float(cv2.cvtColor(frame, cv2.COLOR_BGR2HSV)[:, :, 1].mean())


def is_grey_frame(frame):
    return frame_saturation_mean(frame) < GREY_SATURATION_MEAN_MAX


def supported_aspect(frame):
    h, w = frame.shape[:2]
    return ASPECT_MIN <= (w / h if h else 0) <= ASPECT_MAX


def skill_region(frame):
    h, w = frame.shape[:2]
    return frame[round(h * SKILL_Y0):round(h * SKILL_Y1),
                 round(w * SKILL_X0):round(w * SKILL_X1)]


def skill_fingerprint(frame):
    """(normalised vector, perceptual hash hex) of the ability bar."""
    if not supported_aspect(frame):
        return None, None
    region = skill_region(frame)
    if region.size == 0:
        return None, None
    grey = cv2.cvtColor(region, cv2.COLOR_BGR2GRAY)
    small = cv2.resize(grey, (50, 10)).astype(np.float64).ravel()
    small -= small.mean()
    norm = np.linalg.norm(small)
    vec = small / norm if norm else small
    bits = cv2.resize(grey, (16, 8)).astype(np.float64)
    packed = np.packbits((bits > np.median(bits)).ravel())
    return vec, packed.tobytes().hex()


def load_spell_icons(spell_dir):
    """<Champ>_P/Q/W/E/R.(png|jpg) templates -> {champ: {spell: vec}}."""
    lib = {}
    if not spell_dir or not os.path.isdir(spell_dir):
        return lib
    for fname in sorted(os.listdir(spell_dir)):
        stem, ext = os.path.splitext(fname)
        if ext.lower() not in (".png", ".jpg", ".jpeg") or "_" not in stem:
            continue
        champ, spell = stem.rsplit("_", 1)
        if spell.upper() not in ("P", "Q", "W", "E", "R"):
            continue
        img = cv2.imread(os.path.join(spell_dir, fname))
        if img is None:
            continue
        vec = masked_vec(cv2.resize(img, (32, 32)))
        if vec is not None:
            lib.setdefault(champ, {})[spell.upper()] = vec
    return lib


def identify_champion(frame, spell_lib):
    """Match the five ability-bar cells against spell templates.
    Returns {champion, score, spellsMatched} or None. Approximate
    geometry -- evidence, not proof (see docstring)."""
    if not spell_lib:
        return None
    region = skill_region(frame)
    if region.size == 0:
        return None
    cell_w = region.shape[1] // 5
    cells = {}
    for i, spell in enumerate("PQWER"):
        cell = region[:, i * cell_w:(i + 1) * cell_w]
        side = min(cell.shape[:2])
        y0 = (cell.shape[0] - side) // 2
        x0 = (cell.shape[1] - side) // 2
        vec = masked_vec(cv2.resize(cell[y0:y0 + side, x0:x0 + side],
                                    (32, 32)))
        if vec is not None:
            cells[spell] = vec
    scored = []
    for champ, spells in spell_lib.items():
        sims = [float(spells[s] @ cells[s]) for s in spells if s in cells]
        if sims:
            scored.append((float(np.mean(sims)), champ, len(sims)))
    if not scored:
        return None
    scored.sort(reverse=True)
    score, champ, matched = scored[0]
    if score < 0.50:
        return None
    return {"champion": champ, "score": round(score, 3),
            "spellsMatched": matched}


# ------------------------------------------------------------ consensus
def consensus_slots(slot_rows):
    """Per-slot consensus over frames in the anchor segment.

    slot_rows: list of 6-slot lists (one per frame seen, in time
    order). Winner must be accepted in >=2 frames and >=half the
    frames seen; otherwise item_id is null with a reason."""
    frames_seen = len(slot_rows)
    out = []
    for idx in range(6):
        occurrences = [row[idx] for row in slot_rows]
        accepted_ids = [s["item_id"] for s in occurrences if s["accepted"]]
        counts = Counter(accepted_ids)
        winner, winner_count = (counts.most_common(1)[0]
                                if counts else (None, 0))
        # Longest consecutive run of the winner (accepted) in time order.
        run = best_run = 0
        for s in occurrences:
            run = run + 1 if (winner and s["accepted"]
                              and s["item_id"] == winner) else 0
            best_run = max(best_run, run)
        passes = (winner is not None and winner_count >= 2
                  and winner_count * 2 >= frames_seen)
        if passes:
            wins = [s for s in occurrences
                    if s["accepted"] and s["item_id"] == winner]
            out.append({
                "item_id": winner,
                "name": wins[0]["name"],
                "inLibrary": wins[0]["inLibrary"],
                "unlisted": wins[0]["unlisted"],
                "score": round(float(np.median([s["score"] for s in wins])), 3),
                "margin": round(float(np.median([s["margin"] for s in wins])), 3),
                "hueSimilarity": wins[0]["hueSimilarity"],
                "consecutive_frames": best_run,
                "frames_seen": frames_seen,
                "frames_accepted": winner_count,
            })
        else:
            reasons = Counter(s["reason"] for s in occurrences if s["reason"])
            if frames_seen == 0:
                reason = "no_frames_in_anchor_window"
            elif frames_seen == 1:
                reason = "single_frame_no_consensus"
            elif winner is not None:
                reason = "no_consensus"
            elif reasons:
                reason = reasons.most_common(1)[0][0]
            else:
                reason = "no_consensus"
            out.append({
                "item_id": None, "name": None, "inLibrary": None,
                "unlisted": None,
                "score": round(float(np.median(
                    [s["score"] for s in occurrences])), 3) if occurrences else 0.0,
                "margin": round(float(np.median(
                    [s["margin"] for s in occurrences])), 3) if occurrences else 0.0,
                "hueSimilarity": None,
                "consecutive_frames": best_run,
                "frames_seen": frames_seen,
                "frames_accepted": winner_count,
                "candidate_id": winner,
                "reason": reason,
            })
    return out


# ------------------------------------------------------------ download
def download(video_id, cache_dir):
    out = os.path.join(cache_dir, f"{video_id}.mp4")
    if os.path.exists(out) and os.path.getsize(out) > 1_000_000:
        return out
    # 1080p cap: bottom-HUD icons are too small at 720p to match
    # reliably. Gentle retries: bulk parallel downloads get throttled
    # by YouTube, and stderr is kept so failures are diagnosable.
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
    for stale in os.listdir(frame_dir):  # no stale frames from old runs
        if stale.startswith("f-") and stale.endswith(".jpg"):
            os.remove(os.path.join(frame_dir, stale))
    start = duration * 0.35
    # Native resolution, capped at 1080 tall: a 480p/720p source is
    # NOT upscaled (upscaling invents no detail and blurs icons);
    # templates downscale to the slot instead (see Library).
    subprocess.run(
        ["ffmpeg", "-y", "-v", "error", "-ss", str(start), "-i", video_path,
         "-vf", "fps=1/2,scale=-2:'min(1080,ih)'", "-q:v", "3",
         os.path.join(frame_dir, "f-%04d.jpg")],
        check=True)
    frames = sorted(os.path.join(frame_dir, f) for f in os.listdir(frame_dir)
                    if f.endswith(".jpg"))
    return duration, start, frames


THRESHOLDS = {
    "acceptScore": ACCEPT_SCORE,
    "acceptMargin": ACCEPT_MARGIN,
    "scoreboardMeanMin": SCOREBOARD_MEAN_MIN,
    "hueMinSimilarity": HUE_MIN_SIMILARITY,
    "greySaturationMeanMax": GREY_SATURATION_MEAN_MAX,
    "identityMinCosine": IDENTITY_MIN_COSINE,
    "consensus": "same item_id accepted in >=2 frames and >=half of frames_seen",
}


def _accepted_count(slots):
    return sum(1 for s in slots if s["accepted"])


def process(video_id, library, cache_dir, keep_video=False,
            spell_lib=None, anchor_window_sec=ANCHOR_WINDOW_MAX_SEC):
    anchor_window_sec = max(0.0, min(float(anchor_window_sec),
                                     ANCHOR_WINDOW_MAX_SEC))
    video_path = download(video_id, cache_dir)
    duration, start, frame_paths = extract_frames(video_path, cache_dir,
                                                  video_id)
    records, candidates, bottom_best = [], [], None
    skipped_grey = 0
    aspect_warning = None
    for i, path in enumerate(frame_paths):
        frame = cv2.imread(path)
        if frame is None:
            continue
        ts = round(start + i * 2, 1)
        if aspect_warning is None and not supported_aspect(frame):
            aspect_warning = (
                f"unsupported_aspect_ratio {frame.shape[1]}x{frame.shape[0]}"
                " (HUD geometry assumes 16:9 landscape); slots left null")
        if is_grey_frame(frame):
            skipped_grey += 1
            records.append({"ts": ts, "path": path, "grey": True})
            continue
        vec, phash = skill_fingerprint(frame)
        record = {"ts": ts, "path": path, "grey": False,
                  "fingerprint": vec, "fingerprintHash": phash,
                  "scoreboard": None}
        # Bottom inventory grid every ~10s to find the layout; the
        # anchor window is re-evaluated per frame at that layout.
        if i % 5 == 0:
            bottom = analyse_bottom(frame, library)
            if bottom and (bottom_best is None
                           or bottom[0] > bottom_best["meanScore"]):
                bottom_best = {
                    "timestampSec": ts,
                    "meanScore": round(bottom[0], 3),
                    "acceptedSlots": _accepted_count(bottom[1]),
                    "slots": bottom[1],
                    "layout": bottom[2],
                }
        result = analyse_frame(frame, library)
        if result is not None:
            mean_best, player, rows, blues = result
            # Real scoreboards score ~0.78-0.83 mean; gameplay false
            # positives scored 0.55-0.64 in testing, so require 0.72.
            if mean_best >= SCOREBOARD_MEAN_MIN:
                best_row = max(range(len(rows)),
                               key=lambda r: _accepted_count(rows[r]))
                candidate = {
                    "timestampSec": ts,
                    "meanScoreboardScore": round(mean_best, 3),
                    "playerRow": player,
                    "blueNamePixels": blues[player] if player >= 0 else 0,
                    "bestRow": best_row,
                    "rows": rows,
                    "acceptedSlots": _accepted_count(rows[best_row]),
                    "slots": rows[best_row],
                }
                record["scoreboard"] = candidate
                candidates.append(candidate)
        records.append(record)
    if not keep_video:
        try:
            os.remove(video_path)
        except OSError:
            pass
    # Best scoreboard candidate: most accepted slots, then latest
    # timestamp (late game = final build), then highest mean score.
    candidates.sort(key=lambda c: (c["acceptedSlots"], c["timestampSec"],
                                   c["meanScoreboardScore"]), reverse=True)
    best_sb = candidates[0] if candidates else None

    # ---- single anchor: best scoreboard vs best bottom candidate
    anchor_source, anchor_ts = None, None
    if best_sb and bottom_best:
        if (bottom_best["acceptedSlots"], bottom_best["meanScore"]) > \
                (best_sb["acceptedSlots"], best_sb["meanScoreboardScore"]):
            anchor_source, anchor_ts = "bottom", bottom_best["timestampSec"]
        else:
            anchor_source, anchor_ts = "scoreboard", best_sb["timestampSec"]
    elif best_sb:
        anchor_source, anchor_ts = "scoreboard", best_sb["timestampSec"]
    elif bottom_best:
        anchor_source, anchor_ts = "bottom", bottom_best["timestampSec"]

    identity_method = ("skill_fingerprint+spell_icons" if spell_lib
                       else "skill_fingerprint")
    artifact = {
        "videoId": video_id,
        "anchor_ts": anchor_ts,
        "anchor_source": anchor_source,
        "anchor_window_sec": anchor_window_sec,
        "identity_method": identity_method,
        "identity_consistency": None,
        "identity_champion": None,
        "slots": consensus_slots([]),
        "thresholds": THRESHOLDS,
        "library": {k: library.metadata[k]
                    for k in ("positive", "extra", "negative",
                              "extraIds", "negativeIds", "failed")},
        "skipped_grey_frames": skipped_grey,
        "warning": aspect_warning,
    }
    if anchor_ts is not None:
        window = [r for r in records
                  if abs(r["ts"] - anchor_ts) <= anchor_window_sec / 2]
        anchor_idx = min(range(len(window)),
                         key=lambda k: abs(window[k]["ts"] - anchor_ts))
        anchor_rec = window[anchor_idx]
        anchor_frame = cv2.imread(anchor_rec["path"])
        anchor_champ = (identify_champion(anchor_frame, spell_lib)
                        if spell_lib and anchor_frame is not None else None)
        artifact["identity_champion"] = anchor_champ
        artifact["identity_fingerprint_hash"] = anchor_rec.get(
            "fingerprintHash")

        def identity_ok(rec):
            if rec["grey"] or rec.get("fingerprint") is None \
                    or anchor_rec.get("fingerprint") is None:
                return False
            if float(rec["fingerprint"] @ anchor_rec["fingerprint"]) \
                    < IDENTITY_MIN_COSINE:
                return False
            if spell_lib and anchor_champ:
                frame = cv2.imread(rec["path"])
                champ = (identify_champion(frame, spell_lib)
                         if frame is not None else None)
                if champ and champ["champion"] != anchor_champ["champion"]:
                    return False
            return True

        # Split on abrupt identity change: keep only the contiguous
        # segment containing the anchor.
        lo = anchor_idx
        while lo > 0 and identity_ok(window[lo - 1]):
            lo -= 1
        hi = anchor_idx
        while hi + 1 < len(window) and identity_ok(window[hi + 1]):
            hi += 1
        segment = window[lo:hi + 1]
        cosines = [float(r["fingerprint"] @ anchor_rec["fingerprint"])
                   for r in segment
                   if r.get("fingerprint") is not None
                   and r is not anchor_rec]
        artifact["identity_consistency"] = (
            round(float(np.mean(cosines)), 3) if cosines else 1.0)
        artifact["identity_rejected_frames"] = len(window) - len(segment)

        slot_rows = []
        if anchor_source == "scoreboard":
            row_idx = best_sb["bestRow"]
            for rec in segment:
                if rec["scoreboard"] is not None:
                    slot_rows.append(rec["scoreboard"]["rows"][row_idx])
        else:
            for rec in segment:
                frame = cv2.imread(rec["path"])
                if frame is None:
                    continue
                bottom = analyse_bottom(frame, library,
                                        layout=bottom_best["layout"])
                if bottom:
                    slot_rows.append(bottom[1])
        artifact["slots"] = consensus_slots(slot_rows)
        artifact["anchor_frames_seen"] = len(slot_rows)

    return {"videoId": video_id, "durationSec": round(duration),
            "scoreboardFrames": len(candidates),
            "best": best_sb,
            "bottomBest": bottom_best,
            "allCandidates": candidates[:5],
            "library": library.metadata,
            "thresholds": THRESHOLDS,
            "skippedGreyFrames": skipped_grey,
            "warning": aspect_warning,
            "anchor": artifact,
            "artifact": artifact}


def main():
    ap = argparse.ArgumentParser(
        description="Open-set HUD build extractor (see module docstring).")
    ap.add_argument("video_ids", nargs="+")
    ap.add_argument("--bootstrap", default="public/data/bootstrap.json")
    ap.add_argument("--cache-dir", default="/tmp/hexgg-hud-cache")
    ap.add_argument("--keep-video", action="store_true")
    ap.add_argument("--artifact-out",
                    help="write deterministic consensus artifact JSON here")
    ap.add_argument("--spell-icons-dir",
                    help="dir of <Champ>_P/Q/W/E/R.png spell icons")
    ap.add_argument("--anchor-window-sec", type=float,
                    default=ANCHOR_WINDOW_MAX_SEC,
                    help="anchor consensus window, capped at 15s")
    args = ap.parse_args()
    if args.anchor_window_sec > ANCHOR_WINDOW_MAX_SEC:
        print(f"anchor window capped at {ANCHOR_WINDOW_MAX_SEC}s",
              file=sys.stderr)
    os.makedirs(args.cache_dir, exist_ok=True)
    library = load_library(args.bootstrap, args.cache_dir)
    spell_lib = load_spell_icons(args.spell_icons_dir)
    if args.spell_icons_dir and not spell_lib:
        print(f"warning: no spell icons loaded from {args.spell_icons_dir}",
              file=sys.stderr)
    results, artifacts = [], []
    for vid in args.video_ids:
        try:
            res = process(vid, library, args.cache_dir,
                          keep_video=args.keep_video, spell_lib=spell_lib,
                          anchor_window_sec=args.anchor_window_sec)
        except Exception as exc:  # keep going; report failure honestly
            res = {"videoId": vid, "error": str(exc)}
        results.append(res)
        artifacts.append(res.get("artifact") or {
            "videoId": vid, "anchor_ts": None,
            "identity_method": "skill_fingerprint",
            "identity_consistency": None, "slots": consensus_slots([]),
            "thresholds": THRESHOLDS,
            "library": {k: library.metadata[k]
                        for k in ("positive", "extra", "negative")},
            "skipped_grey_frames": 0, "error": res.get("error")})
        print(json.dumps(res, ensure_ascii=False), flush=True)
    if args.artifact_out:
        parent = os.path.dirname(os.path.abspath(args.artifact_out))
        os.makedirs(parent, exist_ok=True)
        payload = artifacts[0] if len(artifacts) == 1 else artifacts
        with open(args.artifact_out, "w", encoding="utf-8") as fh:
            json.dump(payload, fh, ensure_ascii=False, indent=2,
                      sort_keys=True)
            fh.write("\n")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
