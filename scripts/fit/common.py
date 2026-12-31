"""Shared by fit.py and validate.py: paths, and matching catalogue rows the way lib/fit-match.ts does."""
import json
import re
import subprocess
from pathlib import Path
from urllib.parse import parse_qs, urlparse

ROOT = Path(__file__).resolve().parents[2]
BUILDER = ROOT / "public/fit-builder"
PIECES = "public/fit-builder/pieces.json"
SLOTS = ("outer", "top", "bottom", "shoes", "head", "extra")
MAX_ID = 8191  # share codes store an id in 13 bits (fit.js pack)


def product_number(link):
    """'weidian:769...' for a Kakobuy or direct shop link, else None."""
    try:
        url = urlparse(link)
        inner = parse_qs(url.query).get("url")
        if inner:
            url = urlparse(inner[0])
        q = parse_qs(url.query)
        shop = re.search(r"(weidian|taobao|tmall|1688)\.com$", url.hostname or "")
        offer = re.search(r"/offer/(\d+)", url.path)
        number = next((q[k][0] for k in ("itemID", "itemId", "id") if k in q), offer[1] if offer else None)
        return f"{shop[1]}:{number}" if shop and number and number.isdigit() else None
    except ValueError:
        return None


def words(title):
    return re.findall(r"[^\W_]+", title.lower())


def plain(title):
    return "".join(words(title))


def same_name(a, b):
    x, y = set(words(a)), set(words(b))
    return 2 * len(x & y) / (len(x) + len(y)) if x and y else 0


def match(pieces, rows):
    """{piece id: row or None}: by product number, then by exact name. Never by sheet id."""
    by_number, by_name = {}, {}
    for row in rows:
        if n := product_number(row["link"]):
            by_number.setdefault(n, []).append(row)
        by_name.setdefault(plain(row["title"]), []).append(row)
    found = {}
    for p in pieces:
        hits = by_number.get(product_number(p["l"])) or by_name.get(plain(p["t"])) or []
        found[p["id"]] = max(hits, key=lambda r: same_name(p["t"], r["title"]), default=None)
    return found


def load(path):
    return json.loads(Path(path).read_text(encoding="utf-8"))


def git(*args):
    return subprocess.run(["git", "-C", str(ROOT), *args], capture_output=True, text=True, check=True).stdout


def highest_id_ever():
    """Highest piece id in the working tree or in any commit, so a removed id is never handed out again."""
    ids = [int(p["id"]) for p in load(BUILDER / "pieces.json")]
    ids += [int(f.stem) for f in (BUILDER / "p").glob("*.webp") if f.stem.isdigit()]
    for commit in git("log", "--all", "--format=%H", "--", PIECES).split():
        try:
            ids += [int(p["id"]) for p in json.loads(git("show", f"{commit}:{PIECES}"))]
        except (subprocess.CalledProcessError, ValueError):
            pass
    return max(ids, default=0)
