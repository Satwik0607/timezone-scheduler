import Link from "next/link";

export const instant = false;

export default async function AvailabilityPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  return (
    <main className="min-h-screen bg-paper text-ink">
      <header className="border-b border-border">
        <div className="mx-auto max-w-3xl px-6 py-4 flex items-center justify-between">
          <Link
            href={`/room/${id}`}
            className="font-mono text-xs uppercase tracking-widest text-muted hover:text-ink transition-colors"
          >
            ← Room
          </Link>
          <span className="font-mono text-xs uppercase tracking-widest text-muted">
            Availability
          </span>
        </div>
      </header>

      <section className="mx-auto max-w-3xl px-6 py-16">
        <h1 className="font-serif text-4xl md:text-5xl tracking-tight mb-3">
          Mark your availability
        </h1>
        <p className="text-muted">
          The availability grid is coming in the next step. You have joined the
          room — check the room page to see yourself in the participant list.
        </p>
      </section>
    </main>
  );
}