"use client";

import { useState } from "react";
import {
  DAY_NAMES,
  TIMES,
  nextDate,
  splitEmoji,
  type Day,
  type InviteConfig,
} from "@/lib/invite-config";

export type Plan = { activity: string; day: string; time: string };

const fr = (c: InviteConfig) => c.from || "them";

export function YesScreen({ config, onNext }: { config: InviteConfig; onNext: () => void }) {
  return (
    <div className="sc">
      <span className="pill dk">{fr(config)} is screaming rn 📣</span>
      <h1 className="t" style={{ fontSize: "calc(var(--fz)*52px)" }}>
        wait you said yes
      </h1>
      <span className="pill">it&apos;s official official 💖</span>
      <button className="B" type="button" onClick={onNext}>
        ok what are we doing? →
      </button>
    </div>
  );
}

function Dots({ k }: { k: 0 | 1 | 2 }) {
  return (
    <div className="dots" aria-hidden>
      {[0, 1, 2].map((i) => (
        <i key={i} className={i <= k ? "on" : ""} />
      ))}
      <span>&nbsp;{["1 of 3", "2 of 3", "last bit, promise"][k]}</span>
    </div>
  );
}

export function ActivityPicker({ config, onNext }: { config: InviteConfig; onNext: (activity: string) => void }) {
  const [sel, setSel] = useState("");
  const options = [...config.activities, "🤷 you pick"];
  return (
    <div className="sc">
      <Dots k={0} />
      <h1 className="h3">what are we doing?</h1>
      <p style={{ fontWeight: 700 }}>{fr(config)} made a menu. you pick 👇</p>
      <div className="g2">
        {options.map((a, i) => {
          const { emoji, label } = splitEmoji(a);
          const isYouPick = i === options.length - 1;
          return (
            <button
              key={a + i}
              className={`tile${isYouPick ? " dash" : ""}`}
              type="button"
              aria-pressed={sel === a}
              onClick={() => setSel(a)}
            >
              <span>{emoji}</span>
              {label}
            </button>
          );
        })}
      </div>
      <button className="B" type="button" disabled={!sel} onClick={() => onNext(sel === "🤷 you pick" ? "you pick 🤷" : sel)}>
        next →
      </button>
    </div>
  );
}

export function WhenPicker({
  config,
  activity,
  onNext,
}: {
  config: InviteConfig;
  activity: string;
  onNext: (day: string, time: string) => void;
}) {
  const [day, setDay] = useState<Day | "any" | "">("");
  const [time, setTime] = useState("");
  const times = TIMES.filter((x) => config.times.includes(x.key));
  const dayText = day === "any" ? "you pick" : day ? `${DAY_NAMES[day]}, ${nextDate(day)}` : "";
  const tx = TIMES.find((x) => x.key === time);
  const timeText = time === "any" ? "you pick" : tx ? `${tx.emoji} ${tx.label} · ${tx.approx}` : "";

  return (
    <div className="sc">
      <Dots k={2} />
      {activity && (
        <span className="pill" style={{ justifySelf: "start", rotate: "-3deg" }}>
          {activity}, locked
        </span>
      )}
      {config.days.length > 0 && (
        <>
          <h2 className="h3" style={{ justifySelf: "start" }}>
            which day?
          </h2>
          <div className="g3">
            {config.days.map((k) => (
              <button key={k} className="tile" type="button" aria-pressed={day === k} onClick={() => setDay(k)}>
                {DAY_NAMES[k]}
                <small>{nextDate(k)}</small>
              </button>
            ))}
            <button className="tile" type="button" aria-pressed={day === "any"} onClick={() => setDay("any")}>
              you pick<small>🤷</small>
            </button>
          </div>
        </>
      )}
      {times.length > 0 && (
        <>
          <h2 className="h3" style={{ justifySelf: "start" }}>
            what time?
          </h2>
          {times.map((x) => (
            <button key={x.key} className="row" type="button" aria-pressed={time === x.key} onClick={() => setTime(x.key)}>
              <span>
                {x.emoji} {x.label}
              </span>
              <small>{x.approx}</small>
            </button>
          ))}
          <button className="row" type="button" aria-pressed={time === "any"} onClick={() => setTime("any")}>
            <span>you pick 🤷</span>
            <small>surprise me</small>
          </button>
        </>
      )}
      <button className="B" type="button" onClick={() => onNext(dayText, timeText)}>
        lock it in 🔒
      </button>
    </div>
  );
}

