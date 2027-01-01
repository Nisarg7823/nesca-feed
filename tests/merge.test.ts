import { describe, expect, it } from "vitest";
import { mergeItems } from "@/lib/merge";
import type { FeedItem, Platform } from "@/lib/types";

const NOW = Date.parse("2026-12-31T12:00:00Z");
let next = 0;

function item(platform: Platform, hoursAgo: number, extra: Partial<FeedItem> = {}): FeedItem {
  const id = `${platform}:${next++}`;
  return {
    id,
    platform,
    type: "post",
    text: "ai",
    tags: [],
    creator: { name: "Ana", handle: "@ana", url: "https://a.test" },
    publishedAt: new Date(NOW - hoursAgo * 3_600_000).toISOString(),
    url: `https://a.test/${id}`,
    media: [],
    ...extra,
  };
}

const merge = (...lists: FeedItem[][]) => mergeItems(lists, ["AI"], NOW);
const platforms = (items: FeedItem[]) => items.map((entry) => entry.platform[0]).join("");

describe("mergeItems", () => {
  it("sorts newest first", () => {
    const [old, recent] = [item("mastodon", 5), item("bluesky", 1)];
    expect(merge([old], [recent])).toEqual([recent, old]);
  });

  it("allows two in a row while another platform has items, then the rest", () => {
    const posts = [1, 2, 3, 4, 5, 6].map((hours) => item("mastodon", hours));
    const videos = [100, 200].map((hours) => item("youtube", hours));
    expect(platforms(merge(posts, videos))).toBe("mmymmymm");
  });

  it("does not let two busy platforms bury a slower one", () => {
    const busy = (platform: Platform) => Array.from({ length: 10 }, (_, index) => item(platform, index / 10));
    const videos = [100, 200].map((hours) => item("youtube", hours));
    const order = platforms(merge(busy("mastodon"), busy("bluesky"), videos));
    expect(order.indexOf("y")).toBe(4);
    expect(order.lastIndexOf("y")).toBe(9);
  });

  it("drops posts that do not mention a topic, but keeps every YouTube result", () => {
    const text = "She said it rained";
    expect(platforms(merge([item("mastodon", 1, { text })], [item("bluesky", 1, { text })], [item("youtube", 1, { text })]))).toBe("y");
  });

  it("drops items older than 30 days", () => {
    expect(merge([item("mastodon", 24 * 31)])).toEqual([]);
  });

  it("keeps the first of two items with the same link", () => {
    const first = item("mastodon", 5, { url: "https://a.test/post" });
    const copy = item("bluesky", 1, { url: "https://a.test/post/" });
    expect(merge([copy], [first])).toEqual([first]);
  });

  it("keeps the first of two near-identical texts", () => {
    const first = item("mastodon", 5, { text: "New AI model beats the old one at chess https://a.co/1" });
    const copy = item("bluesky", 1, { text: "New AI model beats the old one at chess! https://b.co/2" });
    expect(merge([first], [copy])).toEqual([first]);
  });

  it("keeps short posts that happen to match, and different posts", () => {
    expect(merge([item("mastodon", 1, { text: "I love AI" })], [item("bluesky", 2, { text: "I love AI" })])).toHaveLength(2);
    expect(
      merge([
        item("mastodon", 1, { text: "AI helps doctors read scans much faster today" }),
        item("mastodon", 2, { text: "AI writes poems about rain in seven languages" }),
      ]),
    ).toHaveLength(2);
  });

  it("does not change its input", () => {
    const list = [item("mastodon", 5), item("mastodon", 1)];
    const before = structuredClone(list);
    merge(list);
    expect(list).toEqual(before);
  });
});
