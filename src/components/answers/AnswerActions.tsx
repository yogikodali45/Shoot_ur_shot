"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { StoryCard } from "@/components/invite/PlanScreens";
import type { InviteConfig } from "@/lib/invite-config";
import { forgetInvite, rememberToken } from "@/lib/client/my-invites";
import { makeIcs, planDate } from "@/lib/ics";

type Props = {
  slug: string;
  token: string;
  config: InviteConfig;
  createdAt: string;
  answeredAt: string | null;
  yes: { activity: string; day: string; time: string; dodged: number } | null;
};

export function AnswerActions({ slug, token, config, createdAt, answeredAt, yes }: Props) {
  const [story, setStory] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [state, setState] = useState<"idle" | "deleting" | "deleted" | "error">("idle");

  useEffect(() => {
    rememberToken(slug, token, config.to, createdAt);
  }, [slug, token, config.to, createdAt]);

  const when = yes && answeredAt ? planDate(yes.day, yes.time, answeredAt) : null;
  const addToCalendar = () => {
    if (!yes || !when) return;
    const ics = makeIcs({
      title: `${yes.activity && !yes.activity.startsWith("you pick") ? yes.activity : "date"} with ${config.to} 💘`,
      description: `${config.to} said yes on shoot ur shot.${config.ps ? `\np.s. ${config.ps}` : ""}`,
      start: when.start,
      allDay: when.allDay,
      uid: slug,
    });
    const url = URL.createObjectURL(new Blob([ics], { type: "text/calendar;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `date-with-${config.to.replace(/[^a-z0-9]+/gi, "-").toLowerCase() || "them"}.ics`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const del = async () => {
    setState("deleting");
    const res = await fetch(`/api/invites/${slug}?t=${encodeURIComponent(token)}`, { method: "DELETE" }).catch(() => null);
    if (res?.ok) {
      forgetInvite(slug);
      setState("deleted");
    } else setState("error");
  };

  if (state === "deleted") {
    return (
      <div className="card">
        <p style={{ fontWeight: 700 }}>deleted 🗑️ the link no longer works.</p>
        <Link className="btn" href="/answers" style={{ marginTop: 10 }}>
          ← back to answers
        </Link>
      </div>
    );
  }

  return (
    <div style={{ display: "grid", gap: 12 }}>
      {yes && (
        <div className="chips">
          <button className="btn lime" type="button" onClick={() => setStory(true)}>
            make the story card 📸
          </button>
          {when && (
            <button className="btn" type="button" onClick={addToCalendar}>
              📅 add to calendar
            </button>
          )}
        </div>
      )}
      <div className="chips">
        <Link className="btn" href="/answers">
          ← back to answers
        </Link>
        {!confirm ? (
          <button className="btn" type="button" onClick={() => setConfirm(true)}>
            🗑️ delete invite
          </button>
        ) : (
          <button className="btn dark" type="button" onClick={del} disabled={state === "deleting"}>
            {state === "deleting" ? "deleting…" : "yes, delete it for good"}
          </button>
        )}
      </div>
      {confirm && state !== "deleting" && (
        <p className="hint">this deletes the invite and their answer. the link stops working. can&apos;t be undone.</p>
      )}
      {state === "error" && (
        <p className="hint" role="alert" style={{ color: "#b0124f", fontWeight: 700 }}>
          couldn&apos;t delete it. try again?
        </p>
      )}
      {story && yes && (
        <StoryCard
          config={config}
          plan={{ activity: yes.activity, day: yes.day, time: yes.time }}
          dodged={yes.dodged}
          onClose={() => setStory(false)}
        />
      )}
    </div>
  );
}
