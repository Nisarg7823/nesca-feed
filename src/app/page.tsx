import { Suspense } from "react";
import { Feed } from "@/components/Feed";

export default function Home() {
  return (
    <main className="mx-auto max-w-xl px-4 py-8">
      <h1 className="text-2xl font-semibold tracking-tight">Topic feed</h1>
      <p className="mt-1 text-muted">Recent posts and videos on the topics you choose, newest first.</p>
      <Suspense>
        <Feed />
      </Suspense>
    </main>
  );
}
