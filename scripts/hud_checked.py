#!/usr/bin/env python3
"""Regenerate public/data/hud-checked.json from HUD batch results.

A video counts as checked when extraction succeeded (no error row).
Checked videos without a verified build are shown as 無法辨認 in the UI;
unchecked ones stay 未Verified. Usage:
  python3 scripts/hud_checked.py ~/workspace/hex-gg/hud-results.jsonl
"""
import datetime
import json
import sys

src = sys.argv[1] if len(sys.argv) > 1 else "hud-results.jsonl"
rows = [json.loads(line) for line in open(src) if line.strip()]
checked = sorted({r["videoId"] for r in rows if not r.get("error")})
data = {
    "updatedAt": datetime.date.today().isoformat(),
    "note": "Videos already watched by the HUD batch (successful extraction) "
            "but not recorded as a verified 6-item build: shown as 無法辨認. "
            "Videos not listed and without a verified build are 未Verified "
            "(not checked yet).",
    "checkedVideoIds": checked,
}
with open("public/data/hud-checked.json", "w") as fh:
    fh.write(json.dumps(data, ensure_ascii=False, indent=2) + "\n")
print(f"hud-checked.json: {len(checked)} checked videos")
