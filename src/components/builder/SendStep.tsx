"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import QRCode from "qrcode";
import type { InviteConfig } from "@/lib/invite-config";
import { saveInvite } from "@/lib/client/my-invites";
import { songType } from "@/lib/song";
import { Turnstile } from "./Turnstile";
import { Field } from "./ui";

const SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ?? "";

type Created = { slug: string; url: string; sig: string; qr: string };

export function SendStep({
  config,
  songFile,
  email,
  setEmail,
  valid,
  onWatch,
  onMakeAnother,
}: {
  config: InviteConfig;
  songFile: File | null;
  email: string;
  setEmail: (v: string) => void;
  valid: boolean;
  onWatch: () => void;
  onMakeAnother: () => void;
}) {
  const [agree, setAgree] = useState(false);
  const [token, setToken] = useState("");
  const [resetKey, setResetKey] = useState(0);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [note, setNote] = useState("");
  const [created, setCreated] = useState<Created | null>(null);

  const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  const sig = JSON.stringify(config);
  const stale = created && created.sig !== sig;
  const ready = valid && emailOk && agree && Boolean(token) && !busy;

  const create = async () => {
    setErr("");
    setBusy(true);
    try {
      const res = await fetch("/api/invites", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          config,
          email,
          agree,
          turnstileToken: token,
          songUpload: songFile ? { type: songType(songFile) ?? "audio/mpeg", size: songFile.size } : null,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        slug?: string;
        manageToken?: string;
        uploadUrl?: string | null;
        error?: string;
      };
      if (!res.ok || !data.slug || !data.manageToken) throw new Error(data.error || "couldn't make your link. try again.");
      const base = (process.env.NEXT_PUBLIC_APP_URL || location.origin).replace(/\/$/, "");
      const url = `${base}/i/${data.slug}`;
      const qr = await QRCode.toDataURL(url, { margin: 2, width: 480, color: { dark: "#141014", light: "#ffffff" } });
      saveInvite({ slug: data.slug, manageToken: data.manageToken, to: config.to, createdAt: new Date().toISOString() });
      let songNote = "";
      if (songFile) {
        const up = data.uploadUrl
          ? await fetch(data.uploadUrl, { method: "PUT", headers: { "content-type": songType(songFile) ?? "audio/mpeg" }, body: songFile })
              .then((r) => r.ok)
              .catch(() => false)
          : false;
        if (!up) songNote = "heads up: your song didn't upload, so the invite will play without it 🎵";
      }
      setCreated({ slug: data.slug, url, sig, qr });
      setNote(songNote);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "couldn't make your link. try again.");
    } finally {
      // a Turnstile token works once: get a fresh one for the next try
      setToken("");
      setResetKey((k) => k + 1);
      setBusy(false);
    }
  };

  const shareText = created ? `ok don't laugh but i made u something 👉 ${created.url}` : "";
  const copy = async (txt: string, ok: string) => {
    try {
      await navigator.clipboard.writeText(txt);
      setNote(ok);
    } catch {
      setNote("press and hold the link above to copy it");
    }
  };
  const openApp = async (url: string, label: string) => {
    await copy(shareText, `copied! paste it in ${label} 💬`);
    location.href = url;
  };
  const [canShare, setCanShare] = useState(false);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- feature check after mount (no SSR mismatch)
    setCanShare(typeof navigator !== "undefined" && "share" in navigator);
  }, []);

  if (created) {
    return (
      <>
        <div style={{ display: "grid", gap: 12 }}>
          <span className="lab" style={{ margin: 0 }}>
            it&apos;s ready 🎉 go shoot ur shot <span className="soon">live now ●</span>
          </span>
          <div className="linkbox">{created.url.replace(/^https?:\/\//, "")}</div>
          <div className="chips">
            <button className="btn lime" type="button" onClick={() => copy(created.url, "copied! 🔗 paste it in their DMs")}>
              🔗 copy link
            </button>
            <button className="btn" type="button" onClick={() => copy(shareText, "copied with a text 💬 paste it in their DMs")}>
              copy link + text 💬
            </button>
          </div>
          <div className="chips">
            {canShare && (
              <button
                className="btn"
                type="button"
                onClick={() => navigator.share({ text: shareText }).catch(() => {})}
              >
                📤 share…
              </button>
            )}
            <button className="btn" type="button" onClick={() => openApp("https://www.instagram.com/direct/inbox/", "insta")}>
              insta DM
            </button>
            <button className="btn" type="button" onClick={() => openApp("https://www.snapchat.com/", "snap")}>
              snapchat
            </button>
            <a className="btn" href={`sms:?&body=${encodeURIComponent(shareText)}`}>
              iMessage
            </a>
          </div>
          {note && (
            <p className="hint" aria-live="polite">
              {note}
            </p>
          )}
          {stale && (
            <p className="hint" style={{ color: "#b0124f", fontWeight: 700 }}>
              heads up: you changed stuff after making this link. the link still has the old version.
            </p>
          )}
        </div>
        <div className="qr">
          {/* eslint-disable-next-line @next/next/no-img-element -- data URL */}
          <img src={created.qr} alt={`QR code for ${created.url}`} width={240} height={240} />
          <span>scan to open 📱</span>
          <a className="btn" href={created.qr} download={`shoot-ur-shot-${created.slug}.png`}>
            ⬇️ save QR
          </a>
        </div>
        <div className="chips">
          <button className="btn dark" type="button" onClick={onWatch}>
            👀 watch it as them
          </button>
          <Link className="btn" href="/answers">
            🎯 my answers
          </Link>
          <button
            className="btn"
            type="button"
            onClick={() => {
              setCreated(null);
              onMakeAnother();
            }}
          >
            🎲 make another
          </button>
        </div>
      </>
    );
  }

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
        <span>
          i&apos;m 18+ and i agree to the{" "}
          <a href="/terms" target="_blank" rel="noopener">
            terms
          </a>{" "}
          and{" "}
          <a href="/privacy" target="_blank" rel="noopener">
            privacy policy
          </a>
        </span>
      </label>
      {SITE_KEY ? (
        <Turnstile siteKey={SITE_KEY} onToken={setToken} resetKey={resetKey} />
      ) : (
        <p className="hint">bot check isn&apos;t set up yet (missing turnstile site key).</p>
      )}
      <div style={{ display: "grid", gap: 10 }}>
        <button className="btn lime" type="button" disabled={!ready} onClick={create}>
          {busy ? "making your link…" : "🔗 get my link"}
        </button>
        {err ? (
          <p className="hint" role="alert" style={{ color: "#b0124f", fontWeight: 700 }}>
            {err}
          </p>
        ) : (
          <p className="hint">
            {!valid
              ? "fill in both names and the question first ✍️"
              : !emailOk
                ? "add your email so we can tell you their answer."
                : !agree
                  ? "tick the box to keep going."
                  : !token
                    ? "one sec, checking you're human 🤖"
                    : "looking good 😌"}
          </p>
        )}
      </div>
      <div className="chips">
        <button className="btn dark" type="button" onClick={onWatch}>
          👀 watch it as them
        </button>
      </div>
    </>
  );
}
