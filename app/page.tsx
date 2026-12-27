import Link from "next/link";

export default function Home() {
  return (
    <main className="min-h-screen bg-paper text-ink">
      {/* Top bar */}
      <header className="border-b border-border">
        <div className="mx-auto max-w-5xl px-6 py-4 flex items-center justify-between">
          <span className="font-mono text-xs uppercase tracking-widest text-muted">
            Timezone Scheduler
          </span>
          <Link
            href="/create"
            className="rounded-md border border-ink px-4 py-2 text-sm font-medium hover:bg-ink hover:text-paper transition-colors"
          >
            New Room
          </Link>
        </div>
      </header>

      {/* Hero */}
      <section className="mx-auto max-w-5xl px-6 pt-24 pb-20">
        <p className="font-mono text-xs uppercase tracking-widest text-muted mb-6">
          For distributed teams · 100% free · No login
        </p>

        <h1 className="font-serif text-5xl md:text-7xl leading-[1.05] tracking-tight max-w-3xl">
          Find the hour that works for
          <span className="text-accent"> everyone</span>.
        </h1>

        <p className="mt-8 max-w-xl text-lg leading-relaxed text-muted">
          A dead-simple timezone overlap scheduler. Share a link, let your team
          mark when they're free in their local time, and we compute the overlap
          in UTC — no mental math, no signup, no 3 AM meetings.
        </p>

        <div className="mt-10 flex items-center gap-4">
          <Link
            href="/create"
            className="rounded-md bg-accent px-6 py-3 text-sm font-semibold text-white hover:bg-accent-hover transition-colors"
          >
            Create a scheduling room
          </Link>
          <span className="font-mono text-xs text-muted">
            No account required
          </span>
        </div>
      </section>

      {/* Three-column explanation */}
      <section className="border-t border-border">
        <div className="mx-auto max-w-5xl px-6 py-16 grid md:grid-cols-3 gap-10">
          <div>
            <p className="font-mono text-xs text-accent mb-3">01</p>
            <h2 className="font-serif text-2xl mb-3">Create a room</h2>
            <p className="text-sm leading-relaxed text-muted">
              Pick a date range and your preferred working hours. We generate a
              short shareable link.
            </p>
          </div>
          <div>
            <p className="font-mono text-xs text-accent mb-3">02</p>
            <h2 className="font-serif text-2xl mb-3">Everyone marks free time</h2>
            <p className="text-sm leading-relaxed text-muted">
              Participants open the link. Their timezone is detected
              automatically from the browser. They click the slots they're free.
            </p>
          </div>
          <div>
            <p className="font-mono text-xs text-accent mb-3">03</p>
            <h2 className="font-serif text-2xl mb-3">See the overlap</h2>
            <p className="text-sm leading-relaxed text-muted">
              We normalize everything to UTC and compute the intersection. You
              get a heatmap and the best slots in your local time.
            </p>
          </div>
        </div>
      </section>

      <footer className="border-t border-border">
        <div className="mx-auto max-w-5xl px-6 py-6 flex items-center justify-between">
          <span className="font-mono text-xs text-muted">
            Global teams · Local time · UTC math
          </span>
          <span className="font-mono text-xs text-muted">
            Store UTC. Display local.
          </span>
        </div>
      </footer>
    </main>
  );
}