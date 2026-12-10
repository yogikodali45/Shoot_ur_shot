import type { Metadata } from "next";
import Link from "next/link";
import { splitEmoji } from "@/lib/invite-config";
import { getInviteForOwner } from "@/lib/server/answers";
import { AnswerActions } from "@/components/answers/AnswerActions";

// private, per-request page (token in the URL)
export const instant = false;
export const metadata: Metadata = { title: "your answer 💌 · shoot ur shot", robots: { index: false, follow: false } };

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<{ t?: string }> };

const dur = (s: number) => (s < 60 ? `${s}s` : `${Math.floor(s / 60)}m ${s % 60}s`);

export default async function AnswerPage({ params, searchParams }: Props) {
  const [{ slug }, { t }] = await Promise.all([params, searchParams]);
  const inv = await getInviteForOwner(slug, t ?? "");

  if (!inv) {
    return (
      <main className="stage th-bubblegum" style={{ minHeight: "100dvh" }}>
        <div className="sc">
          <div className="emo">🔒</div>
          <h1 className="t">can&apos;t open this one</h1>
          <p style={{ fontWeight: 500 }}>use the link from your email. it has a private key only you have.</p>
        </div>
      </main>
    );
  }

  const name = inv.config.to;
  const r = inv.response;
  const what = r?.activity ? splitEmoji(r.activity, "💘") : null;

  return (
    <main className="stage" style={{ minHeight: "100dvh", background: "var(--bg)", color: "var(--ink)", justifyContent: "flex-start" }}>
      <div className="sc left" style={{ maxWidth: 520 }}>
        <span className="pill" style={{ justifySelf: "start" }}>shoot ur shot 💘</span>

        {!r && (
          <>
            <h1 className="t" style={{ fontFamily: "var(--display)" }}>waiting on {name} 👀</h1>
            <div className="card">
              <p style={{ fontWeight: 700 }}>
                {inv.openCount > 0 ? `opened ${inv.openCount}× · no answer yet` : "not opened yet"}
              </p>
              <p className="small" style={{ opacity: 0.7 }}>&ldquo;{inv.config.question}&rdquo;</p>
            </div>
          </>
        )}

        {r?.answer === "yes" && (
          <>
            <h1 className="t" style={{ fontFamily: "var(--display)" }}>{name} said yes 💖</h1>
            <div className="card plan">
              <div className="ic">{what ? what.emoji : "💘"}</div>
              <div>
                <p className="plan-title">{what ? what.label : "you pick 🤷"}</p>
                {r.day && <p style={{ fontWeight: 700 }}>{r.day}</p>}
                {r.time && <p>{r.time}</p>}
              </div>
            </div>
            <div className="card">
              {r.dodged_no > 0 && <p style={{ fontWeight: 700 }}>{r.dodged_no}× dodged the no button</p>}
              {r.seconds_to_answer != null && <p style={{ fontWeight: 700 }}>{dur(r.seconds_to_answer)} from opening to yes</p>}
            </div>
          </>
        )}

        {r?.answer === "no" && (
          <>
            <h1 className="t" style={{ fontFamily: "var(--display)" }}>not this time 🫶</h1>
            {(r.reason_chip || r.reason_text) && (
              <div className="card">
                <p className="small" style={{ opacity: 0.7 }}>{name} shared why</p>
                {r.reason_chip && <p style={{ fontWeight: 700 }}>{r.reason_chip}</p>}
                {r.reason_text && <p style={{ fontStyle: "italic" }}>&ldquo;{r.reason_text}&rdquo;</p>}
              </div>
            )}
            <p style={{ fontWeight: 500 }}>you asked kindly and they answered kindly. that&apos;s a good outcome.</p>
          </>
        )}

        <AnswerActions
          slug={inv.slug}
          token={t ?? ""}
          config={inv.config}
          createdAt={inv.createdAt}
          answeredAt={inv.answeredAt}
          yes={
            r?.answer === "yes"
              ? { activity: r.activity ?? "", day: r.day ?? "", time: r.time ?? "", dodged: r.dodged_no }
              : null
          }
        />
        <Link className="btn lime" href="/" style={{ justifySelf: "start" }}>+ new invite</Link>
      </div>
    </main>
  );
}
