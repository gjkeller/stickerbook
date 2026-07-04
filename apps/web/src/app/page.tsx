import Link from "next/link";

/**
 * Landing page — real look, placeholder depth.
 * Design language: docs/prescriptive/design-language.md
 * Canonical reference mockup: mockups/final-stickerbook.html
 */
export default function Home() {
  return (
    <>
      {/* NAV */}
      <nav className="sticky top-0 z-50 border-b-2 border-ink bg-paper/90 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-[1200px] items-center gap-5 px-5 sm:px-7">
          <span className="font-display text-3xl font-black tracking-tight lowercase">
            stickerbook<span className="text-red">.</span>
          </span>
          <div className="ml-auto flex items-center gap-3">
            <Link
              href="/capture"
              className="rounded-full border-2 border-ink bg-red px-4 py-2 text-sm font-extrabold lowercase text-paper shadow-[3px_3px_0_var(--color-ink)] transition-transform hover:-translate-x-px hover:-translate-y-px hover:shadow-[5px_5px_0_var(--color-ink)] active:translate-x-0.5 active:translate-y-0.5 active:shadow-[1px_1px_0_var(--color-ink)]"
            >
              scan your lid
            </Link>
          </div>
        </div>
      </nav>

      {/* MARQUEE */}
      <div
        className="overflow-hidden border-b-2 border-ink bg-yellow whitespace-nowrap"
        aria-hidden
      >
        <div className="inline-flex animate-marquee py-2">
          {[0, 1].map((i) => (
            <span
              key={i}
              className="font-display text-sm font-extrabold uppercase tracking-wide"
            >
              {"fresh peels ★ rare finds ★ first owners ★ die-cut daily ★ glare gone ★ your lid, your gallery ★ "
                .split("★")
                .map((chunk, j) =>
                  chunk.trim() ? (
                    <span key={j} className="px-5">
                      {chunk.trim()}{" "}
                      <span className="text-red">★</span>
                    </span>
                  ) : null,
                )}
            </span>
          ))}
        </div>
      </div>

      {/* HERO */}
      <header className="mx-auto max-w-[1200px] px-5 py-14 sm:px-7">
        <div className="grid items-center gap-10 lg:grid-cols-[1.15fr_.85fr]">
          <div>
            <span className="mb-5 inline-flex items-center gap-2 rounded-full bg-ink px-3 py-1.5 text-xs font-bold uppercase tracking-widest text-paper">
              <span className="text-green">●</span> now peeling
            </span>
            <h1 className="mb-5 font-display text-[clamp(44px,8vw,84px)] font-black lowercase leading-[.92] tracking-tight text-balance">
              your lid is a{" "}
              <span className="bg-gradient-to-b from-transparent from-[58%] to-yellow to-[58%] px-1">
                gallery.
              </span>
              <br />
              <em className="not-italic text-red">act like it.</em>
            </h1>
            <p className="mb-7 max-w-[42ch] text-lg font-medium text-ink/80">
              point your camera at a laptop sticker. we cut it out die-cut
              clean, kill the glare, and drop it in your collection. build the
              whole lid in one shot.
            </p>
            <div className="flex flex-wrap items-center gap-4">
              <Link
                href="/capture"
                className="rounded-full border-2 border-ink bg-red px-7 py-4 text-lg font-extrabold lowercase text-paper shadow-[4px_4px_0_var(--color-ink)] transition-transform hover:-translate-x-px hover:-translate-y-px hover:shadow-[7px_7px_0_var(--color-ink)] active:translate-x-0.5 active:translate-y-0.5 active:shadow-[1px_1px_0_var(--color-ink)]"
              >
                scan your lid →
              </Link>
              <span className="font-scrawl inline-block -rotate-6 text-2xl font-bold">
                <span className="text-red">↖</span> takes ~8 seconds!
              </span>
            </div>
          </div>

          {/* PHONE / viewfinder — placeholder depth */}
          <div className="flex justify-center">
            <div className="relative aspect-[288/588] w-[260px] -rotate-2 rounded-[46px] bg-ink p-3 shadow-2xl">
              <div className="relative h-full w-full overflow-hidden rounded-[36px] bg-gradient-to-b from-[#cbb79c] via-[#a88f6d] to-[#7d6a52]">
                <div className="absolute left-1/2 top-3 z-10 h-6 w-24 -translate-x-1/2 rounded-full bg-ink" />
                <div className="absolute inset-x-0 bottom-0 h-[44%] bg-gradient-to-b from-[#5a4a38] to-[#3a2f24]" />
                <div className="absolute inset-x-[8%] bottom-[8%] h-[36%] rounded-t-lg bg-gradient-to-b from-[#8a8a90] to-[#6a6a70] shadow-xl" />
                <div className="absolute left-1/2 top-16 z-10 flex -translate-x-1/2 items-center gap-2 whitespace-nowrap rounded-full border-2 border-[#04210f] bg-green px-3 py-1.5 text-xs font-extrabold text-[#04210f] shadow-[0_3px_0_#04210f]">
                  <span className="h-2 w-2 rounded-full bg-[#04210f]" />1 sticker
                  spotted
                </div>
                <button
                  aria-label="capture"
                  className="absolute bottom-6 left-1/2 h-16 w-16 -translate-x-1/2 rounded-full border-4 border-white/50 bg-white shadow-[0_0_0_3px_var(--color-ink)_inset]"
                />
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* FOOTER */}
      <footer className="mt-6 border-t-2 border-ink px-5 py-10 sm:px-7">
        <div className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-between gap-4">
          <span className="font-display text-3xl font-black lowercase">
            stickerbook<span className="text-red">.</span>
          </span>
          <span className="text-sm font-semibold text-grey">
            scan it, cut it, own it. built for peelers.
          </span>
        </div>
      </footer>
    </>
  );
}
