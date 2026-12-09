"use client";

import { useRef, useState } from "react";
import { CELEBRATIONS, STICKER_PACKS, pick, type InviteConfig } from "@/lib/invite-config";
import { AskScreen } from "./AskScreen";
import { DeclineScreen, DeclineSent } from "./DeclineScreen";
import { ActivityPicker, DoneScreen, StoryCard, WhenPicker, YesScreen, type Plan } from "./PlanScreens";
import { EnvelopeReveal, QuizReveal, ReasonsReveal, ScratchReveal } from "./Reveals";
import { useLater } from "./use-later";

export type InviteAnswer =
  | { answer: "yes"; activity: string; day: string; time: string; dodgedNo: number }
  | { answer: "no"; reasonChip: string; reasonText: string; dodgedNo: number };

type Screen = "intro" | "ask" | "decline" | "declined" | "yes" | "menu" | "when" | "done";

type Props = {
  config: InviteConfig;
  mode: "preview" | "real";
  /** object URL of an uploaded clip (builder preview) or a signed URL (real invite, later phase) */
  songSrc?: string;
  onAnswer?: (a: InviteAnswer) => Promise<void> | void;
  className?: string;
};

const STICKER_POS: [string, string][] = [
  ["6%", "8%"],
  ["9%", "84%"],
  ["70%", "6%"],
  ["82%", "86%"],
];
const CONFETTI = ["#c8f53a", "#ff3d8b", "#2f6bff", "#ffd166", "#fff"];

type Drop = { id: number; left: number; dur: number; delay: number; emoji?: string; color?: string };
let dropId = 0;

/** The whole receiver experience. Remount (change `key`) to replay from the start. */
export function InvitePlayer({ config, mode, songSrc, onAnswer, className = "" }: Props) {
  const stageRef = useRef<HTMLDivElement>(null);
  const later = useLater();
  const [screen, setScreen] = useState<Screen>(config.reveal === "run" ? "ask" : "intro");
  const [dodged, setDodged] = useState(0);
  const [plan, setPlan] = useState<Plan>({ activity: "", day: "", time: "" });
  const [declined, setDeclined] = useState({ chip: "", text: "" });
  const [drops, setDrops] = useState<Drop[]>([]);
  const [story, setStory] = useState(false);

  /* ---- song (uploaded clip): starts on first tap, loops ---- */
  const audioRef = useRef<HTMLAudioElement>(null);
  const [music, setMusic] = useState<"idle" | "playing" | "muted">("idle");
  const startMusic = () => {
    if (music !== "idle" || !audioRef.current) return;
    audioRef.current
      .play()
      .then(() => setMusic("playing"))
      .catch(() => {});
  };
  const toggleMusic = (e: React.MouseEvent) => {
    e.stopPropagation();
    const au = audioRef.current;
    if (!au) return;
    if (music === "idle") return startMusic();
    if (au.paused) {
      au.play().catch(() => {});
      setMusic("playing");
    } else {
      au.pause();
      setMusic("muted");
    }
  };

  /* ---- celebration rain ---- */
  const celebrate = () => {
    const fx = CELEBRATIONS.find((x) => x.key === config.celebration) ?? CELEBRATIONS[0];
    const batch: Drop[] = Array.from({ length: 32 }, () => ({
      id: ++dropId,
      left: Math.random() * 100,
      dur: 1.8 + Math.random() * 1.6,
      delay: Math.random() * 0.7,
      ...(fx.drops ? { emoji: pick(fx.drops) } : { color: pick(CONFETTI) }),
    }));
    setDrops((d) => [...d, ...batch]);
    const ids = new Set(batch.map((b) => b.id));
    later(() => setDrops((d) => d.filter((x) => !ids.has(x.id))), 4200);
  };

  const sayYes = () => {
    celebrate();
    setScreen("yes");
  };

  const finish = (p: Plan) => {
    setPlan(p);
    celebrate();
    setScreen("done");
  };

  const answer = async (a: InviteAnswer) => {
    await onAnswer?.(a);
  };

  const stickers = screen === "decline" || screen === "declined" ? [] : (STICKER_PACKS.find((s) => s.key === config.stickers)?.stickers ?? []);

  const body = (() => {
    switch (screen) {
      case "intro": {
        const done = () => setScreen("ask");
        const Reveal =
          config.reveal === "env"
            ? EnvelopeReveal
            : config.reveal === "scr"
              ? ScratchReveal
              : config.reveal === "rsn"
                ? ReasonsReveal
                : QuizReveal;
        return (
          <div className="sc">
            <Reveal config={config} onDone={done} />
          </div>
        );
      }
      case "ask":
        return (
          <AskScreen
            config={config}
            dodged={dodged}
            onDodge={setDodged}
            onYes={sayYes}
            onDecline={() => setScreen("decline")}
            stageRef={stageRef}
          />
        );
      case "decline":
        return (
          <DeclineScreen
            config={config}
            onBack={() => setScreen("ask")}
            onSend={async (chip, text) => {
              await answer({ answer: "no", reasonChip: chip, reasonText: text, dodgedNo: dodged });
              setDeclined({ chip, text });
              setScreen("declined");
            }}
          />
        );
      case "declined":
        return <DeclineSent config={config} reasonChip={declined.chip} reasonText={declined.text} mode={mode} />;
      case "yes":
        return (
          <YesScreen
            config={config}
            onNext={() => {
              if (config.activities.length) setScreen("menu");
              else if (config.days.length || config.times.length) setScreen("when");
              else finish(plan);
            }}
          />
        );
      case "menu":
        return (
          <ActivityPicker
            config={config}
            onNext={(activity) => {
              const p = { ...plan, activity };
              setPlan(p);
              if (config.days.length || config.times.length) setScreen("when");
              else finish(p);
            }}
          />
        );
      case "when":
        return <WhenPicker config={config} activity={plan.activity} onNext={(day, time) => finish({ ...plan, day, time })} />;
      case "done":
        return (
          <DoneScreen
            config={config}
            plan={plan}
            mode={mode}
            onSend={() => answer({ answer: "yes", ...plan, dodgedNo: dodged })}
            onStory={() => setStory(true)}
          />
        );
    }
  })();

  return (
    <div
      ref={stageRef}
      className={`stage scroll th-${config.theme} ${className}`}
      onPointerDown={songSrc ? startMusic : undefined}
    >
      {stickers.map((e, i) => (
        <span
          key={e}
          className="stk"
          aria-hidden
          style={{
            top: STICKER_POS[i][0],
            left: STICKER_POS[i][1],
            rotate: `${i % 2 ? 14 : -12}deg`,
            animationDelay: `${i * 0.5}s`,
          }}
        >
          {e}
        </span>
      ))}

      {songSrc && (
        <>
          <audio ref={audioRef} src={songSrc} loop preload="auto" />
          <button className="music" type="button" onClick={toggleMusic} onPointerDown={(e) => e.stopPropagation()}>
            {music === "idle"
              ? "🎵 tap anywhere to play our song"
              : music === "playing"
                ? "🎵 now playing · tap to mute"
                : "🎵 muted · tap to play"}
          </button>
        </>
      )}

      {body}

      {drops.map((d) => (
        <span
          key={d.id}
          className={`drop${d.color ? " cf" : ""}`}
          aria-hidden
          style={{
            left: `${d.left}%`,
            animationDuration: `${d.dur}s`,
            animationDelay: `${d.delay}s`,
            background: d.color,
          }}
        >
          {d.emoji}
        </span>
      ))}

      {story && <StoryCard config={config} plan={plan} dodged={dodged} onClose={() => setStory(false)} />}
    </div>
  );
}
