import { fetchJson, SourceError } from "../http";
import { safeUrl } from "../text";
import type { FeedItem, Media, Provider } from "../types";

const LOGIN_HOST = "https://bsky.social";
const HIDDEN_LABELS = ["porn", "sexual", "nudity", "sexual-figurative", "graphic-media", "!hide", "!warn"];
/** Set by people who do not want their posts shown to signed-out visitors, which ours all are. */
const SIGNED_IN_ONLY = "!no-unauthenticated";

type Label = { val: string };
type Embed = {
  $type: string;
  images?: { thumb: string; alt: string }[];
  thumbnail?: string;
  alt?: string;
  media?: Embed;
};

export type BlueskyPost = {
  uri: string;
  author: { did: string; handle: string; displayName?: string; avatar?: string; labels?: Label[] };
  record: {
    text: string;
    createdAt: string;
    tags?: string[];
    facets?: { features: { $type: string; tag?: string }[] }[];
  };
  embed?: Embed;
  indexedAt: string;
  labels?: Label[];
};

type Session = { accessJwt: string; refreshJwt: string; host: string };
type SessionReply = {
  accessJwt: string;
  refreshJwt: string;
  didDoc?: { service?: { id: string; serviceEndpoint: string }[] };
};

export const bluesky: Provider = {
  platform: "bluesky",
  cacheSeconds: 120,
  isConfigured: () => Boolean(process.env.BLUESKY_HANDLE && process.env.BLUESKY_APP_PASSWORD),
  async fetchItems(topics) {
    // Search has no OR, so each topic is its own call.
    const pages = await Promise.all(topics.map(searchPosts));
    const byUri = new Map(pages.flat().map((post) => [post.uri, post]));
    return [...byUri.values()].flatMap((post) => normalisePost(post) ?? []);
  },
};

async function searchPosts(topic: string): Promise<BlueskyPost[]> {
  const params = new URLSearchParams({
    q: topic.includes(" ") ? `"${topic}"` : topic,
    sort: "latest",
    limit: "40",
  });
  const { posts } = await withSession(({ host, accessJwt }) =>
    fetchJson(`${host}/xrpc/app.bsky.feed.searchPosts?${params}`, { headers: bearer(accessJwt) }),
  );
  return posts;
}

// Kept for the life of the serverless instance. A promise, so parallel searches share one login.
let session: Promise<Session> | undefined;

async function withSession(call: (session: Session) => Promise<unknown>): Promise<{ posts: BlueskyPost[] }> {
  const used = (session ??= keep(signIn()));
  try {
    return (await call(await used)) as { posts: BlueskyPost[] };
  } catch (error) {
    if (!(error instanceof SourceError && error.code === "ExpiredToken")) throw error;
    // Another search may have renewed it already.
    if (session === used) session = keep(renew(await used));
    return (await call(await session!)) as { posts: BlueskyPost[] };
  }
}

/** Forgets a failed login, so the next request can try again. */
function keep(pending: Promise<Session>): Promise<Session> {
  pending.catch(() => {
    if (session === pending) session = undefined;
  });
  return pending;
}

async function signIn(): Promise<Session> {
  try {
    const reply = await fetchJson(`${LOGIN_HOST}/xrpc/com.atproto.server.createSession`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        identifier: process.env.BLUESKY_HANDLE,
        password: process.env.BLUESKY_APP_PASSWORD,
      }),
    });
    return toSession(reply as SessionReply);
  } catch (error) {
    if (error instanceof SourceError && error.code === "AuthenticationRequired") {
      throw new SourceError("unavailable", "Bluesky refused this server's sign-in");
    }
    throw error;
  }
}

async function renew({ host, refreshJwt }: Session): Promise<Session> {
  try {
    const reply = await fetchJson(`${host}/xrpc/com.atproto.server.refreshSession`, {
      method: "POST",
      headers: bearer(refreshJwt),
    });
    return toSession(reply as SessionReply);
  } catch {
    return signIn();
  }
}

/** Requests go to the server that hosts the account (its PDS), which the login reply names. */
function toSession({ accessJwt, refreshJwt, didDoc }: SessionReply): Session {
  const pds = didDoc?.service?.find((service) => service.id.endsWith("#atproto_pds"));
  return { accessJwt, refreshJwt, host: pds?.serviceEndpoint ?? LOGIN_HOST };
}

function bearer(token: string) {
  return { Authorization: `Bearer ${token}` };
}

export function normalisePost(post: BlueskyPost): FeedItem | null {
  const { author, record } = post;
  const labels = [...(post.labels ?? []), ...(author.labels ?? [])].map((label) => label.val);
  if (labels.some((label) => label === SIGNED_IN_ONLY || HIDDEN_LABELS.includes(label))) return null;

  // A DID also works in profile links, and unlike a handle it is never invalid.
  const profile = `https://bsky.app/profile/${author.handle === "handle.invalid" ? author.did : author.handle}`;
  const media = toMedia(post.embed);
  const facetTags = record.facets?.flatMap((facet) => facet.features.flatMap((feature) => feature.tag ?? [])) ?? [];
  return {
    id: `bluesky:${post.uri}`,
    platform: "bluesky",
    type: media[0]?.kind === "still" ? "video" : media.length > 0 ? "image" : "post",
    text: record.text,
    tags: [...(record.tags ?? []), ...facetTags],
    creator: {
      name: author.displayName || author.handle,
      handle: `@${author.handle}`,
      avatar: safeUrl(author.avatar),
      url: profile,
    },
    // createdAt is set by the author's app and can be in the future; indexedAt is when Bluesky saw it.
    publishedAt: Date.parse(record.createdAt) < Date.parse(post.indexedAt) ? record.createdAt : post.indexedAt,
    url: `${profile}/post/${post.uri.split("/").pop()}`,
    media,
  };
}

function toMedia(embed?: Embed): Media[] {
  if (!embed) return [];
  if (embed.media) return toMedia(embed.media);
  if (embed.images) {
    return embed.images.flatMap(({ thumb, alt }) => (safeUrl(thumb) ? [{ kind: "image" as const, url: thumb, alt }] : []));
  }
  // Bluesky streams HLS, which most browsers cannot play without a library.
  if (embed.$type === "app.bsky.embed.video#view" && safeUrl(embed.thumbnail)) {
    return [{ kind: "still", preview: embed.thumbnail!, alt: embed.alt ?? "" }];
  }
  return [];
}
