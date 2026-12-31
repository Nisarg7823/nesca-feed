# Phase plan

One branch per phase, named `phase-N-name`. Each phase ends with lint, types, unit tests and a build passing, then a pull request merged into `main`. `main` is then deployed to Vercel.

| Phase | Branch | What it adds | Done when |
|---|---|---|---|
| 1 | `phase-1-foundation` | Next.js app, plan, decisions, empty deployment | The live URL opens logged out |
| 2 | `phase-2-mastodon-feed` | Topic parsing, shared item shape, provider interface, Mastodon, `/api/feed`, feed UI | A topic typed in the browser shows real Mastodon posts, and changing it refetches |
| 3 | `phase-3-youtube` | Search, durations, click-to-play embed, 30-minute cache | Real videos appear, and repeating the same tags uses no search |
| 4 | `phase-4-bluesky` | App-password session, search through the account's PDS, adult-label filter | Real posts appear, and the session is reused |
| 5 | `phase-5-merge-and-failures` | De-duplication, relevance, recency with a two-in-a-row cap, per-source status, retry, rate limit | One source can fail without breaking the feed |
| 6 | `phase-6-compliance-and-docs` | Privacy page, footer, live tests, README, notes | Every check in `TESTING.md` was run, locally and on the live URL |

YouTube and Bluesky need keys. Their code and unit tests do not, so phases 3 and 4 can merge first, and the live checks follow once the keys are set.

## How a request flows

1. The browser keeps tags in the URL (`/?tags=AI,robotics`) and calls `GET /api/feed?tags=...`.
2. The route validates and normalises the tags, then asks every provider in parallel.
3. Each provider returns items in one shared shape, or fails with a typed reason.
4. One pure function merges the lists. The response holds the items and a status per source.
