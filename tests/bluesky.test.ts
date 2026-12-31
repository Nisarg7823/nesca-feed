import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { normalisePost, type BlueskyPost } from "@/lib/providers/bluesky";

const post: BlueskyPost = {
  uri: "at://did:plc:1/app.bsky.feed.post/3abc",
  author: { did: "did:plc:1", handle: "ana.test", displayName: "Ana" },
  record: { text: "Hello #AI", createdAt: "2026-12-30T10:00:00Z", facets: [{ features: [{ $type: "tag", tag: "AI" }] }] },
  indexedAt: "2026-12-30T10:00:02Z",
};

describe("normalisePost", () => {
  it("maps a post to the shared shape", () => {
    expect(normalisePost(post)).toMatchObject({
      type: "post",
      text: "Hello #AI",
      tags: ["AI"],
      creator: { name: "Ana", handle: "@ana.test" },
      publishedAt: "2026-12-30T10:00:00Z",
      url: "https://bsky.app/profile/ana.test/post/3abc",
    });
  });
  it("skips adult posts and people who opted out of signed-out viewing", () => {
    expect(normalisePost({ ...post, labels: [{ val: "porn" }] })).toBeNull();
    expect(normalisePost({ ...post, author: { ...post.author, labels: [{ val: "!no-unauthenticated" }] } })).toBeNull();
  });
  it("does not trust a time in the future", () => {
    const early = { ...post, record: { ...post.record, createdAt: "2030-01-01T00:00:00Z" } };
    expect(normalisePost(early)?.publishedAt).toBe(post.indexedAt);
  });
  it("finds media inside a quote post, and links videos out", () => {
    const images = { $type: "app.bsky.embed.images#view", images: [{ thumb: "https://cdn.test/1", alt: "a" }] };
    expect(normalisePost({ ...post, embed: { $type: "app.bsky.embed.recordWithMedia#view", media: images } })?.type).toBe("image");
    const video = { $type: "app.bsky.embed.video#view", thumbnail: "https://cdn.test/2" };
    expect(normalisePost({ ...post, embed: video })).toMatchObject({ type: "video", media: [{ kind: "still" }] });
  });
});

describe("session", () => {
  const calls: string[] = [];
  let expireNext = false;

  beforeEach(() => {
    calls.length = 0;
    expireNext = false;
    vi.resetModules();
    vi.stubEnv("BLUESKY_HANDLE", "me.test");
    vi.stubEnv("BLUESKY_APP_PASSWORD", "not-a-real-password");
    vi.stubGlobal("fetch", async (input: string) => {
      const url = new URL(input);
      const method = url.pathname.split(".").pop()!;
      calls.push(`${url.host} ${method}`);
      if (method === "searchPosts" && expireNext) {
        expireNext = false;
        return Response.json({ error: "ExpiredToken" }, { status: 400 });
      }
      if (method === "searchPosts") return Response.json({ posts: [post] });
      const service = [{ id: "#atproto_pds", serviceEndpoint: "https://pds.test" }];
      return Response.json({ accessJwt: "a", refreshJwt: "r", didDoc: { service } });
    });
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it("signs in once for several searches, calls the account's PDS and removes repeats", async () => {
    const { bluesky } = await import("@/lib/providers/bluesky");
    expect(await bluesky.fetchItems(["ai", "robotics"])).toHaveLength(1);
    await bluesky.fetchItems(["cricket"]);
    expect(calls).toEqual([
      "bsky.social createSession",
      "pds.test searchPosts",
      "pds.test searchPosts",
      "pds.test searchPosts",
    ]);
  });
  it("renews an expired session and repeats the search", async () => {
    const { bluesky } = await import("@/lib/providers/bluesky");
    await bluesky.fetchItems(["ai"]);
    expireNext = true;
    expect(await bluesky.fetchItems(["ai"])).toHaveLength(1);
    expect(calls.slice(-3)).toEqual(["pds.test searchPosts", "pds.test refreshSession", "pds.test searchPosts"]);
  });
});
