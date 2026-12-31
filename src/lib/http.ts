import type { SourceState } from "./types";

const TIMEOUT_MS = 8000;
const RETRY_DELAY_MS = 500;

/** A failure the UI can explain. The message is shown to readers, so it holds no secrets. */
export class SourceError extends Error {
  constructor(
    readonly state: Exclude<SourceState, "ok" | "not_configured">,
    message: string,
    /** The platform's own error code, for providers that need to react to it. */
    readonly code?: string,
  ) {
    super(message);
  }
}

export async function fetchJson(url: string | URL, init: RequestInit = {}): Promise<unknown> {
  let response = await request(url, init);
  // Only a server fault may pass by itself. Repeating a refused request just uses more quota.
  if (response.status >= 500) {
    await new Promise((resolve) => setTimeout(resolve, RETRY_DELAY_MS));
    response = await request(url, init);
  }

  const body: unknown = await response.json().catch(() => null);
  if (response.ok && body !== null) return body;

  const code = errorCode(body);
  if (response.status === 429) throw new SourceError("rate_limited", "Too many requests, try again soon", code);
  throw new SourceError("unavailable", `Answered with an error (${response.status})`, code);
}

async function request(url: string | URL, init: RequestInit): Promise<Response> {
  try {
    return await fetch(url, { ...init, cache: "no-store", signal: AbortSignal.timeout(TIMEOUT_MS) });
  } catch (error) {
    const timedOut = error instanceof Error && error.name === "TimeoutError";
    throw new SourceError("unavailable", timedOut ? "No answer within 8 seconds" : "Could not connect");
  }
}

/** YouTube nests its reason; Bluesky puts a string in `error`. */
function errorCode(body: unknown): string | undefined {
  const error = (body as { error?: unknown } | null)?.error;
  if (typeof error === "string") return error;
  return (error as { errors?: { reason?: string }[] } | undefined)?.errors?.[0]?.reason;
}
