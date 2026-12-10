import { NextResponse } from "next/server";
import { parseSongLink, type SongMeta } from "@/lib/song";

/** title + cover art for a song link, via the providers' public oEmbed (no API keys) */
export async function GET(request: Request) {
  const raw = new URL(request.url).searchParams.get("url") ?? "";
  const song = parseSongLink(raw);
  if (!song) return NextResponse.json({ error: "not a spotify or youtube link" }, { status: 400 });
  const endpoint =
    song.provider === "spotify"
      ? `https://open.spotify.com/oembed?url=${encodeURIComponent(song.canonical)}`
      : `https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(song.canonical)}`;
  try {
    const res = await fetch(endpoint);
    if (!res.ok) return NextResponse.json({ error: "couldn't find that song" }, { status: 404 });
    const d = (await res.json()) as { title?: string; author_name?: string; thumbnail_url?: string };
    const meta: SongMeta = {
      title: String(d.title ?? "our song").slice(0, 120),
      author: d.author_name ? String(d.author_name).slice(0, 80) : undefined,
      thumbnail: typeof d.thumbnail_url === "string" && d.thumbnail_url.startsWith("https://") ? d.thumbnail_url : undefined,
    };
    return NextResponse.json(meta, { headers: { "cache-control": "public, max-age=86400" } });
  } catch {
    return NextResponse.json({ error: "couldn't reach the music site" }, { status: 502 });
  }
}
