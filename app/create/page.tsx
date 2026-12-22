"use client";

import { useState } from "react";
import Link from "next/link";

export default function CreateRoomPage() {
  const [title, setTitle] = useState("");
  const [dateStart, setDateStart] = useState("");
  const [dateEnd, setDateEnd] = useState("");
  const [meetingLength, setMeetingLength] = useState(30);
  const [workStart, setWorkStart] = useState(9);
  const [workEnd, setWorkEnd] = useState(18);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const payload = {
      title,
      dateStart,
      dateEnd,
      meetingLength,
      workStart,
      workEnd,
    };
    console.log("Form payload:", payload);
    alert("Form captured! Check the browser console for the payload.");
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

          {/* Submit */}
          <div className="pt-4 flex items-center gap-4">
            <button
              type="submit"
              className="rounded-md bg-accent px-6 py-3 text-sm font-semibold text-white hover:bg-accent-hover transition-colors"
            >
              Create room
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