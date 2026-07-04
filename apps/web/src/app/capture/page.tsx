import Link from "next/link";

/**
 * Capture placeholder. The real getUserMedia capture flow + ceremony is
 * workstream 02 (instructions/02-capture.md, docs/descriptive/capture-pipeline.md).
 */
export default function CapturePage() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-[640px] flex-col items-center justify-center gap-6 px-6 text-center">
      <span className="inline-flex items-center gap-2 rounded-full bg-ink px-3 py-1.5 text-xs font-bold uppercase tracking-widest text-paper">
        <span className="text-yellow">●</span> coming next
      </span>
      <h1 className="font-display text-[clamp(36px,9vw,64px)] font-black lowercase leading-[.95] tracking-tight">
        point it at your lid.
      </h1>
      <p className="max-w-[38ch] text-lg font-medium text-ink/70">
        the camera capture flow lands in workstream 02. for now, the foundation
        is wired: r2 upload, segmentation, and polish routes are live (in mock
        mode until keys land).
      </p>
      <Link
        href="/"
        className="rounded-full border-2 border-ink bg-paper px-6 py-3 text-sm font-extrabold lowercase shadow-[3px_3px_0_var(--color-ink)] transition-transform hover:-translate-x-px hover:-translate-y-px hover:shadow-[5px_5px_0_var(--color-ink)]"
      >
        ← back
      </Link>
    </main>
  );
}
