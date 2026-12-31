#!/usr/bin/env python3
"""Add clothes to the Fit Builder.

    fit.py candidates            catalogue rows that are not pieces yet -> WORK/candidates.json
    fit.py cut [--limit N]       download and cut out -> WORK/p, WORK/t (safe to re-run)
    fit.py sheet                 contact sheets for review -> WORK/sheets
    fit.py add --reject FILE     copy the reviewed ones into public/fit-builder and pieces.json

Nothing is ever deleted from public/fit-builder. WORK is .fit-work unless --work is given.
"""
import argparse
import hashlib
import io
import json
import os
import re
import shutil
import sys
import urllib.request
from concurrent.futures import ProcessPoolExecutor, ThreadPoolExecutor
from pathlib import Path
from urllib.parse import urlparse

import upscale
from common import BUILDER, MAX_ID, ROOT, SLOTS, highest_id_ever, load, match, plain, product_number

CATALOGUE = "https://www.fashionsea.online/api/catalogue"
SLOT = {
    **dict.fromkeys(["JACKETS", "COATS", "ZIP-UPS"], "outer"),
    **dict.fromkeys(["T-SHIRTS", "LONGSLEEVES", "SWEATERS", "SWEATS", "HOODIES", "TANKTOPS", "SHIRTS", "JERSEYS"], "top"),
    **dict.fromkeys(["PANTS", "SWEATPANTS", "SHORTS"], "bottom"),
    **dict.fromkeys(["SHOES", "BOOTS", "SLIDES"], "shoes"),
    **dict.fromkeys(["CAPS", "HATS"], "head"),
    **dict.fromkeys(["ACCESSORIES", "BAGS", "BACKPACKS", "BELTS", "GLOVES", "SCARVES", "JEWELLERY"], "extra"),
}
SIZE = 900  # long side of a finished picture
PAIRS = {"shoes", "extra"}  # keep several separate shapes, not only the biggest


def save(path, data):
    tmp = path.with_suffix(".tmp")
    tmp.write_text(json.dumps(data, ensure_ascii=False, indent=1), encoding="utf-8")
    tmp.replace(path)


def price(text):
    """US dollars from the sheet's free text. Yuan-only rows use the site's rate (lib/money.ts)."""
    for sign, rate in (("$", 1), ("￥", 6.2), ("¥", 6.2)):
        if m := re.search(re.escape(sign) + r"\s*([\d.,]+)", text or ""):
            v = m[1].rstrip(".,")
            v = v.replace(",", ".") if re.search(r",\d{1,2}$", v) else v.replace(",", "")
            try:
                usd = float(v) / rate
            except ValueError:
                continue
            return round(usd, 2) if 1 <= usd <= 600 else None
    return None


def title(text):
    t = re.sub(r"\s*[\(\[][^)\]]*[\)\]]", "", text)
    t = re.sub(r"\b\d+\s*colou?rs?(ways?)?\b", "", t, flags=re.I)
    t = re.sub(r"[\u3000-\u9fff\U0001F000-\U0001FFFF]+", "", t)
    t = re.sub(r"\b(korean brand|(ss|fw|aw)\d\d|\d\d(ss|fw|aw)|cheap|budget|v\d|m\d\d#)(?=\s|$)|\$\d+|[\"“”]", "", t, flags=re.I)
    t = re.sub(r"\s+", " ", t).strip(" -,/|").lower()
    t = t[:1].upper() + t[1:]
    for a, b in ((r"\busa\b", "USA"), (r"\bma1\b", "MA-1"), (r"\by2k\b", "Y2K"), (r"\b3d\b", "3D"), (r"\bpu\b", "leather look")):
        t = re.sub(a, b, t)
    return t if len(t) <= 60 else t[:60].rsplit(" ", 1)[0].rstrip(" -,/")


def candidates(args):
    if args.catalogue.startswith("http"):
        with urllib.request.urlopen(args.catalogue, timeout=60) as r:
            rows = json.load(r)
    else:
        rows = load(args.catalogue)
    pieces = load(BUILDER / "pieces.json")
    taken = {(product_number(r["link"]) or r["link"], plain(r["title"])) for r in match(pieces, rows).values() if r}
    out, skipped = {}, {"have": 0, "category": 0, "price": 0, "link": 0}
    for row in rows:
        number = product_number(row["link"])
        same = (number or row["link"], plain(row["title"]))
        cid = hashlib.sha1("|".join(same).encode()).hexdigest()[:12]  # stays the same when sheet rows move
        usd = price(row["price"])
        why = ("have" if same in taken or cid in out else "category" if row["category"] not in SLOT
               else "price" if usd is None else "link" if not (number and row["link"].startswith("https://")) else None)
        if why:
            skipped[why] += 1
            continue
        out[cid] = {"s": SLOT[row["category"]], "t": title(row["title"]), "p": usd, "l": row["link"], "image": row["image"]}
    save(args.work / "candidates.json", out)
    print(f"{len(out)} candidates, skipped {skipped}. Edit s/t, or add \"crop\": [x0,y0,x1,y1] (0..1), before `cut`.")


