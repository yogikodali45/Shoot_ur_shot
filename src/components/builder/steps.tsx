"use client";

import { useState } from "react";
import {
  ACTIVITIES,
  CELEBRATIONS,
  DAYS,
  MAX_CUSTOM_ACTIVITIES,
  NO_STYLES,
  QUESTION_PRESETS,
  REVEALS,
  STICKER_PACKS,
  THEMES,
  TIMES,
  type InviteConfig,
  type QuizQuestion,
} from "@/lib/invite-config";
import { SONG_UPLOAD, SONG_UPLOADS_ENABLED, songType } from "@/lib/song";
import { SongLinkCard } from "./SongLinkCard";
import { Chip, Field, OptionCards, toggle } from "./ui";

export type StepProps = {
  config: InviteConfig;
  set: (patch: Partial<InviteConfig>) => void;
};

/* 1 · who's it for */
export function WhoStep({ config, set }: StepProps) {
  return (
    <>
      <div className="two">
        <Field
          id="to"
          label="their name"
          placeholder="their first name"
          autoComplete="off"
          maxLength={24}
          value={config.to}
          onChange={(e) => set({ to: e.target.value })}
        />
        <Field
          id="fr"
          label="your name"
          placeholder="how they know you"
          autoComplete="given-name"
          maxLength={24}
          value={config.from}
          onChange={(e) => set({ from: e.target.value })}
        />
      </div>
      <Field
        id="q"
        label="the big question"
        maxLength={60}
        value={config.question}
        onChange={(e) => set({ question: e.target.value })}
      />
      <div>
        <span className="lab">or steal one:</span>
        <div className="chips">
          {QUESTION_PRESETS.map((q) => (
            <Chip
              key={q}
              on={config.question === q}
              onClick={() => set({ question: q })}
            >
              {q}
            </Chip>
          ))}
        </div>
      </div>
      <div className="two">
        <Field
          id="yes"
          label="yes button says"
          maxLength={20}
          value={config.yesText}
          onChange={(e) => set({ yesText: e.target.value })}
        />
        <Field
          id="noT"
          label="no button says"
          maxLength={20}
          value={config.noText}
          onChange={(e) => set({ noText: e.target.value })}
        />
      </div>
    </>
  );
}

/* 2 · how it opens */
export function RevealStep({ config, set }: StepProps) {
  const setReason = (i: number, v: string) => {
    const reasons = [0, 1, 2, 3].map((k) => config.reasons[k] ?? "");
    reasons[i] = v;
    set({ reasons });
  };
  const quiz = [0, 1, 2].map(
    (k) => config.quiz[k] ?? { q: "", a: "", b: "", correct: 0 as const },
  );
  const setQuiz = (i: number, patch: Partial<QuizQuestion>) => {
    const next = quiz.map((q, k) => (k === i ? { ...q, ...patch } : q));
    set({ quiz: next });
  };
  return (
    <>
      <p className="hint">first impressions ✨ the entrance matters.</p>
      <OptionCards
        options={REVEALS}
        value={config.reveal}
        onChange={(reveal) => set({ reveal })}
        label="How it opens"
      />
      {config.reveal === "rsn" && (
        <div style={{ display: "grid", gap: 10 }}>
          <span className="lab">your reasons (up to 4)</span>
          {[0, 1, 2, 3].map((i) => (
            <input
              key={i}
              className="field"
              maxLength={80}
              placeholder={`reason ${i + 1}`}
              aria-label={`Reason ${i + 1}`}
              value={config.reasons[i] ?? ""}
              onChange={(e) => setReason(i, e.target.value)}
            />
          ))}
        </div>
      )}
      {config.reveal === "quiz" && (
        <div style={{ display: "grid", gap: 10 }}>
          <span className="lab">
            your quiz (question, two answers, pick the right one)
          </span>
          {quiz.map((q, i) => (
            <div key={i} style={{ display: "grid", gap: 8 }}>
              <div className="qrow">
                <input
                  className="field"
                  maxLength={60}
                  placeholder={`question ${i + 1}`}
                  aria-label={`Question ${i + 1}`}
                  value={q.q}
                  onChange={(e) => setQuiz(i, { q: e.target.value })}
                />
                <input
                  className="field"
                  maxLength={30}
                  placeholder="answer a"
                  aria-label={`Question ${i + 1}, answer A`}
                  value={q.a}
                  onChange={(e) => setQuiz(i, { a: e.target.value })}
                />
                <input
                  className="field"
                  maxLength={30}
                  placeholder="answer b"
                  aria-label={`Question ${i + 1}, answer B`}
                  value={q.b}
                  onChange={(e) => setQuiz(i, { b: e.target.value })}
                />
              </div>
              <div className="chips">
                <Chip
                  on={q.correct === 0}
                  onClick={() => setQuiz(i, { correct: 0 })}
                >
                  a is right
                </Chip>
                <Chip
                  on={q.correct === 1}
                  onClick={() => setQuiz(i, { correct: 1 })}
                >
                  b is right
                </Chip>
              </div>
            </div>
          ))}
        </div>
      )}
    </>
  );
}

