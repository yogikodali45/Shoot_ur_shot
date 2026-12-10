import "server-only";
import { cache } from "react";
import { inviteConfigSchema, type InviteConfig } from "@/lib/invite-config";
import { supabaseAdmin } from "./supabase";

export type PublicInvite = {
  slug: string;
  status: "waiting" | "yes" | "no" | "removed";
  config: InviteConfig;
  /** short-lived signed URL for an uploaded clip */
  songSrc: string | null;
};

const SLUG_RE = /^[a-z0-9-]{3,40}$/;

/** Only what the receiver may see: never sender_email or manage_token. */
export const getPublicInvite = cache(async (slug: string): Promise<PublicInvite | null> => {
  if (!SLUG_RE.test(slug)) return null;
  const { data, error } = await supabaseAdmin()
    .from("invites")
    .select("slug, status, config, song_kind, song_path")
    .eq("slug", slug)
    .maybeSingle();
  if (error || !data) return null;
  const parsed = inviteConfigSchema.safeParse(data.config);
  if (!parsed.success) return null;
  let songSrc: string | null = null;
  if (data.song_kind === "upload" && data.song_path) {
    const { data: signed } = await supabaseAdmin().storage.from("songs").createSignedUrl(data.song_path, 60 * 60 * 3);
    songSrc = signed?.signedUrl ?? null;
  }
  return { slug: data.slug, status: data.status, config: parsed.data, songSrc };
});
