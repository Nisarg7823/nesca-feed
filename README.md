# Topic feed

Pick up to four topics and get one feed of recent posts and videos from YouTube, Mastodon and Bluesky. Each card shows the creator, the platform, the time and a link to the original.

**Live:** https://nesca-feed.vercel.app

## Set up

Needs Node 22.

```sh
npm install
cp .env.example .env.local   # optional, see below
npm run dev
```

| Variable | Without it |
|---|---|
| `YOUTUBE_API_KEY` | YouTube is off |
| `BLUESKY_HANDLE`, `BLUESKY_APP_PASSWORD` | Bluesky is off. Use an app password, never the main one |
| `MASTODON_INSTANCE` | Uses `mastodon.social`. Set to `off` to turn Mastodon off |

Every key is optional. The page says which sources are off.

Checks: `npm test`, `npm run lint`, `npm run typecheck`, `npm run build`. Deploy: `npx vercel deploy --prod`.

## How it works

```mermaid
flowchart LR
  B[Browser<br/>topics in the URL] -->|GET /api/feed?tags=| R[Route handler<br/>checks input, limits visitors]
  R --> C{Data cache<br/>per source and topics}
  C -->|miss| Y[YouTube]
  C -->|miss| M[Mastodon]
  C -->|miss| S[Bluesky]
  Y & M & S --> G[mergeItems<br/>relevance, repeats, order]
  G -->|items and a status per source| B
```

- `src/lib/providers/` has one file per platform, all behind the `Provider` interface in `src/lib/types.ts`.
- `src/lib/merge.ts` is one pure function that turns the lists into the feed.
- `src/lib/feed.ts` runs the sources in parallel and caches each one: 30 minutes for YouTube, 2 minutes for the others.
- A source that fails reports why, and the rest of the feed still loads.

## More

- [DECISIONS.md](DECISIONS.md): choices and reasons
- [TESTING.md](TESTING.md): what was run, and what was not
- [docs/PLAN.md](docs/PLAN.md): the phases
