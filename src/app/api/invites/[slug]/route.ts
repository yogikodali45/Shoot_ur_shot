import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/server/supabase";

const same = (a: string, b: string) => {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
};

/** sender deletes their invite (answer + reports cascade) and any uploaded song */
export async function DELETE(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const token = new URL(request.url).searchParams.get("t") ?? "";
  if (!/^[a-z0-9-]{3,40}$/.test(slug) || !token) return NextResponse.json({ error: "not found" }, { status: 404 });
  try {
    const db = supabaseAdmin();
    const { data } = await db.from("invites").select("id, manage_token, song_path").eq("slug", slug).maybeSingle();
    if (!data || !same(data.manage_token, token)) return NextResponse.json({ error: "not found" }, { status: 404 });
    if (data.song_path) await db.storage.from("songs").remove([data.song_path]);
    const { error } = await db.from("invites").delete().eq("id", data.id);
    if (error) throw error;
    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error("delete invite failed", e);
    return NextResponse.json({ error: "couldn't delete it. try again?" }, { status: 500 });
  }
}