export function DoneScreen({
  config,
  plan,
  mode,
  onSend,
  onStory,
}: {
  config: InviteConfig;
  plan: Plan;
  mode: "preview" | "real";
  onSend: () => Promise<void> | void;
  onStory: () => void;
}) {
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const { emoji, label } = splitEmoji(plan.activity, "💘");
  const name = fr(config);
  const send = async () => {
    setBusy(true);
    setErr("");
    try {
      await onSend();
      setSent(true);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "couldn't send that. try again?");
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="sc left">
      <h1 className="t" style={{ justifySelf: "start" }}>
        it&apos;s a date 💖
      </h1>
      <div className="card plan">
        <div className="ic">{plan.activity ? emoji : "💘"}</div>
        <div>
          <p className="plan-title">{plan.activity ? label : "something fun"}</p>
          {plan.day && <p style={{ fontWeight: 700 }}>{plan.day}</p>}
          {plan.time && <p>{plan.time}</p>}
        </div>
      </div>
      {config.ps && (
        <div className="psn">
          <small>p.s. from {name}</small>
          <p>{config.ps}</p>
        </div>
      )}
      {config.songLink && (
        <a className="B w" href={config.songLink} target="_blank" rel="noopener noreferrer">
          ▶ play our song
        </a>
      )}
      <button className="B" type="button" onClick={send} disabled={sent || busy}>
        {sent ? "sent 💌" : busy ? "sending…" : `send my answer to ${name} 💌`}
      </button>
      <p className="small" aria-live="polite" role={err ? "alert" : undefined}>
        {err
          ? err
          : !sent
          ? `${name} gets it instantly. act natural.`
          : mode === "preview"
            ? `preview only. in the real app ${name} gets an email right now.`
            : `${name} has it. act natural.`}
      </p>
      <button className="k" type="button" onClick={onStory} style={{ justifySelf: "center" }}>
        make a story card 📸
      </button>
    </div>
  );
}

export function StoryCard({
  config,
  plan,
  dodged,
  onClose,
}: {
  config: InviteConfig;
  plan: Plan;
  dodged: number;
  onClose: () => void;
}) {
  const { emoji, label } = splitEmoji(plan.activity, "💘");
  const when = [plan.day.split(",")[0], plan.time.split(" · ")[0]].filter(Boolean).join(" · ");
  return (
    <div className="story-ov" role="dialog" aria-modal="true" aria-label="Story card">
      <div className="story">
        <span className="pill">shoot ur shot 💘</span>
        <div className="burst">
          it&apos;s
          <br />
          official ✨
        </div>
        <div className="bigtxt">
          {config.to || "they"}
          <br />
          said
          <br />
          yes 🎉
        </div>
        <div className="card">
          <p className="small" style={{ opacity: 0.7 }}>
            the plan
          </p>
          <p className="plan-title">
            {plan.activity ? emoji : "💘"} {plan.activity ? label : "something fun"}
          </p>
          {when && <p style={{ fontWeight: 700 }}>{when}</p>}
        </div>
        {dodged > 0 && (
          <p style={{ fontWeight: 700 }}>
            <span className="pill" style={{ textDecoration: "line-through" }}>
              {config.noText || "no 😶"}
            </span>{" "}
            after {dodged} dodged no {dodged === 1 ? "click" : "clicks"}
          </p>
        )}
        <p className="small" style={{ marginTop: "auto", textAlign: "center" }}>
          make yours at shootyourshot
        </p>
      </div>
      <p>screenshot it and post it 📸</p>
      <button className="btn lime" type="button" onClick={onClose}>
        done
      </button>
    </div>
  );
}
