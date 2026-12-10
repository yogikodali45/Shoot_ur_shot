"use client";

import { useState } from "react";
import { DECLINE_REASONS, type InviteConfig } from "@/lib/invite-config";

/* calm on purpose: no jokes, no guilt, no confetti */

type Props = {
  config: InviteConfig;
  onBack: () => void;
  onSend: (reasonChip: string, reasonText: string) => Promise<void> | void;
};

export function DeclineScreen({ config, onBack, onSend }: Props) {
  const fr = config.from || "them";
  const [chip, setChip] = useState("");
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const send = async () => {
    setBusy(true);
    setErr("");
    try {
      await onSend(chip, text.trim());
    } catch (e) {
      setErr(e instanceof Error ? e.message : "couldn't send that. try again?");
      setBusy(false);
    }
  };
  return (
    <div className="sc">
      <div className="emo">🫶</div>
      <h1 className="t">that&apos;s totally ok</h1>
      <p style={{ fontWeight: 500 }}>thanks for being honest. want to tell {fr} why? totally optional.</p>
      <div className="rsns" role="group" aria-label="Pick a reason (optional)">
        {DECLINE_REASONS.map((r) => (
          <button
            key={r}
            className="rsn"
            type="button"
            aria-pressed={chip === r}
            onClick={() => setChip(chip === r ? "" : r)}
          >
            {r}
          </button>
        ))}
      </div>
      <textarea
        maxLength={200}
        placeholder="or say it your way (optional)"
        aria-label="Your reason (optional)"
        value={text}
        onChange={(e) => setText(e.target.value)}
      />
      <button className="B w" type="button" onClick={send} disabled={busy}>
        {busy ? "sending…" : `send my answer to ${fr}`}
      </button>
      {err && (
        <p className="small" role="alert">
          {err}
        </p>
      )}
      <button className="k" type="button" onClick={onBack}>
        wait, go back
      </button>
    </div>
  );
}

export function DeclineSent({
  config,
  reasonChip,
  reasonText,
  mode,
}: {
  config: InviteConfig;
  reasonChip: string;
  reasonText: string;
  mode: "preview" | "real";
}) {
  const fr = config.from || "them";
  const shared = Boolean(reasonChip || reasonText);
  return (
    <div className="sc">
      <div className="emo">💛</div>
      <h1 className="t">sent with kindness</h1>
      <p style={{ fontWeight: 500 }}>
        {fr} will get your answer{shared ? " and your reason" : ""}. no awkwardness required.
      </p>
      <div className="card">
        <p className="small">what {fr} sees</p>
        <p>
          not this time 🫶
          {reasonChip && ` · ${reasonChip}`}
          {reasonText && ` · “${reasonText}”`}
        </p>
      </div>
      <p className="small">
        {mode === "preview" ? `preview only. in the real app ${fr} gets this by email.` : "you can close this tab whenever."}
      </p>
    </div>
  );
}
