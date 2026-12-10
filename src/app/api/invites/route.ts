import { NextResponse } from "next/server";
import { z } from "zod";
import { inviteConfigSchema } from "@/lib/invite-config";
import { SONG_UPLOAD, extForType, parseSongLink } from "@/lib/song";
import { hashKey, makeManageToken, makeSlug } from "@/lib/server/ids";
import { supabaseAdmin } from "@/lib/server/supabase";
import { verifyTurnstile } from "@/lib/server/turnstile";

const LIMIT_PER_HOUR = 5;

const bodySchema = z.object({
  config: inviteConfigSchema,
  email: z.string().trim().toLowerCase().email().max(80),
  agree: z.literal(true),
  turnstileToken: z.string().min(1).max(4096),
  songUpload: z
    .object({
      type: z.enum(SONG_UPLOAD.types as unknown as [string, ...string[]]),
      size: z.number().int().min(1).max(SONG_UPLOAD.maxBytes),
    })
    .nullish(),
});

const fail = (status: number, error: string) => NextResponse.json({ error }, { status });

const REQUIRED_ENV = ["NEXT_PUBLIC_SUPABASE_URL", "SUPABASE_SERVICE_ROLE_KEY", "TURNSTILE_SECRET_KEY"] as const;

export async function POST(request: Request) {
  // names only, never values: makes a half-configured deploy obvious
  const missing = REQUIRED_ENV.filter((k) => !process.env[k]);
  if (missing.length) {
    console.error("missing env vars:", missing.join(", "));
    return fail(500, `setup issue: missing ${missing.join(", ")} in Vercel`);
  }
  try {
    return await create(request);
  } catch (e) {
    console.error("create invite crashed", e);
    const msg = e instanceof Error ? e.message : "";
    return fail(500, /fetch failed|ENOTFOUND|getaddrinfo/i.test(msg)
      ? "setup issue: can't reach Supabase. check NEXT_PUBLIC_SUPABASE_URL"
      : "something broke on our side. try again in a sec.");
  }
}

async function create(request: Request) {
  let json: unknown;
  try {
    json = await request.json();
  } catch {
    return fail(400, "bad request");
  }
  const parsed = bodySchema.safeParse(json);
  if (!parsed.success) return fail(400, "some fields look off. check the steps and try again.");
  const { email, turnstileToken, songUpload } = parsed.data;
  // an uploaded clip replaces any link; links must be spotify / youtube
  const config = { ...parsed.data.config, songLink: songUpload ? "" : parsed.data.config.songLink };
  if (config.songLink && !parseSongLink(config.songLink)) return fail(400, "that song link isn't spotify or youtube.");

  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";

  if (!(await verifyTurnstile(turnstileToken, ip))) return fail(403, "bot check failed. refresh and try again 🤖");

  const db = supabaseAdmin();

  // rate limit: 5 invites per hour per IP
  const key = hashKey(ip);
  const since = new Date(Date.now() - 60 * 60 * 1000).toISOString();
  // not a HEAD request: HEAD responses have no body, which hides the real error
  const { count, error: countErr, status } = await db
    .from("rate_limits")
    .select("id", { count: "exact" })
    .limit(1)
    .eq("action", "create_invite")
    .eq("key", key)
    .gte("created_at", since);
  if (countErr) {
    console.error("rate limit check failed", status, countErr.code, countErr.message, countErr.hint);
    const why =
      countErr.code === "42501"
        ? "permission denied. run the grant lines in Supabase SQL Editor"
        : status === 401 || status === 403
        ? `Supabase rejected the key (${status} ${countErr.code || ""}). use the secret / service_role key from this same project`
        : status === 404 || countErr.code === "42P01" || countErr.code === "PGRST205"
          ? "table not found. run schema.sql in this same Supabase project"
          : `${status} ${countErr.code} ${countErr.message}`.trim();
    return fail(500, `database issue: ${why}`);
  }
  if ((count ?? 0) >= LIMIT_PER_HOUR) return fail(429, "whoa, that's a lot of shots. try again in an hour 😅");
  await db.from("rate_limits").insert({ key, action: "create_invite" });

  const manageToken = makeManageToken();
  const songUrl = config.songLink || null;
  const id = crypto.randomUUID();
  const songPath = songUpload ? `${id}.${extForType(songUpload.type)}` : null;

  // retry a few times in the (unlikely) case of a slug collision
  for (let attempt = 0; attempt < 4; attempt++) {
    const slug = makeSlug(config.to);
    const { error } = await db.from("invites").insert({
      id,
      slug,
      manage_token: manageToken,
      sender_email: email,
      config,
      song_kind: songPath ? "upload" : songUrl ? "link" : null,
      song_url: songUrl,
      song_path: songPath,
    });
    if (!error) {
      let uploadUrl: string | null = null;
      if (songPath) {
        const { data, error: upErr } = await db.storage.from("songs").createSignedUploadUrl(songPath);
        if (upErr) console.error("signed upload url failed", upErr.message);
        uploadUrl = data?.signedUrl ?? null;
      }
      return NextResponse.json({ slug, manageToken, uploadUrl });
    }
    if (error.code !== "23505") {
      console.error("insert invite failed", error.code, error.message);
      return fail(500, `database issue (${error.code || error.message}). try again in a sec.`);
    }
  }
  return fail(500, "couldn't make a link. try again.");
}
