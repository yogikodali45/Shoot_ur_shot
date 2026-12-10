"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  CELEBRATIONS,
  DEFAULT_CONFIG,
  NO_STYLES,
  QUESTION_PRESETS,
  REVEALS,
  STICKER_PACKS,
  THEMES,
  TIMES,
  inviteConfigSchema,
  pick,
  splitEmoji,
  type InviteConfig,
} from "@/lib/invite-config";
import { InvitePlayer } from "@/components/invite/InvitePlayer";
import { LookStep, MenuStep, MessageStep, NoStep, RevealStep, WhoStep } from "./steps";
import { SendStep } from "./SendStep";

const STEP_NAMES = [
  "who's it for",
  "how it opens",
  "the no button's personality",
  "your message",
  "the date menu",
  "the look",
  "send it",
];

/* names start blank (placeholders only) so nobody sends the demo names by accident */
const START: InviteConfig = { ...DEFAULT_CONFIG, to: "", from: "" };
const DRAFT_KEY = "suss.draft";

type Draft = { config: InviteConfig; cur: number; done: number[]; email: string };

/** example text the sender probably meant to replace, by step */
function leftovers(c: InviteConfig): { label: string; step: number }[] {
  const out: { label: string; step: number }[] = [];
  if (c.message === DEFAULT_CONFIG.message) out.push({ label: "the note", step: 3 });
  if (c.ps && c.ps === DEFAULT_CONFIG.ps) out.push({ label: "the p.s.", step: 3 });
  if (c.reveal === "rsn" && JSON.stringify(c.reasons) === JSON.stringify(DEFAULT_CONFIG.reasons))
    out.push({ label: "the reasons", step: 1 });
  if (c.reveal === "quiz" && JSON.stringify(c.quiz) === JSON.stringify(DEFAULT_CONFIG.quiz))
    out.push({ label: "the quiz", step: 1 });
  return out;
}

