import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getPublicInvite } from "@/lib/server/invites";
import { InviteClient } from "./InviteClient";

// always per-request (fresh status from the DB); blocking is fine for a link opened from a DM
export const instant = false;

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const invite = await getPublicInvite(slug);
  if (!invite) return { title: "shoot ur shot 💘" };
  const title = `${invite.config.from} made you something 💌`;
  const description = "tap to open. no pressure (a little pressure).";
  return {
    title,
    description,
    robots: { index: false, follow: false },
    openGraph: { title, description, type: "website" },
    twitter: { card: "summary_large_image", title, description },
  };
}

export default async function InvitePage({ params }: Props) {
  const { slug } = await params;
  const invite = await getPublicInvite(slug);
  if (!invite || invite.status === "removed") notFound();

  if (invite.status === "yes" || invite.status === "no") {
    return (
      <main className={`stage th-${invite.config.theme}`} style={{ minHeight: "100dvh" }}>
        <div className="sc">
          <div className="emo">💌</div>
          <h1 className="t">you already answered</h1>
          <p style={{ fontWeight: 500 }}>{invite.config.from} has your answer. you can close this tab whenever.</p>
        </div>
      </main>
    );
  }

  return <InviteClient slug={invite.slug} config={invite.config} songSrc={invite.songSrc} />;
}