/* 3 · the no button's personality */
export function NoStep({ config, set }: StepProps) {
  return (
    <>
      <p className="hint">
        choose violence (cutely). after a couple of tries they still get a calm
        “honestly, not feeling it” option, because a real no should always be
        possible.
      </p>
      <OptionCards
        options={NO_STYLES}
        value={config.noStyle}
        onChange={(noStyle) => set({ noStyle })}
        label="No button personality"
      />
    </>
  );
}

/** clip length in seconds, or null if this browser can't tell (iOS often never fires loadedmetadata) */
async function clipSeconds(f: File): Promise<number | null> {
  const withTimeout = <T,>(p: Promise<T>, ms: number) =>
    Promise.race([p, new Promise<null>((r) => setTimeout(() => r(null), ms))]);
  try {
    const Ctx: typeof AudioContext | undefined =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (Ctx) {
      const ctx = new Ctx();
      const buf = await f.arrayBuffer();
      const decoded = await withTimeout(
        new Promise<AudioBuffer>((res, rej) =>
          ctx.decodeAudioData(buf, res, rej),
        ),
        4000,
      ).catch(() => null);
      ctx.close?.().catch(() => {});
      if (decoded) return decoded.duration;
    }
  } catch {
    /* fall through */
  }
  const url = URL.createObjectURL(f);
  const secs = await withTimeout(
    new Promise<number | null>((res) => {
      const a = new Audio();
      a.preload = "metadata";
      a.onloadedmetadata = () =>
        res(Number.isFinite(a.duration) ? a.duration : null);
      a.onerror = () => res(null);
      a.src = url;
    }),
    2500,
  );
  URL.revokeObjectURL(url);
  return secs;
}

/* 4 · your message */
export function MessageStep({
  config,
  set,
  songMode,
  setSongMode,
  songSrc,
  setSong,
}: StepProps & {
  songMode: "link" | "upload";
  setSongMode: (m: "link" | "upload") => void;
  songSrc: string;
  setSong: (url: string, file: File | null) => void;
}) {
  const [uploadErr, setUploadErr] = useState("");
  const [checking, setChecking] = useState(false);
  const onFile = (f: File | undefined) => {
    setUploadErr("");
    if (!f) return;
    if (!songType(f))
      return setUploadErr("use an mp3, m4a, wav or ogg file 🎵");
    if (f.size > SONG_UPLOAD.maxBytes)
      return setUploadErr("keep it under 1 MB (about 30 seconds)");
    setChecking(true);
    clipSeconds(f).then((secs) => {
      setChecking(false);
      // null = this browser couldn't measure it; the 1 MB cap still keeps it short
      if (secs != null && secs > SONG_UPLOAD.maxSeconds + 1)
        return setUploadErr("keep it to 30 seconds max ✂️");
      if (songSrc) URL.revokeObjectURL(songSrc);
      setSong(URL.createObjectURL(f), f);
    });
  };
  return (
    <>
      <div>
        <label className="lab" htmlFor="msg">
          the note 📝{" "}
          <span className="hint" style={{ display: "inline" }}>
            (they read this first)
          </span>
        </label>
        <textarea
          id="msg"
          className="field"
          maxLength={300}
          value={config.message}
          onChange={(e) => set({ message: e.target.value })}
        />
        <p className="hint">
          keep it cute, keep it short · {config.message.length} / 300
        </p>
      </div>
      <Field
        id="ps"
        label={
          <>
            p.s.{" "}
            <span className="hint" style={{ display: "inline" }}>
              (only shows after yes 🤫)
            </span>
          </>
        }
        maxLength={90}
        value={config.ps}
        onChange={(e) => set({ ps: e.target.value })}
      />
      <div>
        <span className="lab">our song 🎵 (optional, but iconic)</span>
        {SONG_UPLOADS_ENABLED && (
          <div className="seg" role="group" aria-label="Song source">
            <button
              type="button"
              aria-pressed={songMode === "link"}
              onClick={() => setSongMode("link")}
            >
              paste a link
            </button>
            <button
              type="button"
              aria-pressed={songMode === "upload"}
              onClick={() => setSongMode("upload")}
            >
              upload a clip
            </button>
          </div>
        )}
        {songMode === "link" || !SONG_UPLOADS_ENABLED ? (
          <div style={{ marginTop: 10 }}>
            <input
              type="url"
              className="field"
              placeholder="paste a spotify or youtube link"
              maxLength={200}
              aria-label="Song link"
              value={config.songLink}
              onChange={(e) => set({ songLink: e.target.value.trim() })}
            />
            <SongLinkCard url={config.songLink} />
          </div>
        ) : (
          <div style={{ marginTop: 10, display: "grid", gap: 8 }}>
            <div className="upl">
              <label className="songdrop">
                <input
                  type="file"
                  accept="audio/*,.mp3,.m4a,.aac,.wav,.ogg"
                  onChange={(e) => {
                    onFile(e.target.files?.[0]);
                    e.target.value = "";
                  }}
                />
                <span aria-hidden>🎵</span>
                <b>
                  {checking
                    ? "checking it…"
                    : songSrc
                      ? "✓ clip added · tap to change"
                      : "tap to pick a clip"}
                </b>
                <small>mp3 / m4a, up to 30s</small>
              </label>
              {songSrc && (
                <>
                  <audio src={songSrc} controls />
                  <button
                    className="btn"
                    type="button"
                    onClick={() => setSong("", null)}
                  >
                    remove
                  </button>
                </>
              )}
            </div>
            {uploadErr && (
              <p
                className="hint"
                role="alert"
                style={{ color: "#b0124f", fontWeight: 700 }}
              >
                {uploadErr}
              </p>
            )}
            <p className="hint">
              up to 30s and 1 MB. plays in the background while they answer
              (after their first tap). on iphone it opens the Files app: apple
              music songs can&apos;t be picked, so save a clip (or a voice memo)
              to Files first.
            </p>
          </div>
        )}
      </div>
    </>
  );
}

