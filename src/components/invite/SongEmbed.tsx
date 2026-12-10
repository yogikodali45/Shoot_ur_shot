"use client";

import { parseSongLink } from "@/lib/song";

/** Spotify / YouTube player. Spotify plays a 30s preview unless the listener is logged in. */
export function SongEmbed({ url, title = "our song" }: { url: string; title?: string }) {
  const song = parseSongLink(url);
  if (!song) {
    return url ? (
      <a className="B w" href={url} target="_blank" rel="noopener noreferrer">
        ▶ play our song
      </a>
    ) : null;
  }
  return (
    <div className="card" style={{ padding: 8 }}>
      <p className="small" style={{ margin: "2px 6px 8px" }}>
        🎵 our song
      </p>
      <iframe
        title={title}
        src={song.embedUrl}
        width="100%"
        height={song.provider === "spotify" ? 152 : 200}
        style={{ border: 0, borderRadius: 14, display: "block" }}
        allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
        loading="lazy"
      />
    </div>
  );
}
