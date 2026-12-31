import { PLATFORM_NAMES, type Platform } from "@/lib/types";

const COLOURS: Record<Platform, string> = {
  youtube: "#ff0000",
  mastodon: "#6364ff",
  bluesky: "#1185fe",
};

export function PlatformBadge({ platform }: { platform: Platform }) {
  return (
    <span className="flex shrink-0 items-center gap-1.5 text-sm font-medium">
      <span aria-hidden className="size-2.5 rounded-full" style={{ background: COLOURS[platform] }} />
      {PLATFORM_NAMES[platform]}
    </span>
  );
}
