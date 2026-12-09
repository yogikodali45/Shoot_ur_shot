"use client";

import { useRef, useState } from "react";
import { GUILT_LINES, pick, type InviteConfig } from "@/lib/invite-config";

type Props = {
  config: InviteConfig;
  /** dodges so far (kept by the player so "go back" from decline keeps the real-no link) */
  dodged: number;
  onDodge: (n: number) => void;
  onYes: () => void;
  onDecline: () => void;
  stageRef: React.RefObject<HTMLDivElement | null>;
};

export function AskScreen({ config, dodged, onDodge, onYes, onDecline, stageRef }: Props) {
  const style = config.noStyle;
  const yesText = config.yesText || "YES 💖";
  const scRef = useRef<HTMLDivElement>(null);
  const noRef = useRef<HTMLButtonElement>(null);
  const yesRef = useRef<HTMLButtonElement>(null);

  const [t, setT] = useState(dodged);
  const [pos, setPos] = useState<{ left: number; top: number } | null>(null);
  const [label, setLabel] = useState(() =>
    style === "guilt" && dodged > 0 ? GUILT_LINES[Math.min(dodged, GUILT_LINES.length - 1)] : config.noText || "no",
  );
  const [noIsYes, setNoIsYes] = useState(false);
  const [taunt, setTaunt] = useState("");

  const gone = style === "vanish" && t > 0;
  const shrinkScale = style === "shrink" ? Math.max(1 - t * 0.22, 0) : 1;
  const hidden = gone || (style === "shrink" && t >= 4);
  const grows = style === "run" || style === "shrink" || style === "guilt";
  const yesScale = grows ? Math.min(1 + t * 0.06, 1.25) : 1;
  // a calm, real "no" after 2 dodges, or as soon as the No button is gone / turned into yes
  const showRealNo = t >= 2 || ((style === "vanish" || style === "flip") && t > 0);

  const moveAway = () => {
    const stage = stageRef.current;
    const sc = scRef.current;
    const n = noRef.current;
    if (!stage || !sc || !n) return;
    const s = stage.getBoundingClientRect();
    const c = sc.getBoundingClientRect();
    const W = stage.clientWidth - n.offsetWidth - 24;
    const H = stage.clientHeight - n.offsetHeight - 24;
    const y = yesRef.current?.getBoundingClientRect();
    // try a few spots so it never lands on top of the Yes button
    for (let i = 0; i < 12; i++) {
      const x = 12 + Math.random() * Math.max(W, 0);
      const top = 60 + Math.random() * Math.max(H - 60, 0);
      const ax = s.left + x;
      const ay = s.top + top;
      const hitsYes =
        y && ax < y.right + 8 && ax + n.offsetWidth > y.left - 8 && ay < y.bottom + 8 && ay + n.offsetHeight > y.top - 8;
      if (!hitsYes || i === 11) {
        setPos({ left: x + (s.left - c.left), top: top + (s.top - c.top) });
        return;
      }
    }
  };

  const tryNo = () => {
    if (noIsYes) return onYes();
    const next = t + 1;
    setT(next);
    onDodge(next);
    setTaunt(pick(["nice try 😌", "not today 😌", "try again 🙃"]));
    if (style === "run") moveAway();
    else if (style === "guilt") {
      setLabel(GUILT_LINES[Math.min(next, GUILT_LINES.length - 1)]);
      if (next >= GUILT_LINES.length - 1) setNoIsYes(true);
    } else if (style === "flip") {
      setLabel(yesText);
      setNoIsYes(true);
    }
  };

  const onHover = (e: React.PointerEvent) => {
    if (e.pointerType === "mouse" && !noIsYes && (style === "run" || (style === "vanish" && t === 0))) tryNo();
  };

  return (
    <div className="sc" ref={scRef}>
      <div className="emo">💘</div>
      <h1 className="t">
        hey {config.to || "you"}, {config.question}
      </h1>
      {config.reveal === "run" && config.message && <p style={{ fontWeight: 500 }}>{config.message}</p>}
      <button ref={yesRef} className="Y" type="button" onClick={onYes} style={{ transform: `scale(${yesScale})` }}>
        {yesText}
      </button>
      <div style={{ minHeight: 56, display: "grid", placeItems: "center" }}>
        {!hidden && (
          <button
            ref={noRef}
            className="N"
            type="button"
            onClick={tryNo}
            onPointerEnter={onHover}
            style={{
              ...(pos ? { position: "absolute", left: pos.left, top: pos.top, zIndex: 5 } : null),
              transform: `scale(${shrinkScale})`,
              ...(noIsYes && style === "flip" ? { background: "var(--c)", color: "var(--d)" } : null),
            }}
          >
            {label}
          </button>
        )}
        {gone && <p className="small">oops, the no button left 👻</p>}
      </div>
      <div style={{ display: "grid", gap: 6, justifyItems: "center", minHeight: 70 }} aria-live="polite">
        {t === 0 ? (
          <p className="small">no pressure (a little pressure)</p>
        ) : (
          <>
            <span className="pill dk">{taunt || "nice try 😌"}</span>
            <p className="small">dodged no clicks: {t}</p>
          </>
        )}
        {showRealNo && (
          <button className="k" type="button" onClick={onDecline}>
            honestly, not feeling it
          </button>
        )}
      </div>
    </div>
  );
}
