import { describe, expect, it } from "vitest";
import { normaliseStatus, type MastodonStatus } from "@/lib/providers/mastodon";
import { htmlToText, safeUrl } from "@/lib/text";

const status: MastodonStatus = {
  id: "1",
  created_at: "2026-12-30T10:00:00.000Z",
  sensitive: false,
  spoiler_text: "",
  url: "https://example.social/@ana/1",
  uri: "https://example.social/users/ana/statuses/1",
  content: "<p>Robots &amp; <a href='https://x.test'>arms</a></p><p>Second</p>",
  account: { acct: "ana", display_name: "", url: "https://example.social/@ana", avatar_static: "https://example.social/a.png" },
  media_attachments: [],
  tags: [{ name: "robotics" }],
};

describe("normaliseStatus", () => {
  it("maps a post to the shared shape", () => {
    expect(normaliseStatus(status, "example.social")).toMatchObject({
      id: "mastodon:1",
      type: "post",
      text: "Robots & arms\n\nSecond",
      creator: { name: "ana", handle: "@ana@example.social" },
      publishedAt: "2026-12-30T10:00:00.000Z",
      url: "https://example.social/@ana/1",
    });
  });
  it("hides sensitive posts and posts behind a warning", () => {
    expect(normaliseStatus({ ...status, sensitive: true }, "h")).toBeNull();
    expect(normaliseStatus({ ...status, spoiler_text: "Spoiler" }, "h")).toBeNull();
  });
  it("types posts by their media", () => {
    const file = { url: "https://example.social/f", preview_url: null, description: null };
    const withMedia = (type: string) =>
      normaliseStatus({ ...status, media_attachments: [{ ...file, type }] }, "h")?.type;
    expect(withMedia("image")).toBe("image");
    expect(withMedia("gifv")).toBe("video");
    expect(withMedia("audio")).toBe("post");
  });
  it("skips posts without a safe link", () => {
    expect(normaliseStatus({ ...status, url: "javascript:alert(1)", uri: "tag:1" }, "h")).toBeNull();
  });
});

it("removes scripts and leaves escaped markup as text", () => {
  expect(htmlToText("<script>alert(1)</script><p>&lt;b&gt; &#39;hi&#39;<br>there</p>")).toBe("<b> 'hi'\nthere");
});

it("accepts only http links", () => {
  expect(safeUrl("data:text/html,x")).toBeUndefined();
  expect(safeUrl("https://a.test/")).toBe("https://a.test/");
});
