const WINDOW_MS = 60_000;
const MAX_REQUESTS = 30;
const MAX_TRACKED = 5_000;

const windows = new Map<string, { count: number; resetAt: number }>();

/**
 * Allows 30 requests a minute per visitor. Returns the seconds to wait, or 0.
 * Best effort: each serverless instance counts on its own, and counts vanish with it.
 */
export function secondsToWait(visitor: string, now = Date.now()): number {
  const current = windows.get(visitor);
  if (!current || current.resetAt <= now) {
    if (windows.size >= MAX_TRACKED) windows.clear();
    windows.set(visitor, { count: 1, resetAt: now + WINDOW_MS });
    return 0;
  }
  current.count++;
  return current.count > MAX_REQUESTS ? Math.ceil((current.resetAt - now) / 1000) : 0;
}
