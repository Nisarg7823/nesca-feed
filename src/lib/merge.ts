import { mentionsTopic } from "./topics";
import type { FeedItem, Platform } from "./types";

const MAX_AGE_MS = 30 * 86_400_000;
const MAX_IN_A_ROW = 2;
/** Share of words two posts must have in common to count as the same post. */
const SAME_TEXT = 0.85;
/** Shorter texts, such as "Happy new year", match by chance. */
const MIN_WORDS = 6;

/** Turns one list per source into the feed. Pure: the same input gives the same output. */
export function mergeItems(lists: FeedItem[][], topics: string[], now: number): FeedItem[] {
  const wanted = lists.flat().filter((item) => isRecent(item, now) && isRelevant(item, topics));
  return limitRuns(removeRepeats(wanted).sort((a, b) => time(b) - time(a)));
}

function time(item: FeedItem) {
  return Date.parse(item.publishedAt);
}

function isRecent(item: FeedItem, now: number) {
  return now - time(item) <= MAX_AGE_MS;
}

/** YouTube has already matched its results, and its policies say not to alter them. */
function isRelevant(item: FeedItem, topics: string[]) {
  return item.platform === "youtube" || mentionsTopic(item.text, item.tags, topics);
}

/** Goes oldest first, so the original stays and later copies go. */
function removeRepeats(items: FeedItem[]): FeedItem[] {
  const urls = new Set<string>();
  const texts: Set<string>[] = [];
  return items
    .toSorted((a, b) => time(a) - time(b))
    .filter((item) => {
      const url = item.url.replace(/#.*$/, "").replace(/\/$/, "");
      if (urls.has(url)) return false;
      urls.add(url);
      if (item.platform === "youtube") return true;

      const words = wordsOf(item.text);
      if (words.size < MIN_WORDS) return true;
      if (texts.some((other) => overlap(words, other) >= SAME_TEXT)) return false;
      texts.push(words);
      return true;
    });
}

function wordsOf(text: string): Set<string> {
  // Links differ between copies of a post because platforms shorten them.
  const plain = text.toLowerCase().replace(/https?:\/\/\S+/g, " ");
  return new Set(plain.match(/[\p{L}\p{M}\p{N}]+/gu) ?? []);
}

/** Words in both, divided by words in either. */
function overlap(a: Set<string>, b: Set<string>) {
  let shared = 0;
  for (const word of a) if (b.has(word)) shared++;
  return shared / (a.size + b.size - shared);
}

/**
 * Allows two items in a row from one platform while others still have some.
 * Without this, a day of Mastodon posts would bury every video.
 */
function limitRuns(sorted: FeedItem[]): FeedItem[] {
  const waiting = [...sorted];
  const feed: FeedItem[] = [];
  while (waiting.length > 0) {
    const blocked = runPlatform(feed);
    const next = waiting.findIndex((item) => item.platform !== blocked);
    feed.push(...waiting.splice(Math.max(next, 0), 1));
  }
  return feed;
}

/** The platform that has filled the last two places, if one has. */
function runPlatform(feed: FeedItem[]): Platform | undefined {
  const last = feed.slice(-MAX_IN_A_ROW);
  const [first] = last;
  return last.length === MAX_IN_A_ROW && last.every((item) => item.platform === first.platform)
    ? first.platform
    : undefined;
}
