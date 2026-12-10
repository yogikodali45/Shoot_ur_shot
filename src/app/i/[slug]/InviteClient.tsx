"use client";

import { useEffect, useRef } from "react";
import { InvitePlayer, type InviteAnswer } from "@/components/invite/InvitePlayer";
import type { InviteConfig } from "@/lib/invite-config";
import { ReportLink } from "@/components/invite/ReportLink";

export function InviteClient({ slug, config, songSrc }: { slug: string; config: InviteConfig; songSrc: string | null }) {
  const openedAt = useRef(0);

  useEffect(() => {
    openedAt.current = Date.now();
    // count one open per tab, not every reload
    const key = `suss.opened.${slug}`;
    try {
      if (sessionStorage.getItem(key)) return;
      sessionStorage.setItem(key, "1");
    } catch {
      /* storage blocked: still count it */
    }
    fetch(`/api/invites/${slug}/open`, { method: "POST", keepalive: true }).catch(() => {});
  }, [slug]);

  const onAnswer = async (a: InviteAnswer) => {
    const secondsToAnswer = Math.max(0, Math.round((Date.now() - (openedAt.current || Date.now())) / 1000));
    const res = await fetch(`/api/invites/${slug}/answer`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ ...a, secondsToAnswer }),
    });
    if (res.status === 409) throw new Error("you already answered this one 💌");
    if (!res.ok) {
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      throw new Error(data.error || "couldn't send that. try again?");
    }
  };

  return (
    <main style={{ height: "100dvh", display: "flex" }}>
      <InvitePlayer config={config} mode="real" songSrc={songSrc ?? undefined} onAnswer={onAnswer} className="flex-1" />
      <ReportLink slug={slug} />
    </main>
  );
}
