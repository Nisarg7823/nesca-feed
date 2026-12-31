import { fetchJson } from "../http";
import { htmlToText, safeUrl } from "../text";
import { toHashtag } from "../topics";
import type { FeedItem, Media, Provider } from "../types";

type Attachment = { type: string; url: string | null; preview_url: string | null; description: string | null };

export type MastodonStatus = {
  id: string;
  created_at: string;
  sensitive: boolean;
  spoiler_text: string;
  url: string | null;
  uri: string;
  content: string;
  account: { acct: string; display_name: string; url: string; avatar_static: string };
  media_attachments: Attachment[];
  tags: { name: string }[];
};

/** `MASTODON_INSTANCE=off` turns the source off. */
function instance() {
  return process.env.MASTODON_INSTANCE?.trim() || "mastodon.social";
}

export const mastodon: Provider = {
  platform: "mastodon",
  cacheSeconds: 120,
  isConfigured: () => instance() !== "off",
  async fetchItems(topics) {
    const [first, ...others] = [...new Set(topics.map(toHashtag))].filter(Boolean);
    if (!first) return [];
    const url = new URL(`https://${instance()}/api/v1/timelines/tag/${encodeURIComponent(first)}`);
    url.searchParams.set("limit", "40");
    for (const tag of others) url.searchParams.append("any[]", tag);
    const statuses = (await fetchJson(url)) as MastodonStatus[];
    return statuses.flatMap((status) => normaliseStatus(status, instance()) ?? []);
  },
};

export function normaliseStatus(status: MastodonStatus, host: string): FeedItem | null {
  if (status.sensitive || status.spoiler_text) return null;
  const url = safeUrl(status.url) ?? safeUrl(status.uri);
  const creatorUrl = safeUrl(status.account.url);
  if (!url || !creatorUrl) return null;

  const media = status.media_attachments.flatMap((attachment) => toMedia(attachment) ?? []);
  const { acct } = status.account;
  return {
    id: `mastodon:${status.id}`,
    platform: "mastodon",
    type: media.some((item) => item.kind === "video") ? "video" : media.length > 0 ? "image" : "post",
    text: htmlToText(status.content),
    tags: status.tags.map((tag) => tag.name),
    creator: {
      name: status.account.display_name || acct,
      // Local accounts come without a host.
      handle: `@${acct.includes("@") ? acct : `${acct}@${host}`}`,
      avatar: safeUrl(status.account.avatar_static),
      url: creatorUrl,
    },
    publishedAt: status.created_at,
    url,
    media,
  };
}

function toMedia(attachment: Attachment): Media | null {
  const url = safeUrl(attachment.url);
  if (!url) return null;
  const alt = attachment.description ?? "";
  if (attachment.type === "image") return { kind: "image", url: safeUrl(attachment.preview_url) ?? url, alt };
  if (attachment.type === "video" || attachment.type === "gifv") {
    return { kind: "video", url, preview: safeUrl(attachment.preview_url), alt };
  }
  return null;
}
