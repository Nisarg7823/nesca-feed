import type { NextRequest } from "next/server";
import { buildFeed } from "@/lib/feed";
import { secondsToWait } from "@/lib/rateLimit";
import { MAX_TOPICS, MAX_TOPIC_LENGTH, parseTopics } from "@/lib/topics";

// Leaves room for a slow source: each call may take 8 seconds.
export const maxDuration = 60;

const MAX_INPUT = MAX_TOPICS * (MAX_TOPIC_LENGTH + 20);

export async function GET(request: NextRequest) {
  // Vercel sets x-real-ip itself, so a visitor cannot fake it there.
  const wait = secondsToWait(request.headers.get("x-real-ip") ?? "local");
  if (wait > 0) {
    return Response.json(
      { error: `Too many requests. Try again in ${wait} seconds.` },
      { status: 429, headers: { "Retry-After": String(wait) } },
    );
  }

  const input = request.nextUrl.searchParams.get("tags") ?? "";
  if (input.length > MAX_INPUT) return Response.json({ error: "Those topics are too long." }, { status: 400 });

  const { topics } = parseTopics(input);
  if (topics.length === 0) return Response.json({ error: "Add at least one topic." }, { status: 400 });

  return Response.json(await buildFeed(topics), { headers: { "Cache-Control": "no-store" } });
}