def originals(url):
    """The shop's largest version of a photo address."""
    host = urlparse(url).netloc
    if "geilicdn" in host:
        return [url.split("?")[0]]
    if "alicdn" in host:
        url = re.sub(r"(\.(?:jpg|png|jpeg|webp))_[^/]*$", r"\1", url, flags=re.I)
        path = urlparse(url).path
        paths = [re.sub(r"^/img/bao/uploaded/i4/", x, path) for x in ("/bao/uploaded/", "/imgextra/")] + [path]
        return ["https://img.alicdn.com" + p for p in dict.fromkeys(paths)]
    return [url]


def download(job):
    from PIL import Image, ImageOps
    cid, url, path = job
    if path.exists():
        return cid, None
    error = "no address"
    for u in originals(url):
        try:
            data = urllib.request.urlopen(urllib.request.Request(u, headers={"User-Agent": "Mozilla/5.0"}), timeout=20).read()
            im = ImageOps.exif_transpose(Image.open(io.BytesIO(data)))
            if im.mode in ("RGBA", "LA", "P"):
                im = Image.alpha_composite(Image.new("RGBA", im.size, "white"), im.convert("RGBA"))
            im = im.convert("RGB")
            im.thumbnail((1800, 1800), Image.LANCZOS)
            if max(im.size) < 250:
                error = "photo under 250px"
                continue
            im.save(path, compress_level=1)
            return cid, None
        except Exception as e:  # one bad photo must not stop the run
            error = str(e)[:80]
    return cid, error


def flood(rgb, pair):
    """Alpha for a photo on a plain light background, or None when it isn't one."""
    import numpy as np
    from scipy import ndimage as nd
    a = rgb.astype(np.float32)
    k = max(1, max(a.shape) / 900)
    e = int(8 * k)
    border = np.concatenate([a[:e].reshape(-1, 3), a[:, :e].reshape(-1, 3), a[:, -e:].reshape(-1, 3)])
    bg = np.median(border, 0)
    if bg.min() < 200 or (np.abs(border - bg).max(1) < 14).mean() < 0.93:
        return None
    diff = np.abs(a - bg).max(2)
    fg = diff > 16
    labels, _ = nd.label(~fg)
    edge = set(np.unique(np.concatenate([labels[0], labels[-1], labels[:, 0], labels[:, -1]]))) - {0}
    outside = np.zeros(labels.max() + 1, bool)
    outside[list(edge)] = True
    if pair:  # also big enclosed gaps, such as inside a necklace
        outside |= np.bincount(labels.ravel(), minlength=labels.max() + 1) > 400 * k * k
    outside[0] = False
    back = outside[labels]
    n = max(1, round(1.6 * k))
    opened = nd.binary_opening(~back, iterations=n)
    parts, count = nd.label(opened)
    if not count:
        return None
    size = np.bincount(parts.ravel(), minlength=count + 1)
    size[0] = 0
    keep = size >= size.max() * (0.12 if pair else 0.999)
    mask = nd.binary_dilation(keep[parts], iterations=n + 1) & ~back
    rim = mask & ~nd.binary_erosion(mask, iterations=int(5 * k))
    if np.median(diff[rim]) < 45:  # cloth too close to the background colour
        return None
    soft = nd.gaussian_filter(nd.binary_erosion(mask, iterations=max(1, round(k * 0.8))).astype(np.float32), 0.75 * k)
    return np.clip((soft - 0.12) / 0.76, 0, 1)


session = None


def model(im, pair):
    """Alpha from rembg, for uneven backgrounds."""
    global session
    import numpy as np
    from rembg import new_session, remove
    from scipy import ndimage as nd
    session = session or new_session(os.environ.get("FIT_MODEL", "isnet-general-use"))
    al = np.asarray(remove(im, session=session, only_mask=True)).astype(np.float32) / 255
    parts, count = nd.label(al > 0.24)
    if not count:
        return None
    size = np.bincount(parts.ravel(), minlength=count + 1)
    size[0] = 0
    keep = size >= size.max() * (0.12 if pair else 0.999)
    al = np.where(nd.binary_dilation(keep[parts], iterations=3), al, 0)
    return np.clip((al - 0.22) / 0.6, 0, 1)


