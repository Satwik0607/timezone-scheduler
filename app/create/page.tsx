"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

export default function CreateRoomPage() {
  const router = useRouter();

  const [title, setTitle] = useState("");
  const [dateStart, setDateStart] = useState("");
  const [dateEnd, setDateEnd] = useState("");
  const [meetingLength, setMeetingLength] = useState(30);
  const [workStart, setWorkStart] = useState(9);
  const [workEnd, setWorkEnd] = useState(18);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      // Auto-detect the host's timezone from the browser. The server cannot
      // know this — only the browser knows where the user is.
      const hostTimezone =
        Intl.DateTimeFormat().resolvedOptions().timeZone ?? "UTC";

      const res = await fetch("/api/rooms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          dateStart,
          dateEnd,
          meetingLength,
          workStart,
          workEnd,
          hostTimezone,
        }),
      });

      const json = await res.json();

      if (!res.ok) {
        setError(json.error ?? "Something went wrong");
        setSubmitting(false);
        return;
      }

      // Navigate to the new room page. `router.push` is a client-side
      // navigation — no full page reload.
      router.push(`/room/${json.room.id}`);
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
            href="/"
            className="font-mono text-xs uppercase tracking-widest text-muted hover:text-ink transition-colors"
          >
            ← Back
          </Link>
          <span className="font-mono text-xs uppercase tracking-widest text-muted">
            New Room
          </span>
        </div>
      </header>

      <section className="mx-auto max-w-3xl px-6 py-16">
        <h1 className="font-serif text-4xl md:text-5xl tracking-tight mb-3">
          Create a scheduling room
        </h1>
        <p className="text-muted mb-10">
          Set the bounds. Participants will mark their free time inside them.
        </p>

        <form onSubmit={handleSubmit} className="space-y-8">
          {/* Title */}
          <div>
            <label className="block font-mono text-xs uppercase tracking-widest text-muted mb-2">
              Room title
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Team sync"
              required
              className="w-full rounded-md border border-border bg-surface px-4 py-3 text-ink placeholder:text-muted/60 focus:outline-none focus:border-accent focus:ring-1 focus:ring-accent"
            />
          </div>

          {/* Date range */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block font-mono text-xs uppercase tracking-widest text-muted mb-2">
                Start date
              </label>
              <input
                type="date"
                value={dateStart}
                onChange={(e) => setDateStart(e.target.value)}
                required
                className="w-full rounded-md border border-border bg-surface px-4 py-3 text-ink focus:outline-none focus:border-accent focus:ring-1 focus:ring-accent"
              />
            </div>
            <div>
              <label className="block font-mono text-xs uppercase tracking-widest text-muted mb-2">
                End date
              </label>
              <input
                type="date"
                value={dateEnd}
                onChange={(e) => setDateEnd(e.target.value)}
                required
                className="w-full rounded-md border border-border bg-surface px-4 py-3 text-ink focus:outline-none focus:border-accent focus:ring-1 focus:ring-accent"
              />
            </div>
          </div>

          {/* Meeting length */}
          <div>
            <label className="block font-mono text-xs uppercase tracking-widest text-muted mb-2">
              Meeting length
            </label>
            <div className="flex gap-3">
              {[30, 60].map((mins) => (
                <button
                  key={mins}
                  type="button"
                  onClick={() => setMeetingLength(mins)}
                  className={`rounded-md border px-5 py-2 text-sm font-medium transition-colors ${
                    meetingLength === mins
                      ? "border-accent bg-accent text-white"
                      : "border-border bg-surface text-ink hover:border-ink"
                  }`}
                >
                  {mins} minutes
                </button>
              ))}
            </div>
          </div>

          {/* Working hours */}
          <div>
            <label className="block font-mono text-xs uppercase tracking-widest text-muted mb-2">
              Your working hours (local time)
            </label>
            <div className="flex items-center gap-3">
              <select
                value={workStart}
                onChange={(e) => setWorkStart(Number(e.target.value))}
                className="rounded-md border border-border bg-surface px-4 py-3 text-ink focus:outline-none focus:border-accent focus:ring-1 focus:ring-accent"
              >
                {Array.from({ length: 24 }, (_, i) => i).map((h) => (
                  <option key={h} value={h}>
                    {String(h).padStart(2, "0")}:00
                  </option>
                ))}
              </select>
              <span className="text-muted text-sm">to</span>
              <select
                value={workEnd}
                onChange={(e) => setWorkEnd(Number(e.target.value))}
                className="rounded-md border border-border bg-surface px-4 py-3 text-ink focus:outline-none focus:border-accent focus:ring-1 focus:ring-accent"
              >
                {Array.from({ length: 24 }, (_, i) => i).map((h) => (
                  <option key={h} value={h}>
                    {String(h).padStart(2, "0")}:00
                  </option>
                ))}
              </select>
            </div>
          </div>

          {error && (
            <div className="rounded-md border border-accent bg-accent/10 px-4 py-3 text-sm text-accent">
              {error}
            </div>
          )}

          {/* Submit */}
          <div className="pt-4 flex items-center gap-4">
            <button
              type="submit"
              disabled={submitting}
              className="rounded-md bg-accent px-6 py-3 text-sm font-semibold text-white hover:bg-accent-hover transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {submitting ? "Creating..." : "Create room"}
            </button>
            <span className="font-mono text-xs text-muted">
              No login required
            </span>
          </div>
        </form>
      </section>
    </main>
  );
}