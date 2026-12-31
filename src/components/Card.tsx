import { exactTime, formatDuration, relativeTime } from "@/lib/format";
import { PLATFORM_NAMES, type FeedItem } from "@/lib/types";
import { CardMedia } from "./CardMedia";
import { PlatformBadge } from "./PlatformBadge";

export function Card({ item, now }: { item: FeedItem; now: number }) {
  const { creator } = item;
  const external = { target: "_blank", rel: "noopener noreferrer" };
  return (
    <article className="rounded-xl border border-line bg-card p-4">
      <header className="flex items-center gap-3">
        <Avatar name={creator.name} src={creator.avatar} />
        <div className="min-w-0 flex-1">
          <a href={creator.url} {...external} className="block truncate font-medium hover:underline">
            {creator.name}
          </a>
          <p className="flex gap-1.5 text-sm text-muted">
            {creator.handle && <span className="truncate">{creator.handle}</span>}
            {creator.handle && <span aria-hidden>·</span>}
            <time dateTime={item.publishedAt} title={exactTime(item.publishedAt)} className="shrink-0">
              {relativeTime(item.publishedAt, now)}
            </time>
          </p>
        </div>
        <PlatformBadge platform={item.platform} />
      </header>

      {item.title && <h2 className="mt-3 font-semibold wrap-anywhere">{item.title}</h2>}
      {item.text && <p className="mt-3 line-clamp-8 whitespace-pre-line wrap-anywhere">{item.text}</p>}
      <CardMedia item={item} />

      <footer className="mt-3 flex items-center justify-between gap-3 text-sm">
        <a href={item.url} {...external} className="py-1 font-medium text-accent underline-offset-4 hover:underline">
          View original on {PLATFORM_NAMES[item.platform]}
        </a>
        {item.durationSeconds !== undefined && (
          <span className="text-muted">{formatDuration(item.durationSeconds)}</span>
        )}
      </footer>
    </article>
  );
}

function Avatar({ name, src }: { name: string; src?: string }) {
  if (src) {
    // Remote hosts are not known in advance, so next/image cannot be configured for them.
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={src} alt="" loading="lazy" referrerPolicy="no-referrer" className="size-10 rounded-full bg-page object-cover" />;
  }
  return (
    <span aria-hidden className="flex size-10 shrink-0 items-center justify-center rounded-full bg-page font-medium">
      {[...name][0]?.toUpperCase()}
    </span>
  );
}
