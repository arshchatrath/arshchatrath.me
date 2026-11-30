import { useRef, useState } from "react";
import { usePageMeta } from "@/lib/page-meta";

type PitchProps = {
  company: string;
  path: string;
  video: string;
  poster: string;
  duration: string;
};

// One page for every company pitch video. The file is encoded with
// +faststart, so preload="auto" starts buffering on arrival and playback
// can begin before the download finishes.
function PitchPage({ company, path, video, poster, duration }: PitchProps) {
  usePageMeta(
    `${company} · Arsh Chatrath`,
    `Watch Arsh Chatrath's pitch to ${company}.`,
    path,
  );
  const ref = useRef<HTMLVideoElement>(null);
  const [started, setStarted] = useState(false);

  const play = () => {
    setStarted(true);
    void ref.current?.play();
  };

  return (
    <main className="flex min-h-[100svh] flex-col bg-[#0a0a0a] text-[#f5f0e8]">
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-5 py-5 sm:px-8">
        <a
          href="/"
          className="font-mono text-xs uppercase tracking-[0.2em] text-[#f5f0e8]/70 transition-colors hover:text-[#00b4d8] sm:text-sm"
        >
          Arsh Chatrath
        </a>
        <a
          href="/"
          className="group font-mono text-xs uppercase tracking-[0.16em] text-[#00b4d8] transition-colors hover:text-[#f5f0e8] sm:text-sm"
        >
          Back to portfolio{" "}
          <span aria-hidden="true" className="inline-block transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5">↗</span>
        </a>
      </header>

      <section className="mx-auto flex w-full max-w-6xl flex-1 flex-col justify-center px-5 pb-10 sm:px-8">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4 sm:mb-8">
          <div>
            <p className="mb-3 flex items-center gap-3 font-mono text-xs uppercase tracking-[0.24em] text-[#00b4d8]">
              <span className="h-px w-8 bg-[#00b4d8]" />
              Pitch to {company}
            </p>
            <h1 className="font-display text-5xl font-semibold leading-[0.95] tracking-[-0.05em] sm:text-7xl">
              {company}
            </h1>
          </div>
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-[#f5f0e8]/50">
            {duration} · with sound
          </p>
        </div>

        <div className="relative overflow-hidden rounded-xl border border-white/10 bg-black shadow-2xl shadow-black/50">
          <video
            ref={ref}
            className="aspect-video w-full bg-black"
            controls={started}
            playsInline
            preload="auto"
            poster={poster}
            onPlay={() => setStarted(true)}
            aria-label={`${company} pitch video by Arsh Chatrath`}
          >
            <source src={video} type="video/mp4" />
            Your browser does not support HTML video.
          </video>
          {!started && (
            <button
              type="button"
              onClick={play}
              aria-label={`Play the ${company} pitch`}
              className="group absolute inset-0 flex items-center justify-center bg-black/25 transition-colors hover:bg-black/10"
            >
              <span className="flex h-20 w-20 items-center justify-center rounded-full bg-[#f5f0e8] text-[#0a0a0a] shadow-xl transition-transform duration-200 group-hover:scale-105 group-active:scale-95 sm:h-24 sm:w-24">
                <svg viewBox="0 0 24 24" className="ml-1 h-8 w-8" fill="currentColor" aria-hidden="true">
                  <path d="M8 5.5v13l10.5-6.5z" />
                </svg>
              </span>
            </button>
          )}
        </div>
      </section>
    </main>
  );
}

export function Sarvam() {
  return (
    <PitchPage
      company="Sarvam"
      path="/sarvam"
      video="/arsh_sarvam_pitch.mp4"
      poster="/sarvam-pitch-poster.jpg"
      duration="1 min"
    />
  );
}

export function Paytm() {
  return (
    <PitchPage
      company="Paytm"
      path="/paytm"
      video="/arsh_paytm_pitch.mp4"
      poster="/paytm-pitch-poster.jpg"
      duration="1 min"
    />
  );
}

export function Upstox() {
  return (
    <PitchPage
      company="Upstox"
      path="/upstox"
      video="/arsh_upstox_pitch.mp4"
      poster="/upstox-pitch-poster.jpg"
      duration="1 min"
    />
  );
}

export function YesMadam() {
  return (
    <PitchPage
      company="YesMadam"
      path="/yesmadam"
      video="/arsh_yesmadam_pitch_roblox.mp4"
      poster="/yesmadam-pitch-poster.jpg"
      duration="1 min"
    />
  );
}
