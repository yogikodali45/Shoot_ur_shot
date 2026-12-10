import Link from "next/link";

export function LegalPage({ title, updated, children }: { title: string; updated: string; children: React.ReactNode }) {
  return (
    <>
      <header className="bar">
        <Link href="/" className="logo" style={{ color: "inherit", textDecoration: "none" }}>
          shoot ur shot 💘
        </Link>
      </header>
      <main className="ans legal">
        <h1 className="ans-h">{title}</h1>
        <p className="hint">last updated {updated}</p>
        {children}
        <p>
          <Link className="btn" href="/">
            ← back
          </Link>
        </p>
      </main>
    </>
  );
}
