#!/usr/bin/env python3
"""Checks public/fit-builder/pieces.json and its pictures. Exit code 1 on any error.

    validate.py [--base REF] [--catalogue FILE|URL]

--base (default HEAD): no id from that commit may disappear or move to another product, so old share links stay right.
Needs Pillow only.
"""
import argparse
import json
import re
import subprocess
import sys
import urllib.request
from collections import Counter

from PIL import Image

from common import BUILDER, MAX_ID, PIECES, SLOTS, git, load, match, plain, product_number

KEYS = {"id", "s", "t", "p", "r", "l", "c"}
errors, warnings = [], []


def check(piece):
    if not isinstance(piece, dict) or set(piece) != KEYS:
        return errors.append(f"keys must be {sorted(KEYS)}: {json.dumps(piece)[:100]}")
    i = piece["id"]
    if not (isinstance(i, str) and re.fullmatch(r"[1-9]\d*", i) and int(i) <= MAX_ID):
        return errors.append(f"{i!r}: id must be a number from 1 to {MAX_ID}, as text")
    if piece["s"] not in SLOTS:
        errors.append(f"{i}: unknown section {piece['s']!r}")
    if not (isinstance(piece["t"], str) and 0 < len(piece["t"]) <= 80):
        errors.append(f"{i}: name empty or over 80 characters")
    if not (type(piece["p"]) in (int, float) and 0 < piece["p"] <= 600):
        errors.append(f"{i}: price {piece['p']!r}")
    if not (isinstance(piece["c"], str) and re.fullmatch(r"[kgwbc]{1,2}", piece["c"])):
        errors.append(f"{i}: colour {piece['c']!r}")
    link = str(piece["l"])
    if not (link.startswith("https://") and "kakobuy.com/" in link and "affcode=" in link):
        errors.append(f"{i}: link must be a Kakobuy link with the affiliate code")
    elif not product_number(link):
        warnings.append(f"{i}: no product number in the link, matched by name only")
    for folder, longest in (("p", 900), ("t", 240)):
        path = BUILDER / folder / f"{i}.webp"
        try:
            with Image.open(path) as im:
                w, h, alpha = im.width, im.height, "A" in im.getbands()
        except (OSError, SyntaxError):
            errors.append(f"{i}: {folder}/{i}.webp missing or unreadable")
            continue
        if max(w, h) > longest:
            errors.append(f"{i}: {folder}/ is {w}x{h}, longest side must be <= {longest}")
        if not alpha:
            warnings.append(f"{i}: {folder}/ has no transparency")
        if folder == "p" and not (type(piece["r"]) in (int, float) and abs(piece["r"] - w / h) < 0.01):
            errors.append(f"{i}: r is {piece['r']!r}, picture is {w / h:.4f}")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--base", default="HEAD")
    ap.add_argument("--catalogue")
    args = ap.parse_args()
    pieces = load(BUILDER / "pieces.json")
    for piece in pieces:
        check(piece)
    pieces = [p for p in pieces if isinstance(p, dict) and set(p) == KEYS]  # the rest is reported above
    by_id = {p["id"]: p for p in pieces}
    errors.extend(f"{i}: id used {n} times" for i, n in Counter(p["id"] for p in pieces).items() if n > 1)
    same = Counter((product_number(p["l"]) or p["l"], plain(p["t"])) for p in pieces)
    warnings.extend(f"same product and name {n} times: {k}" for k, n in same.items() if n > 1)
    try:
        for old in json.loads(git("show", f"{args.base}:{PIECES}")):
            new = by_id.get(old["id"])
            if not new:
                errors.append(f"{old['id']}: was in {args.base}, now gone (breaks share links)")
            elif product_number(old["l"]) != product_number(new["l"]) and plain(old["t"]) != plain(new["t"]):
                errors.append(f"{old['id']}: now a different product than in {args.base}")
    except subprocess.CalledProcessError:
        errors.append(f"can't read {PIECES} at {args.base}")
    for folder in "pt":
        extra = [f.name for f in (BUILDER / folder).iterdir() if f.stem not in by_id]
        if extra:
            warnings.append(f"{len(extra)} files in {folder}/ without a piece, e.g. {extra[:3]}")
    if args.catalogue:
        if args.catalogue.startswith("http"):
            with urllib.request.urlopen(args.catalogue, timeout=60) as r:
                rows = json.load(r)
        else:
            rows = load(args.catalogue)
        gone = [i for i, row in match(pieces, rows).items() if not row]
        print(f"catalogue: {len(pieces) - len(gone)} matched, {len(gone)} not there: {gone[:20]}")
    report(pieces)


def report(pieces):
    for label, found in (("ERROR", errors), ("warning", warnings)):
        for line in found[:50]:
            print(f"{label}: {line}")
        if len(found) > 50:
            print(f"{label}: ... {len(found) - 50} more")
    size = {d: sum(f.stat().st_size for f in (BUILDER / d).glob("*.webp")) / 1e6 for d in "pt"}
    print(f"{len(pieces)} pieces, p/ {size['p']:.0f} MB, t/ {size['t']:.0f} MB, "
          f"pieces.json {(BUILDER / 'pieces.json').stat().st_size / 1e3:.0f} KB, {len(errors)} errors, {len(warnings)} warnings")
    if size["p"] > 150:
        print("warning: the /fit/** share routes bundle p/ (next.config.mjs). Vercel's function limit is 250 MB: "
              "set VERCEL_SUPPORT_LARGE_FUNCTIONS=1 on the project before deploying.")
    sys.exit(1 if errors else 0)


if __name__ == "__main__":
    main()
