/** Spotify / YouTube link → embeddable player. Shared by client + server. */
export type SongLink = { provider: "spotify" | "youtube"; embedUrl: string; canonical: string };

export function parseSongLink(raw: string): SongLink | null {
  let u: URL;
  try {
    u = new URL(raw.trim());
  } catch {
    return null;
  }
  if (u.protocol !== "https:") return null;
  const host = u.hostname.replace(/^www\./, "");

  if (host === "open.spotify.com") {
    // /track/ID, /intl-de/track/ID, also album / playlist / episode
    const m = u.pathname.match(/^\/(?:intl-[a-z-]+\/)?(track|album|playlist|episode)\/([A-Za-z0-9]{10,40})/);
    if (!m) return null;
    return {
      provider: "spotify",
      embedUrl: `https://open.spotify.com/embed/${m[1]}/${m[2]}`,
      canonical: `https://open.spotify.com/${m[1]}/${m[2]}`,
    };
  }

  let id: string | null = null;
  if (host === "youtu.be") id = u.pathname.slice(1).split("/")[0];
  else if (host === "youtube.com" || host === "m.youtube.com" || host === "music.youtube.com") {
    if (u.pathname === "/watch") id = u.searchParams.get("v");
    else {
      const m = u.pathname.match(/^\/(?:shorts|embed|live)\/([A-Za-z0-9_-]{11})/);
      id = m?.[1] ?? null;
    }
  }
  if (id && /^[A-Za-z0-9_-]{11}$/.test(id)) {
    return {
      provider: "youtube",
      embedUrl: `https://www.youtube-nocookie.com/embed/${id}?rel=0&playsinline=1`,
      canonical: `https://www.youtube.com/watch?v=${id}`,
    };
  }
  return null;
}

export type SongMeta = { title: string; author?: string; thumbnail?: string };

export const SONG_UPLOAD = {
  maxBytes: 1024 * 1024,
  maxSeconds: 30,
  types: ["audio/mpeg", "audio/mp3", "audio/mp4", "audio/x-m4a", "audio/aac", "audio/wav", "audio/x-wav", "audio/ogg", "audio/webm"],
} as const;

export const extForType = (t: string) =>
  ({ "audio/mpeg": "mp3", "audio/mp3": "mp3", "audio/mp4": "m4a", "audio/x-m4a": "m4a", "audio/aac": "aac", "audio/wav": "wav", "audio/x-wav": "wav", "audio/ogg": "ogg", "audio/webm": "webm" })[t] ?? "mp3";

const TYPE_BY_EXT: Record<string, string> = {
  mp3: "audio/mpeg",
  m4a: "audio/mp4",
  mp4: "audio/mp4",
  aac: "audio/aac",
  wav: "audio/wav",
  ogg: "audio/ogg",
  oga: "audio/ogg",
  webm: "audio/webm",
};

/** some phones report "" or odd types: fall back to the file extension */
export function songType(f: { name: string; type: string }): string | null {
  const t = f.type === "audio/x-m4a" || f.type === "audio/m4a" ? "audio/mp4" : f.type;
  if ((SONG_UPLOAD.types as readonly string[]).includes(t)) return t;
  const ext = f.name.split(".").pop()?.toLowerCase() ?? "";
  return TYPE_BY_EXT[ext] ?? null;
}

/** Uploads are switched off for launch (owner's call): links only. Flip to true to bring them back. */
export const SONG_UPLOADS_ENABLED = false;
