"use client";

import { useEffect, useState } from "react";
import type { FeedResponse } from "@/lib/types";

type Result = { key: string; data?: FeedResponse; error?: string };

/** Loads the feed for a set of topics. A newer request cancels the one before it. */
export function useFeed(topics: string[]) {
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<Result>({ key: "" });
  const tags = topics.join(",");
  const key = tags && `${attempt}:${tags}`;

  useEffect(() => {
    if (!key) return;
    const controller = new AbortController();
    load(tags, controller.signal)
      .then((data) => setResult({ key, data }))
      .catch((error: Error) => {
        if (!controller.signal.aborted) setResult({ key, error: error.message });
      });
    return () => controller.abort();
  }, [key, tags]);

  // A result for other topics is out of date, so it counts as still loading.
  const current = result.key === key ? result : undefined;
  return {
    data: current?.data,
    error: current?.error,
    loading: key !== "" && !current,
    refresh: () => setAttempt((count) => count + 1),
  };
}

async function load(tags: string, signal: AbortSignal): Promise<FeedResponse> {
  const response = await fetch(`/api/feed?tags=${encodeURIComponent(tags)}`, { signal }).catch((error) => {
    throw signal.aborted ? error : new Error("Could not reach the server. Check your connection.");
  });
  const body = await response.json().catch(() => null);
  if (!response.ok || !body) throw new Error(body?.error ?? "The server had a problem. Try again.");
  return body;
}
