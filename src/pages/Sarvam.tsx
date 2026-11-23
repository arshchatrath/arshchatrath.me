import { usePageMeta } from "@/lib/page-meta";

export default function Sarvam() {
  usePageMeta(
    "Sarvam · Arsh Chatrath",
    "Watch Arsh Chatrath's Sarvam pitch.",
    "/sarvam",
  );

  return (
    <main className="min-h-screen bg-[#0a0a0a] text-[#f5f0e8]">
      <header className="flex items-center justify-between border-b border-white/10 px-5 py-4 sm:px-8">
        <a
          href="/"
          className="font-mono text-xs uppercase tracking-[0.2em] text-[#f5f0e8]/70 transition-colors hover:text-[#00b4d8] sm:text-sm"
        >
          Arsh Chatrath
        </a>
        <a
          href="/"
          className="font-mono text-xs uppercase tracking-[0.16em] text-[#00b4d8] transition-colors hover:text-[#f5f0e8] sm:text-sm"
        >
          Back to portfolio <span aria-hidden="true">↗</span>
        </a>
      </header>

      <section className="mx-auto flex min-h-[calc(100svh-65px)] w-full max-w-6xl flex-col justify-center px-5 py-12 sm:px-8 sm:py-16">
        <div className="mb-6 flex items-center gap-3 font-mono text-xs uppercase tracking-[0.24em] text-[#00b4d8]">
          <span className="h-px w-8 bg-[#00b4d8]" />
          Pitch video
        </div>
        <h1 className="mb-8 font-display text-5xl font-semibold leading-[0.95] tracking-[-0.05em] sm:text-7xl">
          Sarvam
        </h1>

        <div className="overflow-hidden rounded-xl border border-white/10 bg-[#121212] shadow-2xl shadow-black/40">
          <video
            className="aspect-video w-full bg-black"
            controls
            playsInline
            preload="none"
            poster="/sarvam-pitch-poster.jpg"
            aria-label="Sarvam pitch video by Arsh Chatrath"
          >
            <source src="/arsh_sarvam_pitch.mp4" type="video/mp4" />
            Your browser does not support HTML video.
          </video>
        </div>
      </section>
    </main>
  );
}
