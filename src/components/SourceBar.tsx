"use client";

import { PLATFORM_NAMES, type Platform, type SourceStatus } from "@/lib/types";

type Filter = Platform | "all";
type Props = { sources: SourceStatus[]; filter: Filter; onFilter: (filter: Filter) => void; onRefresh: () => void };

export function SourceBar({ sources, filter, onFilter, onRefresh }: Props) {
  const working = sources.filter((source) => source.state === "ok");
  const total = working.reduce((sum, source) => sum + source.count, 0);

  return (
    <section aria-label="Sources" className="mt-5 border-t border-line pt-4">
      <div className="flex flex-wrap gap-2">
        <FilterButton label={`All ${total}`} active={filter === "all"} onClick={() => onFilter("all")} />
        {working.map(({ platform, count }) => (
          <FilterButton
            key={platform}
            label={`${PLATFORM_NAMES[platform]} ${count}`}
            active={filter === platform}
            onClick={() => onFilter(platform)}
          />
        ))}
      </div>

      <ul className="mt-3 text-sm text-muted">
        {sources.map((source) => (
          <li key={source.platform}>
            <span className="font-medium text-ink">{PLATFORM_NAMES[source.platform]}:</span> {describe(source)}
          </li>
        ))}
      </ul>
      <button type="button" onClick={onRefresh} className="mt-1 py-1 text-sm font-medium text-accent hover:underline">
        Refresh
      </button>
    </section>
  );
}

function describe({ state, count, message, fetchedAt }: SourceStatus): string {
  switch (state) {
    case "ok": {
      const time = fetchedAt && new Date(fetchedAt).toLocaleTimeString("en", { timeStyle: "short" });
      return `OK, ${count} ${count === 1 ? "item" : "items"}, fetched at ${time}`;
    }
    case "rate_limited":
      return `rate limited. ${message}`;
    case "unavailable":
      return `unavailable. ${message}`;
    case "not_configured":
      return "not configured on this server";
  }
}

function FilterButton({ label, active, onClick }: { label: string; active: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={`rounded-full border px-3 py-1.5 text-sm font-medium ${
        active ? "border-accent bg-accent text-on-accent" : "border-line bg-card"
      }`}
    >
      {label}
    </button>
  );
}
