import type { FeedItem } from "./types";

/** Newest first. */
export function mergeItems(lists: FeedItem[][]): FeedItem[] {
  return lists.flat().sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt));
}
