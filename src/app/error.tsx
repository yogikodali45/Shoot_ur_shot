"use client";

import Link from "next/link";

export default function Error({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main className="stage th-bubblegum" style={{ minHeight: "100dvh" }}>
      <div className="sc">
        <div className="emo">😵‍💫</div>
        <h1 className="t">something glitched</h1>
        <p style={{ fontWeight: 500 }}>not you, us. try again in a sec.</p>
        <button className="B w" type="button" onClick={reset}>
          try again ↺
        </button>
        <Link href="/" style={{ color: "inherit", fontWeight: 700 }}>
          ← back home
        </Link>
      </div>
    </main>
  );
}