export function Builder() {
  const [config, setConfig] = useState<InviteConfig>(START);
  const [cur, setCur] = useState(0);
  const [done, setDone] = useState<Set<number>>(new Set());
  const [restored, setRestored] = useState(false);
  const [songMode, setSongMode] = useState<"link" | "upload">("link");
  const [songSrc, setSongSrc] = useState("");
  const [songFile, setSongFile] = useState<File | null>(null);
  const setSong = (url: string, file: File | null) => {
    setSongSrc(url);
    setSongFile(file);
  };
  const [email, setEmail] = useState("");
  const [overlay, setOverlay] = useState(false);
  const [replay, setReplay] = useState(0);
  const stepRefs = useRef<(HTMLElement | null)[]>([]);
  const barRef = useRef<HTMLElement | null>(null);
  const loaded = useRef(false);

  /* restore the draft once, so a refresh / back swipe / in-app browser reload loses nothing */
  useEffect(() => {
    try {
      const raw = localStorage.getItem(DRAFT_KEY);
      if (raw) {
        const d = JSON.parse(raw) as Partial<Draft>;
        const parsed = inviteConfigSchema.partial().safeParse(d.config);
        if (parsed.success) {
          // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time restore from localStorage
          setConfig({ ...START, ...parsed.data });
          setCur(Math.max(0, Math.min(6, Number(d.cur) || 0)));
          setDone(new Set((d.done ?? []).filter((n) => Number.isInteger(n))));
          setEmail(typeof d.email === "string" ? d.email : "");
          setRestored(true);
          const k = Math.max(0, Math.min(6, Number(d.cur) || 0));
          if (k > 0) setTimeout(() => stepRefs.current[k]?.scrollIntoView({ block: "start" }), 50);
        }
      }
    } catch {
      /* broken draft: ignore */
    }
    loaded.current = true;
  }, []);

  /* save the draft (debounced) */
  useEffect(() => {
    if (!loaded.current) return;
    const id = setTimeout(() => {
      try {
        const d: Draft = { config, cur, done: [...done], email };
        localStorage.setItem(DRAFT_KEY, JSON.stringify(d));
      } catch {
        /* storage full / private mode */
      }
    }, 300);
    return () => clearTimeout(id);
  }, [config, cur, done, email]);

  /* keep --barh in sync with the sticky header so steps never scroll under it */
  useEffect(() => {
    const el = barRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => document.documentElement.style.setProperty("--barh", `${el.offsetHeight}px`));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const set = (patch: Partial<InviteConfig>) => setConfig((c) => ({ ...c, ...patch }));

  // the receiver only gets the song from the chosen source
  const played: InviteConfig = songMode === "link" ? config : { ...config, songLink: "" };
  // the preview needs names even before they're typed
  const shown: InviteConfig = { ...played, to: played.to.trim() || "crush", from: played.from.trim() || "me" };
  const playedSong = songMode === "upload" ? songSrc : "";

  /* live preview: replay from the top ~200ms after the last edit */
  const [preview, setPreview] = useState({ config: shown, song: playedSong, key: 0 });
  const sig = JSON.stringify(played) + playedSong;
  useEffect(() => {
    const id = setTimeout(() => setPreview((p) => ({ config: shown, song: playedSong, key: p.key + 1 })), 200);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- sig captures played + playedSong
  }, [sig]);

  const goStep = (i: number, scroll = true) => {
    const k = Math.max(0, Math.min(6, i));
    setCur(k);
    if (scroll) requestAnimationFrame(() => stepRefs.current[k]?.scrollIntoView({ behavior: "smooth", block: "start" }));
  };
  const next = (k: number) => {
    setDone((d) => new Set(d).add(k));
    goStep(k + 1);
  };
  const sendIt = () => {
    setDone(new Set([0, 1, 2, 3, 4, 5]));
    goStep(6);
  };
  const surprise = () =>
    set({
      reveal: pick(REVEALS).key,
      noStyle: pick(NO_STYLES).key,
      theme: pick(THEMES).key,
      stickers: pick(STICKER_PACKS.slice(0, 4)).key,
      celebration: pick(CELEBRATIONS).key,
      question: pick(QUESTION_PRESETS),
    });
  const makeAnother = () => {
    setConfig({ ...START, from: config.from, question: QUESTION_PRESETS[0] });
    setSong("", null);
    setDone(new Set());
    setRestored(false);
    goStep(0);
  };
  const startFresh = () => {
    setConfig(START);
    setSong("", null);
    setDone(new Set());
    setEmail("");
    setRestored(false);
    goStep(0);
  };
  const extras = leftovers(played);

  const openOverlay = () => {
    setReplay((r) => r + 1);
    setOverlay(true);
  };
  useEffect(() => {
    if (!overlay) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOverlay(false);
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, [overlay]);

  const valid = inviteConfigSchema.safeParse(played);

  const summaries = [
    `for ${config.to || "?"} · from ${config.from || "?"} · "${config.question}" · ${config.yesText} / ${config.noText}`,
    REVEALS.find((x) => x.key === config.reveal)?.label ?? "",
    NO_STYLES.find((x) => x.key === config.noStyle)?.label ?? "",
    `"${config.message.slice(0, 48)}…"${config.ps ? " · p.s." : ""}${(songMode === "link" ? config.songLink : songSrc) ? " + song" : ""}`,
    `${config.activities.map((a) => splitEmoji(a).emoji).join(" ") || "no menu"} · ${config.days.join(", ") || "any day"} · ${
      config.times.map((t) => TIMES.find((x) => x.key === t)?.label).join(", ") || "any time"
    }`,
    `${config.theme} · ${config.stickers} stickers · ${CELEBRATIONS.find((x) => x.key === config.celebration)?.label ?? ""}`,
    email ? `answers go to ${email}` : "email + link",
  ];

  const stepBody = (k: number) => {
    const p = { config, set };
    switch (k) {
      case 0:
        return <WhoStep {...p} />;
      case 1:
        return <RevealStep {...p} />;
      case 2:
        return <NoStep {...p} />;
      case 3:
        return (
          <MessageStep {...p} songMode={songMode} setSongMode={setSongMode} songSrc={songSrc} setSong={setSong} />
        );
      case 4:
        return <MenuStep {...p} />;
      case 5:
        return <LookStep {...p} />;
      default:
        return (
          <>
          {extras.length > 0 && (
            <div className="heads" role="note">
              <b>heads up:</b> {extras.map((x) => x.label).join(", ")} {extras.length === 1 ? "is" : "are"} still our example
              text. make it yours?
              <div className="chips" style={{ marginTop: 8 }}>
                {[...new Set(extras.map((x) => x.step))].map((st) => (
                  <button key={st} className="btn" type="button" onClick={() => goStep(st)}>
                    ✏️ edit {STEP_NAMES[st]}
                  </button>
                ))}
              </div>
            </div>
          )}
          <SendStep
            config={played}
            songFile={songMode === "upload" ? songFile : null}
            email={email}
            setEmail={setEmail}
            valid={valid.success}
            onWatch={openOverlay}
            onMakeAnother={makeAnother}
          />
          </>
        );
    }
  };

  const who = config.to.trim() || "they";

  return (
    <>
      <header className="bar" ref={barRef}>
        <div className="logo">shoot ur shot 💘</div>
        <div className="prog">
          <span>
            step {cur + 1} of 7 · {STEP_NAMES[cur]}
          </span>
          <div className="segs" aria-hidden>
            {STEP_NAMES.map((_, k) => (
              <i key={k} className={k <= cur ? "on" : ""} />
            ))}
          </div>
        </div>
        <div className="acts">
          <Link className="btn" href="/answers" title="invites you've sent + their answers">
            🎯 <span className="lbl-a">answers</span>
          </Link>
          <button className="btn" type="button" onClick={surprise} aria-label="surprise me (random style)" title="random style">
            🎲<span className="lbl">surprise me</span>
          </button>
          {cur > 0 && cur < 6 && (
            <button className="btn lime wide-only" type="button" onClick={sendIt}>
              skip to send →
            </button>
          )}
        </div>
      </header>

      <main className="wrap">
        <div className="steps">
          {restored && (
            <div className="heads" role="status">
              <span>picked up where you left off ✨</span>
              <button className="btn" type="button" onClick={startFresh}>
                ↺ start fresh
              </button>
            </div>
          )}
          {STEP_NAMES.map((name, k) => {
            const open = k === cur;
            const isDone = done.has(k) && !open;
            return (
              <section
                key={k}
                ref={(el) => {
                  stepRefs.current[k] = el;
                }}
                className={`step${open ? " open" : ""}${isDone ? " done" : ""}`}
              >
                <button className="sh" type="button" aria-expanded={open} onClick={() => goStep(k)}>
                  <span className="num">{isDone ? "✓" : k + 1}</span>
                  <span>
                    <h2>{name}</h2>
                    {!open && <span className="sum">{summaries[k]}</span>}
                  </span>
                  <span className="tag">{open ? "you're here" : "edit"}</span>
                </button>
                {open && (
                  <div className="sb">
                    {stepBody(k)}
                    {k < 6 && (
                      <div className="nav">
                        {k > 0 ? (
                          <button className="btn" type="button" onClick={() => goStep(k - 1)}>
                            ← back
                          </button>
                        ) : (
                          <span />
                        )}
                        <button className="btn dark narrow-only" type="button" onClick={openOverlay}>
                          👀<span className="lbl">preview</span>
                        </button>
                        <button className="btn lime" type="button" onClick={() => next(k)}>
                          {k === 5 ? "almost there →" : "next →"}
                        </button>
                      </div>
                    )}
                    {k === 6 && (
                      <div className="nav">
                        <button className="btn" type="button" onClick={() => goStep(0)}>
                          ← edit stuff
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </section>
            );
          })}
        </div>

        <aside className="phoneCol">
          <div className="live">
            <b>● live preview</b>
            <span>this is what {who} sees</span>
          </div>
          <div className="phone">
            <InvitePlayer key={preview.key} config={preview.config} songSrc={preview.song || undefined} mode="preview" />
          </div>
          <button className="btn dark" type="button" onClick={openOverlay}>
            open full preview ↗
          </button>
        </aside>
      </main>

      {overlay && (
        <div className="ov" role="dialog" aria-modal="true" aria-label="Full preview">
          <div className="ovbar">
            <span>previewing as {config.to.trim() || "them"} 👀</span>
            <button className="btn" type="button" aria-label="Close preview" onClick={() => setOverlay(false)} autoFocus>
              ✕
            </button>
          </div>
          <InvitePlayer key={`ov-${replay}`} config={shown} songSrc={playedSong || undefined} mode="preview" />
          <div className="ovfoot">
            <button className="btn" type="button" onClick={() => setReplay((r) => r + 1)}>
              ↺ replay
            </button>
            <button className="btn lime" type="button" onClick={() => setOverlay(false)}>
              back to editing
            </button>
          </div>
        </div>
      )}
    </>
  );
}
