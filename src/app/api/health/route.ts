import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/server/supabase";

/** tiny DB read so Supabase's free tier doesn't pause (hit weekly by GitHub Actions) */
export async function GET() {
  try {
    const { error } = await supabaseAdmin().from("invites").select("id").limit(1);
    if (error) throw error;
    return NextResponse.json({ ok: true, at: new Date().toISOString() });
  } catch {
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}
