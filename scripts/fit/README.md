# Adding clothes to the Fit Builder

```bash
python3 -m venv .fit-venv && . .fit-venv/bin/activate
pip install -r scripts/fit/requirements.txt     # rembg downloads its model (~170 MB) on first use

python3 scripts/fit/fit.py candidates           # rows not in pieces.json yet (product number, then name)
python3 scripts/fit/fit.py cut --limit 50       # try a batch; drop --limit for the rest, re-run to resume
python3 scripts/fit/fit.py sheet                # look at every sheet in .fit-work/sheets
python3 scripts/fit/fit.py add --reject no.txt  # ids to leave out; pass --reject /dev/null to take all
python3 scripts/fit/validate.py
npm test
```

- Review is not optional: the cut-out keeps hands, hair or other clothes on photos where the piece is worn.
  Reject those, or set `"crop": [x0, y0, x1, y1]` (fractions) in `.fit-work/candidates.json` and `cut --redo <id>`.
- Photos under 900 px are enlarged with Real-ESRGAN (`upscale.py`, 10 MB, downloaded on first use).
- `FIT_MODEL=birefnet-general-lite` cuts busy backgrounds much better, at about 5 to 10 seconds and 6 GB of memory: use `--jobs 1`.
- A photo showing front and back needs a `crop` around one of them.
- `add` only adds. Ids are new and never reused; nothing in `public/fit-builder` is removed.
- Ids must stay at or below 8191 (share codes).
- Browser check at 4,000 pieces: `node scripts/fit/scale-check.mjs` (needs Playwright).
