import "server-only";
import { timingSafeEqual } from "node:crypto";
import { inviteConfigSchema, type InviteConfig } from "@/lib/invite-config";
import { supabaseAdmin } from "./supabase";

export type InviteWithAnswer = {
  slug: string;
  status: "waiting" | "yes" | "no" | "removed";
  config: InviteConfig;
  openCount: number;
  firstOpenedAt: string | null;
  createdAt: string;
  answeredAt: string | null;
  response: {
    answer: "yes" | "no";
    activity: string | null;
    day: string | null;
    time: string | null;
    reason_chip: string | null;
    reason_text: string | null;
    dodged_no: number;
    seconds_to_answer: number | null;
  } | null;
};

const same = (a: string, b: string) => {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
};

/** Only returns data when the manage token matches. Never exposes sender_email. */
export async function getInviteForOwner(slug: string, token: string): Promise<InviteWithAnswer | null> {
  if (!/^[a-z0-9-]{3,40}$/.test(slug) || !token || token.length > 100) return null;
  const db = supabaseAdmin();
  const { data } = await db
    .from("invites")
    .select("id, slug, status, config, manage_token, open_count, first_opened_at, created_at, answered_at")
    .eq("slug", slug)
    .maybeSingle();
  if (!data || !same(data.manage_token, token)) return null;
  const config = inviteConfigSchema.safeParse(data.config);
  if (!config.success) return null;
  const { data: response } = await db
    .from("responses")
    .select("answer, activity, day, time, reason_chip, reason_text, dodged_no, seconds_to_answer")
    .eq("invite_id", data.id)
    .maybeSingle();
  return {
    slug: data.slug,
    status: data.status,
    config: config.data,
    openCount: data.open_count,
    firstOpenedAt: data.first_opened_at,
    createdAt: data.created_at,
    answeredAt: data.answered_at,
    response: response ?? null,
  };
}
