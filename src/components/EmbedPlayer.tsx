"use client";

import { useState } from "react";
import type { Media } from "@/lib/types";

/** Shows the thumbnail first. YouTube's player, and its requests, load only on click. */
export function EmbedPlayer({ media }: { media: Extract<Media, { kind: "embed" }> }) {
  const [playing, setPlaying] = useState(false);
  if (playing) {
    return (
      <iframe
        src={`${media.url}?autoplay=1`}
        title={media.alt}
        allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
        // YouTube refuses to play in a page that sends no referrer.
        referrerPolicy="strict-origin-when-cross-origin"
        className="aspect-video w-full rounded-lg"
      />
    );
  }
  return (
    <button
      type="button"
      onClick={() => setPlaying(true)}
      aria-label={`Play ${media.alt}`}
      className="relative aspect-video w-full overflow-hidden rounded-lg bg-page"
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={media.preview} alt="" loading="lazy" className="size-full object-cover" />
      <span aria-hidden className="absolute inset-0 m-auto flex size-14 items-center justify-center rounded-full bg-black/75">
        <svg viewBox="0 0 24 24" className="ml-1 size-7 fill-white">
          <path d="M6 4l14 8-14 8z" />
        </svg>
      </span>
    </button>
  );
}
