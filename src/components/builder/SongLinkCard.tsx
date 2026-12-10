"use client";

import { useEffect, useState } from "react";
import { parseSongLink, type SongMeta } from "@/lib/song";

/** "recognized song" card under the link field */
export function SongLinkCard({ url }: { url: string }) {
  const song = parseSongLink(url);
  const key = song?.canonical ?? "";
  const [state, setState] = useState<{ key: string; meta: SongMeta | null; err: boolean }>({ key: "", meta: null, err: false });

  useEffect(() => {
    if (!key) return;
    let alive = true;
    const id = setTimeout(() => {
      fetch(`/api/oembed?url=${encodeURIComponent(key)}`)
        .then((r) => (r.ok ? r.json() : Promise.reject()))
        .then((meta: SongMeta) => alive && setState({ key, meta, err: false }))
        .catch(() => alive && setState({ key, meta: null, err: true }));
    }, 350);
    return () => {
      alive = false;
      clearTimeout(id);
    };
  }, [key]);

  if (!url) return null;
  if (!song)
    return (
      <p className="hint" style={{ marginTop: 6, color: "#b0124f", fontWeight: 700 }}>
        paste a spotify or youtube link (open.spotify.com/track/… or youtube.com/watch?v=…)
      </p>
    );
  const ready = state.key === key;
  return (
    <div className="songcard" aria-live="polite">
      {ready && state.meta?.thumbnail ? (
        // eslint-disable-next-line @next/next/no-img-element -- remote provider art
        <img src={state.meta.thumbnail} alt="" width={56} height={56} />
      ) : (
        <span className="art">{song.provider === "spotify" ? "🎧" : "▶️"}</span>
      )}
      <span style={{ display: "grid", minWidth: 0 }}>
        <b>{!ready ? "finding it…" : state.meta?.title ?? "song found ✓"}</b>
        <small>
          {ready && state.meta?.author ? `${state.meta.author} · ` : ""}
          {song.provider === "spotify" ? "spotify" : "youtube"} · plays on the “it&apos;s a date” screen
        </small>
      </span>
    </div>
  );
}
