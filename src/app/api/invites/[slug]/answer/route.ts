import { NextResponse } from "next/server";
import { z } from "zod";
import { DECLINE_REASONS } from "@/lib/invite-config";
import { sendEmail } from "@/lib/email/brevo";
import { noEmail, yesEmail } from "@/lib/email/templates";
import { supabaseAdmin } from "@/lib/server/supabase";

const SLUG_RE = /^[a-z0-9-]{3,40}$/;
const short = (max: number) => z.string().trim().max(max);
const common = {
  dodgedNo: z.number().int().min(0).max(999),
  secondsToAnswer: z.number().int().min(0).max(60 * 60 * 24 * 30),
};
const bodySchema = z.discriminatedUnion("answer", [
  z.object({ answer: z.literal("yes"), activity: short(40), day: short(40), time: short(40), ...common }),
  z.object({
    answer: z.literal("no"),
    reasonChip: z.union([z.literal(""), z.enum(DECLINE_REASONS as [string, ...string[]])]),
    reasonText: short(200),
    ...common,
  }),
]);

const fail = (status: number, error: string) => NextResponse.json({ error }, { status });

export async function POST(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!SLUG_RE.test(slug)) return fail(404, "invite not found");

  let json: unknown;
  try {
    json = await request.json();
  } catch {
    return fail(400, "bad request");
  }
  const parsed = bodySchema.safeParse(json);
  if (!parsed.success) return fail(400, "that answer looks off. try again?");
  const a = parsed.data;

  try {
    const db = supabaseAdmin();
    const { data: invite } = await db.from("invites").select("id, status, sender_email, manage_token, config").eq("slug", slug).maybeSingle();
    if (!invite || invite.status === "removed") return fail(404, "invite not found");
    if (invite.status !== "waiting") return fail(409, "already answered");

    const { error } = await db.from("responses").insert({
      invite_id: invite.id,
      answer: a.answer,
      ...(a.answer === "yes"
        ? { activity: a.activity || null, day: a.day || null, time: a.time || null }
        : { reason_chip: a.reasonChip || null, reason_text: a.reasonText || null }),
      dodged_no: a.dodgedNo,
      seconds_to_answer: a.secondsToAnswer,
    });
    if (error) {
      if (error.code === "23505") return fail(409, "already answered");
      console.error("insert response failed", error.code, error.message);
      return fail(500, "couldn't send that. try again in a sec.");
    }

    await db
      .from("invites")
      .update({ status: a.answer, answered_at: new Date().toISOString() })
      .eq("id", invite.id);

    // email the sender (never blocks the receiver's answer if it fails)
    if (invite.sender_email) {
      const base = (process.env.NEXT_PUBLIC_APP_URL || new URL(request.url).origin).replace(/\/$/, "");
      const link = `${base}/answers/${slug}?t=${encodeURIComponent(invite.manage_token)}`;
      const to = String((invite.config as { to?: string })?.to || "they");
      const mail =
        a.answer === "yes"
          ? yesEmail({ to, activity: a.activity, day: a.day, time: a.time, dodged: a.dodgedNo, link })
          : noEmail({ to, reasonChip: a.reasonChip, reasonText: a.reasonText, link });
      const sent = await sendEmail({ to: invite.sender_email, ...mail });
      // record the answer email (logged only if the columns aren't added yet)
      const { error: logErr } = await db
        .from("invites")
        .update({ email_status: sent ? "sent" : "failed", email_sent_at: sent ? new Date().toISOString() : null })
        .eq("id", invite.id);
      if (logErr) console.error("email log failed", logErr.code, logErr.message);
    }

    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error("answer crashed", e);
    return fail(500, "couldn't send that. try again in a sec.");
  }
}
