"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { AnswerRow } from "@/app/api/answers/route";
import { loadInvites } from "@/lib/client/my-invites";

type Filter = "all" | "waiting" | "yes" | "no";
const FILTERS: { key: Filter; label: string }[] = [
  { key: "all", label: "all" },
  { key: "waiting", label: "waiting 👀" },
  { key: "yes", label: "yes 💖" },
  { key: "no", label: "not this time 🫶" },
];

function ago(iso: string) {
  const m = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (m < 1) return "just now";
  if (m < 60) return `${m}m ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.round(h / 24);
  return d === 1 ? "yesterday" : `${d}d ago`;
}

function when(iso: string) {
  const d = new Date(iso);
  const now = new Date();
  const time = d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" }).toLowerCase().replace(" ", "");
  const day =
    d.toDateString() === now.toDateString()
      ? "today"
      : d.toDateString() === new Date(now.getTime() - 864e5).toDateString()
        ? "yesterday"
        : d.toLocaleDateString("en-US", { month: "short", day: "numeric" }).toLowerCase();
  return `${day}, ${time}`;
}

function meta(r: AnswerRow) {
  if (r.answeredAt) return `answered ${when(r.answeredAt)}`;
  if (r.openCount > 0) return `opened ${r.openCount}× · no answer yet`;
  return `sent ${ago(r.createdAt)} · not opened yet`;
}

const PILL: Record<AnswerRow["status"], { text: string; bg: string }> = {
  waiting: { text: "waiting 👀", bg: "#fff" },
  yes: { text: "yes 💖", bg: "var(--lime)" },
  no: { text: "not this time 🫶", bg: "#ffe3ee" },
};

export function AnswersList() {
  const [rows, setRows] = useState<AnswerRow[] | null>(null);
  const [err, setErr] = useState("");
  const [filter, setFilter] = useState<Filter>("all");

  useEffect(() => {
    const fromUrl = new URLSearchParams(location.search).get("t");
    const tokens = [...(fromUrl ? [fromUrl] : []), ...loadInvites().map((x) => x.manageToken)];
    if (!tokens.length) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- nothing saved on this device
      setRows([]);
      return;
    }
    fetch("/api/answers", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ tokens }) })
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d: { invites: AnswerRow[] }) => setRows(d.invites))
      .catch(() => setErr("couldn't load your answers. pull to refresh?"));
  }, []);

  const shown = (rows ?? []).filter((r) => filter === "all" || r.status === filter);

  return (
    <>
      <header className="bar">
        <Link href="/" className="logo" style={{ color: "inherit", textDecoration: "none" }}>
          shoot ur shot 💘
        </Link>
        <div className="acts">
          <Link className="btn lime" href="/">
            + new invite
          </Link>
        </div>
      </header>
      <main className="ans">
        <h1 className="ans-h">
          {rows == null
            ? "loading…"
            : rows.length === 0
              ? "no shots yet 🎯"
              : `${rows.length} ${rows.length === 1 ? "shot" : "shots"} taken 🎯`}
        </h1>
        {rows && rows.length > 0 && (
        <div className="chips" role="group" aria-label="Filter">
          {FILTERS.map((f) => (
            <button key={f.key} type="button" className="chip" aria-pressed={filter === f.key} onClick={() => setFilter(f.key)}>
              {f.label}
            </button>
          ))}
        </div>
        )}
        {err && (
          <p className="hint" role="alert">
            {err}
          </p>
        )}
        {rows && rows.length === 0 && (
          <div className="step" style={{ padding: 20 }}>
            <p style={{ fontWeight: 700, margin: 0 }}>no invites on this phone yet.</p>
            <p className="hint" style={{ marginTop: 6 }}>
              invites you make here show up automatically. on another phone? open the link in your answer email.
            </p>
            <Link className="btn lime" href="/" style={{ marginTop: 14 }}>
              💘 make your first invite
            </Link>
          </div>
        )}
        {rows && rows.length > 0 && shown.length === 0 && <p className="hint">nothing here yet.</p>}
        <ul className="rows">
          {shown.map((r) => (
            <li key={r.slug}>
              <Link className="arow" href={`/answers/${r.slug}?t=${encodeURIComponent(r.token)}`}>
                <span className="av" aria-hidden>
                  {(r.to[0] || "?").toUpperCase()}
                </span>
                <span className="mid">
                  <span className="top">
                    <b>{r.to}</b>
                    <span className="spill" style={{ background: PILL[r.status].bg }}>
                      {PILL[r.status].text}
                    </span>
                  </span>
                  <span className="q">&ldquo;{r.question}&rdquo;</span>
                  <span className="meta">{meta(r)}</span>
                </span>
                <span aria-hidden>→</span>
              </Link>
            </li>
          ))}
        </ul>
      </main>
    </>
  );
}
