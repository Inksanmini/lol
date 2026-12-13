#!/usr/bin/env python3
"""Validate public/data/patch-changes.json （符文改了什麼）.

The changed-augment details and champion buff/nerf lists are curated from
the official Riot patch notes each patch. This script checks that every
augment/champion id exists in the site data and prints the summary line
the UI shows. With --pool it also diffs the CommunityDragon augment pool
between the previous and current patch to verify added/removed counts.
"""
import json
import os
import sys
import urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def load(path):
    with open(os.path.join(ROOT, path), encoding="utf-8") as f:
        return json.load(f)


def pool_names(patch):
    # CDragon folders use the DDragon major.minor, e.g. season 26.24 -> 16.24
    major, minor = patch.split(".")
    folder = f"{int(major) - 10}.{minor}"
    url = (
        f"https://raw.communitydragon.org/{folder}/plugins/"
        "rcp-be-lol-game-data/global/zh_tw/v1/cherry-augments.json"
    )
    req = urllib.request.Request(url, headers={"User-Agent": "HEX.GG patch diff"})
    with urllib.request.urlopen(req, timeout=30) as r:
        raw = json.load(r)
    names = set()
    for a in raw:
        nm = (a.get("nameTRA") or "").strip()
        if nm and "鐵砧" not in nm:
            names.add(nm)
    return names


def main():
    pc = load("public/data/patch-changes.json")
    boot = load("public/data/bootstrap.json")
    aug_ids = {a["id"] for a in boot["augments"]}
    champ_ids = {c["id"] for c in boot["champions"]}

    errors = []
    for group in ("augmentsChanged", "augmentsAdded", "augmentsRemoved"):
        for a in pc.get(group, []):
            if a["id"] not in aug_ids:
                errors.append(f"{group}: unknown augment id {a['id']}")
    for group in ("championsBuffed", "championsNerfed"):
        for cid in pc.get(group, []):
            if cid not in champ_ids:
                errors.append(f"{group}: unknown champion id {cid}")

    changed = len(pc.get("augmentsChanged", []))
    added = len(pc.get("augmentsAdded", []))
    removed = len(pc.get("augmentsRemoved", []))
    heroes = len(pc.get("championsBuffed", [])) + len(pc.get("championsNerfed", []))
    print(
        f"{pc['patch']} 更新・增幅實際改動 {changed}・新增 {added}"
        f"・移除 {removed}・英雄 {heroes}"
    )

    if "--pool" in sys.argv:
        new = pool_names(pc["patch"])
        old = pool_names(pc["previousPatch"])
        print(f"augment pool {pc['previousPatch']}={len(old)} {pc['patch']}={len(new)}")
        print("pool added:", sorted(new - old))
        print("pool removed:", sorted(old - new))
        if len(new - old) != added or len(old - new) != removed:
            errors.append("added/removed counts do not match CDragon pool diff")

    if errors:
        for e in errors:
            print("ERROR:", e)
        return 1
    print("patch-changes.json OK")
    return 0


if __name__ == "__main__":
    sys.exit(main())
