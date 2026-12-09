export default function Home() {
  return (
    <>
      <header className="bg-pink border-b-[3px] border-ink px-5 py-3">
        <span className="font-display text-lg lowercase">shoot ur shot 💘</span>
      </header>

      <main className="flex flex-1 items-center justify-center px-5 py-10">
        <div className="relative w-full max-w-sm rounded-[28px] border-[3px] border-ink bg-white p-7 text-center shadow-hard-pink">
          <span className="absolute -top-4 -right-3 rotate-6 rounded-full border-[2.5px] border-ink bg-lime px-3 py-1 text-sm font-bold shadow-hard-sm">
            hello 👋
          </span>

          <div className="animate-wobble mx-auto mb-4 w-fit text-6xl" aria-hidden>
            💘
          </div>

          <h1 className="font-display text-3xl leading-tight lowercase">
            ok so… we&apos;re live
          </h1>
          <p className="mt-3 text-base text-ink/80">
            the invite builder is coming soon. no pressure (a little pressure).
          </p>

          <button
            type="button"
            disabled
            className="mt-6 min-h-11 w-full rounded-full border-[3px] border-ink bg-lime px-6 py-3 font-display text-lg lowercase shadow-hard disabled:cursor-not-allowed"
          >
            shoot ur shot →
          </button>
        </div>
      </main>

      <footer className="pb-6 text-center text-sm text-ink/60">
        phase 0 · hello from vercel ✨
      </footer>
    </>
  );
}
