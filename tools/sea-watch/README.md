# Sea Watch

Watches the site and the catalogue and posts to the private #sea-watch channel on Discord. It never pings anyone and never changes the sheet or the site.

## What it posts

- **Something is down**: an address or the catalogue fails twice, 45 seconds apart, or the catalogue suddenly loses more than 3% of its items. Sent before the slower checks start.
- **New problems / Fixed**: only what changed since the last post.
- **Weekly summary**: with the first full check of the week. What is still open, and which of those people tap most. If it doesn't come, Sea Watch has stopped.

Every post has `open-problems.csv` attached: all open problems, most tapped first, with the shop page, the page on the site and, for a wrong price, the text to paste in column G.

## What it checks

| | Every run | Once a day |
|---|---|---|
| Both addresses, the catalogue, Trending | ✓ | ✓ |
| Every row: price, yuan against dollars, category, photo, date, exact copies | ✓ | ✓ |
| Popular items removed or renamed (their shared links broke) | ✓ | ✓ |
| Shop page and photo of new items, sold-out items and dead photos | ✓ | ✓ |
| Shop page and photo of the most tapped items | | ✓ |
| Shop page and photo of everything else, a seventh a day | | ✓ |

- Prices and sold-out items: Weidian only. Taobao and 1688 need a signed-in visitor.
- Anything that can't be read is never reported as broken. If a whole source can't be read, that is reported.

## When it runs

GitHub is asked for a run twice an hour but starts only some of them, often hours apart. The first one of each day (UTC) is the full check. For outage alerts within minutes, use an uptime monitor as well. GitHub also pauses scheduled runs after 60 days without activity in the repository.

**By hand:** Actions > Sea Watch > Run workflow. `everything` looks at every photo and every Weidian page and takes about 1.5 hours.

## Settings

See [`.env.example`](.env.example). On GitHub, `SEA_WATCH_WEBHOOK` and `SHEET_ID` are repository secrets.

## Working on it

Node 22 or newer, nothing to install.

```
node --test tools/sea-watch/sea-watch.test.mjs   # tests, no internet needed
node tools/sea-watch/sea-watch.mjs --dry-run     # real check, prints the posts, sends and saves nothing
```

A pull request that touches these files runs both on GitHub.

`sea-watch.mjs` is the run itself. In `lib/`: `catalogue.mjs` (rows, links, prices), `checks.mjs` (asking other servers), `report.mjs` (what changed, Discord, CSV), `state.mjs` (memory between runs), `net.mjs` (timeouts and retries).
