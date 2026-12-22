import Link from "next/link";

export default function Home() {
  return (
    <main className="min-h-screen bg-zinc-950 text-white flex flex-col items-center justify-center px-6">
      <div className="max-w-2xl text-center">
        <p className="text-sm uppercase tracking-widest text-emerald-400 mb-4">
          OvEL Labs
        </p>
        <h1 className="text-4xl md:text-6xl font-bold tracking-tight mb-6">
          Global Timezone
          <br />
          Overlap Scheduler
        </h1>
        <p className="text-lg text-zinc-400 mb-10">
          Find meeting times across timezones without the mental math.
        </p>
        <Link
          href="#"
          className="inline-block rounded-lg bg-emerald-500 px-8 py-3 text-base font-semibold text-black hover:bg-emerald-400 transition"
        >
          Create a Room
        </Link>
      </div>
    </main>
  );
}