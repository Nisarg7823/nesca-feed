# Testing

Run on 31 December 2026 and 1 January 2027. "Live" is https://nesca-feed.vercel.app. Only checks that were actually run are marked as passing.

## Automated

`npm test`: 43 tests pass. They cover topic parsing, the three normalisers, session renewal, retries, the visitor limit and the merge function. Mock data exists only here.

## Real data, Mastodon

| Check | Local | Live |
|---|---|---|
| `AI` | Pass, 40 items | Pass, 40 items |
| Add `robotics` | Pass, 40 items | Pass, 40 items |
| Switch to `cricket` | Pass, 40 items | Pass, 40 items |
| "latest AI updates" becomes `AI` | Pass | Pass |
| Nonsense tag gives an empty result, not an error | Pass | Pass |
| Same tags again, and in another order, reuse the cached result | Pass, same fetch time | Pass, same fetch time |
| Input of 300 characters is refused with a 400 | Pass | Pass |
| No sideways scrolling in a 390 px frame | Failed, then fixed | Pass |
| Add and remove a topic by keyboard, focus kept | Failed, then fixed | Pass |

**Cards against originals.** Eight random cards from the live feed were compared with the post on its home server. Six matched on creator, time and link. One matched on time and link, but its server would not show the author record without a login. One server refused to show the post at all without a login.

## Failures, local

| Check | Result |
|---|---|
| All sources off | Pass, each says "not configured" |
| Mastodon host does not exist | Pass, "Could not connect" |
| YouTube key refused by Google, Bluesky login refused | Pass, both "unavailable", Mastodon still shows 40 items |
| More than 30 requests in a minute | Pass, 429 with the time to wait |

## All three sources together, local, 1 January 2027

| Check | Result |
|---|---|
| `AI` | Pass: YouTube 25, Mastodon 34, Bluesky 23 |
| `AI` and `robotics` | Pass: 25, 34, 55 |
| `cricket` | Pass: 25, 40, 27 |
| "latest AI updates" becomes `AI` | Pass |
| Nonsense tag | Pass, no items and no errors |
| Same tags again, and in another order | Pass: same YouTube fetch time, so no new search |
| Each source off in turn | Pass, the other two still fill the feed |
| Videos near the top of the mixed feed | Failed (about place 33), then fixed (place 5) |
| Video plays in the page, started by keyboard | Pass, and nothing loads from YouTube before that |
| Filter by source, 390 px frame | Pass |
| 4 random YouTube cards against the originals | Pass: title, creator, link, time and duration |
| 4 random Bluesky cards against the originals | Pass: text, creator, link and time |

## Not run yet

- YouTube and Bluesky from the deployment, where the keys are not set yet
- Turning off each source in turn on the deployment
- Renewing a real expired Bluesky session (covered by a unit test only)
- A screen reader pass
