# Testing

Run on 31 December 2026. "Live" is https://nesca-feed.vercel.app. Only checks that were actually run are marked as passing.

## Automated

`npm test`: 42 tests pass. They cover topic parsing, the three normalisers, session renewal, retries, the visitor limit and the merge function. Mock data exists only here.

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

## Not run yet

- YouTube with a valid key: results, durations, playback, quota use on a repeated search, 5 cards against originals
- Bluesky with a valid app password: results, session reuse, access from the deployment
- The merged order with real items from two or more platforms
- Turning off each source in turn on the deployment
- A screen reader pass
