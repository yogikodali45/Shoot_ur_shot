import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/server/supabase";

const SLUG_RE = /^[a-z0-9-]{3,40}$/;

/** count an open. Not atomic (read + write), which is fine at this scale. */
export async function POST(_req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!SLUG_RE.test(slug)) return NextResponse.json({ ok: false }, { status: 404 });
  try {
    const db = supabaseAdmin();
    const { data } = await db.from("invites").select("id, open_count, first_opened_at").eq("slug", slug).maybeSingle();
    if (!data) return NextResponse.json({ ok: false }, { status: 404 });
    await db
      .from("invites")
      .update({
        open_count: (data.open_count ?? 0) + 1,
        first_opened_at: data.first_opened_at ?? new Date().toISOString(),
      })
      .eq("id", data.id);
    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error("open tracking failed", e);
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}
