import Link from "next/link";

export default function NotFound() {
  return (
    <main className="stage th-bubblegum" style={{ minHeight: "100dvh" }}>
      <div className="sc">
        <div className="emo">🫥</div>
        <h1 className="t">this invite isn&apos;t here</h1>
        <p style={{ fontWeight: 500 }}>the link might be mistyped, or the sender took it down.</p>
        <Link className="B w" href="/" style={{ display: "grid", placeItems: "center", textDecoration: "none" }}>
          make your own 💘
        </Link>
      </div>
    </main>
  );
}
