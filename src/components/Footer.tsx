import Link from "next/link";

const LINK = "underline underline-offset-4 hover:text-ink";

export function Footer() {
  return (
    <footer className="mx-auto max-w-xl px-4 pb-10 text-sm text-muted">
      <div className="border-t border-line pt-5">
        <p>
          This app uses YouTube API Services. By using it you agree to the{" "}
          <a href="https://www.youtube.com/t/terms" className={LINK}>
            YouTube Terms of Service
          </a>
          . See also the{" "}
          <a href="https://policies.google.com/privacy" className={LINK}>
            Google Privacy Policy
          </a>{" "}
          and{" "}
          <Link href="/privacy" className={LINK}>
            our privacy page
          </Link>
          .
        </p>
        <p className="mt-2">Posts belong to their authors. Not affiliated with YouTube, Mastodon or Bluesky.</p>
      </div>
    </footer>
  );
}