def finish(rgb, al):
    """Recolour the edge from the fabric beside it, crop, resize, sharpen. None when almost nothing is left."""
    import numpy as np
    from PIL import Image, ImageFilter
    from scipy import ndimage as nd
    solid = al > 0.97
    if solid.sum() < 500:
        return None
    # Everything that isn't solid fabric takes the colour of the nearest fabric, so no background is left in the edge.
    idx = nd.distance_transform_edt(~solid, return_distances=False, return_indices=True)
    colour = rgb[idx[0], idx[1]]
    ys, xs = np.where(al > 0.1)
    box = (int(xs.min()), int(ys.min()), int(xs.max()) + 1, int(ys.max()) + 1)
    out = Image.fromarray(colour).crop(box)
    A = Image.fromarray((al * 255).astype("uint8")).crop(box)
    m = max(out.size)
    small = m < SIZE * 0.95
    smart = small and upscale.available()
    target = SIZE if smart or not small else min(800, int(m * 1.6)) if m < 800 else m
    size = tuple(max(1, round(v * target / m)) for v in out.size)
    plain_out = out.resize(size, Image.LANCZOS)
    if smart:
        big = Image.blend(upscale.x4(out).resize(size, Image.LANCZOS), plain_out, 0.2)
        out = upscale.restore(big.filter(ImageFilter.UnsharpMask(1.0, 35, 2)), out, A)
        k = target / m
        soft = nd.gaussian_filter(np.asarray(A.resize(size, Image.BICUBIC)).astype(np.float32) / 255, 0.35 * k)
        A = Image.fromarray((np.clip((soft - 0.5) * min(k, 2.2) + 0.5, 0, 1) * 255).astype("uint8"))
    else:
        out = plain_out.filter(ImageFilter.UnsharpMask(1.3, 65 if m >= 800 else 95, 2))
        A = A.resize(size, Image.LANCZOS)
    out.putalpha(A)
    return out


def colour(im):
    """The builder's colour filter: up to two of k(black) g(rey) w(hite) b(lue) c(olour)."""
    import numpy as np
    small = im.copy()
    small.thumbnail((90, 90))
    a = np.asarray(small).astype(float) / 255
    p = a[a[..., 3] > 0.6][:, :3]
    if not len(p):
        return "g"
    mx, mn = p.max(1), p.min(1)
    c, d = mx - mn, np.maximum(mx - mn, 1e-6)
    s = np.where(mx > 0, c / np.maximum(mx, 1e-6), 0)
    r, g, b = p.T
    h = np.where(mx == r, ((g - b) / d) % 6, np.where(mx == g, (b - r) / d + 2, (r - g) / d + 4)) * 60
    chroma = (c > 0.16) & (s > 0.24) & (mx > 0.2)
    blue = chroma & (h > 185) & (h < 262)
    black = ~chroma & (mx < 0.30)
    white = ~chroma & (mx > 0.80)
    share = {"k": black.mean(), "g": (~chroma & ~black & ~white).mean(), "w": white.mean(), "b": blue.mean(), "c": (chroma & ~blue).mean()}
    least = dict(zip("kgwbc", (0.40, 0.42, 0.36, 0.30, 0.36)))
    top = [q for q in sorted(share, key=lambda q: -share[q]) if share[q] >= least[q]][:2]
    return "".join(sorted(top or [max(share, key=lambda q: share[q] / least[q])]))


def cut_one(job):
    import numpy as np
    from PIL import Image
    cid, item, work = job
    try:
        im = Image.open(work / "src" / f"{cid}.png").convert("RGB")
        if crop := item.get("crop"):
            im = im.crop(tuple(int(v * (im.width if i % 2 == 0 else im.height)) for i, v in enumerate(crop)))
        rgb, pair = np.asarray(im), item["s"] in PAIRS
        al = flood(rgb, pair)
        how = "flood" if al is not None else "model"
        if al is None:
            al = model(im, pair)
        out = finish(rgb, al) if al is not None else None
        if out is None:
            return cid, None, "nothing left"
        out.save(work / "p" / f"{cid}.webp", quality=84, alpha_quality=95, method=4)
        small = out.copy()
        small.thumbnail((240, 240), Image.LANCZOS)
        small.save(work / "t" / f"{cid}.webp", quality=78)
        return cid, {"r": round(out.width / out.height, 4), "c": colour(out), "how": how}, None
    except Exception as e:
        return cid, None, str(e)[:120]


