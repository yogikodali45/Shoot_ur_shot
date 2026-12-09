"use client";

import { useEffect, useRef, useState } from "react";
import { pick, type InviteConfig } from "@/lib/invite-config";
import { useLater } from "./use-later";

type RevealProps = { config: InviteConfig; onDone: () => void };

const to = (c: InviteConfig) => c.to || "you";
const from = (c: InviteConfig) => c.from || "someone";

/* 💌 love letter */
export function EnvelopeReveal({ config, onDone }: RevealProps) {
  const [stage, setStage] = useState<"sealed" | "opening" | "letter">("sealed");
  const later = useLater();
  const open = () => {
    if (stage !== "sealed") return;
    setStage("opening");
    later(() => setStage("letter"), 650);
  };

  if (stage === "letter") {
    return (
      <>
        <span className="pill">📬 opened. no going back ✨</span>
        <div className="letter">
          <p>dear {to(config)},</p>
          <p>{config.message || "i have a question for you…"}</p>
          <p style={{ textAlign: "right", fontWeight: 700 }}>— {from(config)} 💘</p>
        </div>
        <button className="B" type="button" onClick={onDone}>
          keep reading →
        </button>
      </>
    );
  }
  return (
    <>
      <span className="pill">from: {from(config)} 💌</span>
      <h1 className="t">{to(config)}, you&apos;ve got mail</h1>
      <button
        type="button"
        className={`env${stage === "opening" ? " open" : ""}`}
        aria-label="Open the envelope"
        onClick={open}
      >
        <span className="flap" />
        <span className="seal">💘</span>
      </button>
      <span className="pill dk">tap to open ✨</span>
      <p className="small">sealed with questionable courage</p>
    </>
  );
}

/* 🪙 scratch card */
export function ScratchReveal({ config, onDone }: RevealProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [cleared, setCleared] = useState(false);
  const later = useLater();
  const strokes = useRef(0);

  useEffect(() => {
    const cv = canvasRef.current;
    const x = cv?.getContext("2d");
    if (!cv || !x) return;
    const bx = cv.getBoundingClientRect();
    cv.width = bx.width || 280;
    cv.height = bx.height || 210;
    x.fillStyle = "#c9c9d1";
    x.fillRect(0, 0, cv.width, cv.height);
    x.fillStyle = "#7d7d8a";
    x.font = '700 20px "DM Sans", sans-serif';
    x.textAlign = "center";
    x.fillText("✨ scratch me ✨", cv.width / 2, cv.height / 2 + 7);
  }, []);

  const scratch = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (e.type === "pointermove" && !e.buttons && e.pointerType === "mouse") return;
    if (cleared) return;
    const cv = e.currentTarget;
    const x = cv.getContext("2d");
    if (!x) return;
    const r = cv.getBoundingClientRect();
    x.globalCompositeOperation = "destination-out";
    x.beginPath();
    x.arc(((e.clientX - r.left) * cv.width) / r.width, ((e.clientY - r.top) * cv.height) / r.height, 26, 0, 7);
    x.fill();
    strokes.current += 1;
    if (strokes.current === 40) {
      setCleared(true);
      later(onDone, 600);
    }
  };

  return (
    <>
      <span className="pill">from: {from(config)} 🪙</span>
      <h1 className="t">{to(config)}, scratch this</h1>
      <div className="scr">
        <p>{config.question}</p>
        <canvas
          ref={canvasRef}
          style={{ opacity: cleared ? 0 : 1 }}
          onPointerDown={scratch}
          onPointerMove={scratch}
          aria-label="Scratch card, rub to reveal"
        />
      </div>
      <span className="pill dk">use your finger 👆</span>
      <button className="k" type="button" onClick={onDone}>
        just show me
      </button>
    </>
  );
}

/* 🃏 reasons deck */
export function ReasonsReveal({ config, onDone }: RevealProps) {
  const reasons = config.reasons.filter(Boolean);
  const [i, setI] = useState(-1);

  if (i < 0) {
    return (
      <>
        <span className="pill">from: {from(config)} 🃏</span>
        <h1 className="t">{to(config)}, i made you a little deck</h1>
        <button className="B" type="button" onClick={() => (reasons.length ? setI(0) : onDone())}>
          open it
        </button>
      </>
    );
  }
  const last = i >= reasons.length - 1;
  return (
    <>
      <span className="pill">
        reason {i + 1} of {reasons.length} 🃏
      </span>
      <div className="letter center" key={i}>
        <p className="big">{reasons[i]}</p>
      </div>
      <button className="B" type="button" onClick={() => (last ? onDone() : setI(i + 1))}>
        {last ? "ok and…? 👀" : "next →"}
      </button>
    </>
  );
}

/* 🧠 pop quiz */
export function QuizReveal({ config, onDone }: RevealProps) {
  const quiz = config.quiz.filter((q) => q.q);
  const [i, setI] = useState(-1);
  const [feedback, setFeedback] = useState("");
  const later = useLater();

  if (i < 0) {
    return (
      <>
        <span className="pill">from: {from(config)} 🧠</span>
        <h1 className="t">pop quiz, {to(config)}</h1>
        <p style={{ fontWeight: 700 }}>every right answer is me. no pressure.</p>
        <button className="B" type="button" onClick={() => (quiz.length ? setI(0) : onDone())}>
          start
        </button>
      </>
    );
  }
  const q = quiz[i];
  const answer = (a: 0 | 1) => {
    if (feedback) return;
    setFeedback(
      a === q.correct
        ? pick(["correct! you know me 😌", "nailed it ✨", "ok genius 🧠"])
        : pick(["wrong but cute", "nope 😭 still cute", "close enough"]),
    );
    later(() => {
      setFeedback("");
      if (i >= quiz.length - 1) onDone();
      else setI(i + 1);
    }, 1000);
  };
  return (
    <>
      <span className="pill">
        question {i + 1} of {quiz.length} 🧠
      </span>
      <h1 className="t" style={{ fontSize: "calc(var(--fz)*30px)" }}>
        {q.q}
      </h1>
      <div className="g2">
        <button className="tile" type="button" onClick={() => answer(0)}>
          {q.a}
        </button>
        <button className="tile" type="button" onClick={() => answer(1)}>
          {q.b}
        </button>
      </div>
      <span className="pill dk" style={{ visibility: feedback ? "visible" : "hidden" }} aria-live="polite">
        {feedback || "."}
      </span>
    </>
  );
}
