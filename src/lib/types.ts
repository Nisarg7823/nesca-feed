export const PLATFORMS = ["youtube", "mastodon", "bluesky"] as const;
export type Platform = (typeof PLATFORMS)[number];

export const PLATFORM_NAMES: Record<Platform, string> = {
  youtube: "YouTube",
  mastodon: "Mastodon",
  bluesky: "Bluesky",
};

export type Media =
  | { kind: "image"; url: string; alt: string }
  | { kind: "video"; url: string; preview?: string; alt: string }
  // A player that loads only when the reader asks for it.
  | { kind: "embed"; url: string; preview?: string; alt: string }
  // A still frame for a video that plays on the original site.
  | { kind: "still"; preview: string; alt: string };

export type FeedItem = {
  id: string;
  platform: Platform;
  type: "video" | "image" | "post";
  title?: string;
  text: string;
  tags: string[];
  creator: { name: string; handle: string; avatar?: string; url: string };
  publishedAt: string;
  url: string;
  media: Media[];
  durationSeconds?: number;
};

export type SourceState = "ok" | "rate_limited" | "unavailable" | "not_configured";

export type SourceStatus = {
  platform: Platform;
  state: SourceState;
  count: number;
  message?: string;
  fetchedAt?: string;
};

export type FeedResponse = {
  topics: string[];
  items: FeedItem[];
  sources: SourceStatus[];
};

export interface Provider {
  platform: Platform;
  /** How long one answer may be reused. */
  cacheSeconds: number;
  isConfigured(): boolean;
  /** Topics arrive lower-cased and sorted. Throws SourceError on failure. */
  fetchItems(topics: string[]): Promise<FeedItem[]>;
}
