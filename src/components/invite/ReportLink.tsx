"use client";

import { useState } from "react";
import { REPORT_REASONS } from "@/lib/invite-config";

/** quiet "report this invite" link, always available on a real invite */
export function ReportLink({ slug }: { slug: string }) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [details, setDetails] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error">("idle");

  const send = async () => {
    setState("sending");
    const res = await fetch(`/api/invites/${slug}/report`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ reason, details: details.trim() || undefined }),
    }).catch(() => null);
    setState(res?.ok ? "sent" : "error");
  };

  return (
    <>
      <button className="report-link" type="button" onClick={() => setOpen(true)}>
        report this invite
      </button>
      {open && (
        <div className="story-ov" role="dialog" aria-modal="true" aria-label="Report this invite">
          <div className="report-card">
            {state === "sent" ? (
              <>
                <h2>thanks for telling us</h2>
                <p>we&apos;ll take a look. you don&apos;t need to answer the invite, and the sender won&apos;t know you reported it.</p>
                <button className="btn" type="button" onClick={() => setOpen(false)}>
                  close
                </button>
              </>
            ) : (
              <>
                <h2>report this invite</h2>
                <p>the sender won&apos;t know it was you.</p>
                <div className="rsns" style={{ justifyContent: "flex-start" }}>
                  {REPORT_REASONS.map((r) => (
                    <button key={r} type="button" className="rsn" aria-pressed={reason === r} onClick={() => setReason(r)}>
                      {r}
                    </button>
                  ))}
                </div>
                <textarea
                  className="field"
                  maxLength={300}
                  placeholder="anything else? (optional)"
                  aria-label="Details (optional)"
                  value={details}
                  onChange={(e) => setDetails(e.target.value)}
                />
                {state === "error" && (
                  <p role="alert" style={{ color: "#b0124f", fontWeight: 700 }}>
                    couldn&apos;t send that. try again?
                  </p>
                )}
                <div className="chips">
                  <button className="btn dark" type="button" disabled={!reason || state === "sending"} onClick={send}>
                    {state === "sending" ? "sending…" : "send report"}
                  </button>
                  <button className="btn" type="button" onClick={() => setOpen(false)}>
                    cancel
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </>
  );
}