def cut(args):
    work = args.work
    items = load(work / "candidates.json")
    for d in ("src", "p", "t"):
        (work / d).mkdir(exist_ok=True)
    done = load(work / "cut.json") if (work / "cut.json").exists() else {}
    failed = {}
    todo = [c for c in items if c not in done or args.redo and c in args.redo.split(",")][: args.limit]
    with ThreadPoolExecutor(16) as pool:
        for cid, error in pool.map(download, [(c, items[c]["image"], work / "src" / f"{c}.png") for c in todo]):
            if error:
                failed[cid] = error
    jobs = [(c, items[c], work) for c in todo if c not in failed]
    with ProcessPoolExecutor(args.jobs) as pool:  # each job that needs rembg holds its own ~1 GB model
        for n, (cid, result, error) in enumerate(pool.map(cut_one, jobs), 1):
            if result:
                done[cid] = result
            else:
                failed[cid] = error
            if n % 25 == 0 or n == len(jobs):
                save(work / "cut.json", done)
                print(f"{n}/{len(jobs)}", flush=True)
    save(work / "cut.json", done)
    save(work / "failed.json", failed)
    print(f"{len(done)} cut in total, {len(failed)} failed (failed.json)")


def sheet(args):
    from PIL import Image, ImageDraw
    work = args.work
    items, done = load(work / "candidates.json"), load(work / "cut.json")
    out = work / "sheets"
    shutil.rmtree(out, ignore_errors=True)
    out.mkdir()
    ids = sorted(done, key=lambda c: (SLOTS.index(items[c]["s"]), items[c]["t"]))
    W, H, C, R = 200, 215, 10, 7
    for page in range(-(-len(ids) // (C * R))):
        s = Image.new("RGB", (W * C, H * R), "#3f7f86")
        d = ImageDraw.Draw(s)
        for n, cid in enumerate(ids[page * C * R:(page + 1) * C * R]):
            a = Image.open(work / "p" / f"{cid}.webp").convert("RGBA")
            a.thumbnail((W - 12, H - 24))
            x, y = n % C * W, n // C * H
            s.paste(a, (x + (W - a.width) // 2, y + 18 + (H - 18 - a.height) // 2), a)
            d.text((x + 4, y + 4), f"{cid} {items[cid]['s']}", fill="yellow")
        s.save(out / f"{page:03}.jpg", quality=88)
    print(f"{len(ids)} pieces in {out}. Put the ids to leave out in a text file, then: fit.py add --reject FILE")


def add(args):
    work = args.work
    items, done = load(work / "candidates.json"), load(work / "cut.json")
    reject = set(re.findall(r"\b[0-9a-f]{12}\b", Path(args.reject).read_text())) if args.reject else set()
    pieces = load(BUILDER / "pieces.json")
    have = {(product_number(p["l"]), plain(p["t"])) for p in pieces}
    good = [c for c in done if c not in reject and c in items and (product_number(items[c]["l"]), plain(items[c]["t"])) not in have]
    first = highest_id_ever() + 1
    if first + len(good) - 1 > MAX_ID:
        sys.exit(f"{len(good)} pieces don't fit: ids {first}..{MAX_ID} are free (share codes hold 13 bits).")
    new = []
    for n, cid in enumerate(good):
        i, x = str(first + n), items[cid]
        for d in "pt":
            shutil.copyfile(work / d / f"{cid}.webp", BUILDER / d / f"{i}.webp")
        new.append({"id": i, "s": x["s"], "t": x["t"], "p": x["p"], "r": done[cid]["r"], "l": x["l"], "c": done[cid]["c"]})
    tmp = BUILDER / "pieces.json.tmp"
    tmp.write_text(json.dumps(new + pieces, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    tmp.replace(BUILDER / "pieces.json")
    print(f"added {len(new)}, now {len(new) + len(pieces)} pieces. Next: python3 scripts/fit/validate.py")


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--work", type=Path, default=ROOT / ".fit-work")
    sub = ap.add_subparsers(dest="cmd", required=True)
    c = sub.add_parser("candidates")
    c.add_argument("--catalogue", default=CATALOGUE, help="URL or saved JSON file")
    c = sub.add_parser("cut")
    c.add_argument("--limit", type=int)
    c.add_argument("--jobs", type=int, default=max(1, min(4, (os.cpu_count() or 2) - 1)))
    c.add_argument("--redo", help="comma-separated ids to cut again, e.g. after adding a crop")
    sub.add_parser("sheet")
    sub.add_parser("add").add_argument("--reject", help="text file containing the ids to leave out")
    args = ap.parse_args()
    args.work.mkdir(parents=True, exist_ok=True)
    {"candidates": candidates, "cut": cut, "sheet": sheet, "add": add}[args.cmd](args)


if __name__ == "__main__":
    main()
