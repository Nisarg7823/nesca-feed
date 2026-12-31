"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { DEFAULT_TOPIC, parseTopics } from "@/lib/topics";
import { PLATFORM_NAMES, type FeedItem, type Platform } from "@/lib/types";
import { Card } from "./Card";
import { SourceBar } from "./SourceBar";
import { TopicBar } from "./TopicBar";
import { useFeed } from "./useFeed";

const PAGE_SIZE = 15;

export function Feed() {
  // The URL holds the topics, so a feed can be shared and the back button works.
  const { topics } = parseTopics(useSearchParams().get("tags") ?? DEFAULT_TOPIC);
  const { data, error, loading, refresh } = useFeed(topics);
  const [filter, setFilter] = useState<Platform | "all">("all");
  const now = useNow();

  function changeTopics(next: string[]) {
    setFilter("all");
    window.history.pushState(null, "", `?tags=${next.map(encodeURIComponent).join(",")}`);
  }

  const items = data?.items.filter((item) => filter === "all" || item.platform === filter) ?? [];
  const allDown = data?.sources.every((source) => source.state !== "ok");

  return (
    <>
      <TopicBar topics={topics} onChange={changeTopics} />
      {data && <SourceBar sources={data.sources} filter={filter} onFilter={setFilter} onRefresh={refresh} />}

      <section aria-label="Feed" aria-busy={loading} className="mt-5">
        {topics.length === 0 && <Message title="Add a topic to start" text="Try cricket, robotics or climate." />}
        {loading && <Loading />}
        {error && <Message title="The feed did not load" text={error} onRetry={refresh} />}
        {allDown && (
          <Message title="No source is answering right now" text="The reasons are listed above." onRetry={refresh} />
        )}
        {data && !allDown && items.length === 0 && (
          <Message
            title={filter === "all" ? "Nothing recent found" : `Nothing recent on ${PLATFORM_NAMES[filter]}`}
            text="Try a broader topic, or check the spelling."
          />
        )}
        {items.length > 0 && <Items key={`${topics}|${filter}`} items={items} now={now} />}
      </section>
    </>
  );
}

/** Reveals items that were already fetched, so "Load more" costs no platform calls. */
function Items({ items, now }: { items: FeedItem[]; now: number }) {
  const [visible, setVisible] = useState(PAGE_SIZE);
  return (
    <>
      <div className="grid grid-cols-1 gap-4">
        {items.slice(0, visible).map((item) => (
          <Card key={item.id} item={item} now={now} />
        ))}
      </div>
      <div className="mt-5 text-center">
        {visible < items.length ? (
          <button
            type="button"
            onClick={() => setVisible(visible + PAGE_SIZE)}
            className="rounded-lg border border-line bg-card px-5 py-2.5 font-medium"
          >
            Load more ({items.length - visible} left)
          </button>
        ) : (
          <p className="text-sm text-muted">That is everything found for now.</p>
        )}
      </div>
    </>
  );
}

function Message({ title, text, onRetry }: { title: string; text: string; onRetry?: () => void }) {
  return (
    <div role="status" className="rounded-xl border border-line bg-card p-6">
      <p className="font-semibold">{title}</p>
      <p className="mt-1 text-muted">{text}</p>
      {onRetry && (
        <button type="button" onClick={onRetry} className="mt-4 rounded-lg bg-accent px-4 py-2 font-medium text-on-accent">
          Try again
        </button>
      )}
    </div>
  );
}

function Loading() {
  return (
    <div role="status" className="grid gap-4">
      <span className="sr-only">Loading posts</span>
      {[0, 1, 2].map((index) => (
        <div key={index} className="h-40 rounded-xl border border-line bg-card motion-safe:animate-pulse" />
      ))}
    </div>
  );
}

/** Ticks once a minute so relative times stay true while the page is open. */
function useNow() {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 60_000);
    return () => clearInterval(timer);
  }, []);
  return now;
}
