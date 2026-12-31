import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fetchJson } from "@/lib/http";
import { secondsToWait } from "@/lib/rateLimit";

describe("fetchJson", () => {
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  async function run(...statuses: number[]) {
    const fetch = vi.fn(async () => Response.json({ ok: true }, { status: statuses.shift() }));
    vi.stubGlobal("fetch", fetch);
    const settled = fetchJson("https://a.test").then(
      (value) => ({ value }),
      (error) => ({ state: error.state }),
    );
    await vi.runAllTimersAsync();
    return { ...(await settled), calls: fetch.mock.calls.length };
  }

  it("retries once after a server fault", async () => {
    expect(await run(503, 200)).toEqual({ value: { ok: true }, calls: 2 });
    expect(await run(503, 503)).toEqual({ state: "unavailable", calls: 2 });
  });
  it("does not retry a refusal", async () => {
    expect(await run(429)).toEqual({ state: "rate_limited", calls: 1 });
    expect(await run(403)).toEqual({ state: "unavailable", calls: 1 });
  });
  it("explains a timeout", async () => {
    vi.stubGlobal("fetch", async () => {
      throw new DOMException("late", "TimeoutError");
    });
    await expect(fetchJson("https://a.test")).rejects.toMatchObject({ message: "No answer within 8 seconds" });
  });
});

it("limits a visitor to 30 requests a minute", () => {
  for (let count = 0; count < 30; count++) expect(secondsToWait("a", 0)).toBe(0);
  expect(secondsToWait("a", 15_000)).toBe(45);
  expect(secondsToWait("b", 15_000)).toBe(0);
  expect(secondsToWait("a", 60_000)).toBe(0);
});
