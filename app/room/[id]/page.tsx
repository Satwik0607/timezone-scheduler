import Link from "next/link";
import { notFound } from "next/navigation";
import { getRoomById, getParticipantsByRoomId } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function RoomPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const room = await getRoomById(id);
  if (!room) {
    notFound();
  }

  const participants = await getParticipantsByRoomId(id);
  const sharePath = `/room/${room.id}`;

  return (
    <main className="min-h-screen bg-paper text-ink">
      <header className="border-b border-border">
        <div className="mx-auto max-w-3xl px-6 py-4 flex items-center justify-between">
          <Link
            href="/"
            className="font-mono text-xs uppercase tracking-widest text-muted hover:text-ink transition-colors"
          >
            ← Home
          </Link>
          <span className="font-mono text-xs uppercase tracking-widest text-muted">
            Room {room.id}
          </span>
        </div>
      </header>

      <section className="mx-auto max-w-3xl px-6 py-16">
        <p className="font-mono text-xs uppercase tracking-widest text-muted mb-4">
          Scheduling room
        </p>
        <h1 className="font-serif text-4xl md:text-5xl tracking-tight mb-8">
          {room.title}
        </h1>

        {/* Metadata grid */}
        <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-4 border-y border-border py-6 mb-10">
          <div>
            <dt className="font-mono text-xs uppercase tracking-widest text-muted mb-1">
              Date range
            </dt>
            <dd className="text-ink">
              {room.date_start} → {room.date_end}
            </dd>
          </div>
          <div>
            <dt className="font-mono text-xs uppercase tracking-widest text-muted mb-1">
              Meeting length
            </dt>
            <dd className="text-ink">{room.meeting_length_minutes} minutes</dd>
          </div>
          <div>
            <dt className="font-mono text-xs uppercase tracking-widest text-muted mb-1">
              Host working hours
            </dt>
            <dd className="text-ink">
              {String(room.working_hours_start).padStart(2, "0")}:00 –{" "}
              {String(room.working_hours_end).padStart(2, "0")}:00
            </dd>
          </div>
          <div>
            <dt className="font-mono text-xs uppercase tracking-widest text-muted mb-1">
              Host timezone
            </dt>
            <dd className="font-mono text-sm text-ink">{room.host_timezone}</dd>
          </div>
        </dl>

        {/* Share link */}
        <div className="mb-12">
          <p className="font-mono text-xs uppercase tracking-widest text-muted mb-2">
            Share this link
          </p>
          <div className="rounded-md border border-border bg-surface px-4 py-3 font-mono text-sm text-ink break-all">
            {sharePath}
          </div>
          <p className="mt-2 text-xs text-muted">
            Participants open this link — no login required.
          </p>
        </div>

        {/* Join CTA (Step 13d) */}
        <div className="mb-12">
          <Link
            href={`/room/${room.id}/join`}
            className="inline-block rounded-md bg-accent px-6 py-3 text-sm font-semibold text-white hover:bg-accent-hover transition-colors"
          >
            Join this room
          </Link>
          <p className="mt-2 text-xs text-muted">
            Participants: click here to enter your free time.
          </p>
        </div>

                {/* Results CTA */}
        <div className="mb-12">
          <Link
            href={`/room/${room.id}/results`}
            className="inline-block rounded-md border border-ink px-6 py-3 text-sm font-semibold hover:bg-ink hover:text-paper transition-colors"
          >
            View overlap results
          </Link>
        </div>

        {/* Participants */}
        <div>
          <h2 className="font-serif text-2xl mb-4">
            Participants{" "}
            <span className="text-muted font-sans text-base">
              ({participants.length})
            </span>
          </h2>

          {participants.length === 0 ? (
            <p className="text-muted text-sm">
              No one has joined yet. Share the link above to get started.
            </p>
          ) : (
            <ul className="divide-y divide-border border-y border-border">
              {participants.map((p) => (
                <li
                  key={p.id}
                  className="py-3 flex items-center justify-between"
                >
                  <span className="text-ink">{p.name}</span>
                  <span className="font-mono text-xs text-muted">
                    {p.timezone}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </main>
  );
}