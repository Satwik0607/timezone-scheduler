import Link from "next/link";

export const instant = false;

export default async function RoomPage({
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
            href="/"
            className="font-mono text-xs uppercase tracking-widest text-muted hover:text-ink transition-colors"
          >
            ← Home
          </Link>
          <span className="font-mono text-xs uppercase tracking-widest text-muted">
            Room {id}
          </span>
        </div>
      </header>

      <section className="mx-auto max-w-3xl px-6 py-16">
        <h1 className="font-serif text-4xl md:text-5xl tracking-tight mb-3">
          Room {id}
        </h1>
        <p className="text-muted">
          This is a placeholder. Room details will load here in the next step.
        </p>
      </section>
    </main>
  );
}