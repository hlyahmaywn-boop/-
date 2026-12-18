import { useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { CARD_MAP } from "../game/cards";
import type { CardInst, CardKey, Player } from "../game/types";
import { play } from "../game/sfx";
import { CardBack, CardFace } from "./CardArt";
import { Burst, Modal } from "./ui";

export interface UsePayload {
  giveUid?: string;
  playerId?: string;
}

interface Props {
  cardKey: CardKey;
  origin?: DOMRect | null;
  mode: "use" | "view";
  check?: { ok: boolean; reason: string };
  /** برای کارت جابجایی: سایر کارت‌های دست */
  otherHand?: CardInst[];
  /** برای تعویض کاپیتان: اعضای قابل انتخاب */
  candidates?: Player[];
  note?: string;
  onUse?: (p: UsePayload) => void;
  onClose: () => void;
}

const SECTIONS: { k: "what" | "condition" | "limits" | "when" | "target"; title: string; icon: string }[] = [
  { k: "what", title: "عملکرد کارت", icon: "✦" },
  { k: "condition", title: "شرایط استفاده", icon: "◈" },
  { k: "limits", title: "محدودیت‌ها", icon: "⛓" },
  { k: "when", title: "زمان مناسب استفاده", icon: "⏱" },
  { k: "target", title: "تأثیر کارت", icon: "◎" },
];

export function CardModal({ cardKey, origin, mode, check, otherHand, candidates, note, onUse, onClose }: Props) {
  const def = CARD_MAP[cardKey];
  const flyRef = useRef<HTMLDivElement>(null);
  const [step, setStep] = useState<"detail" | "pick">("detail");
  const [pick, setPick] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [burst, setBurst] = useState(false);

  // انیمیشن پرواز کارت از جایگاه خود به مرکز صفحه + چرخش سه‌بعدی
  useLayoutEffect(() => {
    const el = flyRef.current;
    if (!el) return;
    play("card");
    const to = el.getBoundingClientRect();
    if (origin && to.width > 0) {
      const dx = origin.left + origin.width / 2 - (to.left + to.width / 2);
      const dy = origin.top + origin.height / 2 - (to.top + to.height / 2);
      const s = origin.width / to.width;
      const anim = el.animate(
        [
          { transform: `translate(${dx}px, ${dy}px) scale(${s}) rotateY(0deg)` },
          { transform: "translate(0,0) scale(1.06) rotateY(200deg)", offset: 0.6 },
          { transform: "translate(0,0) scale(1) rotateY(360deg)" },
        ],
        { duration: 800, easing: "cubic-bezier(.2,.8,.2,1)" }
      );
      anim.onfinish = () => setBurst(true);
    } else {
      el.animate(
        [
          { transform: "scale(.6) rotateY(180deg)", opacity: 0 },
          { transform: "scale(1) rotateY(360deg)", opacity: 1 },
        ],
        { duration: 700, easing: "cubic-bezier(.2,.8,.2,1)" }
      );
      setBurst(true);
    }
  }, [origin]);

  const needsPick = cardKey === "swap" || cardKey === "captainSwap";
  const canUse = check?.ok ?? false;

  const confirm = () => {
    if (busy) return;
    if (needsPick && step === "detail") {
      setStep("pick");
      return;
    }
    setBusy(true);
    if (cardKey === "swap") onUse?.({ giveUid: pick! });
    else if (cardKey === "captainSwap") onUse?.({ playerId: pick! });
    else onUse?.({});
  };

  return (
    <Modal z={60} onClose={onClose}>
      <div className="panel relative flex max-h-[96dvh] w-full max-w-3xl flex-col overflow-hidden" style={{ "--accent": def.accent } as CSSProperties}>
        <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto p-4 md:flex-row md:p-6">
          <div className="relative mx-auto w-[44vw] max-w-[230px] shrink-0 self-start md:w-60 md:max-w-none" style={{ perspective: 1100 }}>
            <div className="card-hero-aura" />
            <div ref={flyRef} className="relative" style={{ transformStyle: "preserve-3d", aspectRatio: "2/3" }}>
              <div className="card-hero absolute inset-0" style={{ backfaceVisibility: "hidden" }}>
                <CardFace k={cardKey} />
              </div>
              <div className="absolute inset-0" style={{ backfaceVisibility: "hidden", transform: "rotateY(180deg)" }}>
                <CardBack />
              </div>
            </div>
            {burst && <Burst color={def.accent} count={30} power={170} />}
          </div>

          <div className="min-w-0 flex-1">
            {step === "detail" ? (
              <div className="anim-up">
                <div className="mb-1 flex flex-wrap items-center gap-2">
                  <h2 className="gold-text text-2xl font-black md:text-3xl">{def.name}</h2>
                  <span className="rounded-full border border-amber-300/40 bg-black/30 px-2.5 py-0.5 text-[11px] text-amber-100">
                    {def.category === "base" ? "کارت پایه" : "کارت اختصاصی"}
                  </span>
                </div>
                <p className="mb-3 text-sm text-slate-300">{def.short}</p>
                <div className="space-y-2.5">
                  {SECTIONS.map((s) => (
                    <div key={s.k} className="rounded-xl border border-white/10 bg-black/25 px-3 py-2">
                      <div className="mb-0.5 text-xs font-bold text-amber-300">
                        <span className="ms-0.5">{s.icon}</span> {s.title}
                      </div>
                      <p className="text-[13.5px] leading-7 text-slate-100">{def[s.k]}</p>
                    </div>
                  ))}
                  {note && (
                    <div className="rounded-xl border border-amber-300/30 bg-amber-300/10 px-3 py-2 text-[13px] leading-7 text-amber-100">{note}</div>
                  )}
                </div>
              </div>
            ) : (
              <div className="anim-up">
                {cardKey === "swap" ? (
                  <>
                    <h3 className="gold-text mb-1 text-xl font-black">کدام کارت را عوض می‌کنید؟</h3>
                    <p className="mb-3 text-[13px] leading-7 text-slate-300">
                      یکی از کارت‌های دست تیم خود را انتخاب کنید. این کارت به دسته‌ی ذخیره‌ی تیم مقابل می‌رود و یک کارت <b>تصادفی و مخفی</b> از آن دسته
                      به دست شما می‌آید.
                    </p>
                    <div className="grid grid-cols-3 gap-3">
                      {(otherHand ?? []).map((c) => (
                        <button
                          key={c.uid}
                          onClick={() => setPick(c.uid)}
                          className="rounded-xl p-1 transition"
                          style={{
                            outline: pick === c.uid ? "3px solid #e8c15a" : "3px solid transparent",
                            transform: pick === c.uid ? "translateY(-6px) scale(1.04)" : undefined,
                            boxShadow: pick === c.uid ? "0 0 24px rgba(232,193,90,.6)" : undefined,
                          }}
                        >
                          {c.key !== "hidden" && <CardFace k={c.key} />}
                        </button>
                      ))}
                    </div>
                  </>
                ) : (
                  <>
                    <h3 className="gold-text mb-1 text-xl font-black">تصمیم‌گیرنده‌ی جدید این مرحله</h3>
                    <p className="mb-3 text-[13px] leading-7 text-slate-300">یکی از هم‌تیمی‌ها را انتخاب کنید تا در این مرحله حرف آخر را بزند.</p>
                    <div className="grid gap-2">
                      {(candidates ?? []).map((p) => (
                        <button
                          key={p.id}
                          onClick={() => setPick(p.id)}
                          className="btn btn-ghost !justify-start"
                          style={pick === p.id ? { borderColor: "#e8c15a", background: "rgba(232,193,90,.22)" } : undefined}
                        >
                          {pick === p.id ? "✔" : "○"} {p.name}
                        </button>
                      ))}
                    </div>
                  </>
                )}
              </div>
            )}
          </div>
        </div>

        <div className="border-t border-amber-300/20 bg-black/35 p-3 md:px-6">
          {mode === "use" && step === "detail" && !canUse && check?.reason && (
            <p className="mb-2 rounded-lg bg-red-500/15 px-3 py-1.5 text-center text-[13px] text-red-200">⚠ {check.reason}</p>
          )}
          <div className="flex gap-3">
            {mode === "use" ? (
              <>
                <button
                  className="btn btn-gold flex-1 !py-3 text-base"
                  disabled={busy || (step === "detail" && !canUse) || (step === "pick" && !pick)}
                  onClick={confirm}
                >
                  {step === "pick" ? "تأیید و اجرا" : "استفاده از کارت"}
                </button>
                <button
                  className="btn btn-ghost flex-1 !py-3 text-base"
                  onClick={() => {
                    if (step === "pick") {
                      setStep("detail");
                      setPick(null);
                    } else onClose();
                  }}
                >
                  بازگشت
                </button>
              </>
            ) : (
              <button className="btn btn-gold flex-1 !py-3 text-base" onClick={onClose}>
                بازگشت
              </button>
            )}
          </div>
        </div>
      </div>
    </Modal>
  );
}
