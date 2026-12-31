import { afterEach, describe, expect, it, vi } from "vitest";
import { buildQuery, normaliseVideo, parseDuration, youtube } from "@/lib/providers/youtube";

const video = {
  id: "abc",
  snippet: {
    publishedAt: "2026-12-29T08:00:00Z",
    channelId: "UC1",
    channelTitle: "Robot Lab",
    title: "Arms & legs",
    thumbnails: { high: { url: "https://i.ytimg.com/vi/abc/hq.jpg" } },
  },
  contentDetails: { duration: "PT4M5S" },
};

afterEach(() => {
  vi.unstubAllGlobals();
});

/** Answers each call in turn and records the URLs. */
function stubFetch(...bodies: { status?: number; body: unknown }[]) {
  const urls: string[] = [];
  vi.stubGlobal("fetch", async (url: string) => {
    urls.push(String(url));
    const { status = 200, body } = bodies.shift()!;
    return Response.json(body, { status });
  });
  return urls;
}

const found = (count: number) => ({
  body: { items: Array.from({ length: count }, (_, index) => ({ id: { videoId: `v${index}` } })) },
});

it("maps a video to the shared shape", () => {
  expect(normaliseVideo(video)).toMatchObject({
    id: "youtube:abc",
    type: "video",
    title: "Arms & legs",
    creator: { name: "Robot Lab", url: "https://www.youtube.com/channel/UC1" },
    url: "https://www.youtube.com/watch?v=abc",
    durationSeconds: 245,
  });
});

it("reads durations", () => {
  expect(parseDuration("PT1H2M3S")).toBe(3723);
  expect(parseDuration("P1DT1S")).toBe(86401);
  expect(parseDuration("P0D")).toBeUndefined();
  expect(parseDuration(undefined)).toBeUndefined();
});

it("joins topics with OR and quotes phrases", () => {
  expect(buildQuery(["ai", "machine learning"])).toBe('ai|"machine learning"');
});

describe("fetchItems", () => {
  it("uses one search and one details call when there is enough", async () => {
    const urls = stubFetch(found(5), { body: { items: [video] } });
    expect(await youtube.fetchItems(["ai"])).toHaveLength(1);
    expect(urls).toHaveLength(2);
    expect(urls[1]).toContain("/videos?");
  });
  it("looks back 30 days when a week has few results", async () => {
    const urls = stubFetch(found(1), found(0));
    expect(await youtube.fetchItems(["ai"])).toEqual([]);
    const since = (url: string) => Date.parse(new URL(url).searchParams.get("publishedAfter")!);
    expect(Math.round((since(urls[0]) - since(urls[1])) / 86_400_000)).toBe(23);
  });
  it("reports a used-up quota as rate limited", async () => {
    stubFetch({ status: 403, body: { error: { errors: [{ reason: "quotaExceeded" }] } } });
    await expect(youtube.fetchItems(["ai"])).rejects.toMatchObject({ state: "rate_limited" });
  });
  it("reports a refused key as unavailable", async () => {
    stubFetch({ status: 403, body: { error: { errors: [{ reason: "forbidden" }] } } });
    await expect(youtube.fetchItems(["ai"])).rejects.toMatchObject({ state: "unavailable" });
  });
});
