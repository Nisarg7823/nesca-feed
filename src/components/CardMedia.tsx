"use client";

import type { FeedItem, Media } from "@/lib/types";
import { EmbedPlayer } from "./EmbedPlayer";

const FRAME = "w-full rounded-lg bg-page object-cover";

export function CardMedia({ item }: { item: FeedItem }) {
  if (item.media.length === 0) return null;
  return (
    <div className={`mt-3 grid gap-1.5 ${item.media.length > 1 ? "grid-cols-2" : ""}`}>
      {item.media.slice(0, 4).map((media, index) => (
        <MediaView key={index} media={media} single={item.media.length === 1} />
      ))}
    </div>
  );
}

function MediaView({ media, single }: { media: Media; single: boolean }) {
  const shape = single ? "max-h-[28rem]" : "aspect-square";
  switch (media.kind) {
    case "image":
      return (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={media.url} alt={media.alt} loading="lazy" referrerPolicy="no-referrer" className={`${FRAME} ${shape}`} />
      );
    case "video":
      return (
        <video controls preload="none" playsInline poster={media.preview} src={media.url} aria-label={media.alt || "Video"} className={`${FRAME} aspect-video`} />
      );
    case "embed":
      return <EmbedPlayer media={media} />;
    default:
      return null;
  }
}
