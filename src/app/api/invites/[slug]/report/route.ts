import { NextResponse } from "next/server";
import { z } from "zod";
import { REPORT_REASONS } from "@/lib/invite-config";
import { hashKey } from "@/lib/server/ids";
import { supabaseAdmin } from "@/lib/server/supabase";

const AUTO_HIDE_AT = 3; // reports from different people → invite is taken down
const bodySchema = z.object({
  reason: z.enum(REPORT_REASONS as unknown as [string, ...string[]]),
  details: z.string().trim().max(300).optional(),
});

export async function POST(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!/^[a-z0-9-]{3,40}$/.test(slug)) return NextResponse.json({ error: "not found" }, { status: 404 });
  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "pick a reason" }, { status: 400 });

  try {
    const db = supabaseAdmin();
    const { data: invite } = await db.from("invites").select("id, status").eq("slug", slug).maybeSingle();
    if (!invite) return NextResponse.json({ error: "not found" }, { status: 404 });

    // one report per person per invite (hashed IP, never the raw IP)
    const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
    const key = hashKey(`${ip}:${invite.id}`);
    const { count } = await db
      .from("rate_limits")
      .select("id", { count: "exact" })
      .eq("action", "report")
      .eq("key", key)
      .limit(1);
    if ((count ?? 0) > 0) return NextResponse.json({ ok: true }); // already reported, quietly accept

    await db.from("rate_limits").insert({ key, action: "report" });
    const reason = parsed.data.details ? `${parsed.data.reason}: ${parsed.data.details}` : parsed.data.reason;
    await db.from("reports").insert({ invite_id: invite.id, reason });

    const { count: total } = await db
      .from("reports")
      .select("id", { count: "exact" })
      .eq("invite_id", invite.id)
      .limit(1);
    if ((total ?? 0) >= AUTO_HIDE_AT && invite.status !== "removed") {
      await db.from("invites").update({ status: "removed" }).eq("id", invite.id);
    }
    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error("report failed", e);
    return NextResponse.json({ error: "couldn't send the report. try again?" }, { status: 500 });
  }
}
