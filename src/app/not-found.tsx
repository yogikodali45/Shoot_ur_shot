import Link from "next/link";

export default function NotFound() {
  return (
    <main className="stage th-bubblegum" style={{ minHeight: "100dvh" }}>
      <div className="sc">
        <div className="emo">🫥</div>
        <h1 className="t">this page isn&apos;t here</h1>
        <p style={{ fontWeight: 500 }}>the link might be mistyped, or it moved.</p>
        <Link className="B w" href="/" style={{ display: "grid", placeItems: "center", textDecoration: "none" }}>
          make an invite 💘
        </Link>
        <Link href="/answers" style={{ color: "inherit", fontWeight: 700 }}>
          🎯 see my answers
        </Link>
      </div>
    </main>
  );
}
