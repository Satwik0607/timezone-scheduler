"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";

export default function JoinForm() {
  const params = useParams<{ id: string }>();
  const router = useRouter();

  const [name, setName] = useState("");
  const [timezone, setTimezone] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone ?? "UTC";
    setTimezone(tz);
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const res = await fetch(`/api/rooms/${params.id}/participants`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, timezone }),
      });

      const json = await res.json();

      if (!res.ok) {
        setError(json.error ?? "Something went wrong");
        setSubmitting(false);
        return;
      }

      router.push(`/room/${params.id}/availability?pid=${json.participant.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Network error");
      setSubmitting(false);
    }
  }

  return (
    <main className="min-h-screen bg-paper text-ink">
      <header className="border-b border-border">
        <div className="mx-auto max-w-3xl px-6 py-4 flex items-center justify-between">
          <Link
            href={`/room/${params.id}`}
            className="font-mono text-xs uppercase tracking-widest text-muted hover:text-ink transition-colors"
          >
            ← Room
          </Link>
          <span className="font-mono text-xs uppercase tracking-widest text-muted">
            Join room
          </span>
        </div>
      </header>

      <section className="mx-auto max-w-3xl px-6 py-16">
        <h1 className="font-serif text-4xl md:text-5xl tracking-tight mb-3">
          Join this room
        </h1>
        <p className="text-muted mb-10">
          Enter your name. Your timezone is detected automatically from your browser.
        </p>

        <form onSubmit={handleSubmit} className="space-y-8">
          <div>
            <label className="block font-mono text-xs uppercase tracking-widest text-muted mb-2">
              Your name
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Alice"
              required
              autoFocus
              className="w-full rounded-md border border-border bg-surface px-4 py-3 text-ink placeholder:text-muted/60 focus:outline-none focus:border-accent focus:ring-1 focus:ring-accent"
            />
          </div>

          <div>
            <label className="block font-mono text-xs uppercase tracking-widest text-muted mb-2">
              Detected timezone
            </label>
            <div className="rounded-md border border-border bg-surface px-4 py-3 font-mono text-sm text-ink">
              {timezone || "detecting..."}
            </div>
            <p className="mt-2 text-xs text-muted">
              We store your free-time slots in UTC, so this is only for display.
            </p>
          </div>

          {error && (
            <div className="rounded-md border border-accent bg-accent/10 px-4 py-3 text-sm text-accent">
              {error}
            </div>
          )}

          <div className="pt-4">
            <button
              type="submit"
              disabled={submitting || !timezone}
              className="rounded-md bg-accent px-6 py-3 text-sm font-semibold text-white hover:bg-accent-hover transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {submitting ? "Joining..." : "Join room"}
            </button>
          </div>
        </form>
      </section>
    </main>
  );
}