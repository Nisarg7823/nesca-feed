import { fetchJson, SourceError } from "../http";
import type { FeedItem, Provider } from "../types";

const API = "https://www.googleapis.com/youtube/v3";
const DAY_MS = 86_400_000;
/** With fewer results than this from the last 7 days, look back 30. */
const ENOUGH = 5;
const QUOTA_CODES = ["quotaExceeded", "dailyLimitExceeded", "rateLimitExceeded", "userRateLimitExceeded"];

export type YouTubeVideo = {
  id: string;
  snippet: {
    publishedAt: string;
    channelId: string;
    channelTitle: string;
    title: string;
    thumbnails: Record<string, { url: string } | undefined>;
  };
  contentDetails: { duration?: string };
};

export const youtube: Provider = {
  platform: "youtube",
  cacheSeconds: 30 * 60,
  isConfigured: () => Boolean(process.env.YOUTUBE_API_KEY),
  async fetchItems(topics) {
    let ids = await search(topics, 7);
    if (ids.length < ENOUGH) ids = await search(topics, 30);
    if (ids.length === 0) return [];
    // One unit for up to 50 videos. It also returns titles without HTML entities, unlike search.
    const { items } = await call<{ items: YouTubeVideo[] }>("videos", {
      part: "snippet,contentDetails",
      id: ids.join(","),
    });
    return items.map(normaliseVideo);
  },
};

/** Each call uses one of 100 searches a day. */
async function search(topics: string[], days: number): Promise<string[]> {
  const { items } = await call<{ items: { id: { videoId: string } }[] }>("search", {
    part: "id",
    type: "video",
    q: buildQuery(topics),
    publishedAfter: new Date(Date.now() - days * DAY_MS).toISOString(),
    maxResults: "25",
    videoEmbeddable: "true",
    safeSearch: "moderate",
  });
  return items.map((item) => item.id.videoId);
}

async function call<T>(path: string, params: Record<string, string>): Promise<T> {
  try {
    // The key goes in a header so that it never appears in a logged URL.
    return (await fetchJson(`${API}/${path}?${new URLSearchParams(params)}`, {
      headers: { "X-Goog-Api-Key": process.env.YOUTUBE_API_KEY ?? "" },
    })) as T;
  } catch (error) {
    if (error instanceof SourceError && error.code && QUOTA_CODES.includes(error.code)) {
      throw new SourceError("rate_limited", "Today's search allowance is used up. It resets at midnight Pacific time");
    }
    throw error;
  }
}

/** `|` means OR in YouTube search, and quotes keep a phrase together. */
export function buildQuery(topics: string[]): string {
  return topics.map((topic) => (topic.includes(" ") ? `"${topic}"` : topic)).join("|");
}

export function normaliseVideo({ id, snippet, contentDetails }: YouTubeVideo): FeedItem {
  const { high, medium, default: small } = snippet.thumbnails;
  return {
    id: `youtube:${id}`,
    platform: "youtube",
    type: "video",
    title: snippet.title,
    text: "",
    tags: [],
    // Handles and avatars need another API call, so the card shows the channel name only.
    creator: { name: snippet.channelTitle, handle: "", url: `https://www.youtube.com/channel/${snippet.channelId}` },
    publishedAt: snippet.publishedAt,
    url: `https://www.youtube.com/watch?v=${id}`,
    media: [
      {
        kind: "embed",
        url: `https://www.youtube-nocookie.com/embed/${id}`,
        preview: (high ?? medium ?? small)?.url,
        alt: snippet.title,
      },
    ],
    durationSeconds: parseDuration(contentDetails.duration),
  };
}

/** "PT1H2M3S" is 3723. A live stream reports zero, which means unknown. */
export function parseDuration(value = ""): number | undefined {
  const match = /^P(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?)?$/.exec(value);
  if (!match) return undefined;
  const [days, hours, minutes, seconds] = match.slice(1).map((part) => Number(part ?? 0));
  return days * 86_400 + hours * 3_600 + minutes * 60 + seconds || undefined;
}
