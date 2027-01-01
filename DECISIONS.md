# Decisions

Newest last. Each entry is a choice and the reason for it.

1. **mastodon.social is the default instance (31 Dec 2026).** It answers the public tag timeline without a login and accepts `any[]`. Two other instances tried that day, mstdn.social and hachyderm.io, returned 422 for the same request.
2. **YouTube and other sources share one feed, with each YouTube item labelled.** The developer policies forbid presenting mixed results *as YouTube search results*, and separately describe a page showing YouTube and other sources together, which must identify the YouTube items clearly. So every card carries its platform, and YouTube titles, thumbnails and links are shown unmodified.
3. **NOTE.md is not in the repo.** It goes with the submission, where AI use is disclosed.
4. **Commits use the GitHub no-reply address**, so no personal email is published here.
5. **Post HTML becomes plain text on the server.** Rendering no remote HTML at all is simpler and safer than sanitising it in the page. The cost is that links inside a post are not clickable; "View original" covers that.
6. **Posts behind a content warning are hidden too**, not only those marked sensitive, because the warning would otherwise be lost.
7. **The time slot is part of the cache key.** With `revalidate` alone, the first visitor after a quiet spell gets the old entry while a new one loads in the background. A slot makes old entries unreachable. The cost is that two searches either side of a slot boundary both reach the platform.
8. **Filler words are only about freshness** (latest, newest, recent, update, updates, trending). "New" and "news" stay, because "New York" and "news" are real topics. A filler word typed alone is kept as the topic.
9. **YouTube search is ordered by relevance within the last 7 days**, then the feed sorts by time. Ordering the search by date favours whatever was uploaded a minute ago, however weak the match.
10. **Titles come from `videos.list`, not `search.list`.** Search returns HTML-escaped titles, and the details call is needed for durations anyway, at the same one unit.
11. **No channel avatars or handles for YouTube.** They need a third call per feed. The card shows the channel name, a link and an initial.
12. **Bluesky posts from people who opted out of signed-out viewing are skipped.** The `!no-unauthenticated` label asks apps not to show an account to visitors who are not signed in. Our search is signed in, but our visitors are not.
13. **The Bluesky session lives in memory.** Each serverless instance signs in once and renews when told the token expired. Storing tokens in the shared cache would save some logins, but would put credentials in a cache.
14. **Bluesky videos show a still and link out.** They are HLS streams, which most browsers cannot play without an extra library.
15. **YouTube items are exempt from the relevance and similar-text rules.** Its policies say not to modify search results. The feed drops a YouTube item only if the same link appears twice or it is older than 30 days, which the search already excludes. Ordering by time and mixing with other sources is presented as our feed, never as YouTube's results.
16. **When two posts match, the older one stays.** It is more likely to be the original.
17. **"Near-identical" means 85% of words in common**, ignoring links, for posts of six words or more. Shorter posts match by chance.
18. **A source's count is what survives merging**, so the number on a filter matches what it shows.
19. **The per-visitor limit is in memory: 30 requests a minute.** On serverless each instance counts alone, so it slows down a careless client but does not stop a determined one. A shared store would, at the cost of a database. The daily YouTube allowance is protected mainly by the cache.
20. **Removing a topic moves focus to the topic box.** The button that had focus disappears, which left keyboard users at the top of the page.
21. **The YouTube key can be limited by API but not by address.** Requests come from Vercel's changing addresses, and browser-referrer limits do not apply to server calls. So the key should be restricted to YouTube Data API v3 only, and it stays on the server.
22. **No platform waits longer than five places while it has items.** With real data from all three sources, two-in-a-row was not enough: Mastodon and Bluesky took turns and the first video sat at about place 33, past the first page. It is now within the first five.
