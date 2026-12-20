"use client";

import { useEffect, useState } from "react";
import { Bot, Check, User } from "lucide-react";

/** Demo conversations (illustrative, not customer data). Each ends with the owner approving. */
const SCRIPTS = [
  {
    ask: "תכין דף נחיתה למבצע חנוכה",
    reply: "הכנתי טיוטה: עמוד חדש וקופון HANUKA20. לאשר?",
    done: "פורסם",
  },
  {
    ask: "תעדכן את מחיר החלה הקלועה ל-₪38",
    reply: "שינוי מחיר ממתין לאישורך: ₪35 ← ₪38",
    done: "המחיר עודכן",
  },
  {
    ask: "מה אזל לי במלאי השבוע?",
    reply: "חלה קלועה: נותרו 3. לסמן ״אזל״ כשנגמר?",
    done: "נשמר",
  },
] as const;

type Phase = "typing" | "thinking" | "reply" | "pressed" | "done" | "out";
const STEP: Record<Phase, number> = {
  typing: 0, // driven per character
  thinking: 1100,
  reply: 1500,
  pressed: 420,
  done: 2200,
  out: 450,
};
const NEXT: Record<Phase, Phase> = {
  typing: "thinking",
  thinking: "reply",
  reply: "pressed",
  pressed: "done",
  done: "out",
  out: "typing",
};

/** Small decorative chat over the hero sliders: types a request, Claude answers, the owner approves. */
export function HeroChat() {
  const [i, setI] = useState(0);
  const [phase, setPhase] = useState<Phase>("reply");
  const [chars, setChars] = useState<number>(SCRIPTS[0].ask.length);
  const [live, setLive] = useState(false);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setTimeout(() => {
      // The first conversation is already on screen: approve it, then move on to the next ones.
      setLive(true);
      setPhase("pressed");
    }, 1600);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    if (!live) return;
    const s = SCRIPTS[i];
    if (phase === "typing") {
      if (chars < s.ask.length) {
        const t = setTimeout(() => setChars((c) => c + 1), 38);
        return () => clearTimeout(t);
      }
      const t = setTimeout(() => setPhase("thinking"), 380);
      return () => clearTimeout(t);
    }
    const t = setTimeout(() => {
      if (phase === "out") {
        setI((n) => (n + 1) % SCRIPTS.length);
        setChars(0);
      }
      setPhase(NEXT[phase]);
    }, STEP[phase]);
    return () => clearTimeout(t);
  }, [live, phase, chars, i]);

  const s = SCRIPTS[i];
  const showReply =
    phase === "reply" || phase === "pressed" || phase === "done";
  return (
    <div
      className="lp-chat-float lp-glass lp-chat lp-live"
      data-phase={phase}
      aria-hidden="true"
    >
      <div className="lp-msg lp-live-ask">
        <span className="lp-ava">
          <User size={18} />
        </span>
        <div className="lp-bubble">
          {s.ask.slice(0, chars)}
          {phase === "typing" && <i className="lp-caret" />}
        </div>
      </div>
      <div className="lp-msg lp-live-reply">
        <span className="lp-ava lp-ava-ai">
          <Bot size={18} />
        </span>
        {phase === "thinking" ? (
          <div className="lp-bubble lp-bubble-ai lp-typing">
            <i />
            <i />
            <i />
          </div>
        ) : showReply ? (
          <div className="lp-bubble lp-bubble-ai lp-pop">
            {s.reply}
            <div className="lp-draft-actions">
              {phase === "done" ? (
                <span className="lp-approved">
                  <Check size={16} />
                  {s.done}
                </span>
              ) : (
                <span className="lp-btn lp-btn-primary lp-btn-sm">אישור</span>
              )}
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
