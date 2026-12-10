import { NextResponse } from "next/server";
import { z } from "zod";
import { inviteConfigSchema } from "@/lib/invite-config";
import { supabaseAdmin } from "@/lib/server/supabase";

const bodySchema = z.object({ tokens: z.array(z.string().min(20).max(100)).max(50) });

export type AnswerRow = {
  slug: string;
  token: string;
  to: string;
  question: string;
  status: "waiting" | "yes" | "no";
  openCount: number;
  createdAt: string;
  answeredAt: string | null;
  activity: string | null;
};

/** the sender's invites, found by their private manage tokens. Never returns sender_email. */
export async function POST(request: Request) {
  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "bad request" }, { status: 400 });
  const tokens = [...new Set(parsed.data.tokens)];
  if (!tokens.length) return NextResponse.json({ invites: [] });
  try {
    const db = supabaseAdmin();
    const { data, error } = await db
      .from("invites")
      .select("id, slug, manage_token, config, status, open_count, created_at, answered_at")
      .in("manage_token", tokens)
      .neq("status", "removed")
      .order("created_at", { ascending: false });
    if (error) throw error;
    const ids = (data ?? []).map((d) => d.id);
    const { data: resp } = ids.length
      ? await db.from("responses").select("invite_id, activity").in("invite_id", ids)
      : { data: [] as { invite_id: string; activity: string | null }[] };
    const act = new Map((resp ?? []).map((r) => [r.invite_id, r.activity]));
    const invites: AnswerRow[] = (data ?? []).flatMap((d) => {
      const c = inviteConfigSchema.safeParse(d.config);
      if (!c.success) return [];
      return [
        {
          slug: d.slug,
          token: d.manage_token,
          to: c.data.to,
          question: c.data.question,
          status: d.status,
          openCount: d.open_count,
          createdAt: d.created_at,
          answeredAt: d.answered_at,
          activity: act.get(d.id) ?? null,
        },
      ];
    });
    return NextResponse.json({ invites });
  } catch (e) {
    console.error("answers list failed", e);
    return NextResponse.json({ error: "couldn't load your answers" }, { status: 500 });
  }
}
