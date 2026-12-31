"use client";

import { useRef, useState } from "react";
import { FILLER_WORDS, MAX_TOPICS, parseTopics } from "@/lib/topics";

type Props = { topics: string[]; onChange: (topics: string[]) => void };

export function TopicBar({ topics, onChange }: Props) {
  const [draft, setDraft] = useState("");
  const [note, setNote] = useState("");
  const input = useRef<HTMLInputElement>(null);

  function add(event: React.FormEvent) {
    event.preventDefault();
    const typed = parseTopics(draft);
    if (typed.topics.length === 0) return;
    const next = parseTopics([...topics, ...typed.topics].join(","));
    const notes = [];
    if (typed.ignored.length > 0) notes.push(`Left out: ${typed.ignored.join(", ")}.`);
    if (typed.overLimit || next.overLimit) notes.push(`Only ${MAX_TOPICS} topics fit. Remove one to add another.`);
    setNote(notes.join(" "));
    setDraft("");
    if (next.topics.length !== topics.length) onChange(next.topics);
  }

  function remove(topic: string) {
    setNote("");
    onChange(topics.filter((other) => other !== topic));
    // The button that had focus is about to go, so give keyboard users a place to continue.
    input.current?.focus();
  }

  return (
    <section aria-label="Topics" className="mt-6">
      <form onSubmit={add} className="flex gap-2">
        <label htmlFor="topic" className="sr-only">
          Add a topic
        </label>
        <input
          ref={input}
          id="topic"
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          maxLength={120}
          autoComplete="off"
          placeholder="Add a topic, such as robotics"
          className="min-w-0 flex-1 rounded-lg border border-line bg-card px-3 py-2.5 placeholder:text-muted"
        />
        <button className="rounded-lg bg-accent px-4 py-2.5 font-medium text-on-accent">Add</button>
      </form>

      {topics.length > 0 && (
        <ul className="mt-3 flex flex-wrap gap-2">
          {topics.map((topic) => (
            <li key={topic} className="flex max-w-full items-center rounded-full border border-line bg-card pl-3">
              <span className="truncate">{topic}</span>
              <button
                type="button"
                onClick={() => remove(topic)}
                aria-label={`Remove ${topic}`}
                className="flex size-9 shrink-0 items-center justify-center rounded-full text-muted hover:text-ink"
              >
                ×
              </button>
            </li>
          ))}
        </ul>
      )}

      <p className="mt-2 text-sm text-muted">
        {topics.length > 1 && "Shows posts about any of these topics. "}
        Up to {MAX_TOPICS}. Words such as {FILLER_WORDS.slice(0, 3).join(", ")} and updates are left out.
      </p>
      <p role="status" className="text-sm font-medium">
        {note}
      </p>
    </section>
  );
}
