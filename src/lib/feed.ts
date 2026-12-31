import { unstable_cache } from "next/cache";
import { SourceError } from "./http";
import { mergeItems } from "./merge";
import { bluesky } from "./providers/bluesky";
import { mastodon } from "./providers/mastodon";
import { youtube } from "./providers/youtube";
import { normaliseTopics } from "./topics";
import type { FeedItem, FeedResponse, Provider, SourceStatus } from "./types";

const providers: Provider[] = [youtube, mastodon, bluesky];

type Fetched = { items: FeedItem[]; fetchedAt: string };

export async function buildFeed(topics: string[]): Promise<FeedResponse> {
  const key = normaliseTopics(topics);
  const active = providers.filter((provider) => provider.isConfigured());
  const results = await Promise.allSettled(active.map((provider) => fetchCached(provider, key)));
  const lists = results.map((result) => (result.status === "fulfilled" ? result.value.items : []));
  const items = mergeItems(lists, topics, Date.now());

  const sources = providers.map((provider): SourceStatus => {
    const { platform } = provider;
    const result = results[active.indexOf(provider)];
    if (!result) return { platform, state: "not_configured", count: 0 };
    if (result.status === "fulfilled") {
      const count = items.filter((item) => item.platform === platform).length;
      return { platform, state: "ok", count, fetchedAt: result.value.fetchedAt };
    }
    const error = result.reason;
    if (error instanceof SourceError) return { platform, state: error.state, count: 0, message: error.message };
    console.error(`${platform} failed unexpectedly`, error);
    return { platform, state: "unavailable", count: 0, message: "Something went wrong" };
  });

  return { topics, items, sources };
}

/**
 * Uses the framework's data cache, which outlives a serverless instance.
 * The time slot in the key makes entries expire for good: `revalidate` alone
 * would hand the first visitor after a quiet night yesterday's posts.
 * Errors are thrown, so failures are never cached.
 */
function fetchCached(provider: Provider, topics: string[]): Promise<Fetched> {
  const slot = Math.floor(Date.now() / 1000 / provider.cacheSeconds);
  return unstable_cache(
    async () => ({ items: await provider.fetchItems(topics), fetchedAt: new Date().toISOString() }),
    ["feed-v1", provider.platform, ...topics, String(slot)],
    { revalidate: provider.cacheSeconds },
  )();
}
