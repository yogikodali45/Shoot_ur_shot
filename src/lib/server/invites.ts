import "server-only";
import { cache } from "react";
import { inviteConfigSchema, type InviteConfig } from "@/lib/invite-config";
import { supabaseAdmin } from "./supabase";

export type PublicInvite = {
  slug: string;
  status: "waiting" | "yes" | "no" | "removed";
  config: InviteConfig;
};

const SLUG_RE = /^[a-z0-9-]{3,40}$/;

/** Only what the receiver may see: never sender_email or manage_token. */
export const getPublicInvite = cache(async (slug: string): Promise<PublicInvite | null> => {
  if (!SLUG_RE.test(slug)) return null;
  const { data, error } = await supabaseAdmin()
    .from("invites")
    .select("slug, status, config")
    .eq("slug", slug)
    .maybeSingle();
  if (error || !data) return null;
  const parsed = inviteConfigSchema.safeParse(data.config);
  if (!parsed.success) return null;
  return { slug: data.slug, status: data.status, config: parsed.data };
});