/* 5 · the date menu */
export function MenuStep({ config, set }: StepProps) {
  const [newAct, setNewAct] = useState("");
  const presets = ACTIVITIES as readonly string[];
  const custom = config.activities.filter((a) => !presets.includes(a));
  const selectedPresets = config.activities.filter((a) => presets.includes(a));
  const togglePreset = (a: string) =>
    set({ activities: [...toggle(selectedPresets, a, presets), ...custom] });
  const removeCustom = (a: string) =>
    set({ activities: config.activities.filter((x) => x !== a) });
  const add = () => {
    const v = newAct.trim();
    if (
      !v ||
      config.activities.includes(v) ||
      custom.length >= MAX_CUSTOM_ACTIVITIES
    )
      return;
    set({ activities: [...config.activities, v] });
    setNewAct("");
  };
  return (
    <>
      <div>
        <span className="lab">
          what we could do · {config.activities.length} picked
        </span>
        <div className="chips">
          {presets.map((a) => (
            <Chip
              key={a}
              on={selectedPresets.includes(a)}
              onClick={() => togglePreset(a)}
            >
              {a}
            </Chip>
          ))}
          {custom.map((a) => (
            <Chip key={a} on onClick={() => removeCustom(a)}>
              {a} ✕
            </Chip>
          ))}
        </div>
      </div>
      <div style={{ display: "flex", gap: 8 }}>
        <input
          className="field"
          placeholder={
            custom.length >= MAX_CUSTOM_ACTIVITIES
              ? "that's plenty of ideas 😌"
              : "add your own idea"
          }
          maxLength={34}
          aria-label="Add your own idea"
          value={newAct}
          disabled={custom.length >= MAX_CUSTOM_ACTIVITIES}
          onChange={(e) => setNewAct(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              add();
            }
          }}
          style={{ flex: 1 }}
        />
        <button
          className="btn"
          type="button"
          onClick={add}
          disabled={custom.length >= MAX_CUSTOM_ACTIVITIES}
        >
          + add
        </button>
      </div>
      <div>
        <span className="lab">which days work for you</span>
        <div className="chips">
          {DAYS.map((d) => (
            <Chip
              key={d}
              on={config.days.includes(d)}
              onClick={() => set({ days: toggle(config.days, d, DAYS) })}
            >
              {d}
            </Chip>
          ))}
        </div>
      </div>
      <div>
        <span className="lab">what time</span>
        <div className="chips">
          {TIMES.map((t) => (
            <Chip
              key={t.key}
              on={config.times.includes(t.key)}
              onClick={() =>
                set({
                  times: toggle(
                    config.times,
                    t.key,
                    TIMES.map((x) => x.key),
                  ),
                })
              }
            >
              {t.emoji} {t.label}
            </Chip>
          ))}
        </div>
      </div>
      <p className="hint">
        turn a whole row off to skip that question. they can always tap “you
        pick 🤷”.
      </p>
    </>
  );
}

/* 6 · the look */
export function LookStep({ config, set }: StepProps) {
  return (
    <>
      <div>
        <span className="lab">theme</span>
        <div className="thm">
          {THEMES.map((t) => (
            <button
              key={t.key}
              type="button"
              className={`tc th-${t.key}`}
              aria-pressed={config.theme === t.key}
              onClick={() => set({ theme: t.key })}
            >
              <span className="mini" aria-hidden>
                <b>date? 👉👈</b>
                <i>yes</i>
              </span>
              {t.label}
              {config.theme === t.key ? " ✓" : ""}
            </button>
          ))}
        </div>
      </div>
      <div>
        <span className="lab">sticker pack</span>
        <div className="chips">
          {STICKER_PACKS.map((s) => (
            <Chip
              key={s.key}
              on={config.stickers === s.key}
              onClick={() => set({ stickers: s.key })}
            >
              {s.preview}
              {s.key !== "none" ? ` ${s.key}` : ""}
            </Chip>
          ))}
        </div>
      </div>
      <div>
        <span className="lab">when they say yes 🎊</span>
        <div className="chips">
          {CELEBRATIONS.map((c) => (
            <Chip
              key={c.key}
              on={config.celebration === c.key}
              onClick={() => set({ celebration: c.key })}
            >
              {c.label}
            </Chip>
          ))}
        </div>
      </div>
    </>
  );
}
