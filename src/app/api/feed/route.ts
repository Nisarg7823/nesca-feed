import type { NextRequest } from "next/server";
import { buildFeed } from "@/lib/feed";
import { MAX_TOPICS, MAX_TOPIC_LENGTH, parseTopics } from "@/lib/topics";

// Leaves room for a slow source: each call may take 8 seconds.
export const maxDuration = 60;

const MAX_INPUT = MAX_TOPICS * (MAX_TOPIC_LENGTH + 20);

export async function GET(request: NextRequest) {
  const input = request.nextUrl.searchParams.get("tags") ?? "";
  if (input.length > MAX_INPUT) return Response.json({ error: "Those topics are too long." }, { status: 400 });

  const { topics } = parseTopics(input);
  if (topics.length === 0) return Response.json({ error: "Add at least one topic." }, { status: 400 });

  return Response.json(await buildFeed(topics), { headers: { "Cache-Control": "no-store" } });
}
