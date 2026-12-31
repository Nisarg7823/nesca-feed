import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Privacy | Topic feed" };

const LINK = "text-accent underline underline-offset-4";

export default function Privacy() {
  return (
    <main className="mx-auto max-w-xl space-y-4 px-4 py-8 leading-relaxed">
      <Link href="/" className={LINK}>
        Back to the feed
      </Link>
      <h1 className="text-2xl font-semibold tracking-tight">Privacy</h1>
      <p>There are no accounts, and this app sets no cookies and runs no analytics.</p>

      <h2 className="pt-2 text-lg font-semibold">What the app handles</h2>
      <p>
        The topics you enter are part of the page address. Our server sends them to YouTube, Mastodon and Bluesky to
        find matching posts. It does not send your IP address to them.
      </p>
      <p>
        Your IP address is held in memory for about a minute to limit how often one visitor can call the server. Our
        host, Vercel, may also keep standard request logs.
      </p>
      <p>
        Results are cached per set of topics, not per person: 30 minutes for YouTube and 2 minutes for the others.
      </p>

      <h2 className="pt-2 text-lg font-semibold">What your browser loads from others</h2>
      <p>
        Pictures, thumbnails and Mastodon videos load straight from the servers that host them, so those servers see
        your IP address. YouTube&apos;s player loads only when you press play, and YouTube may then store data on your
        device.
      </p>

      <h2 className="pt-2 text-lg font-semibold">YouTube API Services</h2>
      <p>
        This app uses YouTube API Services to search public videos. It never asks for access to your Google account
        and holds no data about it. By using the app you agree to the{" "}
        <a href="https://www.youtube.com/t/terms" className={LINK}>
          YouTube Terms of Service
        </a>
        . Google&apos;s handling of data is covered by the{" "}
        <a href="https://policies.google.com/privacy" className={LINK}>
          Google Privacy Policy
        </a>
        , and you can review apps with access to your Google account in your{" "}
        <a href="https://security.google.com/settings/security/permissions" className={LINK}>
          Google security settings
        </a>
        .
      </p>

      <h2 className="pt-2 text-lg font-semibold">Contact</h2>
      <p>
        Questions or a post you want removed:{" "}
        <a href="https://github.com/Nisarg7823/nesca-feed/issues" className={LINK}>
          open an issue on GitHub
        </a>
        . Issues are public, so leave out private details.
      </p>
    </main>
  );
}
