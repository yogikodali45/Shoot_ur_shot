"use client";

import { useState } from "react";
import { Field } from "./ui";

/* Phase 1: no backend yet. Short link, QR, Turnstile and sending arrive in Phase 2. */
export function SendStep({
  email,
  setEmail,
  valid,
  onWatch,
  onMakeAnother,
}: {
  email: string;
  setEmail: (v: string) => void;
  valid: boolean;
  onWatch: () => void;
  onMakeAnother: () => void;
}) {
  const [agree, setAgree] = useState(false);
  const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  return (
    <>
      <Field
        id="em"
        type="email"
        label="where should we tell you their answer? 📬"
        placeholder="you@email.com"
        maxLength={80}
        autoComplete="email"
        value={email}
        onChange={(e) => setEmail(e.target.value.trim())}
        hint="you'll get an email the second they answer, yes or no. never shown to them."
      />
      <label className="check">
        <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} />
        <span>i&apos;m 18+ and i agree to the terms and privacy policy</span>
      </label>
      <div style={{ display: "grid", gap: 10 }}>
        <button className="btn lime" type="button" disabled>
          🔗 get my link
        </button>
        <p className="hint">
          {!valid
            ? "fill in both names and the question first ✍️"
            : !emailOk || !agree
              ? "add your email and tick the box, then you're set."
              : "looking good 😌"}{" "}
          <span className="soon">short links + QR: coming in the next update</span>
        </p>
      </div>
      <div className="chips">
        <button className="btn dark" type="button" onClick={onWatch}>
          👀 watch it as them
        </button>
        <button className="btn" type="button" onClick={onMakeAnother}>
          🎲 make another
        </button>
      </div>
    </>
  );
}
