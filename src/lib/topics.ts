export const MAX_TOPICS = 4;
export const MAX_TOPIC_LENGTH = 40;
export const DEFAULT_TOPIC = "AI";

/** Words about freshness, which the feed already covers by sorting on time. */
export const FILLER_WORDS = ["latest", "newest", "recent", "update", "updates", "trending"];

export type ParsedTopics = { topics: string[]; ignored: string[]; overLimit: boolean };

/** Turns "latest AI updates, #robotics" into ["AI", "robotics"]. */
export function parseTopics(input: string): ParsedTopics {
  const topics: string[] = [];
  const ignored: string[] = [];
  let overLimit = false;

  for (const part of input.split(/[,\n]/)) {
    const words = part
      .normalize("NFKC")
      .replace(/[^\p{L}\p{M}\p{N}\s&+.'-]/gu, " ")
      .split(/\s+/)
      .filter(Boolean);
    const kept = words.filter((word) => !FILLER_WORDS.includes(word.toLowerCase()));
    // "updates" on its own is the topic, so keep it.
    const useful = kept.length > 0 ? kept : words;
    if (kept.length > 0) ignored.push(...words.filter((word) => !kept.includes(word)));

    const topic = useful.join(" ").slice(0, MAX_TOPIC_LENGTH).trim();
    if (!/[\p{L}\p{N}]/u.test(topic)) continue;
    if (topics.some((existing) => existing.toLowerCase() === topic.toLowerCase())) continue;
    if (topics.length === MAX_TOPICS) {
      overLimit = true;
      continue;
    }
    topics.push(topic);
  }
  return { topics, ignored, overLimit };
}

/** One form per set of topics, so "AI, robotics" and "Robotics, ai" share a cache entry. */
export function normaliseTopics(topics: string[]): string[] {
  return topics.map((topic) => topic.toLowerCase()).sort();
}

/** "machine learning" becomes "machinelearning", the way hashtags are written. */
export function toHashtag(topic: string): string {
  return topic.toLowerCase().replace(/[^\p{L}\p{M}\p{N}_]/gu, "");
}

/** True if a topic appears as a whole word or as a hashtag. "ai" does not match "said". */
export function mentionsTopic(text: string, tags: string[], topics: string[]): boolean {
  const hashtags = tags.map(toHashtag);
  return topics.some((topic) => {
    const tag = toHashtag(topic);
    const isPlain = tag === topic.toLowerCase().replace(/[\s-]/g, "");
    if (isPlain && hashtags.includes(tag)) return true;
    const phrase = topic.split(/[\s-]+/).map(escapeRegExp).join("[\\s-]*");
    return new RegExp(`(?<![\\p{L}\\p{N}])${phrase}(?![\\p{L}\\p{N}])`, "iu").test(text);
  });
}

function escapeRegExp(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
